"""The skill text as behaviour, not wording: size caps, every "`file` > Heading" pointer resolves (pointers.py is
the same file as figma-to-wordpress's tests/pointers.py), the blocks shared with figma-to-wordpress and
convert-to-wordpress are identical, the version is one value, no dated history tag sits in the skill text, and a
short must-keep list of hard-rule phrases (rules 1 to 14)."""
import json
import re
import unittest
from pathlib import Path

import pointers
from caps import REF_CAPS, SKILL_CAP

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'skills' / 'landing-page'

# Shared with figma-to-wordpress and convert-to-wordpress, word for word (SKILLS-RELEASE-6-1212, F2 and F9).
SCOPE_LINE = (
    # 0.11.0 (SKILLS-OVERHAUL-51): the task's change only, no unrelated minor findings, a pass 2 for a blocker or major.
    'Scope of findings: the task\'s change only; report only what breaks a check, the plan, the source or a hard rule. '
    'Unrelated minor findings are not reported; paperwork (task-file wording, code comments, style, Info-level items) '
    'is never a finding. A pass 2 (a blocker or major only) re-checks only those items plus `scripts/checks.py` (zoho-command-center) where the task has a task folder; a one-off script '
    'that already ran gets no QA pass.')
RULE_LISTS = (
    'Rule lists at plan time: when the task has a rule list (banned words, compliance phrases, PII patterns), the plan '
    'writes the full list into checks.md as one grep check over the whole scope, run after each section. The '
    'attribution and PII cleaner comes from the landing-page starter (its attribution code and lead-test cases), never '
    'rewritten per project.')
# Shared with zoho-command-center, convert-to-wordpress and figma-to-wordpress, word for word (SKILLS-RELEASE-7-1214).
CONNECTED = (
    'Connected work: work connected to the task that we can do ourselves (no client, SEO team or CXM needed) is done '
    'inside the task, even when it is not badly needed (fewer edit rounds). Seen at the plan: list it under its own '
    'plan heading "Connected work", so the go covers it. Seen after the go, small and reversible: do it, log it in '
    'notes.md and in the report under "Connected fixes". Big, live-risky or needing a new decision: RE-PLAN first. '
    'Not connected: not reported (lean rule 1), unless serious or major (one line). Needs the client, SEO team or CXM: the comment or reply '
    'draft. A hacked site or malware: unchanged.')
READERS_LOCK = (
    'QA readers keep their scope lock (they report; they never fix). The task tab may take a connected item a reader '
    'named into its fix pass when it is small and reversible; its script re-checks it like any fix.')
CONTEXT_LONG = (
    'Read the context also after each helper or subagent returns and about every 10 tool calls inside one long '
    'step, not only between plan steps; past 200k stop at the next safe point, even mid-step (helpers first reach a '
    'safe point).')  # 0.11.0: was 80%
TAP_RULE = 'under 44 px is a look note only, never a fail'
# Blocks that must read the same wherever they stand: (text, files).
SHARED = [
    (SCOPE_LINE, ['references/qa.md']),
    (RULE_LISTS, ['references/start.md']),
    (CONNECTED, ['references/qa.md']),
    (READERS_LOCK, ['references/qa.md']),
    (CONTEXT_LONG, ['SKILL.md']),
    (TAP_RULE, ['references/qa.md']),
    ('"Connected work"', ['references/start.md', 'references/nextjs.md']),
    ('"Connected fixes"', ['SKILL.md']),
]
# Hard rules: the operative phrase of each must stay (rules can move, not vanish).
MUST_KEEP = [
    ('SKILL.md', '**One chat builds the page.**'),
    ('SKILL.md', '**The task first.**'),
    ('SKILL.md', '**The same look, by numbers.**'),
    ('SKILL.md', '**One form contract, two endpoints.**'),
    ('SKILL.md', '**Every lead form, every page:**'),
    ('SKILL.md', '**Best practice by default.**'),
    ('SKILL.md', '**Secrets stay out.**'),
    ('SKILL.md', '**Straightforward.**'),
    ("SKILL.md", "**Live only after the developer's go.**"),
    ('SKILL.md', '**Spend less.**'),
    ('SKILL.md', '**Never stop silently.**'),
    ('SKILL.md', '**Context watch**'),
    ('SKILL.md', '**Clean code.**'),
    ('SKILL.md', '**1:1 build:** never load or follow impeccable, unslop-anything or hallmark; the source design is '
                 'the spec.'),
    ('SKILL.md', "each failure fixed on the spot; no reader per phase"),  # 0.11.0: one reader after the build
]
# Values that conflicted with zoho-command-center (SKILLS-RELEASE-6-1212 F7): none may come back.
OLD_VALUES = [
    re.compile(r'Context (50|75)%|\b(50|75)%:'),           # context is 60/80
    re.compile(r'Open a new (tab|chat)', re.I),             # the work goes on in the same tab
    re.compile(r'never posts in Zoho', re.I),               # the task tab posts on the lead's OK on a draft
    re.compile(r'applies at the next phase boundary'),      # a running task keeps its rules
    re.compile(r'on a cheaper model such as Sonnet'),       # allowed for the read-only reader, never for an L task
    re.compile(r'review of the five areas, one line each'), # Recommended additions: one line
    re.compile(r'tap targets? about 44', re.I),             # 24 px is the fail, 44 px a look note (release 7)
]
DATED = re.compile(r'learned \d|\b\d{1,2} (Nov|Dec) 2026|2026-1\d-\d\d(?!T)', re.I)  # an ISO time is sample data


def skill_files():
    refs = sorted(p.name for p in (SKILL / 'references').glob('*.md'))
    return ['SKILL.md'] + [f'references/{r}' for r in refs]


def text(rel):
    return (SKILL / rel).read_text(encoding='utf-8')


class Sizes(unittest.TestCase):
    def test_skill_cap(self):
        self.assertLessEqual(len(text('SKILL.md').encode('utf-8')), SKILL_CAP)

    def test_reference_caps(self):
        for name, cap in REF_CAPS.items():
            self.assertLessEqual(len(text(f'references/{name}').encode('utf-8')), cap, name)


class Pointers(unittest.TestCase):
    def test_every_pointer_resolves(self):
        files = skill_files() + [f'scripts/{p.name}' for p in sorted((SKILL / 'scripts').iterdir())
                                 if p.suffix in ('.py', '.mjs')]
        unresolved, _ = pointers.scan(str(SKILL), files)
        self.assertEqual(unresolved, [])


class SharedBlocks(unittest.TestCase):
    def test_responsive_snippet_replaced_by_the_script(self):  # F4: figma-to-wordpress's responsive.mjs
        qa = text('references/qa.md')
        self.assertIn("figma-to-wordpress's `scripts/responsive.mjs`", pointers.flat(qa))
        self.assertIn('<figma-kit>/scripts/responsive.mjs --base', qa)
        self.assertNotIn('document.body.querySelectorAll', qa)

    def test_attribution_is_the_starters_code(self):  # F6: the code and its lead test, not the 28 KB standard
        starter = SKILL / 'assets' / 'nextjs-starter'
        named = re.findall(r'`assets/nextjs-starter/([\w./-]+)`', text('SKILL.md'))
        self.assertIn('src/lib/attribution.ts', named)
        for rel in named:
            self.assertTrue((starter / rel).exists(), rel)
        for rel in re.findall(r'`(src/[\w./-]+\.tsx?)`', text('references/nextjs.md')):
            self.assertTrue((starter / rel).exists(), rel)

    def test_shared_blocks_identical(self):
        for block, files in SHARED:
            for rel in files:
                self.assertIn(pointers.flat(block), pointers.flat(text(rel)), f'{rel}: {block[:60]}')


class Hygiene(unittest.TestCase):
    def test_must_keep_hard_rules(self):
        for rel, phrase in MUST_KEEP:
            self.assertIn(phrase, pointers.flat(text(rel)), f'{rel}: {phrase}')

    def test_no_old_conflicting_values(self):
        for rel in skill_files():
            flat = pointers.flat(text(rel))
            for pat in OLD_VALUES:
                self.assertIsNone(pat.search(flat), f'{rel}: {pat.pattern}')

    def test_no_dated_tag_in_skill_text(self):
        for rel in skill_files():
            for n, line in enumerate(text(rel).splitlines(), 1):
                self.assertIsNone(DATED.search(line), f'{rel}:{n}: {line}')

    def test_one_version(self):
        plugin = json.loads((ROOT / '.claude-plugin' / 'plugin.json').read_text(encoding='utf-8'))
        top = (ROOT / 'CHANGELOG.md').read_text(encoding='utf-8').split('## [Unreleased]', 1)[1]
        self.assertTrue(top.lstrip().startswith(f'## [{plugin["version"]}] - '), 'the newest CHANGELOG entry')


if __name__ == '__main__':
    unittest.main()
