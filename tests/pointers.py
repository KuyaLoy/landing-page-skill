"""Pointer resolution and shared-block helpers for the skill-text tests (no wording locks).

A pointer is "`<file>.md` > <Heading>" (backticks optional). It resolves when the heading text that follows the ">"
starts with a heading of that file (the whole heading, the heading without its trailing "(...)", or the part before
its ":"), followed by an end, punctuation or a word that is not lower case. A pointer into another skill (written as
"convert-to-wordpress's", "the kit's", "its", "cwp", "landing-page", "figma-to-wordpress's", "zoho") resolves there
only when that skill's folder is given by an environment variable (CWP_SKILL, LANDING_SKILL, FIGMA_SKILL); else it
is listed as external and not failed."""
import os
import re
from pathlib import Path

PTR = re.compile(r'`?((?:references/|scripts/)?[A-Za-z0-9_.-]+\.md)`?\s+>\s+')
CROSS = re.compile(r"(convert-to-wordpress|kit's|\bits\b|\bcwp\b|landing-page|figma-to-wordpress|zoho|"
                   r"boilerplate|the starter's)[^>]{0,60}$", re.I)


def flat(text):
    return ' '.join(text.split())


def headings(text):
    """{heading or alias: True for a whole heading, False for a shortened alias}."""
    out = {}
    for line in text.splitlines():
        m = re.match(r'^#{1,6}\s+(.+?)\s*$', line)
        if not m:
            continue
        h = m.group(1).strip()
        for whole in (h, re.sub(r'^\d+\.\s+', '', h)):
            out[whole] = True
            for alias in (re.sub(r'\s*\([^)]*\)\s*$', '', whole), whole.split(':', 1)[0].strip()):
                out.setdefault(alias, False)
    return {h: w for h, w in out.items() if h}


def matches(rest, heads):
    """A whole heading may be followed by any word; a shortened alias only by an end, punctuation or a word that is
    not lower case (so "Long output in commands" does not resolve to "Long output (always)")."""
    for h in sorted(heads, key=len, reverse=True):
        if not rest.startswith(h):
            continue
        r = rest[len(h):]
        if not r or not (r[0].isalnum() or r[0] == '_'):
            if heads[h] or not r or r[0] != ' ' or not re.match(r'\s+[a-z]', r):
                return True
    return False


def scan(skill_dir, files, env=None):
    """Returns (unresolved, external): lists of 'file: pointer' strings."""
    env = os.environ if env is None else env
    others = {k: env.get(k) for k in ('CWP_SKILL', 'LANDING_SKILL', 'FIGMA_SKILL') if env.get(k)}
    unresolved, external = [], []
    cache = {}

    def heads_of(base, rel):
        p = os.path.join(base, *rel.split('/'))
        if p not in cache:
            cache[p] = headings(Path(p).read_text(encoding='utf-8')) if os.path.isfile(p) else None
        return cache[p]

    for rel in files:
        text = flat(Path(skill_dir, *rel.split('/')).read_text(encoding='utf-8'))
        for m in PTR.finditer(text):
            target, rest = m.group(1), text[m.end():m.end() + 160]
            own = heads_of(skill_dir, target)
            if own is not None and matches(rest, own):
                continue
            line = f'{rel}: {target} > {rest[:60]}'
            if CROSS.search(text[max(0, m.start() - 80):m.start()]):
                found = [b for b in others.values() if (heads_of(b, target) or None) and matches(rest, heads_of(b, target))]
                if not found:
                    external.append(line)
                continue
            if own is None and target != 'SKILL.md' and '/' not in target:
                external.append(line)  # a bare file name of another tool or skill (AGENTS.md, notes.md)
                continue
            unresolved.append(line)
    return unresolved, external
