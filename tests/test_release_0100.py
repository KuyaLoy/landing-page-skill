"""Release 0.10.0 (SKILLS-RELEASE-8B-1218) as behaviour: the lead-email standard and the three code rules are pointed
to by name (convert-to-wordpress 0.22.0, zoho-command-center), never copied; every lead email is proved by a checker
on a saved email (the starter's lead test, the PHP dry-run mail, live test leads); SKILL.md is trimmed."""
import unittest
from pathlib import Path

import pointers
from caps import SKILL_CAP

SKILL = Path(__file__).resolve().parents[1] / 'skills' / 'landing-page'

LEAD_STD = '`references/forms-email.md` > The lead-email standard'
CHECKER = 'lead_email_check.py'
CODE_RULES = '`references/code-quality.md` > DRY, KISS and SOLID (S)'
DUP = 'dup_check.py'
SKILL_TARGET = 16690  # 0.12.0: + 69 bytes, lean rule 8 (400k/240k/320k); 0.11.0: + the lean rules block (was 14220); bytes: the plan's limit, 5% under 0.9.0's 14,969, after this release's additions


def flat(rel):
    return pointers.flat((SKILL / rel).read_text(encoding='utf-8'))


def part(rel, start, end):
    """The flat text from `start` up to `end` (or the file's end)."""
    t = flat(rel)
    i = t.index(start)
    j = t.find(end, i + len(start))
    return t[i:j if j > 0 else None]


class LeadEmailStandard(unittest.TestCase):  # item 37
    def test_pointed_to_in_the_checks(self):
        for rel, t in (('references/qa.md', part('references/qa.md', '## The fresh reader', '## What each phase')),
                       ('references/php.md', part('references/php.md', '## Phase 3', '## Phase 4')),
                       ('references/nextjs.md', part('references/nextjs.md', '## Phase 3', '## Phase 4'))):
            for name in (LEAD_STD, 'checks.md'):
                self.assertIn(name, t, f'{rel}: {name}')

    def test_each_proof_runs_the_checker(self):
        php = part('references/php.md', '## Phase 3', '## Phase 4')
        self.assertIn('storage/mail/', php)
        self.assertIn(CHECKER, php)
        nextjs = part('references/nextjs.md', '## Phase 3', '## Phase 4')
        self.assertIn('test:lead', nextjs)
        self.assertIn(CHECKER, nextjs)
        self.assertIn(CHECKER, part('references/qa.md', '## Live checks', '\0'))

    def test_test_leads_use_the_standards_paid_address(self):
        # cwp's lead_email_check.py --expect paid wants Source "Paid Search (Google Ads)" and Campaign "Test".
        paid = 'utm_source=google&utm_medium=cpc&utm_campaign=Test&gclid=TEST'
        self.assertIn(paid, part('references/qa.md', '## Live checks', '\0'))
        js = (SKILL / 'scripts' / 'form-check.mjs').read_text(encoding='utf-8')
        self.assertIn("utm_source: 'google', utm_medium: 'cpc', utm_campaign: 'Test'", js)
        self.assertIn("gclid: 'TEST'", js)
        for old in ("utm_campaign: 'launch'", "utm_source: 'qa'"):
            self.assertNotIn(old, js)


class CodeRules(unittest.TestCase):  # item 31
    def test_rule_13_has_the_three(self):
        rule = part('SKILL.md', '**Clean code.**', '14. **')
        for name in ('DRY', 'KISS', 'one job per function', CODE_RULES):
            self.assertIn(name, rule, name)

    def test_checks_name_the_three(self):
        reader = part('references/qa.md', '## The fresh reader', '## What each phase')
        for name in (DUP, 'about 10 lines', 'one job per function', 'nobody asked for'):
            self.assertIn(name, reader, name)


class Trim(unittest.TestCase):  # the trim
    def test_skill_md_at_or_under_target(self):
        self.assertLessEqual(len((SKILL / 'SKILL.md').read_bytes()), SKILL_TARGET)

    def test_cap_lowered(self):
        self.assertLessEqual(SKILL_CAP, round(SKILL_TARGET * 1.015))


if __name__ == '__main__':
    unittest.main()
