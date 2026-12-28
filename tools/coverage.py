"""Makes public/coverage.json, which the Coverage page shows. Usage: python3 tools/coverage.py
It puts every past question on its syllabus line, then looks in the topic files for how it is solved.
questions.json is the index of the three GATE Overflow PDFs: number, label, paper, link and answer key. It holds no question text."""
import collections, datetime, json, os, re

from syllabus import APTITUDE_FROM, CHAPTER, DROPPED, MOVE, OUT, PARTLY, S, VOLUME

HERE = os.path.dirname(os.path.abspath(__file__))
PUBLIC = os.path.join(HERE, '..', 'public')
NOT_NAMED = 'Not named in the 2027 syllabus'
APTITUDE = 'General Aptitude'
# Kept unseen for full mocks from 24 January. Sandeep probably sat 2026 Set 1, so that one is open.
LOCKED = ('GATE CSE 2025 | Set 1', 'GATE CSE 2025 | Set 2', 'GATE CSE 2026 | Set 2')
# Looked up on GATE Overflow on 26 Dec 2026: these numbers are not in the PDFs, and the 2027 syllabus does not name them.
LEFT_OUT = {('2016 Set 1', 52): 'digital signatures', ('2016 Set 2', 23): 'public key cryptography', ('2016 Set 2', 54): 'Wi-Fi',
            ('2017 Set 1', 15): 'cryptography', ('2017 Set 1', 44): 'RSA', ('2019', 54): 'RSA'}


def read(*path):
    with open(os.path.join(*path), encoding='utf-8') as f:
        return json.load(f)


def number(url):
    """The question's number on GATE Overflow. It is the same in every topic."""
    return re.search(r'gateoverflow\.in/(\d+)', url)[1]


def year(q):
    return int((re.search(r'(19|20)\d\d', q['ref'] + ' ' + q['url']) or [0])[0])


def is_recent(q):
    """The papers that count. GATE DA and other papers are extra practice."""
    return year(q) >= 2016 and q['ref'].startswith('GATE CSE')


def syllabus_lines(questions):
    """Which syllabus line each question belongs to. Stops if a label has no line, or two."""
    line = {}
    for subject, lines in S.items():
        for name, labels in lines.items():
            for label in filter(None, labels.split('|')):
                assert (subject, label) not in line, ('label on two lines', subject, label)
                line[subject, label] = name
    for subject, labels in OUT.items():
        for label in labels.split('|'):
            line[subject, label] = NOT_NAMED
    result = {}
    for q in questions:
        chapter = q['id'].split('.')[0]
        subject = VOLUME[chapter]
        name = line.get((subject, q['topic']), CHAPTER.get(chapter))
        assert name, ('label on no syllabus line', subject, q['topic'])
        result[q['id']] = MOVE.get(q['id'], (subject, name))
    return result


def solved(topics):
    """The numbers of all questions solved in full, and of those with a short answer."""
    full, short = set(), set()
    for t in topics:
        full |= {number(s['url']) for s in t['steps'] if s['k'] == 'pyq'}
        short |= {number(m['url']) for m in t.get('matters', {}).get('more', [])}
    return full, short - full


def papers(questions):
    """For every GATE CSE paper since 2016: which of the 55 subject and 10 aptitude numbers are in the index."""
    found = collections.defaultdict(lambda: (set(), set()))
    for q in questions:
        m = re.match(r'GATE CSE (20\d\d)(?: \| Set (\d))? \| (GA \| )?Question: (?:GA-)?(\d+)', q['ref'])
        if m and int(m[1]) >= 2016:
            found[m[1] + (f' Set {m[2]}' if m[2] else '')][bool(m[3])].add(int(m[4]))
    return {name: {
        'found': len(subject),
        'notFound': [i for i in range(1, 56) if i not in subject and (name, i) not in LEFT_OUT],
        'outOfSyllabus': [f'{i}: {LEFT_OUT[name, i]}' for i in range(1, 56) if (name, i) in LEFT_OUT],
        'aptitude': len(aptitude),
        'aptitudeNotFound': [i for i in range(1, 11) if i not in aptitude],
    } for name, (subject, aptitude) in sorted(found.items())}


def short_ref(q):
    return q['ref'].replace(' | ', ', ').replace('Question: ', 'Question ')


def aptitude(questions, line):
    """The aptitude questions of the last 12 years, newest first. Other papers are extra practice."""
    rows, asked = {name: [] for name in S[APTITUDE]}, {name: collections.Counter() for name in S[APTITUDE]}
    for q in sorted(questions, key=year, reverse=True):
        subject, name = line[q['id']]
        if subject == APTITUDE and year(q) >= APTITUDE_FROM:
            kind = 'locked' if q['ref'].startswith(LOCKED) else 'paper' if q['ref'].startswith('GATE CSE') else 'extra'
            rows[name].append({'id': q['id'], 'ref': short_ref(q), 'url': q['url'], 'kind': kind})
            if kind == 'paper':
                asked[name][q['topic'].lower()] += 1
    # The three most common labels. Equal counts go by name, so that every run gives the same list.
    often = {name: [t for t, _ in sorted(c.items(), key=lambda x: (-x[1], x[0]))[:3]] for name, c in asked.items()}
    return [{'line': name, 'often': often[name], 'questions': qs} for name, qs in rows.items()]


def make():
    questions = read(HERE, 'questions.json')
    topics = [read(PUBLIC, 'topics', t['id'], 'topic.json') for t in read(PUBLIC, 'topics', 'index.json')]
    full, short = solved(topics)
    line = syllabus_lines(questions)
    rows = {(s, name): [] for s, lines in S.items() for name in lines}
    for q in sorted(questions, key=year, reverse=True):
        n = number(q['url'])
        # 'dropped' comes first: a topic may still answer such a question, but it never counts in a paper
        status = 'dropped' if q['id'] in DROPPED else 'full' if n in full else 'short' if n in short else 'missing' if is_recent(q) else 'extra'
        row = {'id': q['id'], 'ref': short_ref(q), 'recent': is_recent(q), 'url': q['url'], 'status': status}
        if status == 'missing' and q['ref'].startswith(LOCKED):
            row['locked'] = True
        # Why it is outside the 2027 syllabus, fully or in part
        if note := DROPPED.get(q['id']) or PARTLY.get(q['id']):
            row['note'] = note
        rows.setdefault(line[q['id']], []).append(row)
    return {'made': datetime.date.today().strftime('%-d %B %Y'),
            'lines': [{'subject': s, 'line': name, 'questions': qs} for (s, name), qs in rows.items() if s != APTITUDE],
            'aptitude': aptitude(questions, line),
            'papers': papers(questions)}


if __name__ == '__main__':
    data = make()
    with open(os.path.join(PUBLIC, 'coverage.json'), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, separators=(',', ':'))
    count = collections.Counter(q['status'] for l in data['lines'] for q in l['questions'])
    print(dict(count))
