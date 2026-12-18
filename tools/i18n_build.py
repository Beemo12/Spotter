#!/usr/bin/env python3
"""Merge the translation files app/i18n/*.json into app/js/data/i18n.js.

Each file maps an English text to its translations in this order:
Dutch, German, French, Spanish, Russian. {0}, {1}… stand for numbers,
exercise names and month or day names (see app/js/core/i18n.js).

Usage:  python3 tools/i18n_build.py
"""
import json, pathlib, sys

root = pathlib.Path(__file__).resolve().parent.parent / 'app'
data, seen = {}, {}
for f in sorted((root / 'i18n').glob('*.json')):
    for k, v in json.loads(f.read_text()).items():
        if k.startswith('_'):
            continue
        if not (isinstance(v, list) and len(v) == 5 and all(isinstance(x, str) and x for x in v)):
            sys.exit(f'{f.name}: "{k}" needs 5 translations')
        if k in seen and data[k] != v:
            print(f'note: "{k}" in {seen[k]} replaced by {f.name}')
        data[k], seen[k] = v, f.name
# Texts were collected with pounds on screen; add the same text in kilograms.
for k, v in list(data.items()):
    if ' lb' in k and k.replace(' lb', ' kg') not in data:
        data[k.replace(' lb', ' kg')] = [x.replace(' lb', ' kg').replace(' фнт', ' кг') for x in v]
out = root / 'js' / 'data' / 'i18n.js'
body = json.dumps(data, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
out.write_text("'use strict';\n// Made by tools/i18n_build.py from app/i18n/*.json. Edit those, not this file.\n"
               f"const I18N_DATA = {body};\n")
print(f'wrote {out.relative_to(root.parent)}: {len(data)} texts')
