"""self_check.py on the starter (all pass) and on small broken projects (each break is caught)."""
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / 'skills' / 'landing-page' / 'scripts' / 'self_check.py'
STARTER = ROOT / 'skills' / 'landing-page' / 'assets' / 'nextjs-starter'


def run(project, *extra):
    res = subprocess.run([sys.executable, str(SCRIPT), str(project), *extra], capture_output=True, text=True)
    return res.returncode, res.stdout


class SelfCheck(unittest.TestCase):
    def test_the_starter_passes(self):
        code, out = run(STARTER)
        self.assertEqual(code, 0, out)
        self.assertNotIn('FAIL', out)

    def copy_starter_source(self, tmp):
        dest = Path(tmp) / 'site'
        shutil.copytree(STARTER, dest, ignore=shutil.ignore_patterns('node_modules', '.next', 'out', '.mail-dry-run'))
        return dest

    def test_breaks_are_caught(self):
        with tempfile.TemporaryDirectory() as tmp:
            site = self.copy_starter_source(tmp)
            (site / '.env.example').write_text('SMTP_HOST=mail.example.com\nSMTP_PASS=\n', encoding='utf-8')
            (site / 'notes.txt').write_text('SMTP_PASS=hunter2-not-real\n', encoding='utf-8')
            (site / '.env.local').write_text('SMTP_HOST=x\n', encoding='utf-8')
            page = site / 'src' / 'app' / 'thankyou' / 'page.tsx'
            page.write_text(page.read_text(encoding='utf-8').replace('index: false', 'index: true'), encoding='utf-8')
            code, out = run(site, '--type', 'nextjs')
            self.assertEqual(code, 1, out)
            for name in ('.env.example has names only', 'no secret in tracked files', 'no .env file in git',
                         'thank-you page is noindex'):
                self.assertIn(f'FAIL {name}', out)

    def test_reader_patterns_are_caught(self):  # 0.8.0 (F11): what readers used to check by hand
        with tempfile.TemporaryDirectory() as tmp:
            site = self.copy_starter_source(tmp)
            page = site / 'src' / 'app' / 'page.tsx'
            page.write_text("'use client';\n" + page.read_text(encoding='utf-8'), encoding='utf-8')
            (site / 'src' / 'components' / 'Extra.tsx').write_text(
                'export function Extra() {\n  console.log("x");\n  return <img src="/a.png" alt="" />;\n}\n'
                'const gtm = "GTM-ABC1234";\n', encoding='utf-8')
            layout = site / 'src' / 'app' / 'layout.tsx'
            layout.write_text(layout.read_text(encoding='utf-8') +
                              '\n// <link href="https://fonts.googleapis.com/css2?family=Inter" rel="stylesheet" />\n',
                              encoding='utf-8')
            config = site / 'next.config.ts'
            config.write_text(config.read_text(encoding='utf-8').replace('Permissions-Policy', 'X-Removed'),
                              encoding='utf-8')
            code, out = run(site, '--type', 'nextjs')
        self.assertEqual(code, 1, out)
        for name in ("no page-level 'use client'", 'no console.log in the source', 'no raw <img> in components',
                     'no Google Fonts link', 'no hard-coded tracking ID'):
            self.assertRegex(out, f'(?m)^FAIL {re.escape(name)}', name)
        self.assertRegex(out, r'(?m)^FAIL security headers in next.config: missing Permissions-Policy')

    def test_double_quoted_labels_count(self):
        with tempfile.TemporaryDirectory() as tmp:
            site = self.copy_starter_source(tmp)
            email = site / 'src' / 'lib' / 'lead-email.ts'
            text = email.read_text(encoding='utf-8')
            email.write_text(text.replace("['Source',", '["Source",').replace("['Sent from',", '["Sent from",'),
                             encoding='utf-8')
            code, out = run(site, '--type', 'nextjs')
            self.assertIn("PASS attribution: the lead email's sections and rows in order", out)

    def test_public_secret_name_is_caught(self):
        with tempfile.TemporaryDirectory() as tmp:
            site = self.copy_starter_source(tmp)
            (site / 'src' / 'lib' / 'leak.ts').write_text('export const k = process.env.NEXT_PUBLIC_SMTP_PASS;\n',
                                                          encoding='utf-8')
            code, out = run(site, '--type', 'nextjs')
            self.assertEqual(code, 1)
            self.assertIn('FAIL no server secret in a NEXT_PUBLIC_ name', out)

    @unittest.skipUnless(shutil.which('php'), 'php not on PATH')
    def test_php_project(self):
        with tempfile.TemporaryDirectory() as tmp:
            site = Path(tmp)
            (site / '.gitignore').write_text('.env\n_landing/\n', encoding='utf-8')
            (site / 'index.php').write_text('<?php echo "ok";\n', encoding='utf-8')
            (site / 'thankyou.php').write_text('<meta name="robots" content="noindex">\n', encoding='utf-8')
            # As the boilerplate ships: robots from robots.php, placeholder env lines in its README.
            (site / 'robots.php').write_text('<?php echo "Sitemap: https://www.example.com/sitemap.xml";\n',
                                             encoding='utf-8')
            (site / 'README.md').write_text('RECAPTCHA_SECRET_KEY=your-secret-key\nSMTP_PASS=your-app-password\n',
                                            encoding='utf-8')
            (site / '.htaccess').write_text('RewriteRule "(^|/)\\." - [F,L]\n', encoding='utf-8')
            names = ' '.join(['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id',
                              'gclid', 'gbraid', 'wbraid', 'msclkid', 'fbclid', 'ttclid', 'li_fat_id',
                              'gad_campaignid', 'landing_page', 'referrer', 'last_seen', 'first_landing_page',
                              'first_referrer', 'first_seen', 'visits', 'engaged_seconds', 'pages_viewed',
                              'page_path', 'device', 'sent_page'])
            labels = ', '.join(['Where this lead came from', 'Source', 'Campaign', 'Keyword', 'Ad', 'Landing page',
                                'Referral URL', 'First visit', 'What they did', 'Path', 'Device', 'Clicked',
                                'Sent from', 'Previous enquiry'])
            (site / 'attribution.js').write_text(f"// {names}\ninput.name = 'attribution';\n", encoding='utf-8')
            (site / 'labels.php').write_text(f'<?php // {labels} ld+json\n', encoding='utf-8')
            code, out = run(site, '--type', 'php')
            self.assertEqual(code, 0, out)
            (site / 'broken.php').write_text('<?php echo "unclosed;\n', encoding='utf-8')
            code, out = run(site, '--type', 'php')
            self.assertEqual(code, 1)
            self.assertIn('FAIL php -l on every PHP file', out)


if __name__ == '__main__':
    unittest.main()
