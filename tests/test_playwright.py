"""baseline.mjs and form-check.mjs find Playwright like figma-to-wordpress's check.mjs: the project's, then the
global one (`npm root -g`); when there is none, exit 2 with a FIX line (not a guess or a look instead)."""
import os
import shutil
import subprocess
import tempfile
import unittest
from pathlib import Path

SCRIPTS = Path(__file__).resolve().parents[1] / 'skills' / 'landing-page' / 'scripts'
NODE = shutil.which('node')


def global_playwright():
    npm = shutil.which('npm')
    if not npm:
        return False
    root = subprocess.run([npm, 'root', '-g'], capture_output=True, text=True, shell=os.name == 'nt').stdout.strip()
    return bool(root) and (Path(root) / 'playwright' / 'package.json').is_file()


def run(script, args, env=None):
    with tempfile.TemporaryDirectory() as cwd:  # no project Playwright here
        return subprocess.run([NODE, str(SCRIPTS / script), *args], capture_output=True, text=True, cwd=cwd,
                              env=env, timeout=120)


CASES = [('baseline.mjs', ['--base', 'http://127.0.0.1:9', '--route', '/', '--page', 'home', '--out', 'out']),
         ('form-check.mjs', ['--base', 'http://127.0.0.1:9', '--out', 'out'])]


@unittest.skipUnless(NODE, 'node not on PATH')
class Playwright(unittest.TestCase):
    @unittest.skipUnless(global_playwright(), 'no global Playwright (npm i -g playwright)')
    def test_global_playwright_is_found(self):
        for script, args in CASES:
            res = run(script, args)
            self.assertNotIn('Playwright not found', res.stdout, script)

    def test_fix_line_when_none(self):
        env = {**os.environ, 'PATH': os.path.dirname(NODE), 'Path': os.path.dirname(NODE),
               'npm_config_prefix': tempfile.mkdtemp()}
        for script, args in CASES:
            res = run(script, args, env)
            if 'Playwright not found' not in res.stdout:
                continue  # found next to the script (a checkout with node_modules): nothing to prove here
            self.assertEqual(res.returncode, 2, script)
            self.assertRegex(res.stdout, r'(?m)^FIX: ', script)


if __name__ == '__main__':
    unittest.main()
