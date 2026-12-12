"""0.7.0, the lean release: the skill text is slimmer (dated history tags moved word for word to CHANGELOG.md >
Rule history; Start step 2 points at rule 2), every task stays inside the task (item 21) and is built right the
first time (item 22). Every rule this release edited keeps its operative words (KEEP)."""
import json
import os
import re
import unittest
from pathlib import Path

from caps import SKILL_CAP

ROOT = str(Path(__file__).resolve().parents[1])
BASE = os.path.join(ROOT, 'skills', 'landing-page')

VERSION = '0.7.0'
# (file, the rule's operative words): every rule this release edited, merged or added.
KEEP = [
    ('references/qa.md', 'The full run after phase 4 stays the one full sweep at 1440, 768 and 390.'),
    ('references/qa.md', 'First it proves the evidence it is given is real'),
    ('references/qa.md', "**Pass 2 checks only pass 1's findings** and what their fixes touched"),
    ('references/qa.md', 'go under "Decisions for the lead", one line each'),
    ('references/qa.md', 'the reply\'s "Not checked" line names what was not run'),
    ('references/qa.md', 'a fresh reader runs again until it finds 0: pass 1, a pass 2 only for its fixes, a pass 3 only for client-facing errors (below).'),
    ('references/qa.md', 'Pass 1 is the full run; it always runs, and it is the only full sweep.'),
    ('references/qa.md', "while the reader runs, draft the phase's stop report"),
    ('references/other-tools.md', 'the fresh reader is a read-only subagent if it has one, else a new chat with the same brief'),
    ('SKILL.md', 'Read all of it and save it verbatim to `_landing/brief.md`.'),
    ('SKILL.md', '2. **The task** (rule 2).'),
    ('SKILL.md', 'Recommended additions (one line from what the task already knows, never a five-area review)'),
    ('references/start.md', 'one line from what the task already knows, never a review of the five areas'),
    ('references/start.md', "Built only on the developer's OK, except the attribution standard."),
    ('references/qa.md', 'Recommended additions in one line;'),
    ('references/qa.md', 'nothing outside it except at most 3 one-line items it happened to see'),
    ('references/qa.md', '"Seen after pass 1" list for the lead, one line each (at most 3)'),
    ('references/qa.md', 'only what was seen while doing the task, never searched for'),
    ('references/qa.md', 'reports nothing outside its locked scope except at most 3 one-line items it happened to see'),
    ('references/qa.md', 'run after each section, not first at the phase end; a failing line is fixed on the spot'),
    ('references/qa.md', "Every deliberate difference from the designer's page, Figma or the task is written as a decision when it is made"),
    ('references/qa.md', 'scripts/doc_check.py'),
]
# (file, rule, tag): every dated tag or origin story moved to CHANGELOG.md > Rule history.
MOVED = [
    ('references/qa.md', 'QA sized to the task', "(0.6.0, the lead, 11 Dec 2026: a real task's QA took 20 minutes on one page built on an existing template)"),
    ('references/qa.md', 'The fresh reader > Proves, not repeats', "(0.6.0, the lead, 11 Dec 2026: a real task's reader re-ran all 19 checks the build had already proved)"),
    ('references/qa.md', "The fresh reader > Pass 2 checks only pass 1's findings", '(0.6.0)'),
    ('references/qa.md', 'The fresh reader > Decisions for the lead, not findings', '(0.6.0, the lead, 11 and 12 Dec 2026: on a real task 3 of 4 findings were decisions already logged; another counted wording as findings)'),
    ('references/qa.md', 'The fresh reader > Not checked', '(0.6.0)'),
    ('references/qa.md', 'The fresh reader > the loop', '0.6.0,'),
    ('references/qa.md', 'Pass 1, then only what needs it (at most 3)', '(0.6.0, the lead, 12 Dec 2026: a real task ran about nine QA passes in three chats, because each pass searched wider; then "1 pass diba? if kailangan then 2 and if reallyneede 3 dun palang diba?")'),
    ('references/qa.md', 'QA in the background', '(0.6.0)'),
    ('references/other-tools.md', 'Any other tool', '0.6.0,'),
]
# Items 21 (stay inside the task) and 22 (right the first time).
ITEMS = [
    ('SKILL.md', 'Recommended additions (one line from what the task already knows, never a five-area review)'),
    ('references/start.md', 'one line from what the task already knows, never a review of the five areas'),
    ('references/start.md', "Built only on the developer's OK, except the attribution standard."),
    ('references/qa.md', 'Recommended additions in one line;'),
    ('references/qa.md', 'nothing outside it except at most 3 one-line items it happened to see'),
    ('references/qa.md', '"Seen after pass 1" list for the lead, one line each (at most 3)'),
    ('references/qa.md', 'only what was seen while doing the task, never searched for'),
    ('references/qa.md', 'reports nothing outside its locked scope except at most 3 one-line items it happened to see'),
    ('references/qa.md', 'run after each section, not first at the phase end; a failing line is fixed on the spot'),
    ('references/qa.md', "Every deliberate difference from the designer's page, Figma or the task is written as a decision when it is made"),
    ('references/qa.md', 'scripts/doc_check.py'),
]
DATED = re.compile(r'learned \d|\b\d{1,2} (Nov|Dec) 2026|2026-1\d-\d\d(?!T)', re.I)  # an ISO time is sample data


def flat(text):
    return ' '.join(text.split())


def lean_files():
    refs = sorted(x for x in os.listdir(os.path.join(BASE, 'references')) if x.endswith('.md'))
    return ['SKILL.md'] + ['references/' + x for x in refs]


def read(rel, base=None):
    with open(os.path.join(base or BASE, *rel.split('/')), encoding='utf-8') as fh:
        return fh.read()


def history():
    text = read('CHANGELOG.md', ROOT)
    head = f'## Rule history (moved from the skill text in {VERSION})'
    return flat(text.split(head, 1)[1]) if head in text else ''


class LeanRelease(unittest.TestCase):
    def test_every_edited_rule_keeps_its_words(self):
        for f, phrase in KEEP:
            self.assertIn(phrase, flat(read(f)), f'{f}: {phrase}')

    def test_no_dated_tag_left(self):
        for f in lean_files():
            for n, line in enumerate(read(f).splitlines(), 1):
                self.assertIsNone(DATED.search(line), f'{f}:{n}: {line}')

    def test_every_moved_tag_is_in_rule_history(self):
        hist = history()
        self.assertTrue(hist, 'no Rule history section in CHANGELOG.md')
        self.assertGreater(len(MOVED), 0)
        for f, rule, tag in MOVED:
            self.assertIn(flat(f'- {f} > {rule}: {tag}'), hist)
            if len(tag) > 20:
                self.assertNotIn(tag, flat(read(f)), f'{f} still has: {tag}')

    def test_items_21_and_22(self):
        for f, phrase in ITEMS:
            self.assertIn(phrase, flat(read(f)), f'{f}: {phrase}')

    def test_version_and_cap(self):
        top = read('CHANGELOG.md', ROOT).split('## [Unreleased]', 1)[1]
        self.assertTrue(top.lstrip().startswith(f'## [{VERSION}] - '), 'the newest CHANGELOG entry')
        self.assertLessEqual(len(read('SKILL.md').encode('utf-8')), SKILL_CAP)


class LeanReleaseVersion(unittest.TestCase):
    def test_plugin_version(self):
        plugin = json.loads(read('.claude-plugin/plugin.json', ROOT))
        self.assertEqual(plugin['version'], VERSION)


if __name__ == '__main__':
    unittest.main()
