#!/usr/bin/env python3
"""self_check.py: the landing-page skill's local gate, run at every phase gate and before DONE.

    python3 self_check.py <project> [--type nextjs|php] [--json <file>]

Checks what a reader would otherwise check by hand: no secrets or .env files in git, .env.example with names only,
no server secret in a NEXT_PUBLIC_ name or in the browser bundle, the lead form's field names and honeypot, the
company attribution standard in the source (the one "attribution" field and the campaign, click and journey names
it carries; the lead email's two sections and their rows in order wherever they are listed), a noindex thank-you
page, robots and sitemap, JSON-LD, security headers (CSP and Permissions-Policy too), the private folder out of the
web root, `php -l` on PHP files, and in a Next.js app's own source: no page-level 'use client', console.log, raw
<img>, Google Fonts link or hard-coded tracking ID. Presence checks only: the first-visit names are built in code, so scripts/form-check.mjs proves all of them
in a browser. One line per check (PASS, FAIL
or SKIP), then a summary line. Exit 1 when any check fails. Standard library only.
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

if hasattr(sys.stdout, 'reconfigure'):  # a Windows pipe is cp1252: print any text the page or project holds
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

TOUCH = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
         'gclid', 'gbraid', 'wbraid', 'msclkid', 'fbclid', 'ttclid', 'li_fat_id', 'gad_campaignid']
# The names inside the one "attribution" field (convert-to-wordpress forms-email.md, 0.16.0 or later).
NAMES = TOUCH + ['landing_page', 'referrer', 'last_seen', 'first_landing_page', 'first_referrer', 'first_seen',
                 'visits', 'engaged_seconds', 'pages_viewed', 'page_path', 'device', 'sent_page']
# The lead email's two sections, and their row labels in this order.
SECTIONS = ['Where this lead came from', 'What they did']
# The field itself: a form input named "attribution" (JS or HTML), or the server reading it ($_POST['attribution']).
FIELD = re.compile(r'''name\s*[=:]\s*["']attribution["']|\[["']attribution["']\]''')
ROWS = ['Source', 'Campaign', 'Keyword', 'Ad', 'Landing page', 'Referral URL', 'First visit', 'Path', 'Device',
        'Clicked', 'Sent from', 'Previous enquiry']
FORM_FIELDS = ['full_name', 'contact_number', 'email', 'honeypot', 'token']
# Names whose default values may stand in .env.example (the PHP landing boilerplate's defaults, never secrets).
ENV_DEFAULTS = {'SMTP_PORT', 'SMTP_ENCRYPTION', 'RECAPTCHA_MIN_SCORE', 'FORM_RATE_LIMIT', 'FORM_RATE_ATTEMPTS',
                'FORM_RATE_WINDOW', 'SITE_TIMEZONE', 'ATTRIBUTION_DAYS', 'ATTRIBUTION_CONSENT', 'CSP_MODE'}
SECRET_PATTERNS = [
    ('private key', re.compile(r'-----BEGIN [A-Z ]*PRIVATE KEY-----')),
    ('AWS key', re.compile(r'\bAKIA[0-9A-Z]{16}\b')),
    ('Stripe live key', re.compile(r'\b[sr]k_live_[0-9A-Za-z]{10,}')),
    ('GitHub token', re.compile(r'\bgh[pousr]_[0-9A-Za-z]{30,}')),
    ('Slack token', re.compile(r'\bxox[abprs]-[0-9A-Za-z-]{10,}')),
    ('a secret value in an env line', re.compile(
        r'^[ \t]*(SMTP_PASS|RECAPTCHA_SECRET_KEY|[A-Z_]*(SECRET|PASSWORD|API_KEY|PRIVATE_KEY))[ \t]*=[ \t]*["\']?[^\s"\'#]+',
        re.M)),
]
# Documentation placeholders in an env line are not secrets: your-..., xxx, <...>, ..., changeme, example...
PLACEHOLDER = re.compile(r'=[ \t]*["\']?(your[-_][^\s"\']*|x{3,}|<[^>]*>|\.{3}|…|changeme|example[^\s"\']*|'
                         r'placeholder[^\s"\']*|\*{3,})["\']?[ \t]*$', re.I)
# Hard-coded tracking IDs in the source (they come from the environment: rule 5): GTM, GA4, Google Ads, a Meta pixel.
TRACKING_ID = re.compile(r'\bGTM-[A-Z0-9]{5,}\b|\bG-[A-Z0-9]{8,}\b|\bAW-\d{7,}\b|fbq\(\s*[\'"]init[\'"]\s*,\s*[\'"]\d{10,}')
TEXT_SUFFIXES = {'.ts', '.tsx', '.js', '.mjs', '.cjs', '.jsx', '.json', '.php', '.html', '.css', '.md', '.txt',
                 '.yml', '.yaml', '.env', '.example', '.htaccess', '.ini', '.xml', '.svg', ''}
SKIP_PARTS = {'node_modules', '.next', 'out', 'vendor', '.git', '_landing', '.mail-dry-run'}


class Report:
    def __init__(self) -> None:
        self.rows: list[dict] = []

    def add(self, status: str, name: str, detail: str = '') -> None:
        self.rows.append({'status': status, 'check': name, 'detail': detail})
        print(f'{status} {name}' + (f': {detail}' if detail else ''))

    def check(self, ok: bool, name: str, detail: str = '') -> None:
        self.add('PASS' if ok else 'FAIL', name, '' if ok else detail)

    def failed(self) -> int:
        return sum(r['status'] == 'FAIL' for r in self.rows)


def tracked_files(root: Path) -> list[Path]:
    """Files git tracks (or would add: untracked, not ignored); every file outside the skipped folders if no git."""
    try:
        out = subprocess.run(['git', '-C', str(root), 'ls-files', '--cached', '--others', '--exclude-standard'],
                             capture_output=True, text=True, check=True).stdout
        files = [root / line for line in out.splitlines() if line]
        if files:
            return [f for f in files if f.is_file()]
    except (OSError, subprocess.CalledProcessError):
        pass
    return [p for p in root.rglob('*') if p.is_file() and not SKIP_PARTS & set(p.relative_to(root).parts)]


def read(path: Path) -> str:
    try:
        return path.read_text(encoding='utf-8', errors='replace')
    except OSError:
        return ''


def is_text(path: Path) -> bool:
    name = path.name.lower()
    return path.suffix.lower() in TEXT_SUFFIXES or name.startswith('.env') and not name.endswith('.lock')


def quoted_at(text: str, word: str) -> int:
    """Where a word first stands in quotes, single or double; -1 when it never does."""
    found = [i for i in (text.find(f"'{word}'"), text.find(f'"{word}"')) if i >= 0]
    return min(found) if found else -1


def detect_type(root: Path) -> str:
    pkg = root / 'package.json'
    if pkg.is_file() and '"next"' in read(pkg):
        return 'nextjs'
    if (root / 'index.php').is_file():
        return 'php'
    return ''


def check_git_and_env(root: Path, files: list[Path], r: Report) -> None:
    rel = [f.relative_to(root).as_posix() for f in files]
    envs = [p for p in rel if re.search(r'(^|/)\.env(\.(?!example$)[^/]*)?$', p)]
    r.check(not envs, 'no .env file in git', ', '.join(envs[:5]))
    ignore = read(root / '.gitignore')
    r.check('.env' in ignore and '_landing' in ignore, '.gitignore covers .env and _landing/',
            'add .env, .env.* (keep !.env.example) and _landing/ to .gitignore')
    example = root / '.env.example'
    if example.is_file():
        valued = [m.group(1) for m in re.finditer(r'^[ \t]*([A-Z0-9_]+)[ \t]*=[ \t]*([^\s#]+)', read(example), re.M)
                  if m.group(1) not in ENV_DEFAULTS]
        r.check(not valued, '.env.example has names only', ', '.join(valued[:8]))
    else:
        r.add('SKIP', '.env.example has names only', 'no .env.example')
    hits = []
    for f in files:
        if not is_text(f) or f.name == '.env.example' or f.stat().st_size > 2_000_000:
            continue
        text = read(f)
        for label, pattern in SECRET_PATTERNS:
            if any(not PLACEHOLDER.search(m.group(0)) for m in pattern.finditer(text)):
                hits.append(f'{f.relative_to(root).as_posix()} ({label})')
    r.check(not hits, 'no secret in tracked files', '; '.join(hits[:5]))
    dry = [f.relative_to(root).as_posix() for f in files
           if is_text(f) and f.name != '.env.example' and re.search(r'^[ \t]*MAIL_DRY_RUN[ \t]*=[ \t]*1', read(f), re.M)]
    r.check(not dry, 'MAIL_DRY_RUN is not switched on in any tracked file', ', '.join(dry))


def check_nextjs(root: Path, files: list[Path], r: Report) -> None:
    src = [f for f in files if f.suffix in {'.ts', '.tsx', '.js', '.jsx', '.mjs'}
           and not SKIP_PARTS & set(f.relative_to(root).parts)]
    code = {f: read(f) for f in src}
    every = '\n'.join(code.values()) + read(root / '.env.example')
    bad_public = sorted(set(re.findall(r'NEXT_PUBLIC_[A-Z0-9_]*(?:SECRET|PASS|PRIVATE|SMTP)[A-Z0-9_]*', every)))
    r.check(not bad_public, 'no server secret in a NEXT_PUBLIC_ name', ', '.join(bad_public))

    bundles = [d for d in (root / '.next' / 'static', root / 'out' / '_next' / 'static') if d.is_dir()]
    if bundles:
        leaks = []
        for d in bundles:
            for js in d.rglob('*.js'):
                text = read(js)
                for word in ('SMTP_PASS', 'RECAPTCHA_SECRET_KEY', 'nodemailer'):
                    if word in text:
                        leaks.append(f'{js.name} ({word})')
        r.check(not leaks, 'browser bundle holds no mail or secret code', '; '.join(leaks[:5]))
    else:
        r.add('SKIP', 'browser bundle holds no mail or secret code', 'not built yet')

    forms = [f for f, t in code.items() if 'data-lead-form' in t]
    r.check(bool(forms), 'a lead form (data-lead-form)', 'no form with data-lead-form in the source')
    if forms:
        text = '\n'.join(code[f] for f in forms)
        missing = [n for n in FORM_FIELDS if f"'{n}'" not in text and f'"{n}"' not in text]
        r.check(not missing, 'lead form field names (full_name, contact_number, email, honeypot, token)',
                'missing ' + ', '.join(missing))
    missing = [n for n in ['attribution'] + NAMES if n not in every]
    r.check(not missing and bool(FIELD.search(every)), 'attribution: one attribution field and its names',
            'missing ' + ', '.join(missing or ['the "attribution" field']))
    # Every file that lists all the email's rows (in either quote style) must list them in this order.
    listing = {f: [quoted_at(t, label) for label in ROWS] for f, t in code.items()
               if all(quoted_at(t, label) >= 0 for label in ROWS)}
    wrong = [f.relative_to(root).as_posix() for f, pos in listing.items() if pos != sorted(pos)]
    titled = all(title in every for title in SECTIONS)
    r.check(bool(listing) and not wrong and titled, 'attribution: the lead email\'s sections and rows in order',
            ('out of order in ' + ', '.join(wrong)) if wrong else 'no source file lists the sections and rows')
    thanks = [f for f in src if re.search(r'(^|/)app/thankyou/page\.(t|j)sx?$', f.relative_to(root).as_posix())]
    r.check(bool(thanks) and all(re.search(r'index:\s*false', code[f]) for f in thanks),
            'thank-you page is noindex (app/thankyou/page)', 'missing, or robots index not false')
    built = root / 'out' / 'thankyou' / 'index.html'
    if built.is_file():
        r.check('noindex' in read(built), 'built thank-you page carries noindex', str(built))
    app = {f.relative_to(root).as_posix() for f in src}
    r.check(any(p.endswith('app/robots.ts') for p in app) and any(p.endswith('app/sitemap.ts') for p in app),
            'robots.ts and sitemap.ts', 'add app/robots.ts and app/sitemap.ts')
    r.check('application/ld+json' in every, 'JSON-LD on the page', 'no application/ld+json in the source')
    config = read(next(iter(sorted(root.glob('next.config.*'))), root / 'missing'))
    wanted = ('Strict-Transport-Security', 'X-Content-Type-Options', 'Referrer-Policy', 'Permissions-Policy',
              'Content-Security-Policy')  # a CSP in Report-Only counts (rule 6)
    gaps = [h for h in wanted if h not in config] + ([] if 'poweredByHeader: false' in config else ['poweredByHeader'])
    r.check(not gaps, 'security headers in next.config', 'missing ' + ', '.join(gaps))
    check_source(root, code, r)
    htaccess = root / 'php' / '.htaccess'
    if htaccess.is_file():
        r.check('(^|/)\\.' in read(htaccess), 'static export .htaccess blocks dot files', 'php/.htaccess')
    r.check(not (root / 'public' / '_landing').exists(), 'the private folder is not in public/', 'public/_landing')


def check_source(root: Path, code: dict, r: Report) -> None:
    """What a reader would otherwise check by hand in the app's own source (src/ or app/)."""
    own = {f.relative_to(root).as_posix(): t for f, t in code.items()
           if f.relative_to(root).parts[0] in {'src', 'app', 'components', 'lib'}}
    pages = [p for p, t in own.items() if re.search(r'(^|/)app/(.*/)?(page|layout)\.(t|j)sx?$', p)
             and re.match(r'\s*(//[^\n]*\n\s*)*[\'"]use client[\'"]', t)]
    r.check(not pages, "no page-level 'use client' (only the interactive part)", ', '.join(pages[:5]))
    logs = [p for p, t in own.items() if re.search(r'\bconsole\.log\(', t)]
    r.check(not logs, 'no console.log in the source', ', '.join(logs[:5]))
    imgs = [p for p, t in own.items() if p.endswith(('.tsx', '.jsx')) and re.search(r'<img\b', t)]
    r.check(not imgs, 'no raw <img> in components (next/image)', ', '.join(imgs[:5]))
    fonts = [p for p, t in own.items() if re.search(r'fonts\.(googleapis|gstatic)\.com', t)]
    r.check(not fonts, 'no Google Fonts link (next/font self-hosts)', ', '.join(fonts[:5]))
    ids = [f'{p} ({m.group(0)[:20]})' for p, t in own.items() for m in [TRACKING_ID.search(t)] if m]
    r.check(not ids, 'no hard-coded tracking ID (from the environment)', ', '.join(ids[:5]))


def check_php(root: Path, files: list[Path], r: Report) -> None:
    php_files = [f for f in files if f.suffix == '.php']
    exe = shutil.which('php')
    if not exe:
        r.add('SKIP', 'php -l on every PHP file', 'php not on PATH')
    else:
        broken = []
        for f in php_files:
            res = subprocess.run([exe, '-l', str(f)], capture_output=True, text=True)
            if res.returncode != 0:
                broken.append(f.relative_to(root).as_posix())
        r.check(not broken, f'php -l on every PHP file ({len(php_files)})', ', '.join(broken[:5]))
    every = '\n'.join(read(f) for f in files if f.suffix in {'.php', '.js'} and 'vendor' not in f.parts)
    missing = [n for n in ['attribution'] + NAMES if n not in every]
    r.check(not missing and bool(FIELD.search(every)), 'attribution: one attribution field and its names',
            'missing ' + ', '.join(missing or ['the "attribution" field']))
    gone = [label for label in SECTIONS + ROWS if label not in every]
    r.check(not gone, 'attribution: the lead email\'s sections and rows', 'missing ' + ', '.join(gone))
    thanks = [f for f in php_files if f.stem in {'thankyou', 'thank-you'}]
    r.check(bool(thanks) and all('noindex' in read(f) for f in thanks), 'thank-you page is noindex',
            'missing, or no noindex')
    r.check((root / 'robots.txt').is_file() or (root / 'robots.php').is_file(), 'robots.txt (or the boilerplate\'s robots.php)',
            'add robots.txt with the Sitemap line')
    r.check('ld+json' in every, 'JSON-LD on the page', 'no ld+json in the PHP or JS files')
    htaccess = read(root / '.htaccess')
    r.check('(^|/)\\.' in htaccess, '.htaccess blocks dot files with a rewrite rule', 'RewriteRule "(^|/)\\." - [F,L]')
    r.check(not (root / '_landing').exists() or 'Require all denied' in read(root / '_landing' / '.htaccess'),
            'the private folder is not served', '_landing/.htaccess with Require all denied')


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('project')
    ap.add_argument('--type', choices=['nextjs', 'php'])
    ap.add_argument('--json', help='write every row to this file')
    a = ap.parse_args()
    root = Path(a.project).resolve()
    if not root.is_dir():
        print(f'ERROR: {root} is not a folder')
        return 2
    kind = a.type or detect_type(root)
    if not kind:
        print('ERROR: not a Next.js app or a PHP landing page: pass --type')
        return 2
    r = Report()
    files = tracked_files(root)
    check_git_and_env(root, files, r)
    (check_nextjs if kind == 'nextjs' else check_php)(root, files, r)
    if a.json:
        Path(a.json).parent.mkdir(parents=True, exist_ok=True)
        Path(a.json).write_text(json.dumps({'project': str(root), 'type': kind, 'rows': r.rows}, indent=2),
                                encoding='utf-8')
    counts = {s: sum(x['status'] == s for x in r.rows) for s in ('PASS', 'FAIL', 'SKIP')}
    print(f"self-check ({kind}): {counts['PASS']} passed, {counts['FAIL']} failed, {counts['SKIP']} skipped")
    return 1 if r.failed() else 0


if __name__ == '__main__':
    sys.exit(main())
