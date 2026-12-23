#!/usr/bin/env python3
"""Export public Konstein route comments from the owner's website.

Match unique route names AND grades within each crag; skip ambiguous or changed
routes. This reads only comments already published on the crag pages.
"""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import quote
from urllib.request import Request, urlopen
import json
import sqlite3
import sys

ROOT = Path(__file__).resolve().parents[1]
DB = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'assets' / 'konstein.db'
OUTPUT = Path(sys.argv[2]) if len(sys.argv) > 2 else ROOT / 'routeComments.json'

class RouteParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.rows = []
        self.row = None
        self.in_dialog = False
        self.paragraph = None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'tr' and 'data-route-name' in a:
            self.row = {'name': a['data-route-name'], 'grade': a.get('data-route-grade-stored', ''), 'comments': []}
        elif self.row and tag == 'dialog' and a.get('id', '').startswith('dialog-route-information-'):
            self.in_dialog = True
        elif self.in_dialog and tag == 'p' and 'mt-2' in a.get('class', '').split() and 'font-normal' in a.get('class', '').split():
            self.paragraph = {'text': [], 'author': 'italic' in a.get('class', '').split()}
        elif self.paragraph is not None and tag == 'br':
            self.paragraph['text'].append('\n')

    def handle_data(self, value):
        if self.paragraph is not None:
            self.paragraph['text'].append(value)

    def handle_endtag(self, tag):
        if tag == 'p' and self.paragraph is not None:
            text = ''.join(self.paragraph['text']).strip().replace('\xa0', ' ')
            if text:
                if self.paragraph['author'] and self.row['comments']:
                    self.row['comments'][-1]['attribution'] = text
                elif not self.paragraph['author']:
                    self.row['comments'].append({'text': text})
            self.paragraph = None
        elif tag == 'dialog' and self.in_dialog:
            self.in_dialog = False
            self.paragraph = None
        elif tag == 'tr' and self.row:
            self.rows.append(self.row)
            self.row = None
            self.in_dialog = False
            self.paragraph = None

def normalize(value):
    return ' '.join((value or '').split()).casefold()

def fetch(rock):
    rock_id, slug, db_routes = rock
    url = 'https://munichclimbs.de/Konstein/' + quote(slug, safe='')
    request = Request(url, headers={'User-Agent': 'KonsteinAppDevelopment/1.0'})
    with urlopen(request, timeout=30) as response:
        parser = RouteParser()
        parser.feed(response.read().decode('utf-8'))
    website_names = Counter(normalize(row['name']) for row in parser.rows)
    db_names = Counter(normalize(route[1]) for route in db_routes)
    lookup = {normalize(route[1]): route for route in db_routes if db_names[normalize(route[1])] == 1}
    result = {}
    unmatched = 0
    for row in parser.rows:
        if not row['comments']: continue
        name = normalize(row['name'])
        route = lookup.get(name)
        if website_names[name] != 1 or not route or normalize(route[2]) != normalize(row['grade']):
            unmatched += 1
            continue
        result[str(route[0])] = row['comments']
    return result, unmatched

with sqlite3.connect(DB) as db:
    rocks = [(id, slug, db.execute('select id,name,grade from routes where rock_id=?', (id,)).fetchall()) for id, slug in db.execute('select id,slug from rock').fetchall()]

all_comments = {}
unmatched = 0
failed = []
with ThreadPoolExecutor(max_workers=3) as executor:
    for rock, future in zip(rocks, [executor.submit(fetch, rock) for rock in rocks]):
        try:
            result, skipped = future.result()
            all_comments.update(result)
            unmatched += skipped
        except Exception as exc:
            failed.append((rock[1], str(exc)))
if failed:
    print('Pages that failed:', failed, file=sys.stderr)
    raise SystemExit('Refusing to overwrite comments with an incomplete export')
OUTPUT.write_text(json.dumps(all_comments, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
print(f'Exported {sum(map(len, all_comments.values()))} public comments on {len(all_comments)} routes; skipped {unmatched} ambiguous or changed routes.')
