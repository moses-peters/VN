#!/usr/bin/env python3
"""Bring theme-editor saves back into vn-src before a build.

Shopify commits what is saved in the theme editor (photos chosen in Theme settings or in a homepage section,
Klaviyo IDs, fonts, section order) to branch `main` as shopify[bot]. build.py rebuilds `main` from vn-src and
would undo those saves, so run this first, every time:

    python3 scripts/sync_editor.py      # then: python3 scripts/build.py, commit, push

It fetches origin/main, copies the editor-owned JSON files those commits changed (config/settings_data.json,
templates/*.json, sections/*.json) into vn-src, lists any other file they touched (check those by hand), and moves
the checkout onto origin/main so the next commit lands on top of the editor's.
"""
import os
import subprocess
import sys

THEME = '/home/claude/work/villa-niccolai-theme'
SRC = '/home/claude/vn-src'


def git(*args):
    return subprocess.run(['git', '-C', THEME, *args], check=True, capture_output=True, text=True).stdout


def editor_owned(path):
    return (path == 'config/settings_data.json'
            or (path.startswith('templates/') and path.endswith('.json'))
            or (path.startswith('sections/') and path.endswith('.json')))


git('fetch', 'origin', 'main')
new = git('rev-list', '--reverse', 'HEAD..FETCH_HEAD').split()
if not new:
    print('No editor saves since the last push.')
    sys.exit(0)

copy, other = set(), set()
for c in new:
    author = git('log', '-1', '--format=%an', c).strip()
    files = git('diff-tree', '--no-commit-id', '--name-only', '-r', c).split()
    print(f'{c[:7]} {author}: {len(files)} file(s)')
    for f in files:
        (copy if editor_owned(f) else other).add(f)

for f in sorted(copy):
    try:
        data = git('show', f'FETCH_HEAD:{f}')
    except subprocess.CalledProcessError:
        print('  removed in the editor:', f, '(left in vn-src: delete it there if it should go)')
        continue
    dst = os.path.join(SRC, f)
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    with open(dst, 'w') as fh:
        fh.write(data)
    print('  copied into vn-src:', f)
for f in sorted(other):
    print('  also changed on main (not copied, check by hand):', f)

if git('status', '--porcelain').strip():
    print('The checkout has uncommitted changes: commit or reset them, then run this again.')
    sys.exit(1)
git('merge', '--ff-only', 'FETCH_HEAD')
print('Checkout moved onto origin/main. Now build, commit and push.')
