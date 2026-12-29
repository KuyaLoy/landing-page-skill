# QA: numbers first at each phase end, one fresh reader after the build

Each phase end runs the scripts (the look check, the code gates, `self_check.py`) and fixes a failure on the spot; no
reader per phase (lean rule 3). After phase 4: one full run by a fresh reader, one fix pass re-checked by the
scripts; a second reader only for a blocker or major (> The fresh reader). Every check is reported with its output.

## The look check (every section in phases 2 and 3, every phase end)

figma-to-wordpress's `scripts/check.mjs` against the renders in `_landing/qa/figma/`: written by this skill's
`scripts/baseline.mjs` before any change, or for a Figma source on a pixel-perfect build only, exported from Figma
by figma-to-wordpress's qa.md section 3 into this folder (not `_figma/`), named `<page>--<section>@<width>.png`, with
spec lines in `_landing/spec/`. check.mjs (figma-to-wordpress 0.12.0 or later) fails a section with no render or
spec, and a missing render, with the reason (a Figma source without pixel-perfect has no renders and is judged by
its spec lines); exit 2 means it could not run: follow its FIX line.

```
node <figma-kit>/scripts/check.mjs --base <local url> --route / --page home --out _landing/qa --spec-dir _landing/spec \
  --widths 1440,390 --tol 1440:1,390:2 --sweep 768
node <figma-kit>/scripts/check.mjs --base <local url> --route / --page home --section hero --out _landing/qa \
  --widths 1440,390 --tol 1440:1,390:2 --sweep 768
```

It measures each `data-section` at 1440 and 390 against its render (the numbers and their pass marks: its
`references/qa.md` sections 1 to 4), plus the page checks (status, console errors, overflow, clipped text, one H1,
alt text, lazy images above the fold, title, description, canonical, `lang`) and overflow at 768; no other sweep in QA.
While building a section (lean rule 10): `--sweep 768,1024` (1024 only then) checks overflow and clipped text at the
widths between, an image opened only for a failure; then click and Tab through it.
This is a before and after check of the designer's own page in numbers (no image opened unless a row fails), not a
pixel-perfect pass against a design. A Figma source has no original page: its spec lines are the numbers (at 1440
and its mobile frame: `--widths 1440,<frame> --tol 1440:1,<frame>:2`), and Figma's renders with their pixel diff are
made only when the brief or the lead says pixel-perfect (figma-to-wordpress `references/qa.md` section 12).
Exit 0 means no issues. A section with an expected diff (a fix the original needed, the agency badge the design
lacked, a decision in the plan) is listed with its number and the decision; nothing else is accepted. Full results
stay on disk; the chat gets the summary line. Its "soft at DPR 2" line measures a `next/image` or `srcset` image by
the candidate the browser picked (0.12.0 or later), so it is a finding as it stands.

**Build to the checklist:** the plan's checks (its pass or fail lines) run after each section, not first at the
phase end; a failing line is fixed on the spot (building, not a QA finding). Every deliberate difference from the
designer's page, Figma or the task is written as a decision when it is made (`_landing/plan.md` or the task's
notes.md, and the report's clarifications), so QA does not flag it.

## Code gates (every phase end, and before DONE)

| Type | Gates |
|---|---|
| Next.js | `npm run lint`, `npm run typecheck`, `npm run build`, `npm run test:lead`, `npm run test:tokens`; the deploy build of the chosen mode |
| PHP | `php -l` on every PHP file, the boilerplate's build |
| Both, from phase 3 | `node <skill>/scripts/form-check.mjs --base <local url>` (local only; emails dry-run or captured) |
| Both | `python3 <skill>/scripts/self_check.py <project> --json _landing/qa/self-check.json` |

Long output to `_landing/logs/`; each gate's result line goes in the phase report.


## Responsive QA: three widths (every phase end)

<!-- qa-widths:start (SKILLS-RELEASE-53, the same block in cwp, figma, landing; tests keep the copies equal) -->
Three widths, no other breakpoint sweep: **1440** (desktop), **768** (tablet), **390** (phone; a Figma source: its
mobile frame's width, often 375), for the pages in the QA scope, in this order:

1. **One DOM run** for every page and width at once (its command below). Each FAIL line is a candidate: the
   screenshot confirms it. Tap targets, one rule: under 24x24 px is a hard fail (WCAG 2.2 AA, what responsive.mjs
   and check.mjs test); under 44 px is a look note only, never a fail.
2. **One screenshot per page per width**, scaled down (about half size), read once for "does it look right":
   layout, spacing, order, anything overlapping, text too small on the phone, stretched images. Never a screenshot
   per section or per breakpoint.
3. **Re-check passes** look again only at the pages that changed.
<!-- qa-widths:end -->

The DOM run: `node <figma-kit>/scripts/responsive.mjs --base <local url> --route / --widths 390,768,1440 --out
_landing/qa` (overflow with the selectors past the edge, clipped text, text over images under 4.5:1, tap targets
under 24x24 px; one FAIL line each, the full JSON in `_landing/qa/responsive.json`; exit 2: its FIX line), plus
check.mjs's page rows (console errors; the menu opens and closes).

The responsive snippet that was pasted here: figma-to-wordpress's `scripts/responsive.mjs` runs it (step 1).

**QA sized to the task**. The full run after phase 4 stays the one full sweep at 1440, 768 and 390. A change after launch
that is a page or content on an existing template (copy, images, a variant on the same layout; no layout, template,
CSS, header or footer change; S): 1440 and 390 only, about 15 tool calls for the reader. A layout, template, CSS,
header or footer change (M): 768 too, about 40. The full run (L): about 80. The reader's brief names the size
(> The fresh reader).
A content task (a doc into a page, a copy edit) may prove its text with the zoho-command-center skill's shared
checker, `python <zoho skill folder>/scripts/doc_check.py --help`, in any AI tool (Claude Code, Codex, Antigravity,
Muse Code), instead of writing its own checks script.

## QA scope: fixed before pass 1

Before the first QA pass, write the QA scope as the `QA scope:` line in `_landing/plan.md`: the pages, sections or
files the task changed or named, plus the shared parts those changes touch (header, footer, the layout, global CSS).
A full build's scope is the page (and its thank-you page): the whole task.

<!-- qa-scope:start (SKILLS-RELEASE-53, the same block in cwp, figma, landing; tests keep the copies equal) -->
- Every QA pass, re-check and read-only reader checks only that list.
- Connected work: work connected to the task that we can do ourselves (no client, SEO team or CXM needed) is done
  inside the task, even when it is not badly needed (fewer edit rounds). Seen at the plan: list it under its own plan
  heading "Connected work", so the go covers it. Seen after the go, small and reversible: do it, log it in notes.md and
  in the report under "Connected fixes". Big, live-risky or needing a new decision: RE-PLAN first. Not connected:
  not reported (lean rule 1), unless serious or major (one line). Needs the client, SEO team or CXM: the comment or
  reply draft. A hacked site or malware: unchanged.
- Anything else found outside it is not reported (lean rule 1): never into a fix pass, never into an option that
  grows the task; a serious or major one (a hacked site, a broken page, a security hole) is one line to the lead.
  Paperwork (task-file wording, file layout, log style) is never a finding.
- QA readers keep their scope lock (they report; they never fix). The task tab may take a connected item a reader
  named into its fix pass when it is small and reversible; its script re-checks it like any fix.
- No "A or B" option that adds scope: take the in-scope path yourself and list the rest as a follow-up.
- A fix pass never adds pages to the scope (a connected item above is logged as a connected fix): one reader pass;
  a second only for a blocker or major, on those items only.
<!-- qa-scope:end -->

## The fresh reader (once, after the build)

Scope of findings: the task's change only; report only what breaks a check, the plan, the source or a hard rule.
Unrelated minor findings are not reported; paperwork (task-file wording, code comments, style, Info-level items) is
never a finding. A pass 2 (a blocker or major only) re-checks only those items plus `scripts/checks.py` (zoho-command-center) where the task has a task folder; a one-off script that already
ran gets no QA pass.

A read-only subagent with no history (Codex `spawn_agent`, Antigravity `invoke_subagent`; a cheaper model is
allowed for this read-only reader, never for an L task), started in the background with: the brief path, the plan path, the local URL, the QA scope line (it checks only
that; nothing outside it, never searched for; a serious or major one it happened to see in one line), the pass (1:
the full run after phase 4; 2: a re-check of pass 1's blockers and majors, by ID), the QA size (> Responsive QA) and this
checklist. It runs the checks
itself (the ones that can be wrong: Proves, not repeats, below), reads only what they point to, changes nothing,
and returns one consolidated list (each finding: where, what, the evidence, blocker or major or minor), then one
line each: Decisions for the lead; Not checked (with any assumption the result
rests on). No list of the files read.

- Phase 1: the original committed untouched; markers only; baseline renders for every section at both widths; the
  starter's files present as shipped (or each change listed).
- Phase 2: the look check per section; no page-level `'use client'`; images, fonts, tokens and content as
  `references/nextjs.md` (or `references/php.md`) says; nothing left from the old form.
- Phase 3: the form contract (rule 4), inline errors, honeypot, reCAPTCHA, the lead test's PASS lines, the
  auto-reply, the thank-you event once; every lead form's lines of convert-to-wordpress's
  `references/forms-email.md` > The lead-email standard: pass/fail lines in checks.md pass, with their proof (Next.js
  `npm run test:lead`; PHP its `lead_email_check.py` on the dry-run mail in `storage/mail/`).
- Phase 4: metadata, JSON-LD, sitemap, robots, noindex pages, headers, no server value in client code, the build
  without warnings, `self_check.py` with no FAIL.
- Every phase, the code (SKILL.md rule 13): no copied block over about 10 lines (zoho-command-center's
  `scripts/dup_check.py <changed files>` when installed, else read); one job per function or component; no option,
  wrapper or abstraction nobody asked for.

- **Proves, not repeats**. First it proves the evidence it is given is real: the script summaries and JSON in `_landing/qa/`
  (check.mjs, `self-check.json`, `form-check.mjs`, the lead test) and the phase's `Pass|Fail` lines: the output
  exists and says what is claimed. Weak evidence: no output, a check that cannot fail (a hard-coded pass, a compare
  that strips what it compares), output that does not match the line. Then it re-runs only the risky items (forms,
  payments, tracking, SEO tags, the live status), every weak line, the visual check and speed, and one or two strong
  lines of its own choosing as a sample. A sample that does not reproduce is a finding, and then it re-runs
  everything. Never a claim taken on trust.
- **Pass 2 only for a blocker or major**: it checks only those findings (by ID) and what their fixes touched.
  Anything else it notices is not reported, unless serious or major (a broken page, a security hole): one line.
- **Decisions for the lead, not findings**. A decision in `_landing/plan.md` or the
  task's notes logged before the QA pass started (an expected diff with its decision, a default), and a wording,
  tone or other judgment item that breaks no rule, check or source line, go under "Decisions for the lead", one
  line each (what, where it is logged, what the source says): never a finding, no fix loop. Still a finding: a
  decision that breaks a hard rule, security, a form or the page; one logged after the pass started; source text
  not copied 1:1 from the designer's page or Figma with no logged decision.
- **Not checked**: the reply's "Not checked" line names what was not run and any assumption the result
  rests on (e.g. "the live headers judged from the local build"); no list of the files read.

Findings go once into `_landing/qa/findings.md` (`F<n> | phase | where | what | evidence | severity | status`).
The fix pass fixes all open findings in the QA scope, blockers and majors first; each fix is re-checked by its
script (the look check, the code gates, `self_check.py`, `form-check.mjs`), with its output in findings.md.

<!-- qa-loop:start (SKILLS-RELEASE-53, the same block in cwp, figma, landing; tests keep the copies equal) -->
**One reader pass, then scripts.** Pass 1 is the full run and the only reader sweep; it finds 0: QA 0. Otherwise one
fix pass, its fixes re-checked by the scripts. A pass 2 (a new read-only reader) only when pass 1 found a blocker or
major: it reads only those items (by ID) and what their fixes touched, nothing else; minors get no reader. A finding
marked `decided` in the fix pass was logged after pass 1 started: it stays on the list, with its reason. Then stop:
what pass 2 still finds goes to the lead in one list, each with the fix you propose, and the lead's word decides: fix
them and prove each with its check (no further reader), or accept them (each becomes `decided`, the lead's word its
reason).

**QA in the background**: while the reader runs, draft the stop report (after go-live, the report too); show nothing
as done before the loop ends (QA 0, or the lead's word on the last list). A finding updates the drafts.
<!-- qa-loop:end -->

The stop report (after go-live also `_landing/report.md`) carries the reader's "Decisions for the lead" line
under its decisions, one line each.

## What each phase must prove

The phase's stop report lists each item as `Pass|Fail | item | evidence` (the evidence is the tool's output line):

| Phase | Items |
|---|---|
| Plan | brief saved verbatim; intake answered or defaulted; Recommended additions in one line; the `Design skill:` and `QA scope:` lines; the go quoted |
| 1 | original commit hash; markers commit; `baseline.mjs` OK line; the build's result line |
| 2 | `check.mjs` summary per section (0 issues or a listed decision); lint and types clean |
| 3 | `npm run test:lead` result line (Next.js); `form-check.mjs` summary with 0 failed; the intent line and both sections seen in the email |
| 4 | the build without warnings; `self_check.py` summary with 0 failed |
| QA 0 | the look pair sent; the reader's list fixed and re-checked by scripts, 0 open (a pass 2 only for a blocker or major; not 0: the lead's word on the list left, quoted) |
| 6 | the workflow run: the package gate's OK line and the upload summary |
| 7 | `live_check.py` summary with 0 failed; both test leads; PageSpeed scores; the report path |

## Live checks (phase 7)

1. `python3 <skill>/scripts/live_check.py https://<domain>/ --endpoint /api/lead/` (a static export:
   `--endpoint /partials/form.php`; type PHP: `--endpoint /partials/form --thankyou /thankyou`) with
   `--json _landing/qa/live-check.json`. 0 failed. reCAPTCHA is required on live: both endpoints refuse every lead
   without the secret, and the check fails a page without the site key.
2. **Test leads**, after the developer agrees, by convert-to-wordpress's `references/qa-report.md` > Test leads: one
   from the page opened with `?utm_source=google&utm_medium=cpc&utm_campaign=Test&gclid=TEST` (the standard's paid
   address) and one from a plain visit. Each lead email is saved and checked with its
   `scripts/report/lead_email_check.py <saved email> --expect paid|direct` (the lead-email standard's lines in
   checks.md); the auto-reply arrives too; `generate_lead` (with `lead_channel` and `intent_score`) shows once in the
   dataLayer (GTM preview or the browser console) and not on a refresh.
3. **Speed:** PageSpeed Insights on the live address, mobile and desktop, by its `references/qa-report.md` > Speed;
   the scores and the LCP element in the report.
4. **The report** (`_landing/report.md`) by its `references/qa-report.md` > The report: DONE first, what changed,
   the checks list with output, what is not checked (with any assumption the result rests on; no list of the files
   read), rollback, decisions, what the client must do (DNS for mail, reCAPTCHA domains, tracking access), Connected
   fixes (connected work done after the go, > QA scope); no list of unrelated minor findings (lean rule 1).
