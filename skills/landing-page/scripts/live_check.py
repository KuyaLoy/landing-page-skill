#!/usr/bin/env python3
"""live_check.py: the landing-page skill's checks on a deployed page (staging or live), by HTTP only.

    python3 live_check.py <https://site/> [--thankyou /thankyou/] [--endpoint /api/lead/] [--json <file>]

The page answers 200 over HTTPS, HTTP redirects to it in one hop, the head has a title, description, canonical and
JSON-LD and is indexable, and a reCAPTCHA site key is on it (required: without it no lead can send); the security
headers are set and X-Powered-By is hidden; private paths (.env, .git, the private folder, package and config
files) are not served, and /.env answers 401, 403, 404 or 410 even after a redirect; robots.txt blocks no crawler from the whole site and names this site's sitemap, which lists
the page; the thank-you page is noindex; the form endpoint refuses a GET. It never posts a lead: test leads are
sent by hand (references/qa.md > Live checks). One line per check, a summary line, exit 1 when any check fails.
Standard library only.
"""
from __future__ import annotations

import argparse
import json
import re
import ssl
import sys
import urllib.error
import urllib.request
from urllib.parse import urljoin, urlparse

if hasattr(sys.stdout, 'reconfigure'):  # a Windows pipe is cp1252: print any text the page or project holds
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')
    sys.stderr.reconfigure(encoding='utf-8', errors='replace')

PRIVATE = ['/.env', '/.env.example', '/.git/HEAD', '/.git/config', '/.htaccess', '/_landing/', '/package.json',
           '/package-lock.json', '/composer.json', '/README.md', '/config/config.php', '/next.config.ts']
UA = 'landing-page-live-check/0.1'


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):  # noqa: ANN002, ANN003 - urllib's signature
        return None


def fetch(url: str, timeout: float, follow: bool = True, method: str = 'GET') -> tuple[int, dict, str, str]:
    """(status, lower-cased headers, body text, final URL); status 0 when the request failed."""
    handlers = [] if follow else [NoRedirect()]
    opener = urllib.request.build_opener(*handlers, urllib.request.HTTPSHandler(context=ssl.create_default_context()))
    try:
        req = urllib.request.Request(url, method=method, headers={'User-Agent': UA})
        with opener.open(req, timeout=timeout) as res:
            body = res.read(2_000_000).decode('utf-8', errors='replace')
            return res.status, {k.lower(): v for k, v in res.headers.items()}, body, res.geturl()
    except urllib.error.HTTPError as e:
        body = e.read(200_000).decode('utf-8', errors='replace') if e.fp else ''
        return e.code, {k.lower(): v for k, v in (e.headers or {}).items()}, body, url
    except (urllib.error.URLError, OSError, ValueError) as e:
        return 0, {}, str(e), url


class Report:
    def __init__(self) -> None:
        self.rows: list[dict] = []

    def check(self, ok: bool, name: str, detail: str = '') -> None:
        status = 'PASS' if ok else 'FAIL'
        self.rows.append({'status': status, 'check': name, 'detail': detail})
        print(f'{status} {name}' + (f': {detail}' if detail and not ok else ''))


def blocks_all(robots: str) -> bool:
    """True when the group for every crawler (User-agent: *) has "Disallow: /" (a leftover from staging)."""
    agents: list[str] = []
    in_rules = False
    for raw in robots.splitlines():
        line = raw.split('#', 1)[0].strip()
        if ':' not in line:
            continue
        key, value = (part.strip() for part in line.split(':', 1))
        key = key.lower()
        if key == 'user-agent':
            if in_rules:
                agents, in_rules = [], False
            agents.append(value)
        elif key in ('disallow', 'allow'):
            in_rules = True
            if key == 'disallow' and value == '/' and '*' in agents:
                return True
    return False


def unmangle(path: str) -> str:
    """Git Bash turns an argument like "/api/lead/" into "C:/Program Files/Git/api/lead/": take it back."""
    m = re.match(r'^[A-Za-z]:[\\/].*?[\\/]Git([\\/].*)$', path)
    return m.group(1).replace('\\', '/') if m else path


def meta(html: str, name: str) -> str:
    m = re.search(rf'<meta[^>]+name=["\']{name}["\'][^>]*content=["\']([^"\']*)', html, re.I) or \
        re.search(rf'<meta[^>]+content=["\']([^"\']*)["\'][^>]*name=["\']{name}["\']', html, re.I)
    return m.group(1) if m else ''


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split('\n')[0])
    ap.add_argument('url')
    ap.add_argument('--thankyou', default='/thankyou/')
    ap.add_argument('--endpoint', default='',
                    help='the form endpoint: /api/lead/ (Node), /partials/form.php (static export), /partials/form (PHP)')
    ap.add_argument('--timeout', type=float, default=15)
    ap.add_argument('--allow-http', action='store_true', help='a local test server without HTTPS')
    ap.add_argument('--json', help='write every row to this file')
    a = ap.parse_args()
    url = a.url if '://' in a.url else 'https://' + a.url
    base = url if url.endswith('/') else url + '/'
    a.thankyou, a.endpoint = unmangle(a.thankyou), unmangle(a.endpoint)
    r = Report()

    status, headers, html, final = fetch(base, a.timeout)
    r.check(status == 200, 'page answers 200', f'{status} {html[:120] if status == 0 else ""}'.strip())
    if not a.allow_http:
        r.check(final.startswith('https://'), 'page is served over HTTPS', final)
        http_url = 'http://' + base.split('://', 1)[1]
        s2, h2, _, _ = fetch(http_url, a.timeout, follow=False)
        loc = h2.get('location', '')
        r.check(s2 in (301, 308) and loc.startswith('https://'), 'HTTP redirects to HTTPS in one hop',
                f'{s2} {loc}')
    r.check(bool(re.search(r'<title>\s*[^<\s][^<]*</title>', html, re.I)), 'title', 'missing or empty')
    # Present, never measured: a supplied description is final, whatever its length.
    r.check(bool(meta(html, 'description').strip()), 'meta description', 'missing or empty')
    r.check(bool(re.search(r'<link[^>]+rel=["\']canonical["\']', html, re.I)), 'canonical link', 'missing')
    r.check('application/ld+json' in html, 'JSON-LD', 'no application/ld+json')
    robots_meta = meta(html, 'robots') + ' ' + headers.get('x-robots-tag', '')
    r.check('noindex' not in robots_meta.lower(), 'page is indexable', robots_meta.strip())
    # A v3 site key in the page (a script URL or the form's props). Both endpoints refuse every lead on live without
    # the secret, so a page without the key has a form that cannot send (the secret itself: the live test lead).
    r.check(bool(re.search(r'6L[0-9A-Za-z_-]{38}', html)), 'reCAPTCHA site key on the page',
            'none found: set RECAPTCHA_SITE_KEY where the page is built (and the secret on the host)')

    for name, test in [
        ('strict-transport-security', lambda v: 'max-age=' in v),
        ('x-content-type-options', lambda v: v.lower() == 'nosniff'),
        ('referrer-policy', bool),
        ('permissions-policy', bool),
    ]:
        r.check(test(headers.get(name, '')), f'header {name}', headers.get(name, 'missing'))
    frame = headers.get('x-frame-options', '') or ('frame-ancestors' in headers.get('content-security-policy', ''))
    r.check(bool(frame), 'header x-frame-options (or CSP frame-ancestors)', 'missing')
    r.check('x-powered-by' not in headers, 'no X-Powered-By header', headers.get('x-powered-by', ''))

    for path in PRIVATE:
        s, _, _, _ = fetch(urljoin(base, path.lstrip('/')), a.timeout, follow=False)
        r.check(s in (301, 302, 303, 307, 308, 401, 403, 404, 405, 410), f'not served: {path}', f'HTTP {s}')
    # The .env holds the live secrets (uploaded by hand on cPanel): after any redirect it must be refused outright.
    s, _, _, final = fetch(urljoin(base, '.env'), a.timeout)
    r.check(s in (401, 403, 404, 410), '/.env answers 403 or 404 (after redirects)', f'HTTP {s} at {final}')

    host = urlparse(base).netloc
    s, _, robots, _ = fetch(urljoin(base, 'robots.txt'), a.timeout)
    r.check(not blocks_all(robots), 'robots.txt does not block the site', 'a "Disallow: /" for every crawler')
    sitemap_line = re.search(r'^[ \t]*sitemap:[ \t]*(\S+)', robots, re.I | re.M)
    named = sitemap_line.group(1) if sitemap_line else ''
    r.check(s == 200 and urlparse(named).netloc == host, "robots.txt names this site's sitemap",
            f'HTTP {s}, Sitemap: {named or "missing"}')
    s, _, xml, _ = fetch(urljoin(base, 'sitemap.xml'), a.timeout)
    listed = f'//{host}/' in xml
    r.check(s == 200 and '<urlset' in xml and listed, "sitemap.xml lists this site's page",
            f'HTTP {s}' + ('' if listed else f', no URL on {host} (is the site URL set?)'))

    s, th, thanks, _ = fetch(urljoin(base, a.thankyou.lstrip('/')), a.timeout)
    noindex = 'noindex' in (meta(thanks, 'robots') + th.get('x-robots-tag', '')).lower()
    r.check(s == 200 and noindex, f'thank-you page {a.thankyou} answers and is noindex', f'HTTP {s}')

    if a.endpoint:
        s, _, _, _ = fetch(urljoin(base, a.endpoint.lstrip('/')), a.timeout, follow=False)
        r.check(s in (400, 403, 405), f'form endpoint {a.endpoint} refuses a GET', f'HTTP {s}')

    if a.json:
        with open(a.json, 'w', encoding='utf-8') as fh:
            json.dump({'url': base, 'rows': r.rows}, fh, indent=2)
    failed = sum(x['status'] == 'FAIL' for x in r.rows)
    print(f'live-check: {len(r.rows) - failed} passed, {failed} failed ({base})')
    return 1 if failed else 0


if __name__ == '__main__':
    sys.exit(main())
