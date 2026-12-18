"""0.11.0 (SKILLS-OVERHAUL-51): the lean rules block is the same in every skill; this hash pins it."""
import hashlib
import re
import unittest
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1] / 'skills' / 'landing-page' / 'SKILL.md'
LEAN_SHA = '6de0a37e946ac6c76f5cea32a5d8a8bcaa1a8f403de9eb813bfd6160305b7e17'


class LeanRules(unittest.TestCase):
    def test_block_is_the_pinned_one(self):
        text = SKILL.read_text(encoding='utf-8').replace('\r\n', '\n')
        m = re.search(r'<!-- lean-rules:start.*?<!-- lean-rules:end -->', text, re.S)
        self.assertIsNotNone(m)
        self.assertEqual(hashlib.sha256(m.group(0).encode('utf-8')).hexdigest(), LEAN_SHA)

    def test_one_reader_after_the_build(self):
        text = ' '.join(SKILL.read_text(encoding='utf-8').split())
        self.assertIn('the one read-only reader after the build (lean rule 3), never one per phase', text)

    def test_qa_deploy_keeps_its_go_and_running_is_a_subagent(self):
        # 0.11.0 QA F-8 and F-2: a deploy is a go-live with its own go; RUNNING never covers a shell job
        text = ' '.join(SKILL.read_text(encoding='utf-8').split())
        self.assertIn("**Live only after the developer's go.** A deploy is a go-live (not lean rule 6).", text)
        self.assertIn('A turn that ends while its subagent works starts with `RUNNING, not stopped:', text)
        self.assertIn('(never a shell job)', text)
        self.assertNotIn('while its own work runs', text)


if __name__ == '__main__':
    unittest.main()
