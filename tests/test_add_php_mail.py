"""add_php_mail.py: copies the boilerplate's handler at a tag, keeps the site's own data file, refuses gaps."""
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / 'skills' / 'landing-page' / 'scripts' / 'add_php_mail.py'
FILES = ['partials/form.php', 'config/config.php', 'config/env.php', 'config/security.php', 'config/forms.php',
         'config/attribution.php', 'config/lead-email.php', 'config/autoreply.php', 'config/rate-limit.php',
         'data/global-content.php']


def git(cwd, *args):
    subprocess.run(['git', '-C', str(cwd), *args], check=True, capture_output=True)


@unittest.skipUnless(shutil.which('git'), 'git not on PATH')
class AddPhpMail(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)
        self.bp = self.tmp / 'boilerplate'
        for rel in FILES + ['lib/PHPMailer/PHPMailer.php', 'index.php']:
            (self.bp / rel).parent.mkdir(parents=True, exist_ok=True)
            (self.bp / rel).write_text(f'<?php // {rel}\n', encoding='utf-8')
        git(self.bp, 'init', '-q')
        git(self.bp, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'add', '-A')
        git(self.bp, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'v')
        git(self.bp, 'tag', 'v9.9.9')
        self.app = self.tmp / 'app'
        self.app.mkdir()
        (self.app / 'package.json').write_text('{"dependencies": {"next": "16.4.6"}}', encoding='utf-8')

    def run_script(self, *extra):
        res = subprocess.run([sys.executable, str(SCRIPT), str(self.bp), str(self.app), *extra],
                             capture_output=True, text=True)
        return res.returncode, res.stdout

    def test_copies_the_handler_at_the_tag(self):
        (self.bp / 'partials' / 'form.php').write_text('<?php // changed after the tag\n', encoding='utf-8')
        code, out = self.run_script('--ref', 'v9.9.9')
        self.assertEqual(code, 0, out)
        self.assertIn('OK copied 11 file(s)', out)
        for rel in FILES + ['lib/PHPMailer/PHPMailer.php']:
            self.assertTrue((self.app / 'php' / rel).is_file(), rel)
        self.assertFalse((self.app / 'php' / 'index.php').exists())
        self.assertEqual((self.app / 'php' / 'partials' / 'form.php').read_text(encoding='utf-8'),
                         '<?php // partials/form.php\n')

    def test_keeps_the_sites_own_files_unless_forced(self):
        self.run_script('--ref', 'v9.9.9')
        site_files = [self.app / 'php' / 'data' / 'global-content.php', self.app / 'php' / 'config' / 'config.php']
        for path in site_files:
            path.write_text('<?php // the site\n', encoding='utf-8')
        code, out = self.run_script('--ref', 'v9.9.9')
        self.assertEqual(code, 0, out)
        self.assertIn('kept the site', out)
        for path in site_files:
            self.assertEqual(path.read_text(encoding='utf-8'), '<?php // the site\n')
        code, out = self.run_script('--ref', 'v9.9.9', '--force')
        self.assertEqual(code, 0, out)
        self.assertNotEqual(site_files[1].read_text(encoding='utf-8'), '<?php // the site\n')

    def test_refuses_a_boilerplate_without_the_handler_and_a_folder_without_an_app(self):
        (self.bp / 'config' / 'forms.php').unlink()
        code, out = self.run_script()
        self.assertEqual(code, 1)
        self.assertIn('config/forms.php', out)
        (self.app / 'package.json').unlink()
        code, _ = self.run_script()
        self.assertEqual(code, 2)

    def test_refuses_a_handler_that_requires_a_file_it_did_not_copy(self):
        (self.bp / 'partials' / 'form.php').write_text("<?php require_once __DIR__ . '/../config/new.php';\n",
                                                       encoding='utf-8')
        git(self.bp, '-c', 'user.name=t', '-c', 'user.email=t@example.com', 'commit', '-qam', 'w')
        git(self.bp, 'tag', 'v9.9.10')
        code, out = self.run_script('--ref', 'v9.9.10')
        self.assertEqual(code, 1, out)
        self.assertIn('FAIL every require of the handler is copied: partials/form.php -> /../config/new.php', out)


if __name__ == '__main__':
    unittest.main()
