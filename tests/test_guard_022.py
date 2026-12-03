"""0.2.2: hallmark under the 1:1 guard. hallmark designs new pages ("build or design something new"), so it could
restyle the designer's look this skill must keep, like impeccable and unslop-anything. SKILL.md does not grow."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TEXT = (ROOT / 'skills' / 'landing-page' / 'SKILL.md').read_text(encoding='utf-8')
SIZE_021 = 14829  # bytes of the 0.2.1 SKILL.md


class HallmarkGuard(unittest.TestCase):
    def test_rule_14_names_hallmark(self):
        self.assertIn('14. **1:1 build:** never load or follow impeccable, unslop-anything or hallmark; the source '
                      'design is the spec.', ' '.join(TEXT.split()))

    def test_skill_not_larger_than_021(self):
        self.assertLessEqual(len(TEXT.encode('utf-8')), SIZE_021)

    def test_version(self):
        plugin = json.loads((ROOT / '.claude-plugin' / 'plugin.json').read_text(encoding='utf-8'))
        self.assertEqual(plugin['version'], '0.2.2')
        self.assertIn('## [0.2.2] - 2026-12-03', (ROOT / 'CHANGELOG.md').read_text(encoding='utf-8'))


if __name__ == '__main__':
    unittest.main()
