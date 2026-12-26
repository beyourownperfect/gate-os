"""Adds a finished topic to the app, or replaces it with a corrected version. Nothing is published by this.
Usage: python3 tools/add_topic.py <topic folder> --lines "Arrays" --change "What is new, in one line"
A line is a syllabus line from syllabus.py. For an update, --lines can be left out."""
import argparse, datetime, json, os, shutil

import check_topics, coverage
from coverage import HERE, PUBLIC, read


def write(data, *path):
    with open(os.path.join(*path), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
        f.write('\n')


def main():
    ask = argparse.ArgumentParser()
    ask.add_argument('folder')
    ask.add_argument('--lines', nargs='+')
    ask.add_argument('--change', required=True)
    args = ask.parse_args()
    name = os.path.basename(os.path.normpath(args.folder))
    topic, today = read(args.folder, 'topic.json'), datetime.date.today().isoformat()
    index, step_ids = read(PUBLIC, 'topics', 'index.json'), read(HERE, 'step_ids.json')
    ids = [s['id'] for s in topic['steps']]

    lost = set(step_ids.get(name, [])) - set(ids)
    if lost:
        raise SystemExit(f'Stopped. These steps were removed or renamed, and their saved answers would be lost: {sorted(lost)}')

    # Copy the topic and only the pictures that it uses.
    target = os.path.join(PUBLIC, 'topics', name)
    shutil.rmtree(target, ignore_errors=True)
    os.makedirs(os.path.join(target, 'img'))
    # What was checked and what is still to come is for the people who make the topic, so it stays out of the app.
    with open(os.path.join(target, 'topic.json'), 'w', encoding='utf-8') as f:
        json.dump({k: v for k, v in topic.items() if k not in ('checked', 'uncovered')}, f, ensure_ascii=False, separators=(',', ':'))
    for n in set(check_topics.pictures(topic)):
        shutil.copyfile(os.path.join(args.folder, 'img', f'{n}.png'), os.path.join(target, 'img', f'{n}.png'))

    old = next((t for t in index if t['id'] == name), None)
    if not old and not args.lines:
        raise SystemExit('Stopped. A new topic needs --lines.')
    explain = sum(s['k'] == 'say' for s in topic['steps'])
    entry = {'id': name, 'name': topic['short'], 'subject': topic['subject'], 'lines': args.lines or old['lines'],
             'version': old['version'] + 1 if old else 1, 'added': old['added'] if old else today, 'updated': today,
             'change': args.change, 'explain': explain, 'solve': len(ids) - explain}
    write([t for t in index if t['id'] != name] + [entry], PUBLIC, 'topics', 'index.json')
    write({**step_ids, name: ids}, HERE, 'step_ids.json')
    with open(os.path.join(PUBLIC, 'coverage.json'), 'w', encoding='utf-8') as f:
        json.dump(coverage.make(), f, ensure_ascii=False, separators=(',', ':'))
    return check_topics.main()


if __name__ == '__main__':
    raise SystemExit(main())
