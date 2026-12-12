"""0.4.0: the company attribution standard as convert-to-wordpress 0.16.0 has it. The form posts one "attribution"
field (JSON); the lead email opens with the intent line, then "Where this lead came from" and "What they did"; the
lead record keeps the eleven names; the auto-reply gets its value blocks; generate_lead carries lead_channel and
intent_score; self_check.py and form-check.mjs check the new contract; the PHP boilerplate is pinned at v2.3.0.
The behaviour itself is proved by the starter's `npm run test:lead` (needs npm, so CI runs it)."""
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'skills' / 'landing-page'
STARTER = SKILL / 'assets' / 'nextjs-starter'
SELF_CHECK = SKILL / 'scripts' / 'self_check.py'
from caps import SKILL_CAP as SIZE_030  # one byte cap since 0.7.0; was 14820 (bytes of the 0.3.0 SKILL.md)
CHANNELS = ['Paid Search', 'Paid Social', 'Email', 'AI Assistant', 'Organic Search', 'Organic Social',
            'Other campaign', 'Referral', 'Direct']
JOURNEY = ['visits', 'engaged_seconds', 'pages_viewed', 'page_path', 'device', 'sent_page', 'previous_enquiries',
           'clicks']


def read(rel, base=STARTER):
    return (base / rel).read_text(encoding='utf-8')


class FieldContract(unittest.TestCase):
    def test_one_attribution_field(self):
        browser = read('src/lib/attribution.ts')
        self.assertIn("input.name = 'attribution';", browser)
        self.assertIn('input.value = JSON.stringify(attributionFields());', browser)
        route = read('src/app/api/lead/route.node.ts')
        self.assertIn('cleanAttribution(parseAttribution(posted.attribution', route)
        fields = read('src/lib/attribution-fields.ts')
        for name in JOURNEY + ['first_landing_page', 'first_referrer', 'first_seen', 'last_seen']:
            self.assertIn(name, fields)

    def test_channel_rules_in_order_and_intent(self):
        fields = read('src/lib/attribution-fields.ts')
        rules = re.findall(r"^\s+\['([A-Za-z ]+)', ", fields[fields.index('const rules'):], re.M)[:9]
        self.assertEqual(rules, CHANNELS)
        for weight in ('engaged_over_5_min', 'visit_3_plus', 'message_timing_budget'):
            self.assertIn(f"w('{weight}')", fields)

    def test_settings_live_once_in_site_ts(self):
        site = read('src/content/site.ts')
        self.assertIn("labels: [[40, 'HOT LEAD'], [20, 'WARM LEAD'], [0, 'NEW LEAD']]", site)
        self.assertIn("words: ['this week', 'ASAP', '$', 'quote', 'price']", site)
        for weight in ('engaged_2_5_min: 10', 'engaged_over_5_min: 20', 'pages_3_5: 5', 'pages_6_plus: 10',
                       'visit_2: 10', 'visit_3_plus: 15', 'message_over_100: 10', 'message_timing_budget: 10'):
            self.assertIn(weight, site)
        for platform in ("li_fat_id: 'LinkedIn Ads'", "ttclid: 'TikTok Ads'", "fbclid: 'Meta'"):
            self.assertIn(platform, site)
        self.assertIn("import { attribution as c, site } from '@/content/site';", read('src/lib/attribution.ts'))
        self.assertIn("import { attribution as config } from '@/content/site';", read('src/lib/attribution-fields.ts'))

    def test_form_posts_its_name_for_the_php_handler(self):
        form = read('src/components/LeadForm.tsx')
        self.assertIn('<input type="hidden" name="form_name" value={formName} />', form)
        self.assertIn('formName={leadForm.name}', read('src/app/page.tsx'))

    def test_generate_lead_carries_channel_and_intent(self):
        browser = read('src/lib/attribution.ts')
        self.assertIn('lead_channel: lead.channel,', browser)
        self.assertIn('intent_score: lead.score,', browser)


class LeadEmail(unittest.TestCase):
    def test_format(self):
        email = read('src/lib/lead-email.ts')
        self.assertIn("const SECTIONS = ['Where this lead came from', 'What they did'] as const;", email)
        self.assertLess(email.index('${esc(intent)}</p>'), email.index('<h1'))  # the intent line comes first
        self.assertNotIn('Received', email)
        self.assertNotIn('Lead Attribution', email)
        self.assertIn("['Landing page', landing, own ? link(landing, landing) : undefined]", email)  # own host only

    def test_record_keeps_the_eleven_names_then_the_columns(self):
        server = read('src/lib/attribution-server.ts')
        self.assertIn('for (const [name] of STANDARD) record[name] = csvSafe(', server)
        self.assertIn('for (const [name] of COLUMNS) record[name] = csvSafe(', server)
        self.assertIn("'— Lead record —'", read('src/lib/lead-email.ts'))

    def test_auto_reply_blocks(self):
        email = read('src/lib/lead-email.ts')
        self.assertIn("linkBlock('Our services', r.services, 4)", email)
        self.assertIn("linkBlock('Next steps', r.nextSteps, 2)", email)
        self.assertIn('.slice(0, 40)', email)
        site = read('src/content/site.ts')
        for key in ("rating: ''", "reviewsLink: ''", 'services: [] as', 'nextSteps: [] as'):
            self.assertIn(key, site)
        subject = re.search(r"subject: '([^']*)', // never the visitor's name", site)
        self.assertIsNotNone(subject)
        self.assertNotIn('{name}', subject.group(1))

    def test_lead_test_covers_the_brief(self):
        test = read('scripts/lead-test.mjs')
        for needle in ("'A the intent line comes first'", "'B \"Where this lead came from\" rows in order'",
                       "'A no Page or Received row (Sent from says both)'", "'a forged plain field is ignored'",
                       "'an off-site landing page is not linked'", "'A empty value blocks leave no line in the auto-reply'",
                       "'K up to 4 services, a non-web link dropped'", "'A no visitor name in the auto-reply subject'"):
            self.assertIn(needle, test)
        for label in ('Paid Search (Google Ads)', 'Paid Social (Meta)', "'Email'", 'AI Assistant (ChatGPT)',
                      "'Organic Search'", "'Organic Social'", 'Other campaign (partner)', "'Referral'", "'Direct'"):
            self.assertIn(label, test)


class Scripts(unittest.TestCase):
    def run_check(self, project):
        res = subprocess.run([sys.executable, str(SELF_CHECK), str(project), '--type', 'nextjs'],
                             capture_output=True, text=True)
        return res.returncode, res.stdout

    def test_self_check_passes_the_starter_and_catches_the_old_contract(self):
        code, out = self.run_check(STARTER)
        self.assertEqual(code, 0, out)
        self.assertIn('PASS attribution: one attribution field and its names', out)
        self.assertIn("PASS attribution: the lead email's sections and rows in order", out)
        with tempfile.TemporaryDirectory() as tmp:
            site = Path(tmp) / 'site'
            shutil.copytree(STARTER, site, ignore=shutil.ignore_patterns('node_modules', '.next', 'out'))
            # The rows out of order (Source after Clicked) and the field under another name.
            email = site / 'src' / 'lib' / 'lead-email.ts'
            email.write_text(email.read_text(encoding='utf-8').replace("['Source', ch.label]", "['@', ch.label]")
                             .replace("['Clicked', a.clicks", "['Source', a.clicks").replace("['@',", "['Clicked',"),
                             encoding='utf-8')
            browser = site / 'src' / 'lib' / 'attribution.ts'
            browser.write_text(browser.read_text(encoding='utf-8').replace("'attribution'", "'attribution_json'")
                               .replace('"attribution"', '"attribution_json"'), encoding='utf-8')
            code, out = self.run_check(site)
        self.assertEqual(code, 1, out)
        self.assertIn('FAIL attribution: one attribution field and its names', out)
        self.assertIn("FAIL attribution: the lead email's sections and rows in order", out)

    def test_form_check_reads_the_one_field(self):
        form = read('scripts/form-check.mjs', SKILL)
        self.assertIn('input[type="hidden"][name="attribution"]', form)
        self.assertIn("events[0].lead_channel === 'Paid Search'", form)
        self.assertIn("ttclid: 'TT', li_fat_id: 'LI'", form)

    def test_boilerplate_pinned_at_v2_3_0(self):
        texts = {p: p.read_text(encoding='utf-8') for p in [SKILL / 'SKILL.md', *(SKILL / 'references').glob('*.md'),
                                                            SKILL / 'scripts' / 'add_php_mail.py',
                                                            STARTER / 'README.md', ROOT / 'README.md']}
        for path, text in texts.items():
            self.assertNotIn('v2.1.0', text, path.name)
        self.assertIn('[--ref v2.3.0]', texts[SKILL / 'scripts' / 'add_php_mail.py'])
        php = read('references/php.md', SKILL)
        self.assertIn('**Its handler sends both emails from v2.3.0:**', php)
        self.assertNotIn('sends the lead email only', php)


class Docs(unittest.TestCase):
    def test_no_eleven_row_email_left(self):
        for path in [SKILL / 'SKILL.md', SKILL / 'references' / 'qa.md', SKILL / 'references' / 'start.md']:
            text = path.read_text(encoding='utf-8')
            self.assertNotIn('eleven rows', text, path.name)
            self.assertNotIn('eleven attribution rows', text, path.name)
            self.assertNotIn('recorded gap', text, path.name)
        skill = (SKILL / 'SKILL.md').read_text(encoding='utf-8')
        self.assertIn('one `attribution` field (JSON)', skill)
        self.assertIn('the intent line and both attribution sections', skill)
        self.assertLessEqual(len(skill.encode('utf-8')), SIZE_030)

    def test_upgrade_path(self):
        nextjs = read('references/nextjs.md', SKILL)
        section = nextjs[nextjs.index('## Upgrading a landing site on the 11-field block'):]
        for name in ('attribution.ts', 'attribution-fields.ts', 'attribution-server.ts', 'lead-email.ts',
                     'route.node.ts', 'Attribution.tsx', 'lead-test.mjs', '`attribution` block', '`nextSteps`',
                     'one test lead'):
            self.assertIn(name, section)

    def test_version_and_changelog(self):
        plugin = json.loads((ROOT / '.claude-plugin' / 'plugin.json').read_text(encoding='utf-8'))
        self.assertIn('## [0.4.0] - 2026-12-11', (ROOT / 'CHANGELOG.md').read_text(encoding='utf-8'))


if __name__ == '__main__':
    unittest.main()
