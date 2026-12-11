"""0.3.0: responsive QA at three widths and a fixed QA scope. QA ran long because screenshots (image tokens) were
taken per section, per width and per pass, and because passes checked pages outside the task. Now: 1440, 768 and
390 (a Figma source: its mobile frame), one DOM run and one scaled screenshot per page and width, no other sweep, no
pixel diff against Figma unless the brief or the lead says pixel-perfect; check.mjs's numbers against the designer's
own renders stay the look check; the QA scope is fixed before pass 1; the plan names its design skill (none)."""
import json
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'skills' / 'landing-page'
TEXT = (SKILL / 'SKILL.md').read_text(encoding='utf-8')
QA = (SKILL / 'references' / 'qa.md').read_text(encoding='utf-8')
SIZE_022 = 14826  # bytes of the 0.2.2 SKILL.md


def flat(text):
    return ' '.join(text.split())


class QA030(unittest.TestCase):
    def test_three_widths_no_sweep(self):
        q = flat(QA)
        self.assertIn('## Responsive QA: three widths (every phase end)', QA)
        self.assertIn('Three widths, no other breakpoint sweep: **1440** (desktop), **768** (tablet), **390** (phone; a '
                      "Figma source: its mobile frame's width, often 375).", q)
        self.assertIn('**One DOM run**, output to `_landing/logs/responsive-<page>@<width>.txt`', q)
        self.assertIn('**One screenshot per page per width**, scaled down', q)
        self.assertIn('**Re-check passes** look again only at the pages that changed.', q)
        self.assertIn('--widths 1440,390 --tol 1440:1,390:2 --sweep 768', QA)
        self.assertNotIn('320 to 1920', q)

    def test_baseline_default(self):
        src = (SKILL / 'scripts' / 'baseline.mjs').read_text(encoding='utf-8')
        self.assertIn("widths: '1440,390' };", src)
        self.assertNotIn('1440,375', src)

    def test_no_pixel_diff_by_default(self):
        q = flat(QA)
        self.assertIn('not a pixel-perfect pass against a design.', q)
        self.assertIn("Figma's renders with their pixel diff are made only when the brief or the lead says "
                      'pixel-perfect', q)
        self.assertIn('Figma renders only if pixel-perfect', flat(TEXT))

    def test_scope_lock(self):
        q = flat(QA)
        self.assertIn('## QA scope: fixed before pass 1', QA)
        self.assertIn('goes under "Findings (not touched)" in the stop report and `_landing/report.md`: never into a '
                      'fix pass, never into an option that grows the task.', q)
        self.assertIn('No "A or B" option that adds scope', q)
        self.assertIn('A fix pass never adds pages to the scope.', q)
        self.assertIn('(QA scope fixed before pass 1, three widths)', flat(TEXT))

    def test_design_skill_line(self):
        start = flat((SKILL / 'references' / 'start.md').read_text(encoding='utf-8'))
        self.assertIn('`Design skill: none (1:1 guard: the design is the spec)` (SKILL.md rule 14 wins', start)
        self.assertIn('the `Design skill:` and `QA scope:` lines', flat(QA))
        self.assertIn('never load or follow impeccable, unslop-anything or hallmark', flat(TEXT))

    def test_skill_not_larger_than_022(self):
        self.assertLessEqual(len(TEXT.encode('utf-8')), SIZE_022)

    def test_version(self):
        plugin = json.loads((ROOT / '.claude-plugin' / 'plugin.json').read_text(encoding='utf-8'))
        self.assertEqual(plugin['version'], '0.3.0')
        self.assertIn('## [0.3.0] - 2026-12-11', (ROOT / 'CHANGELOG.md').read_text(encoding='utf-8'))


if __name__ == '__main__':
    unittest.main()
