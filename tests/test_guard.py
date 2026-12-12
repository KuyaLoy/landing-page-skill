"""0.2.1: the 1:1 guard. impeccable and unslop-anything trigger on "landing page", "audit" and "polish", so they could
restyle the designer's look this skill must keep. Rule 14 keeps them off it; security-and-hardening stays welcome for
forms and uploads, vercel-react-best-practices for the Next.js type. SKILL.md does not grow."""
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'skills' / 'landing-page' / 'SKILL.md'
TEXT = SKILL.read_text(encoding='utf-8')
from caps import SKILL_CAP as SIZE_020  # one byte cap since 0.7.0; was 14840 (bytes of the 0.2.0 SKILL.md)


def section(text, heading):
    m = re.search(rf'(?ms)^## {re.escape(heading)}\n(.*?)(?=^## |\Z)', text)
    return m.group(1) if m else ''


class Guard(unittest.TestCase):
    def test_rule_14_is_the_guard(self):
        rules = section(TEXT, 'Rules (always)')
        m = re.search(r'(?ms)^14\. (.*?)(?=^\d+\. |\n\n|\Z)', rules)
        self.assertIsNotNone(m, 'no rule 14')
        self.assertEqual(' '.join(m.group(1).split()),
                         '**1:1 build:** never load or follow impeccable, unslop-anything or hallmark; the source design is the '
                         'spec. security-and-hardening is welcome for forms and uploads; vercel-react-best-practices '
                         'where the type is Next.js.')

    def test_rules_numbered_1_to_14(self):
        nums = re.findall(r'(?m)^(\d+)\. \*\*', section(TEXT, 'Rules (always)'))
        self.assertEqual(nums, [str(n) for n in range(1, 15)])

    def test_blocker_rule_kept_in_qa(self):
        qa = ' '.join(section(TEXT, 'QA (after each phase, and the loop at the end)').split())
        self.assertIn("nothing is fixed now except a blocker (the page breaks, or the next phase can't start)", qa)

    def test_skill_not_larger_than_020(self):
        self.assertLessEqual(len(TEXT.encode('utf-8')), SIZE_020)


if __name__ == '__main__':
    unittest.main()
