"""0.5.0: global values in the Next.js starter (site.ts `values`, src/lib/tokens.ts), the same token names as
convert-to-wordpress 0.17.0."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
STARTER = ROOT / 'skills' / 'landing-page' / 'assets' / 'nextjs-starter'


class GlobalValuesTest(unittest.TestCase):
    def test_one_place_for_names(self):
        tokens = (STARTER / 'src' / 'lib' / 'tokens.ts').read_text(encoding='utf-8')
        for words in ('export function tokenMap()', 'export function applyTokens(', 'phone: site.phone',
                      'email: site.email', 'year: year()', ': token))'):
            self.assertIn(words, tokens)
        self.assertIn('export const values: Record<string, string>', (STARTER / 'src' / 'content' / 'site.ts')
                      .read_text(encoding='utf-8'))
        pkg = json.loads((STARTER / 'package.json').read_text(encoding='utf-8'))
        self.assertIn('test:tokens', pkg['scripts'])


if __name__ == '__main__':
    unittest.main()
