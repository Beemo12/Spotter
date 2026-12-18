#!/usr/bin/env python3
"""Bundle the app into one self-contained HTML file.

The source lives in app/: index.html, css/ and js/ (one file per topic).
Android and the web version use a single file, so this inlines every
stylesheet and script, in the order index.html lists them.

Usage:  python3 tools/build.py            -> dist/index.html
        python3 tools/build.py app out.html
"""
import re, sys, pathlib

app = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else 'app')
out = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else 'dist/index.html')
# Translations first, so js/data/i18n.js always matches i18n/*.json
if (app / 'i18n').is_dir():
    import subprocess
    subprocess.run([sys.executable, str(pathlib.Path(__file__).with_name('i18n_build.py'))], check=True)
html = (app / 'index.html').read_text()

sheets = re.findall(r'<link rel="stylesheet" href="([^"]+)">', html)
css = ''.join(f'/* ==== {p} ==== */\n' + (app / p).read_text() for p in sheets)
html = re.sub(r'(<link rel="stylesheet" href="[^"]+">\n)+', lambda m: '<style>\n' + css + '</style>\n', html, count=1)

scripts = re.findall(r'<script src="(js/[^"]+)"></script>', html)
data = [p for p in scripts if p.startswith('js/data/musclemap')]  # generated drawing data, kept in its own script
code = [p for p in scripts if p not in data]
strip = lambda t: re.sub(r"^'use strict';\n", '', t)
bundle = ''.join(f'<script>\n{(app / p).read_text()}</script>\n' for p in data)
bundle += "<script>\n'use strict';\n" + ''.join(f'/* ==== {p} ==== */\n{strip((app / p).read_text())}\n' for p in code) + '</script>\n'
html = re.sub(r'(<script src="js/[^"]+"></script>\n)+', lambda m: bundle, html, count=1)

out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(html)
print(f'wrote {out}: {len(html) // 1024} KB from {len(sheets)} stylesheets and {len(scripts)} scripts')
