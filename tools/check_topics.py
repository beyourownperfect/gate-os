"""Checks every topic in public/topics. A change with a broken topic must not be published.
Usage: python3 tools/check_topics.py"""
import json, os, re

from coverage import HERE, PUBLIC, make, number, read
from syllabus import S


def pictures(topic):
    for s in topic['steps']:
        if s['k'] == 'say':
            yield from s['img']
        elif s['k'] == 'num':
            yield from (s['img'], s['wimg'])
        elif s.get('img'):
            yield s['img']
    for a in topic.get('matters', {}).get('archive', []):
        yield from a['img']


def answer(step):
    """The answer in the form of the PDF's key: A, A;C for several options, 5:5 for a number."""
    if step.get('opts'):
        right = step['a'] if isinstance(step['a'], list) else [step['a']]
        return ';'.join('ABCD'[i] for i in right)
    return f"{step['ans']}:{step['ans']}"


def check(entry, topic, keys, step_ids, waiting, coverage):
    """Yields one line for every problem."""
    seen = []
    for s in topic['steps']:
        name = f"{entry['id']}, step {s['id']}"
        if s['id'] in seen:
            yield f'{name}: two steps have this name'
        for idea in s.get('needs', []):
            if idea not in seen:
                yield f'{name}: needs "{idea}", which does not come earlier'
        seen.append(s['id'])
        if s['k'] == 'pyq':
            key = keys.get(number(s['url']))
            if key is None:
                yield f'{name}: this question is not in questions.json'
            else:
                if s.get('opts'):
                    right = key == answer(s)
                else:
                    # A range such as 6:6. A question with two official answers has two ranges: 819:820;205:205
                    ranges = [part.partition(':') for part in key.split(';')]
                    right = any(float(low) <= s['ans'] <= float(high or low) for low, _, high in ranges)
                if not right:
                    yield f'{name}: the answer is {answer(s)}, but the key says {key}'
            if not s.get('img') and not s.get('ask'):
                yield f'{name}: the question itself is missing'
        for fig in s.get('fig', []):
            if re.search(r'<script|<foreignObject|\son\w+=|javascript:', fig['svg'], re.I):
                yield f'{name}: a drawing contains code'
    # The app is for studying. How a topic was made belongs in the project, not in the app.
    for word in re.findall(r'Claude|screenshot|your PDF|Overflow PDF|\bI (?:read|drew|ran|drafted)\b', json.dumps(topic, ensure_ascii=False)):
        yield f'{entry["id"]}: the text says "{word}", which is about making the topic'
    for n in set(pictures(topic)):
        if not os.path.exists(os.path.join(PUBLIC, 'topics', entry['id'], 'img', f'{n}.png')):
            yield f"{entry['id']}: picture {n}.png is missing"
    # Answers are saved under the names of the steps, so a name may never disappear.
    for lost in set(step_ids.get(entry['id'], [])) - set(seen):
        yield f"{entry['id']}: step {lost} was removed or renamed. Its saved answers would be lost"
    for new in set(seen) - set(step_ids.get(entry['id'], [])):
        yield f"{entry['id']}: step {new} is not in step_ids.json. Use tools/add_topic.py"
    # Every question since 2016 on the topic's syllabus lines is solved, or openly waiting.
    for line in entry['lines']:
        if line not in S[entry['subject']]:
            yield f"{entry['id']}: \"{line}\" is not a syllabus line"
        for row in coverage['lines']:
            if (row['subject'], row['line']) == (entry['subject'], line):
                for q in row['questions']:
                    if q['status'] == 'missing' and q['id'] not in waiting.get(entry['id'], {}):
                        yield f"{entry['id']}: {q['ref']} ({q['id']}) is not solved and not in waiting.json"


def main():
    index = read(PUBLIC, 'topics', 'index.json')
    keys = {number(q['url']): q['key'] for q in read(HERE, 'questions.json')}
    step_ids, waiting, coverage = read(HERE, 'step_ids.json'), read(HERE, 'waiting.json'), make()
    problems = []
    for entry in index:
        problems += check(entry, read(PUBLIC, 'topics', entry['id'], 'topic.json'), keys, step_ids, waiting, coverage)
    # Full solutions of single paper questions.
    solved = read(PUBLIC, 'solutions', 'index.json')
    files = sorted(f[:-5] for f in os.listdir(os.path.join(PUBLIC, 'solutions')) if f != 'index.json')
    if files != sorted(solved):
        problems.append('public/solutions/index.json does not list exactly the files next to it')
    for n in files:
        step = {**read(PUBLIC, 'solutions', f'{n}.json'), 'ask': ['The app shows the picture of the question.']}
        ids = {f'solution {n}': [step['id']]}
        problems += check({'id': f'solution {n}', 'lines': []}, {'steps': [step]}, keys, ids, {}, coverage)
        if number(step['url']) != n:
            problems.append(f'solution {n}: its link is for another question')
    saved = read(PUBLIC, 'coverage.json')
    if any(saved.get(part) != coverage[part] for part in ('lines', 'aptitude', 'papers')):
        problems.append('public/coverage.json is out of date. Run python3 tools/coverage.py')
    print('\n'.join(problems) or f'{len(index)} topics are fine.')
    return bool(problems)


if __name__ == '__main__':
    raise SystemExit(main())
