#!/usr/bin/env python3
"""add_php_mail.py: copies the PHP landing boilerplate's form handler into a Next.js app's php/ folder, for a
static export whose lead form posts to it (references/php.md > The mail handler behind a static export).

    python3 add_php_mail.py <boilerplate clone> <next app> [--ref v2.3.0] [--force]

With --ref the files are read at that tag (or commit) with `git archive`: the clone's working tree and branch are
never touched. Without it, the clone's files as they are. Copies the handler and the files it includes, keeping
their paths under <app>/php/; `npm run build:export` then puts them in out/. php/config/config.php and
php/data/global-content.php that already exist (the site's own values) are kept unless --force (after a boilerplate
upgrade: --force, then set the site's values again). Runs `php -l` on every copied PHP file when php is on PATH.
Standard library only.
"""
from __future__ import annotations

import argparse
import io
import re
import shutil
import subprocess
import sys
import tarfile
from pathlib import Path

if hasattr(sys.stdout, 'reconfigure'):  # a Windows pipe is cp1252: print any text the page or project holds
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

# The handler and what it includes (the boilerplate's v2.3.0 form contract: one "attribution" field).
FILES = [
    'partials/form.php',
    'config/config.php',
    'config/env.php',
    'config/security.php',
    'config/forms.php',
    'config/attribution.php',
    'config/lead-email.php',
    'config/autoreply.php',
    'config/rate-limit.php',
    'data/global-content.php',
]
FOLDERS = ['lib/PHPMailer']
# The site's own values live here ($site, the contact details): kept on a re-run unless --force.
SITE_FILES = ('config/config.php', 'data/global-content.php')


def from_git(clone: Path, ref: str) -> dict[str, bytes]:
    res = subprocess.run(['git', '-C', str(clone), 'archive', '--format=tar', ref, '--', *FILES, *FOLDERS],
                         capture_output=True)
    if res.returncode != 0:
        raise SystemExit(f'ERROR: git archive {ref}: {res.stderr.decode(errors="replace").strip()}')
    out: dict[str, bytes] = {}
    with tarfile.open(fileobj=io.BytesIO(res.stdout)) as tar:
        for member in tar.getmembers():
            if member.isfile():
                data = tar.extractfile(member)
                if data:
                    out[member.name] = data.read()
    return out


def from_tree(clone: Path) -> dict[str, bytes]:
    out: dict[str, bytes] = {}
    for rel in FILES:
        path = clone / rel
        if path.is_file():
            out[rel] = path.read_bytes()
    for folder in FOLDERS:
        for path in sorted((clone / folder).rglob('*')):
            if path.is_file():
                out[path.relative_to(clone).as_posix()] = path.read_bytes()
    return out


REQUIRE = re.compile(r"require(?:_once)?\s*\(?\s*__DIR__\s*\.\s*'([^']+)'")


def missing_includes(php: Path) -> list[str]:
    """Files a copied PHP file requires (__DIR__ . '/...') that are not in the copy: a fatal error on every post."""
    gaps = []
    for path in sorted(php.rglob('*.php')):
        if 'PHPMailer' in path.parts:
            continue
        code = [ln for ln in path.read_text(encoding='utf-8', errors='replace').splitlines()
                if not ln.lstrip().startswith(('//', '#', '*'))]  # examples in comments are not requires
        for rel in REQUIRE.findall('\n'.join(code)):
            if not (path.parent / rel.lstrip('/')).resolve().is_file():
                gaps.append(f'{path.relative_to(php).as_posix()} -> {rel}')
    return gaps


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('boilerplate')
    ap.add_argument('app')
    ap.add_argument('--ref', help='a tag or commit of the boilerplate (read with git archive)')
    ap.add_argument('--force', action='store_true',
                    help='also replace an existing php/config/config.php and php/data/global-content.php')
    a = ap.parse_args()
    clone, app = Path(a.boilerplate).resolve(), Path(a.app).resolve()
    if not (app / 'package.json').is_file():
        print(f'ERROR: {app} is not the Next.js app (no package.json)')
        return 2
    files = from_git(clone, a.ref) if a.ref else from_tree(clone)
    missing = [rel for rel in FILES if rel not in files]
    if missing:
        print('ERROR: not in the boilerplate' + (f' at {a.ref}' if a.ref else '') + ': ' + ', '.join(missing))
        return 1
    php = app / 'php'
    written, kept = [], []
    for rel, data in sorted(files.items()):
        target = php / rel
        if rel in SITE_FILES and target.exists() and not a.force:
            kept.append(rel)
            continue
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(data)
        written.append(rel)
    print(f'OK copied {len(written)} file(s) into {php}' + (f'; kept the site\'s {", ".join(kept)}' if kept else ''))
    exe = shutil.which('php')
    if exe:
        bad = [rel for rel in written if rel.endswith('.php')
               and subprocess.run([exe, '-l', str(php / rel)], capture_output=True).returncode != 0]
        checked = sum(rel.endswith('.php') for rel in written)
        print(f'{"FAIL" if bad else "OK"} php -l on {checked} file(s)' + (': ' + ', '.join(bad) if bad else ''))
        if bad:
            return 1
    else:
        print('SKIP php -l: php not on PATH')
    gaps = missing_includes(php)
    print(f'{"FAIL" if gaps else "OK"} every require of the handler is copied' + (': ' + ', '.join(gaps) if gaps else ''))
    if gaps:
        return 1
    print('Next: set $site (the site name) in php/config/config.php; put the email logo at public/assets/images/logo.png; '
          'the handler\'s .env goes on the server (references/php.md); then npm run build:export.')
    return 0


if __name__ == '__main__':
    sys.exit(main())
