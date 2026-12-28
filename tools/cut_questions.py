"""Cuts the questions of the open papers, 2016 to 2026, out of the GATE Overflow PDFs, one picture each, and lists their official answers.
Usage: python3 tools/cut_questions.py <folder with the three PDFs and qs.json>
Writes public/questions/<number>.webp and public/questions/list.json. The PDFs themselves never go into this repository.
Questions of the locked papers are left out, and so is what the 2027 syllabus no longer names.
Needs pdftotext and pdftoppm (poppler) and Pillow."""
import html, json, multiprocessing, os, re, subprocess, sys, tempfile

from PIL import Image, ImageChops

from coverage import HERE, LOCKED, NOT_NAMED, PUBLIC, number, read

VOLUMES = {'': 'C_DS_CD_ALG_TOC.pdf', '2-': 'DL_COA_CN_DB_OS.pdf', '3-': 'EM_DM.pdf'}
SCALE = 150 / 72  # 150 dots an inch
OUT = os.path.join(PUBLIC, 'questions')


def volume(q):
    return re.match(r'([23]-)?', q['id'])[0]


def wanted(coverage):
    """The questions that have a box on the first screen."""
    locked = tuple(name.replace(' | ', ', ') for name in LOCKED)
    for l in coverage['lines']:
        for q in l['questions']:
            if q['recent'] and l['line'] != NOT_NAMED and q['status'] != 'dropped' and not q['ref'].startswith(locked) and re.fullmatch(r'GATE CSE \d{4}(, Set \d)?, Question \d+', q['ref']):
                yield q


def lines_of(pdf):
    """Every line of text in a PDF: page, top, text."""
    text = subprocess.run(['pdftotext', '-bbox-layout', pdf, '-'], capture_output=True, text=True, check=True).stdout
    rows = {}
    for n, page in enumerate(text.split('<page ')[1:], 1):
        for m in re.finditer(r'<line xMin="[\d.]+" yMin="([\d.]+)"[^>]*>(.*?)</line>', page, re.S):
            rows.setdefault(n, []).append((float(m[1]), html.unescape(' '.join(re.findall(r'>([^<]+)</word>', m[2])))))
    return rows


def answer(key, several):
    """The key of the PDF as data. X means that everyone got the marks."""
    key = key.replace(' ', '')
    if key == 'X':
        return {'kind': 'all'}
    if re.fullmatch(r'[A-D](;[A-D])*', key):
        right = ['ABCD'.index(x) for x in key.split(';')]
        return {'kind': 'many' if several or len(right) > 1 else 'one', 'a': right}
    ranges = [[float(x) for x in part.split(':')] for part in key.split(';')]
    assert all(len(r) in (1, 2) for r in ranges), key
    return {'kind': 'number', 'ranges': [[r[0], r[-1]] for r in ranges]}


def trim(im):
    """Without the white around it."""
    box = ImageChops.difference(im, Image.new('RGB', im.size, 'white')).getbbox()
    return im.crop((0, max(0, box[1] - 8), im.width, min(im.height, box[3] + 8))) if box else None


def cut(job):
    pdf, q, top_of_tags, target = job
    first, last, parts = q['page'], top_of_tags[0], []
    with tempfile.TemporaryDirectory() as folder:
        for n in range(first, last + 1):
            subprocess.run(['pdftoppm', '-r', '150', '-f', str(n), '-l', str(n), '-png', '-singlefile', pdf, f'{folder}/{n}'], check=True)
            top, bottom = q['y'] + 15 if n == first else 28, top_of_tags[1] - 2 if n == last else 812
            if bottom - top < 6:
                continue
            page = Image.open(f'{folder}/{n}.png').convert('RGB')
            part = trim(page.crop(tuple(int(v * SCALE) for v in (28, top, 570, bottom))))
            if part:
                parts.append(part)
    whole = Image.new('RGB', (parts[0].width, sum(p.height for p in parts)), 'white')
    y = 0
    for p in parts:
        whole.paste(p, (0, y))
        y += p.height
    # Grey with 16 steps is a third of the size. A picture with real colour keeps it.
    r, g, b = whole.split()
    colour = sum(ImageChops.difference(r, b).histogram()[60:]) > 200 or sum(ImageChops.difference(r, g).histogram()[60:]) > 200
    small = whole.quantize(64) if colour else whole.convert('L').point(lambda v: round(v / 17) * 17)
    small.convert('RGB').save(target, lossless=True, method=6)
    return number(q['url']), whole.width, whole.height


def main(folder):
    places = {q['id']: q for q in read(folder, 'qs.json')}
    keys = {q['id']: q['key'] for q in read(HERE, 'questions.json')}
    text = {prefix: lines_of(os.path.join(folder, name)) for prefix, name in VOLUMES.items()}
    os.makedirs(OUT, exist_ok=True)
    jobs, rows = [], {}
    for q in wanted(read(PUBLIC, 'coverage.json')):
        place = places[q['id']]
        (first, y), (last, end) = (place['page'], place['y']), place['end']
        inside = [(n, t, s) for n in range(first, last + 1) for t, s in sorted(text[volume(q)].get(n, []))
                  if (n > first or t > y + 2) and (n < last or t < end)]
        tags = next(((n, t) for n, t, s in inside if re.match(r'gate-?cse-?20\d\d', s)), None)
        assert tags, (q['ref'], inside[-6:])
        n, key = number(q['url']), answer(keys[q['id']], any(s == 'multiple-selects' for _, _, s in inside))
        assert n not in rows, q['ref']
        if 'a' in key:
            assert any(s.startswith('D.') and (p, t) < tags for p, t, s in inside), ('option D is not in the picture', q['ref'])
        rows[n] = {'ref': q['ref'], **key}
        jobs.append((os.path.join(folder, VOLUMES[volume(q)]), place, tags, os.path.join(OUT, f'{n}.webp')))
    with multiprocessing.Pool() as pool:
        for n, w, h in pool.imap_unordered(cut, jobs, 8):
            rows[n].update(w=w, h=h)
    with open(os.path.join(OUT, 'list.json'), 'w', encoding='utf-8') as f:
        f.write('{\n' + ',\n'.join(f'{json.dumps(n)}: {json.dumps(rows[n])}' for n in sorted(rows, key=int)) + '\n}\n')
    print(len(rows), 'questions')


if __name__ == '__main__':
    main(sys.argv[1])
