# AGENTS.md

This repository is the **landing-page** skill, packaged as a Claude Code plugin and a one-plugin marketplace.

## Using it

Read `skills/landing-page/SKILL.md` and follow it. Detail that only some steps need lives next to it in
`references/`; SKILL.md says when to read each. The scripts are in `skills/landing-page/scripts/`, the Next.js
starter in `skills/landing-page/assets/nextjs-starter/`.

## Changing the skill

- Keep `SKILL.md` under 250 lines and its line width under 120 characters (table rows may be longer). Plain
  English, no dashes as punctuation. Keep it simple: a new step needs a reason from a real build.
- Never copy another skill's rules here: point at them (convert-to-wordpress for the attribution standard, test
  leads and the report; figma-to-wordpress for the check script and Figma calls; the PHP landing boilerplate for
  type PHP).
- The starter's form contract (field names, env names) matches the PHP landing boilerplate's handler. A change on
  one side is made on both, in the same release window.
- No real names of people, clients, companies, portals, sites or internal task IDs. Examples use "Example" and
  example.com. No password, key or token anywhere in the repo, examples included.
- Before a change is done:
  - `claude plugin validate . --strict` passes;
  - `python -m unittest discover -s tests`, and `node --check` on `skills/landing-page/scripts/baseline.mjs` and
    `form-check.mjs`, pass; tests check behaviour (pointers resolve with figma-to-wordpress's `tests/pointers.py`,
    shared blocks match, scripts work, size caps in `tests/caps.py`), never exact sentences, except the short
    must-keep list of hard-rule phrases;
  - in `skills/landing-page/assets/nextjs-starter/`: `npm ci`, `npm run lint`, `npm run typecheck`,
    `npm run build && npm run test:lead`, `npm run build:standalone && node scripts/lead-test.mjs standalone` pass
    (the `check` workflow runs them all, and the export build with a stub handler);
  - steps stay in plain words that any AI tool can follow; the SKILL.md frontmatter keeps only name (equal to the
    folder), description and license;
  - every changed line is in CHANGELOG.md: a change to the skill or the manifests (`skills/`, `.claude-plugin/`)
    under its new version, a docs-only change under Unreleased;
  - a private-name scan of the repo and its history finds nothing, commit author and committer names and emails
    included (keep the word list outside the repo; commits use the account's noreply address).
- Release: a merge to main that changes the skill is a release, so main is always a released version.
  1. In the pull request: raise the version in `.claude-plugin/plugin.json` (only there; Semantic Versioning: fix =
     patch, new rule = minor, changed workflow = major) and add its `## [x.y.z] - YYYY-MM-DD` section to CHANGELOG.md.
     The `check` workflow fails a pull request that changes the skill without both.
  2. Run the private-name scan, then merge by fast-forwarding main to the pull request's commits
     (`git push origin <branch>:main`). A squash or merge button stamps a new commit with the GitHub account's email.
  3. The `release` workflow tags `landing-page--v<version>` and publishes the GitHub Release with that CHANGELOG
     section. If it fails: `claude plugin tag --push` and a GitHub Release with that section, by hand.
- Bumping the starter's packages: exact versions only (no `^` or `~`), `npm install` to refresh the lock file, then
  every starter check above.
- Licence: MIT.
