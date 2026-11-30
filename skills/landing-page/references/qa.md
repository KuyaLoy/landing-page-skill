# QA: numbers first, a fresh reader per phase, then the loop until 0

QA after a phase collects findings and fixes nothing except a blocker. After phase 4: one full run, then fix passes,
each re-checking what it changed, until a re-check finds 0. Every check is reported with its output.

## The look check (every section in phases 2 and 3, every phase end)

figma-to-wordpress's `scripts/check.mjs` against the renders in `_landing/qa/figma/`: written by this skill's
`scripts/baseline.mjs` before any change, or for a Figma source exported from Figma by figma-to-wordpress's
qa.md section 3 into this folder (not `_figma/`), named `<page>--<section>@<width>.png`, with spec lines in
`_landing/spec/`. check.mjs skips a section without a render silently, so first count the files: one per section and
width (`ls _landing/qa/figma | wc -l` against the inventory).

```
node <figma-kit>/scripts/check.mjs --base <local url> --route / --page home --out _landing/qa --spec-dir _landing/spec
node <figma-kit>/scripts/check.mjs --base <local url> --route / --page home --section hero --out _landing/qa
```

It measures each `data-section` at 1440 and 375 against its render (the pixel diff and its pass marks: its
`references/qa.md` sections 1 to 4), plus the page checks (status, console errors, overflow, clipped text, one H1,
alt text, lazy images above the fold, title, description, canonical, `lang`) and an overflow sweep at 320 to 1920.
Exit 0 means no issues. A section with an expected diff (a fix the original needed, the agency badge the design
lacked, a decision in the plan) is listed with its number and the decision; nothing else is accepted. Full results
stay on disk; the chat gets the summary line. Its "soft at DPR 2" line reads `naturalWidth`, which browsers report
already divided by the srcset density: for a `next/image` or `srcset` image, confirm the served file's width (the
`w=` of `currentSrc`) before calling it a finding.

## Code gates (every phase end, and before DONE)

| Type | Gates |
|---|---|
| Next.js | `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:lead`; the deploy build of the chosen mode |
| PHP | `php -l` on every PHP file, the boilerplate's build |
| Both, from phase 3 | `node <skill>/scripts/form-check.mjs --base <local url>` (local only; emails dry-run or captured) |
| Both | `python3 <skill>/scripts/self_check.py <project> --json _landing/qa/self-check.json` |

Long output to `_landing/logs/`; each gate's result line goes in the phase report.

## The fresh reader (every phase end)

A read-only subagent with no history (Codex `spawn_agent`, Antigravity `invoke_subagent`), started in the
background with: the brief path, the plan path, the phase, the local URL and this checklist. It runs the checks
itself, reads only what they point to, changes nothing, and returns one consolidated list (each finding: where,
what, the evidence, blocker or major or minor).

- Phase 1: the original committed untouched; markers only; baseline renders for every section at both widths; the
  starter's files present as shipped (or each change listed).
- Phase 2: the look check per section; no page-level `'use client'`; images, fonts, tokens and content as
  `references/nextjs.md` (or `references/php.md`) says; nothing left from the old form.
- Phase 3: the form contract (rule 4), inline errors, honeypot, reCAPTCHA, the lead test's PASS lines, the lead
  email with the eleven rows (Node route: and the auto-reply, both with the badge; the boilerplate's handler: the
  gap recorded), the thank-you event once.
- Phase 4: metadata, JSON-LD, sitemap, robots, noindex pages, headers, no server value in client code, the build
  without warnings, `self_check.py` with no FAIL.

Findings go once into `_landing/qa/findings.md` (`F<n> | phase | where | what | evidence | severity | status`).
The fix pass fixes all open findings, blockers and majors first; the re-check covers what changed; a fresh reader
runs again until it finds 0.

## What each phase must prove

The phase's stop report lists each item as `Pass|Fail | item | evidence` (the evidence is the tool's output line):

| Phase | Items |
|---|---|
| Plan | brief saved verbatim; intake answered or defaulted; Recommended additions in five areas; the go quoted |
| 1 | original commit hash; markers commit; `baseline.mjs` OK line; the build's result line |
| 2 | `check.mjs` summary per section (0 issues or a listed decision); lint and types clean |
| 3 | `npm run test:lead` result line (Next.js); `form-check.mjs` summary with 0 failed; the eleven rows seen in the email |
| 4 | the build without warnings; `self_check.py` summary with 0 failed |
| QA until 0 | the fresh reader's last list: 0 findings |
| 6 | the workflow run: the package gate's OK line and the upload summary |
| 7 | `live_check.py` summary with 0 failed; both test leads; PageSpeed scores; the report path |

## Live checks (phase 7)

1. `python3 <skill>/scripts/live_check.py https://<domain>/ --endpoint /api/lead/` (a static export:
   `--endpoint /partials/form.php`; type PHP: `--endpoint /partials/form --thankyou /thankyou`) with
   `--json _landing/qa/live-check.json`. 0 failed. reCAPTCHA is required on live: both endpoints refuse every lead
   without the secret, and the check fails a page without the site key.
2. **Test leads**, after the developer agrees, by convert-to-wordpress's `references/qa-report.md` > Test leads: one
   from the page opened with `?utm_source=qa&utm_medium=test&utm_campaign=launch&gclid=TEST&gad_campaignid=123`
   (the email's Lead Attribution table shows them: Lead Source "Google Ads", Campaign ID 123, Click ID TEST) and
   one from a plain visit (Lead Source "Direct", "none" rows). The lead email arrives; on the Node route the
   auto-reply too, both with the badge (the boilerplate's handler: its recorded gap); `generate_lead` shows once in
   the dataLayer (GTM preview or the browser console) and not on a refresh.
3. **Speed:** PageSpeed Insights on the live address, mobile and desktop, by its `references/qa-report.md` > Speed;
   the scores and the LCP element in the report.
4. **The report** (`_landing/report.md`) by its `references/qa-report.md` > The report: DONE first, what changed,
   the checks list with output, what is not checked, rollback, decisions, what the client must do (DNS for mail,
   reCAPTCHA domains, tracking access), Findings (not touched).
