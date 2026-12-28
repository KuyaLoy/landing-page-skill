"""live_check.py against a local server: a good page passes; a leaky page fails the right checks."""
import subprocess
import sys
import threading
import unittest
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / 'skills' / 'landing-page' / 'scripts' / 'live_check.py'
HEADERS = {
    'Strict-Transport-Security': 'max-age=31536000',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=()',
    'X-Frame-Options': 'SAMEORIGIN',
}


def make_handler(leaky, env_redirect=None, title='Example service in Example City',
                 description='An example landing page description long enough to pass.'):
    class Handler(BaseHTTPRequestHandler):
        def log_message(self, *args):
            pass

        def send(self, status, body='', headers=None, ctype='text/html'):
            self.send_response(status)
            self.send_header('Content-Type', ctype)
            for k, v in (headers or {}).items():
                self.send_header(k, v)
            self.end_headers()
            self.wfile.write(body.encode())

        def do_GET(self):
            host = self.headers['Host']
            if self.path == '/':
                # A made-up site key in the v3 shape (6L and 38 more characters); without it the check fails.
                key = '' if leaky else '"siteKey":"6L' + 'x' * 38 + '"'
                page = (f'<html><head><title>{title}</title>'
                        f'<meta name="description" content="{description}">'
                        f'<link rel="canonical" href="http://{host}/">'
                        '<script type="application/ld+json">{}</script></head><body><h1>Hi</h1>'
                        f'<script>{key}</script></body></html>')
                headers = {} if leaky else dict(HEADERS)
                if leaky:
                    headers['X-Powered-By'] = 'PHP/8.1'
                return self.send(200, page, headers)
            if self.path == '/robots.txt':
                block = 'Disallow: /\n' if leaky else 'Disallow: /api/\n'
                return self.send(200, f'User-agent: *\n{block}Sitemap: http://{host}/sitemap.xml\n', ctype='text/plain')
            if self.path == '/sitemap.xml':
                return self.send(200, f'<urlset><url><loc>http://{host}/</loc></url></urlset>', ctype='application/xml')
            if self.path == '/thankyou/':
                return self.send(200, '<meta name="robots" content="noindex">')
            if self.path == '/api/lead/':
                return self.send(405)
            if self.path == '/.env' and leaky:
                return self.send(200, 'SMTP_HOST=x', ctype='text/plain')
            # A trailing-slash redirect (Next.js on Vercel answers /.env with a 308 to /.env/).
            if self.path == '/.env' and env_redirect:
                return self.send(308, headers={'Location': '/.env/'})
            if self.path == '/.env/' and env_redirect == 'leak':
                return self.send(200, 'SMTP_HOST=x', ctype='text/plain')
            return self.send(404)

    return Handler


class LiveCheck(unittest.TestCase):
    def serve(self, leaky, env_redirect=None, **page):
        server = ThreadingHTTPServer(('127.0.0.1', 0), make_handler(leaky, env_redirect, **page))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)
        return f'http://127.0.0.1:{server.server_address[1]}/'

    def run_check(self, url):
        res = subprocess.run([sys.executable, str(SCRIPT), url, '--allow-http', '--endpoint', '/api/lead/'],
                             capture_output=True, text=True, timeout=120)
        return res.returncode, res.stdout

    def test_good_page_passes(self):
        code, out = self.run_check(self.serve(leaky=False))
        self.assertEqual(code, 0, out)

    def test_supplied_title_and_description_are_never_measured(self):
        # Supplied content is final (0.12.4): short passes, only an empty one fails.
        code, out = self.run_check(self.serve(leaky=False, title='Repairs', description='Short.'))
        self.assertEqual(code, 0, out)
        code, out = self.run_check(self.serve(leaky=False, title=' ', description=''))
        self.assertEqual(code, 1)
        self.assertIn('FAIL title', out)
        self.assertIn('FAIL meta description', out)

    def test_leaky_page_fails(self):
        code, out = self.run_check(self.serve(leaky=True))
        self.assertEqual(code, 1)
        for name in ('not served: /.env', 'header strict-transport-security', 'no X-Powered-By header', '/.env answers 403 or 404',
                     'robots.txt does not block the site', 'reCAPTCHA site key on the page'):
            self.assertIn(f'FAIL {name}', out)

    def test_env_is_followed_through_a_redirect(self):
        # A redirect to a 404 (Vercel) passes; a redirect to the file itself fails, though the first answer is a 308.
        code, out = self.run_check(self.serve(leaky=False, env_redirect='404'))
        self.assertEqual(code, 0, out)
        self.assertIn('PASS /.env answers 403 or 404 (after redirects)', out)
        code, out = self.run_check(self.serve(leaky=False, env_redirect='leak'))
        self.assertEqual(code, 1)
        self.assertIn('PASS not served: /.env', out)
        self.assertIn('FAIL /.env answers 403 or 404 (after redirects)', out)

    def test_an_address_without_a_scheme_does_not_crash(self):
        res = subprocess.run([sys.executable, str(SCRIPT), '127.0.0.1:9/', '--timeout', '2'],
                             capture_output=True, text=True, timeout=120)
        self.assertNotIn('Traceback', res.stderr)
        self.assertEqual(res.returncode, 1)
        self.assertIn('FAIL page answers 200', res.stdout)


if __name__ == '__main__':
    unittest.main()
