"""The deploy defaults (0.2.0): Next.js goes to Vercel with no GitHub workflow; without Vercel and for type PHP,
GitHub to cPanel over FTPS (plain FTP refused); a .env is never in the upload, it is put on the server by hand."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'skills' / 'landing-page'
STARTER = SKILL / 'assets' / 'nextjs-starter'


def read(path):
    return path.read_text(encoding='utf-8')


DEPLOY = read(SKILL / 'references' / 'deploy.md')
WORKFLOW = read(STARTER / '.github' / 'workflows' / 'deploy.yml')


class NextjsDefaultIsVercel(unittest.TestCase):
    def test_vercel_is_the_first_mode_and_the_nextjs_default(self):
        rows = [line for line in DEPLOY.splitlines() if line.startswith('| **') or line.startswith('| Node')]
        self.assertTrue(rows[0].startswith('| **Vercel** (Next.js default)'), rows[0])
        self.assertIn("Vercel's project settings", rows[0])
        self.assertIn('Next.js goes to **Vercel** (env values in its\nsettings, no workflow)', read(SKILL / 'SKILL.md'))
        self.assertIn('Next.js: Vercel, or no Vercel', read(SKILL / 'references' / 'start.md'))
        self.assertIn('[Vercel; no Vercel:', read(SKILL / 'references' / 'start.md'))

    def test_vercel_has_no_github_workflow(self):
        self.assertIn('Vercel has no GitHub deploy workflow', DEPLOY)
        self.assertIn("Delete the starter's\n   `.github/workflows/deploy.yml`", DEPLOY)
        self.assertIn('(cPanel modes only: not on Vercel)', read(SKILL / 'references' / 'nextjs.md'))
        # The starter's workflow never runs by itself: a copy left in a Vercel repo deploys nothing.
        triggers = WORKFLOW[WORKFLOW.index('\non:'):WORKFLOW.index('\npermissions:')]
        self.assertIn('workflow_dispatch', triggers)
        self.assertNotRegex(triggers, r'\b(push|pull_request|schedule):')
        self.assertIn('on Vercel this file is not used', WORKFLOW)

    def test_env_values_live_in_vercel_production(self):
        section = DEPLOY[DEPLOY.index('## Vercel (Next.js)'):DEPLOY.index('## cPanel over FTPS')]
        self.assertIn('Settings > Environment Variables, **Production** only', section)
        for name in ('NEXT_PUBLIC_SITE_URL', 'RECAPTCHA_SITE_KEY', 'RECAPTCHA_SECRET_KEY', 'SMTP_HOST', 'SMTP_PASS',
                     'FORM_ADMIN_EMAIL', 'SITE_TIMEZONE'):
            self.assertIn(f'`{name}`', section)
        self.assertIn('Never `MAIL_DRY_RUN`', section)
        self.assertIn('Domain and DNS', section)
        self.assertIn('Instant Rollback', section)

    def test_the_lead_route_runs_on_node(self):
        route = read(STARTER / 'src' / 'app' / 'api' / 'lead' / 'route.node.ts')
        self.assertRegex(route, r"(?m)^export const runtime = 'nodejs';$")
        self.assertIn("runtime = 'nodejs'", DEPLOY)


class CpanelDefaultIsFtps(unittest.TestCase):
    def test_starter_workflow_defaults(self):
        self.assertIn("DEPLOY_PROTOCOL: ${{ vars.DEPLOY_PROTOCOL || 'ftps' }}", WORKFLOW)
        self.assertIn("DEPLOY_MODE: ${{ vars.DEPLOY_MODE || 'export' }}", WORKFLOW)
        for line in ('set ftp:ssl-force true', 'set ftp:ssl-protect-data true', 'set ssl:verify-certificate true'):
            self.assertIn(line, WORKFLOW)

    def test_plain_ftp_is_refused(self):
        block = WORKFLOW[WORKFLOW.index('case "$DEPLOY_PROTOCOL" in'):]
        block = block[:block.index('esac')]
        self.assertEqual(re.findall(r'(?m)^\s+(\w+|\*)\)', block), ['ftps', 'sftp', '*'])
        self.assertIn('plain FTP sends the password in clear', block)
        self.assertIn('**Plain FTP is refused**', DEPLOY)
        self.assertIn('stop and ask the lead', DEPLOY)

    def test_the_boilerplate_names(self):
        # One set of names with the PHP landing boilerplate's workflow; the 0.1.0 SFTP_* names are gone.
        for name in ('DEPLOY_HOST', 'DEPLOY_USER', 'DEPLOY_PASSWORD', 'DEPLOY_PATH', 'DEPLOY_PORT', 'DEPLOY_SSH_KEY',
                     'DEPLOY_HOST_KEY'):
            self.assertIn(name, WORKFLOW)
            self.assertIn(name, DEPLOY)
        for path in [*SKILL.rglob('*.md'), *SKILL.rglob('*.yml'), ROOT / 'README.md']:
            self.assertNotRegex(read(path), r'\bSFTP_(HOST|KEY|USER|PORT|HOST_KEY)\b|\bREMOTE_PATH\b', str(path))


class EnvNeverUploaded(unittest.TestCase):
    def test_the_workflow_never_uploads_or_deletes(self):
        mirrors = re.findall(r'mirror --reverse[^"]*', WORKFLOW)
        self.assertEqual(len(mirrors), 2)
        upload = mirrors[0]
        self.assertIn("--exclude-glob .env --exclude-glob '.env.*'", upload)
        self.assertNotIn('--delete', WORKFLOW)

    def test_the_package_gate_refuses_a_env(self):
        build = read(STARTER / 'scripts' / 'build.mjs')
        self.assertIn(r'/^\.env(\..*)?$/.test(name)', build)

    def test_the_env_is_uploaded_by_hand_and_checked_on_live(self):
        self.assertIn('**The `.env`, uploaded by hand once**', DEPLOY)
        self.assertIn('Neither ever uploads or removes a `.env`', DEPLOY)
        self.assertIn('`/.env` answers 403 or 404', DEPLOY)
        live = read(SKILL / 'scripts' / 'live_check.py')
        self.assertIn("'/.env answers 403 or 404 (after redirects)'", live)


if __name__ == '__main__':
    unittest.main()
