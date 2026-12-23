#!/usr/bin/env python3
"""Build the offline dataset from a trusted phpMyAdmin MySQL dump.

Usage: python3 scripts/import_konstein.py /path/to/export.sql
The dump itself (which may contain private data) is never copied into the app.
"""
import re
import sqlite3
import sys
from pathlib import Path

SOURCE = Path(sys.argv[1])
OUTPUT = Path(__file__).resolve().parents[1] / 'assets' / 'konstein.db'
TABLES = {'area', 'rock', 'rock_translation', 'routes', 'topo', 'photos', 'videos'}
text = SOURCE.read_text(encoding='utf-8')
mem = sqlite3.connect(':memory:')

for table in TABLES:
    match = re.search(r'CREATE TABLE `' + table + r'` \((.*?)\n\) ENGINE=', text, re.S)
    if not match:
        raise ValueError(f'Missing table: {table}')
    fields = re.findall(r'^  `([^`]+)` ([^\n,]+(?:\([^)]*\))?)', match.group(1), re.M)
    columns = []
    for name, kind in fields:
        affinity = 'INTEGER' if re.match(r'(?:tinyint|smallint|int|bigint)', kind) else 'REAL' if kind.startswith(('decimal', 'float', 'double')) else 'TEXT'
        columns.append(f'"{name}" {affinity}')
    mem.execute(f'CREATE TABLE "{table}" ({", ".join(columns)})')

pattern = re.compile(r'INSERT INTO `(' + '|'.join(TABLES) + r')` \(([^\n]+?)\) VALUES\s*', re.M)
escapes = {'0': '\0', 'b': '\b', 'n': '\n', 'r': '\r', 't': '\t', 'Z': '\x1a'}
for match in pattern.finditer(text):
    table = match.group(1)
    columns = re.findall(r'`([^`]+)`', match.group(2))
    i = match.end()
    rows = []
    while True:
        while text[i].isspace() or text[i] == ',': i += 1
        if text[i] == ';': break
        if text[i] != '(': raise ValueError(f'Expected tuple at {i}')
        i += 1
        values = []
        while True:
            while text[i].isspace(): i += 1
            if text[i] == "'":
                i += 1
                value = []
                while True:
                    char = text[i]
                    if char == '\\':
                        i += 1
                        value.append(escapes.get(text[i], text[i]))
                    elif char == "'":
                        if text[i + 1] == "'":
                            value.append("'")
                            i += 1
                        else:
                            i += 1
                            break
                    else:
                        value.append(char)
                    i += 1
                value = ''.join(value)
            else:
                start = i
                while text[i] not in ',)': i += 1
                token = text[start:i].strip()
                if token == 'NULL': value = None
                else:
                    try: value = int(token)
                    except ValueError:
                        try: value = float(token)
                        except ValueError: raise ValueError(f'Unsupported SQL literal: {token!r}')
            values.append(value)
            while text[i].isspace(): i += 1
            delimiter = text[i]
            i += 1
            if delimiter == ')': break
            if delimiter != ',': raise ValueError(f'Unexpected delimiter at {i}')
        if len(values) != len(columns): raise ValueError(f'Column count mismatch in {table}')
        rows.append(values)
    names = ', '.join('"' + c + '"' for c in columns)
    mem.executemany(f'INSERT INTO "{table}" ({names}) VALUES ({", ".join("?" for _ in columns)})', rows)

area = mem.execute("SELECT id FROM area WHERE lower(name) = 'konstein'").fetchall()
if len(area) != 1: raise ValueError('Expected exactly one Konstein area')
area_id = area[0][0]
# Export only published crags in a publishable zone (or with no zone recorded).
# Keep closure information for published crags so the app can display it.
mem.execute('DELETE FROM area WHERE id != ?', (area_id,))
mem.execute('DELETE FROM rock WHERE area_id != ? OR online != 1 OR zone IN (1, 2)', (area_id,))
mem.execute('DELETE FROM routes WHERE area_id != ? OR rock_id NOT IN (SELECT id FROM rock)', (area_id,))
mem.execute('DELETE FROM rock_translation WHERE rock_id NOT IN (SELECT id FROM rock)')
mem.execute('DELETE FROM topo WHERE rocks_id NOT IN (SELECT id FROM rock)')
mem.execute('DELETE FROM photos WHERE status != ? OR (belongs_to_area_id IS NOT ? AND (belongs_to_rock_id IS NULL OR belongs_to_rock_id NOT IN (SELECT id FROM rock)) AND (belongs_to_route_id IS NULL OR belongs_to_route_id NOT IN (SELECT id FROM routes)))', ('approved', area_id))
mem.execute('DELETE FROM videos WHERE video_area_id IS NOT ? AND (video_rocks_id IS NULL OR video_rocks_id NOT IN (SELECT id FROM rock)) AND (video_routes_id IS NULL OR video_routes_id NOT IN (SELECT id FROM routes))', (area_id,))
# Do not ship uploader contact information.
mem.execute('UPDATE photos SET uploader_name = NULL, uploader_email = NULL')
mem.execute('CREATE TABLE metadata (key TEXT PRIMARY KEY, value TEXT NOT NULL)')
mem.executemany('INSERT INTO metadata VALUES (?, ?)', [('schema_version', '1'), ('source', 'Konstein SQL export')])
for table in TABLES:
    mem.execute(f'CREATE INDEX "idx_{table}_id" ON "{table}" (id)')
mem.execute('CREATE INDEX idx_routes_rock ON routes (rock_id)')
mem.execute('CREATE INDEX idx_translation_rock ON rock_translation (rock_id)')
mem.commit()
if OUTPUT.exists(): OUTPUT.unlink()
out = sqlite3.connect(OUTPUT)
mem.backup(out)
print('Created', OUTPUT)
for table in sorted(TABLES): print(f'{table}: {out.execute(f"SELECT count(*) FROM {table}").fetchone()[0]}')
print('Integrity:', out.execute('PRAGMA integrity_check').fetchone()[0])
out.close()
