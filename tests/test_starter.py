"""The Next.js starter, without npm: exact versions, the attribution standard's names and order, the export switch."""
import json
import re
import unittest
from pathlib import Path

STARTER = Path(__file__).resolve().parents[1] / 'skills' / 'landing-page' / 'assets' / 'nextjs-starter'
# The company standard (convert-to-wordpress references/forms-email.md, 0.16.0 or later): the lead record.
LABELS = ['Lead Source', 'Google Ads Campaign ID', 'Google Click ID', 'Landing Page', 'Referrer', 'Lead Source Date',
          'Form Submitted From', 'First Touch Source', 'First Visit Date', 'First Touch Landing Page',
          'First Touch Referrer']
NAMES = ['lead_source', 'google_ads_campaign_id', 'google_click_id', 'landing_page', 'referrer', 'lead_source_date',
         'form_submitted_from', 'first_touch_source', 'first_visit_date', 'first_touch_landing_page',
         'first_touch_referrer']
TOUCH = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'utm_id', 'gclid', 'gbraid', 'wbraid',
         'msclkid', 'fbclid', 'ttclid', 'li_fat_id', 'gad_campaignid']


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
        block = text[text.index('export const STANDARD'):text.index('export const COLUMNS')]
        pairs = re.findall(r"\['([a-z_]+)', '([^']+)'\]", block)
        self.assertEqual([p[0] for p in pairs], NAMES)
        self.assertEqual([p[1] for p in pairs], LABELS)

    def test_the_touch_names(self):
        text = read('src/lib/attribution-fields.ts')
        block = text[text.index('export const TOUCH'):text.index('export const STANDARD')]
        self.assertEqual(re.findall(r"'([a-z_]+)'", block), TOUCH)

    def test_same_storage_keys_as_the_wordpress_kit(self):
        text = read('src/lib/attribution.ts')
        # One record (kitwp_attr) as the kit's 0.16.0 script; the two older keys are carried over once.
        for key in ("'kitwp_attr'", "'kitwp_lead'", '`kitwp_attr_${k}`', "['first', 'last']", 'generate_lead'):
            self.assertIn(key, text)

    def test_static_export_leaves_the_api_route_out(self):
        config = read('next.config.ts')
        self.assertIn("pageExtensions: isExport ? ['tsx', 'ts'] : ['tsx', 'ts', 'node.ts']", config)
        self.assertTrue((STARTER / 'src/app/api/lead/route.node.ts').is_file())
        self.assertFalse((STARTER / 'src/app/api/lead/route.ts').exists())

    def test_export_posts_to_the_boilerplate_handler(self):
        self.assertIn("'/partials/form.php'", read('src/lib/lead-endpoint.ts'))
        htaccess = read('php/.htaccess')
        self.assertIn('RewriteRule "^(config|lib|data|storage|vendor)(/|$)" - [F,L,NC]', htaccess)
        self.assertIn('RewriteRule "^partials/(?!form\\.php$)" - [F,L,NC]', htaccess)
        self.assertIn('RewriteCond %{REQUEST_METHOD} !=POST', htaccess)
        self.assertIn("existsSync('out/partials/form.php')", read('scripts/build.mjs'))

    def test_env_names_match_the_php_boilerplate(self):
        names = re.findall(r'(?m)^([A-Z0-9_]+)=', read('.env.example'))
        for name in ('SMTP_HOST', 'SMTP_PORT', 'SMTP_USER', 'SMTP_PASS', 'SMTP_ENCRYPTION', 'SMTP_FROM_NAME',
                     'FORM_ADMIN_EMAIL', 'FORM_CC_EMAIL', 'FORM_BCC_EMAIL', 'RECAPTCHA_SITE_KEY', 'RECAPTCHA_SECRET_KEY',
                     'GTM_ID', 'GA4_ID', 'META_PIXEL_ID', 'FORM_RATE_LIMIT', 'FORM_RATE_ATTEMPTS', 'FORM_RATE_WINDOW',
                     'SITE_TIMEZONE', 'MAIL_DRY_RUN'):
            self.assertIn(name, names)
        self.assertEqual([n for n in names if n.startswith('NEXT_PUBLIC_')], ['NEXT_PUBLIC_SITE_URL'])
        source = '\n'.join(p.read_text(encoding='utf-8') for p in (STARTER / 'src').rglob('*.ts*'))
        self.assertEqual(sorted(set(re.findall(r'NEXT_PUBLIC_[A-Z0-9_]+', source))), ['NEXT_PUBLIC_SITE_URL'])

    def test_direct_tags_only_get_the_conversion(self):
        # A GA4 or Meta tag GTM loads must not get a second Lead: only the snippets this page loads set the flag.
        analytics = read('src/components/Analytics.tsx')
        self.assertIn("window.kitwpDirect.gtag='${ga4Id}'", analytics)
        # One standard dataLayer (Consent Mode); with GTM on the page the direct gtag call is skipped (no 2nd trigger).
        self.assertIn('function gtag(){dataLayer.push(arguments);}', analytics)
        self.assertNotIn('l=kitwpGtag', analytics)
        self.assertIn('window.kitwpDirect.gtm=true', analytics)
        self.assertIn("window.kitwpDirect.fbq='${pixelId}'", analytics)
        attribution = read('src/lib/attribution.ts')
        self.assertIn("direct.gtag && typeof window.gtag === 'function'", attribution)
        # gtag.js creates window.google_tag_manager too: only a "GTM-" container key (or GTM's own flag) means GTM.
        self.assertIn("key.startsWith('GTM-')", attribution)
        self.assertIn('!!direct.gtm ||', attribution)
        self.assertIn('send_to: direct.gtag', attribution)
        self.assertIn("window.fbq('trackSingle', direct.fbq, 'Lead')", attribution)

    def test_form_names_match_the_php_boilerplate(self):
        form = read('src/components/LeadForm.tsx')
        for name in ('full_name', 'contact_number', 'email', 'notes', 'honeypot', 'token'):
            self.assertRegex(form, rf"""name(=|: )["']{name}["']""")

    def test_deploy_verifies_the_server(self):
        # FTPS checks the certificate; SFTP refuses to run without the pinned host key.
        workflow = read('.github/workflows/deploy.yml')
        self.assertIn('set ssl:verify-certificate true', workflow)
        self.assertIn('StrictHostKeyChecking=yes', workflow)
        self.assertIn('DEPLOY_HOST_KEY is required for sftp', workflow)
        self.assertNotIn('--delete', workflow)
        self.assertIn('ref: ${{ inputs.ref || github.ref }}', workflow)
        self.assertIn('apt-get update', workflow)


if __name__ == '__main__':
    unittest.main()
