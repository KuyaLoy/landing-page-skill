"""The Next.js starter, without npm: exact versions, the attribution standard's names and order, the export switch."""
import json
import re
import unittest
from pathlib import Path

STARTER = Path(__file__).resolve().parents[1] / 'skills' / 'landing-page' / 'assets' / 'nextjs-starter'
# The company standard (convert-to-wordpress references/forms-email.md, 0.12.0 or later).
LABELS = ['Lead Source', 'Google Ads Campaign ID', 'Google Click ID', 'Landing Page', 'Referrer', 'Lead Source Date',
          'Form Submitted From', 'First Touch Source', 'First Visit Date', 'First Touch Landing Page',
          'First Touch Referrer']
NAMES = ['lead_source', 'google_ads_campaign_id', 'google_click_id', 'landing_page', 'referrer', 'lead_source_date',
         'form_submitted_from', 'first_touch_source', 'first_visit_date', 'first_touch_landing_page',
         'first_touch_referrer']
TOUCH = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id', 'gclid', 'gbraid', 'wbraid',
         'fbclid', 'msclkid', 'gad_campaignid']


def read(rel):
    return (STARTER / rel).read_text(encoding='utf-8')


class Starter(unittest.TestCase):
    def test_exact_versions_and_a_lock_file(self):
        pkg = json.loads(read('package.json'))
        loose = {k: v for part in ('dependencies', 'devDependencies') for k, v in pkg[part].items()
                 if not re.fullmatch(r'\d+\.\d+\.\d+', v)}
        self.assertEqual(loose, {})
        self.assertTrue((STARTER / 'package-lock.json').is_file())

    def test_the_eleven_fields_in_order(self):
        text = read('src/lib/attribution-fields.ts')
        block = text[text.index('export const STANDARD'):text.index('export const EXTRAS')]
        pairs = re.findall(r"\['([a-z_]+)', '([^']+)'\]", block)
        self.assertEqual([p[0] for p in pairs], NAMES)
        self.assertEqual([p[1] for p in pairs], LABELS)

    def test_the_touch_names(self):
        text = read('src/lib/attribution-fields.ts')
        block = text[text.index('export const TOUCH'):text.index('export const STANDARD')]
        self.assertEqual(re.findall(r"'([a-z_]+)'", block), TOUCH)

    def test_same_storage_keys_as_the_wordpress_kit(self):
        text = read('src/lib/attribution.ts')
        for key in ('kitwp_attr_first', 'kitwp_attr_last', 'kitwp_lead', 'generate_lead'):
            self.assertIn(key, text)

    def test_static_export_leaves_the_api_route_out(self):
        config = read('next.config.ts')
        self.assertIn("pageExtensions: isExport ? ['tsx', 'ts'] : ['tsx', 'ts', 'node.ts']", config)
        self.assertTrue((STARTER / 'src/app/api/lead/route.node.ts').is_file())
        self.assertFalse((STARTER / 'src/app/api/lead/route.ts').exists())

    def test_form_names_match_the_php_boilerplate(self):
        form = read('src/components/LeadForm.tsx')
        for name in ('full_name', 'contact_number', 'email', 'notes', 'honeypot', 'token'):
            self.assertRegex(form, rf"""name(=|: )["']{name}["']""")

    def test_deploy_pins_the_host_key(self):
        workflow = read('.github/workflows/deploy.yml')
        self.assertIn('StrictHostKeyChecking=yes', workflow)
        self.assertIn('SFTP_HOST_KEY is empty', workflow)
        self.assertNotIn('--delete', workflow)


if __name__ == '__main__':
    unittest.main()
