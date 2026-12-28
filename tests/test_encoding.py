"""Every Python script runs on a Windows pipe (stdout cp1252) with non-ASCII output and no UnicodeEncodeError.
A script with a command line (an `if __name__ == '__main__':` block) must have a case here."""
import http.server
import os
import subprocess
import sys
import tempfile
import threading
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[1] / 'skills' / 'landing-page' / 'scripts'
ENV = {**os.environ, 'PYTHONIOENCODING': 'cp1252', 'PYTHONUTF8': '0'}
MARK = 'Caf\u00e9 \u2713 \u2192'


def run(script, *args):
    return subprocess.run([sys.executable, str(SCRIPTS / script), *args], capture_output=True, env=ENV, timeout=120)


class Cp1252Pipe(unittest.TestCase):
    def ok(self, res):
        err = res.stderr.decode('utf-8', 'replace')
        self.assertNotIn('UnicodeEncodeError', err)
        self.assertNotIn('Traceback', err)
        self.assertIn('\u2713'.encode('utf-8'), res.stdout)

    def test_self_check(self):
        with tempfile.TemporaryDirectory() as tmp:
            self.ok(run('self_check.py', os.path.join(tmp, MARK)))

    def test_add_php_mail(self):
        with tempfile.TemporaryDirectory() as tmp:
            os.makedirs(os.path.join(tmp, 'boilerplate'))
            self.ok(run('add_php_mail.py', os.path.join(tmp, 'boilerplate'), os.path.join(tmp, MARK)))

    def test_live_check(self):
        page = f'<html><head><meta name="robots" content="noindex {MARK}"></head><body></body></html>'.encode('utf-8')

        class Page(http.server.BaseHTTPRequestHandler):
            def do_GET(self):  # noqa: N802 - http.server's name
                self.send_response(200)
                self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.end_headers()
                self.wfile.write(page)

            def log_message(self, *args):
                pass

        server = http.server.HTTPServer(('127.0.0.1', 0), Page)
        threading.Thread(target=server.serve_forever, daemon=True).start()
        try:
            self.ok(run('live_check.py', f'http://127.0.0.1:{server.server_address[1]}/', '--allow-http',
                        '--timeout', '5'))
        finally:
            server.shutdown()

    def test_every_script_with_a_command_line_is_covered(self):
        covered = {'self_check.py', 'add_php_mail.py', 'live_check.py'}
        mains = {p.name for p in SCRIPTS.glob('*.py') if "if __name__ == '__main__':" in p.read_text(encoding='utf-8')}
        self.assertEqual(mains - covered, set())

    def test_every_script_sets_utf8_stdout(self):
        for p in SCRIPTS.glob('*.py'):
            self.assertIn("sys.stdout.reconfigure(encoding='utf-8'", p.read_text(encoding='utf-8'), p.name)


if __name__ == '__main__':
    unittest.main()
