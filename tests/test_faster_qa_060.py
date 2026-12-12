"""0.6.0: faster QA without lowering quality (the lead, 11 and 12 Dec 2026). The fresh reader proves the evidence it
is given and re-runs only what can be wrong; QA is sized to the task; decisions logged before the pass and judgment
items are "Decisions for the lead", never findings; the chat drafts while the reader runs; pass 1 is the only full
sweep and pass 2 re-checks only its findings; pass 1, a pass 2 only for its fixes, a pass 3 only for client-facing errors, then the lead decides; "not checked" names its
assumptions."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'skills' / 'landing-page'
TEXT = (SKILL / 'SKILL.md').read_text(encoding='utf-8')
QA = (SKILL / 'references' / 'qa.md').read_text(encoding='utf-8')
from caps import SKILL_CAP as SIZE_030  # one byte cap since 0.7.0; was 14820 (bytes of the 0.3.0 SKILL.md: still the cap)


def flat(text):
    return ' '.join(text.split())


def section(text, heading):
    m = re.search(rf'(?ms)^## {re.escape(heading)}.*?\n(.*?)(?=^## |\Z)', text)
    return flat(m.group(1)) if m else ''


class FasterQA060(unittest.TestCase):
    def test_version(self):
        plugin = json.loads((ROOT / '.claude-plugin' / 'plugin.json').read_text(encoding='utf-8'))
        self.assertGreaterEqual(tuple(map(int, plugin['version'].split('.'))), (0, 6, 0))  # 0.6.0 or later
        log = (ROOT / 'CHANGELOG.md').read_text(encoding='utf-8')
        self.assertIn('## [0.6.0] - 2026-12-12', log)
        self.assertIn('### Item 17: faster QA', log)

    def test_proves_not_repeats(self):
        s = section(QA, 'The fresh reader')
        for p in ('**Proves, not repeats**', 'proves the evidence it is given is real',
                  'a check that cannot fail (a hard-coded pass, a compare that strips what it compares)',
                  're-runs only the risky items (forms, payments, tracking, SEO tags, the live status)',
                  'one or two strong lines of its own choosing as a sample',
                  'A sample that does not reproduce is a finding, and then it re-runs everything',
                  'Never a claim taken on trust', 'the QA size (> Responsive QA)'):
            self.assertIn(p, s)

    def test_sized_to_the_task(self):
        s = section(QA, 'Responsive QA: three widths')
        for p in ('**QA sized to the task**', 'stays the one full sweep at 1440, 768 and 390',
                  'no layout, template, CSS, header or footer change): 1440 and 390 only, about 15 tool calls',
                  'A layout, template, CSS, header or footer change: 768 too'):
            self.assertIn(p, s)

    def test_decisions_for_the_lead(self):
        s = section(QA, 'The fresh reader')
        for p in ('**Decisions for the lead, not findings**', 'logged before the QA pass started',
                  'breaks no rule, check or source line', 'never a finding, no fix loop',
                  'Still a finding: a decision that breaks a hard rule, security, a form or the page; one logged after '
                  'the pass started; source text not copied 1:1'):
            self.assertIn(p, s)

    def test_two_passes_then_stop(self):
        s = section(QA, 'The fresh reader')
        for p in ('runs again until it finds 0: pass 1, a pass 2 only for its fixes, a pass 3 only for client-facing errors',
                  '**Pass 1, then only what needs it (at most 3)**', 'Pass 1 finds 0: QA 0, no pass 2.',
                  'Pass 3 only when pass 2 still finds real errors',
                  'Pass 1 is the full run; it always runs, and it is the only full sweep',
                  "re-checks pass 1's findings and what their fixes touched, nothing else", '"Seen after pass 1"',
                  'Pass 2 finds 0: QA 0.', 'each with the fix you propose', 'no further reader',
                  'pass 3 re-checks only those items', 'never a third pass for wording or judgment items',
                  'Every pass after pass 1 reads only what it re-checks',
                  '**QA in the background**', 'show nothing as done before the loop ends'):
            self.assertIn(p, s)
        self.assertIn('until a re-check finds 0: pass 1, a pass 2 only for its fixes, a pass 3 only for client-facing errors (> The fresh reader)', flat(QA))
        self.assertIn('inside the scope: pass 1, a pass 2 only for its fixes, a pass 3 only for client-facing errors', section(QA, 'QA scope: fixed before pass 1'))
        self.assertIn("| QA until 0 | the fresh reader's last list: 0 findings (1 to 3 passes;", QA)
        self.assertIn('| QA until 0 | Each fix pass re-checked until a fresh reader finds 0, 1 to 3 passes | Same |',
                      TEXT)
        self.assertIn('until a re-check finds 0, 1 to 3 passes (then the lead decides the rest)', flat(TEXT))
        self.assertLessEqual(len(TEXT.encode('utf-8')), SIZE_030)

    def test_pass_2_and_not_checked(self):
        s = section(QA, 'The fresh reader')
        self.assertIn("**Pass 2 checks only pass 1's findings**", s)
        self.assertIn('something serious (a broken page, a security hole) is named first on that list', s)
        self.assertIn('names what was not run and any assumption the result rests on', s)
        self.assertIn('No list of the files read.', s)
        self.assertIn('what is not checked (with any assumption the result rests on', flat(QA))

    def test_no_task_ids(self):
        text = QA + (ROOT / 'CHANGELOG.md').read_text(encoding='utf-8').split('## [0.5.0]')[0]
        self.assertIsNone(re.search(r'\b[A-Z]{2,5}-{1,2}T\d+\b', text))  # "a real task", never its ID



class EveryTool(unittest.TestCase):
    def test_any_other_tool(self):  # 0.6.0 re-plan: Muse Code and other tools
        text = flat((SKILL / 'references' / 'other-tools.md').read_text(encoding='utf-8'))
        self.assertIn('**Any other tool** (e.g. Muse Code): the fresh reader is a read-only subagent if it has '
                      'one, else a new chat with the same brief', text)
        self.assertIn('Seen after pass 1 (passes 2 and 3)', flat(QA))


if __name__ == '__main__':
    unittest.main()
