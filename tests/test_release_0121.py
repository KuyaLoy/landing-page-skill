"""0.12.1 (SKILLS-RELEASE-53, finding 10): the QA texts copied across convert-to-wordpress, figma-to-wordpress and
landing-page stand in three marked blocks, the same in each skill; these sha256 values pin them (as the lean rules
block is pinned), so a change to one copy fails until all three change."""
import hashlib
import re
import unittest
from pathlib import Path

QA = Path(__file__).resolve().parents[1] / 'skills' / 'landing-page' / 'references' / 'qa.md'
BLOCKS = {
    'qa-scope': 'cc32b03c04d33dc0400be0f21be5926f1cd36160803903f3db59c1014633a7a6',
    'qa-loop': '7cc295257f063ebefb5cbb1ceb69085789860b0dfba0b50ffa33da07fefd3fab',
    'qa-widths': '9bbb5f8b1d5ab4c67f27893902327180eb01a23a424d8ea38514e92201c3d8d6',
}


class SharedQaBlocks(unittest.TestCase):
    def setUp(self):
        self.text = QA.read_text(encoding='utf-8')

    def test_each_block_once_and_pinned(self):
        self.assertNotIn('\r\n', self.text)
        for name, sha in BLOCKS.items():
            found = re.findall(r'<!-- %s:start.*?<!-- %s:end -->' % (name, name), self.text, re.S)
            self.assertEqual(len(found), 1, name)
            self.assertEqual(hashlib.sha256(found[0].encode('utf-8')).hexdigest(), sha, name)

    def test_blocks_stand_in_their_sections(self):
        for name, head in (('qa-scope', 'QA scope: fixed before pass 1'), ('qa-loop', 'The fresh reader (once, after the build)'),
                           ('qa-widths', 'Responsive QA: three widths')):
            before = self.text.split('<!-- %s:start' % name, 1)[0]
            self.assertIn(head, before.rsplit('\n## ', 1)[-1], name)

    def test_stack_lines_stay_outside(self):
        flat = ' '.join(self.text.split())
        for line in ['`node <figma-kit>/scripts/responsive.mjs --base <local url>', '`_landing/report.md`', 'carries the reader\'s "Decisions for the lead" line']:
            self.assertIn(line, flat)

    def test_no_seen_after_pass_1_list(self):
        # cwp 0.24.0 and figma 0.16.0 dropped it (lean rule 1); landing's copy kept it until 0.12.1.
        for f in QA.parents[1].rglob('*.md'):
            self.assertNotIn('Seen after pass 1', f.read_text(encoding='utf-8'), str(f))


if __name__ == '__main__':
    unittest.main()
