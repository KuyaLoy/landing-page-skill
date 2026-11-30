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


def make_handler(leaky):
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
                page = ('<html><head><title>Example service in Example City</title>'
                        '<meta name="description" content="An example landing page description long enough to pass.">'
                        f'<link rel="canonical" href="http://{host}/">'
                        '<script type="application/ld+json">{}</script></head><body><h1>Hi</h1></body></html>')
                headers = {} if leaky else dict(HEADERS)
                if leaky:
                    headers['X-Powered-By'] = 'PHP/8.1'
                return self.send(200, page, headers)
            if self.path == '/robots.txt':
                return self.send(200, f'User-agent: *\nSitemap: http://{host}/sitemap.xml\n', ctype='text/plain')
            if self.path == '/sitemap.xml':
                return self.send(200, f'<urlset><url><loc>http://{host}/</loc></url></urlset>', ctype='application/xml')
            if self.path == '/thankyou/':
                return self.send(200, '<meta name="robots" content="noindex">')
            if self.path == '/api/lead/':
                return self.send(405)
            if self.path == '/.env' and leaky:
                return self.send(200, 'SMTP_HOST=x', ctype='text/plain')
            return self.send(404)

    return Handler


class LiveCheck(unittest.TestCase):
    def serve(self, leaky):
        server = ThreadingHTTPServer(('127.0.0.1', 0), make_handler(leaky))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.shutdown)
        return f'http://127.0.0.1:{server.server_address[1]}/'

    def run_check(self, url):
        res = subprocess.run([sys.executable, str(SCRIPT), url, '--allow-http', '--endpoint', '/api/lead/'],
                             capture_output=True, text=True, timeout=120)
        return res.returncode, res.stdout

    def test_good_page_passes(self):
        code, out = self.run_check(self.serve(leaky=False))
        self.assertEqual(code, 0, out)

    def test_leaky_page_fails(self):
        code, out = self.run_check(self.serve(leaky=True))
        self.assertEqual(code, 1)
        for name in ('not served: /.env', 'header strict-transport-security', 'no X-Powered-By header'):
            self.assertIn(f'FAIL {name}', out)


if __name__ == '__main__':
    unittest.main()
