"""The skill's shape: frontmatter, size, every kit file named and present, the Lean flow lines, pointers not copies."""
import json
import re
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SKILL = ROOT / 'skills' / 'landing-page'
TEXT = (SKILL / 'SKILL.md').read_text(encoding='utf-8')


class SkillShape(unittest.TestCase):
    def test_frontmatter_has_only_name_description_license(self):
        m = re.match(r'^---\n(.*?)\n---\n', TEXT, re.S)
        self.assertIsNotNone(m)
        keys = [line.split(':', 1)[0] for line in m.group(1).splitlines() if line and not line.startswith(' ')]
        self.assertEqual(keys, ['name', 'description', 'license'])
        self.assertIn('name: landing-page\n', m.group(1) + '\n')
        description = re.search(r'^description: (.*)$', m.group(1), re.M).group(1)
        self.assertLessEqual(len(description), 1024)

    def test_size_and_line_width(self):
        lines = TEXT.splitlines()
        self.assertLess(len(lines), 250)
        wide = [n for n, line in enumerate(lines, 1) if len(line) > 120 and not line.startswith('|')
                and not line.startswith('description:')]
        self.assertEqual(wide, [], f'lines over 120 characters: {wide}')

    def test_every_named_kit_file_exists_and_every_reference_is_named(self):
        # The kit table's rows are this skill's own files (paths in the text may name other skills' kits).
        table = '\n'.join(line for line in TEXT.splitlines() if line.startswith('| `'))
        named = set(re.findall(r'^\| `((?:references|scripts|assets)/[A-Za-z0-9_./-]+)`', table, re.M))
        self.assertGreaterEqual(len(named), 10)
        missing = [p for p in named if not (SKILL / p.rstrip('/')).exists()]
        self.assertEqual(missing, [])
        for ref in (SKILL / 'references').glob('*.md'):
            self.assertIn(f'references/{ref.name}', TEXT, f'{ref.name} is never named in SKILL.md')
        for script in (p for p in (SKILL / 'scripts').iterdir() if p.is_file()):
            self.assertIn(f'scripts/{script.name}', TEXT, f'{script.name} is never named in SKILL.md')

    def test_lean_flow_lines(self):
        for needle in ('240k', '320k', 'Continue task', '_landing/logs/', 'RUNNING, not stopped', '## Stops',
                       'Recommended additions', 'Next: <step>'):
            self.assertIn(needle, TEXT, needle)

    def test_attribution_points_to_the_standard_not_copied(self):
        for ref in (SKILL / 'references').glob('*.md'):
            text = ref.read_text(encoding='utf-8')
            self.assertNotIn('First Touch Landing Page', text, f'{ref.name} copies the attribution labels')

    def test_version_has_its_changelog_section(self):
        plugin = json.loads((ROOT / '.claude-plugin' / 'plugin.json').read_text(encoding='utf-8'))
        self.assertEqual(plugin['name'], 'landing-page')
        changelog = (ROOT / 'CHANGELOG.md').read_text(encoding='utf-8')
        self.assertRegex(changelog, rf'(?m)^## \[{re.escape(plugin["version"])}\] - \d{{4}}-\d{{2}}-\d{{2}}$')


if __name__ == '__main__':
    unittest.main()
