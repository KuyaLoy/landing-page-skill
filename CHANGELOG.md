# Changelog

Every change to the skill, newest first. Versions follow [Semantic Versioning](https://semver.org); the format
follows [Keep a Changelog](https://keepachangelog.com).

## [Unreleased]

## [0.13.1] - 2026-12-31

### Fixed
- The lead form refused an Australian phone number typed with its country code (`+61 412 345 678`, `0061 ...`,
  `+61 (0)412 ...`), so that visitor could not send the form. It is taken now and reaches the team as `0412345678`.
  Numbers of other countries and wrong lengths are refused as before. `npm run test:lead` checks both.
- Type PHP and the static export start from the PHP landing boilerplate v2.4.1, which has the same fix.

### In a page that is already built
- Next.js: in `src/lib/lead-schema.ts`, the second `.transform` line of `contact_number`. PHP: in `partials/form.php`,
  the second `$contact_number` line. A page whose phone rule was changed for another country does not need it.

## [0.13.0] - 2026-12-29

### Added
- Lean rules (the shared block), rule 10 "Solid from the start": before the first edit, search every place and wording
  the change touches; finish one part at 390, 768, 1024 and 1440; click and Tab through it like a visitor; an apply
  script runs twice and its undo works, then live files match the local ones. The final QA only confirms.
- `references/qa.md` > The look check: `check.mjs --sweep 768,1024` while building a section; QA keeps its three widths.

### Changed
- `SKILL.md`: a shorter description; repeats of the lean rules out, with the old "Never past 250k" line for the chat
  itself (lean rule 8: 320k; 250k is for subagents).

## [0.12.5] - 2026-12-29

SEO is right from the first template: the `seo-ready` skill.

### Changed
- `SKILL.md`, phase 4: `seo-ready` (github.com/KuyaLoy/seo-ready-skill) runs once before go-live, in place of the SEO
  checks it covers. Not installed: this phase's own checks, as before.

## [0.12.4] - 2026-12-28

SKILLS-RELEASE-64 (item 65): supplied content is final.

### Changed
- `references/nextjs.md` > Phase 4: the title and description lengths are only for text we write ourselves; a supplied
  one goes in exactly as given.
- `scripts/live_check.py`: the title and the meta description must be there; their length is no longer checked.

## [0.12.3] - 2026-12-28

SKILLS-RELEASE-59 (item 60): the clear comes with an answer the lead gives anyway.

### Changed
- `SKILL.md` > Lean rules (the shared block): rule 8 offers the clear from 240k with the lead's next answer, 320k stays
  firm; doubled words cut, so the block is shorter.

## [0.12.2] - 2026-12-22

SKILLS-FIX-57 (item 57): the agency badge stands alone.

### Changed
- `references/start.md` > Agency badge: no "Website by", "Site by", "Powered by" or "Built by" text beside the badge; a
  design that has such text loses it, named in the plan.
- The Next.js starter's sample badge (image, alt text, lead test) no longer reads "Website by".

## [0.12.1] - 2026-12-20

SKILLS-RELEASE-53 (finding 10, later part): one shared source for the QA texts copied across convert-to-wordpress,
figma-to-wordpress and landing-page.

### Changed
- **Three shared QA blocks**, word for word in all three skills between `<!-- qa-<name>:start ... -->` and
  `<!-- qa-<name>:end -->` markers, each pinned by its sha256 in the tests (like the lean rules block): `qa-scope`
  (the QA scope bullets), `qa-loop` (one reader pass, then scripts; QA in the background) and `qa-widths` (three
  widths, the DOM run's candidates, the tap-target rule, one screenshot per page per width, re-checks). A change to
  one copy fails its tests until all three change. Each skill's own lines (commands, paths, cross-references) stay
  outside the blocks.
- `references/qa.md`: the three blocks. The reader's "Seen after pass 1" list is gone, as in convert-to-wordpress
  0.24.0 and figma-to-wordpress 0.16.0 (lean rule 1): pass 2 checks only pass 1's blockers and majors by ID, and
  anything else it notices is not reported unless serious or major (one line).

## [0.12.0] - 2026-12-19

SKILLS-RELEASE-52 (item 52): room for complex tasks.

### Changed
- Lean rule 8 (the same block in zoho-command-center 3.11.0, convert-to-wordpress, figma-to-wordpress and
  landing-page; sha256 75462f20...): the window is 400k, the max and the default; heads-up at 60% (240k); past
  80% (320k), checkpoint and clear at the next safe point (60% and 80% of a smaller window). Subagents keep the
  250k cap.
- The context lines follow (240k heads-up, 320k checkpoint and continue line): SKILL.md and README.md.

### Tests
- The lean block's pinned hash and the shared context text now pin 240k/320k (they fail on the
  old block).

## [0.11.0] - 2026-12-18

SKILLS-OVERHAUL-51 wave 1: landing pages took 269 min / 189 M cache-read (median); the budget is 150 / 110 for M.

### Changed
- One fresh reader after the build (phase 4), never one per phase: each phase end runs the look check, the code gates
  and `self_check.py` and fixes a failure on the spot. One reader pass; its fixes re-checked by the scripts; a second
  reader only for a blocker or major. The 1440/390 look pair goes to the lead before QA.
- QA scope = the task's change; unrelated minor findings are not reported (no "Findings (not touched)" list); a
  serious or major one is one line; paperwork is never a finding.
- Context watch: heads-up at 150k, checkpoint and clear past 200k (was 60% / 80%).

### Added
- The lean rules block (SKILL.md), the same 9 rules as zoho-command-center, convert-to-wordpress and
  figma-to-wordpress.

### Fixed (QA pass 1 of the release)
- Rule 9: a landing page's deploy is a go-live and keeps its own go; lean rule 6 (one go) does not cover it.
- Rule 11: RUNNING only while the chat's own subagent works, never a shell job (lean rule 9, item 49).
- README: a context checkpoint past 200k, not at 80%.

## [0.10.0] - 2026-12-18

Release 8B (SKILLS-RELEASE-8B-1218): convert-to-wordpress 0.22.0's lead-email standard and the three code rules,
pointed to by name, never copied; SKILL.md trimmed.

- **The lead-email standard (item 37):** every lead form's lines of convert-to-wordpress's
  `references/forms-email.md` > The lead-email standard: pass/fail lines go in checks.md (`references/qa.md` > The
  fresh reader, `references/php.md` > Phase 3, `references/nextjs.md` > Phase 3); proof: Next.js `npm run
  test:lead` and `lead_email_check.py` on the dry-run email, PHP the dry-run mail in `storage/mail/` checked with
  cwp's `scripts/report/lead_email_check.py`, and each live test lead saved and checked the same way
  (`references/qa.md` > Live checks). A PHP lead email that ignores the site's branding or the lead's source now
  fails at phase 3. `scripts/form-check.mjs` and the live test lead open the page with the standard's paid address
  (`utm_source=google&utm_medium=cpc&utm_campaign=Test&gclid=TEST`; was qa / test / launch), so `--expect paid`
  passes on a correct lead.
- **DRY, KISS, SOLID's S (item 31):** SKILL.md rule 13 gains DRY (no copied block over about 10 lines), KISS (no
  option, wrapper or abstraction nobody asked for) and one job per function, component or file, with a pointer to
  zoho-command-center's `references/code-quality.md` > DRY, KISS and SOLID (S); the fresh reader checks them every
  phase (zoho's `scripts/dup_check.py` when installed, else read).
- **SKILL.md trimmed** from 14,969 to 14,201 bytes after the additions, same rules (each cut sentence points to
  where its rule lives); `tests/caps.py` SKILL_CAP lowered to 14,360; qa.md, php.md and nextjs.md caps raised by
  the pointers.
- **Tests:** `tests/test_release_0100.py` (7 tests, all failing on 0.9.0): the pointers, the checker per proof,
  the three code rules, the trim.

## [0.9.0] - 2026-12-14

Release 7 (SKILLS-RELEASE-7-1214): connected work and the context watch inside long steps, the same rules as
zoho-command-center, convert-to-wordpress and figma-to-wordpress.

- **Connected work (shared rule):** work connected to the task that we can do ourselves (no client, SEO team or
  CXM) is done inside the task: at the plan under its own "Connected work" heading (`references/start.md` > The
  plan, and the plan-ready report), after the go when small and reversible as "Connected fixes" in notes.md and the
  report (SKILL.md > Live and the report, `references/qa.md` > Live checks), else a re-plan. Not connected stays
  "Findings (not touched)" (`references/nextjs.md` > Phase 2: sections, cleaned up, the look kept). The fresh
  reader keeps its scope lock; the task tab may take a small, reversible connected item from its list into the fix
  pass (`references/qa.md` > QA scope).
- **Context watch inside long steps (shared rule):** the context % is read also after each helper or subagent
  returns and about every 10 tool calls inside one long step; at 80% the stop comes at the next safe point, even
  mid-step (SKILL.md rule 12).
- **Tap targets (one rule):** under 24x24 px is a hard fail (WCAG 2.2 AA, what responsive.mjs and check.mjs test);
  under 44 px is a look note only, never a fail (`references/qa.md` > Responsive QA).
- **Tests:** shared blocks for the connected-work rule, the readers' scope lock, the context watch and the tap
  rule; size caps raised by the added text (`tests/caps.py`).

## [0.8.0] - 2026-12-12

The review release (SKILLS-REVIEW-1212 findings 2-4, 6-9, 11): scripts that no longer crash or miss what readers
checked by hand, the shared responsive script, one value per rule, tests that check behaviour. No file renamed, no
command or option removed.

- **self_check.py (F11):** new rows for a Next.js app's own source: no page-level `'use client'`, no `console.log`,
  no raw `<img>` in components, no Google Fonts link, no hard-coded tracking ID (GTM, GA4, Google Ads, a Meta
  pixel); the headers row also wants `Permissions-Policy` and a `Content-Security-Policy` (Report-Only counts) and
  names what is missing.
- **UTF-8 output (F3):** `self_check.py`, `live_check.py` and `add_php_mail.py` print UTF-8 on a Windows pipe
  (cp1252 crashed on page text and paths). `baseline.mjs` and `form-check.mjs` find Playwright in the project, then
  the global one (`npm root -g`), and print a FIX line on exit 2; Playwright is no longer added to the client's
  package.json (`references/nextjs.md` > Phase 1: setup). The look check's text follows figma-to-wordpress 0.12.0's
  check.mjs (a missing render or spec is an issue with its reason; `srcset` images are measured right).
- **Responsive QA (F4):** one run of figma-to-wordpress's `scripts/responsive.mjs` (0.12.0 or later) at 390, 768 and
  1440 replaces the pasted snippet (`references/qa.md` > Responsive QA keeps a pointer line).
- **QA scope (F2) and rule lists (F9):** the fresh reader's brief opens with the shared scope-of-findings line; the
  plan turns a task's rule list (banned words, compliance phrases, PII patterns) into one grep check, and the
  attribution and PII cleaner comes from the starter (`references/start.md`).
- **Attribution (F6):** the standard is the starter's code and its lead test; convert-to-wordpress's
  `references/forms-email.md` only for what they leave open (SKILL.md, `references/nextjs.md`).
- **One value per rule (F7):** at 80% the work goes on in the same tab after a clear (was "Open a new tab"); QA
  budget about 15/40/80 tool calls (S/M/L); a cheaper model only for the read-only reader, never for an L task.
- **Tests (F8):** the wording tests (`test_guard.py`, `test_guard_022.py`, `test_qa_030.py`, `test_faster_qa_060.py`,
  `test_lean_release.py` and the wording parts of two others) are replaced by `tests/test_skill.py` (size caps in
  `tests/caps.py`, every pointer resolves with figma-to-wordpress's `tests/pointers.py`, shared blocks identical, no
  old value back, must-keep hard-rule phrases), `tests/test_encoding.py` (a cp1252 run of every Python script) and
  `tests/test_playwright.py`. Two stale pointers fixed (`baseline.mjs` named "nextjs.md > Setup").

## [0.7.0] - 2026-12-12

The lean release: slim text, stay inside the task, right the first time. Documentation and tests only; no script
changed, no file renamed, no command or option removed.

- **Slimmer skill text (item 18):** the dated history tags and origin stories ("(0.6.0, the lead, 12 Dec 2026:
  ...)") left the references; each is kept word for word under "Rule history (moved from the skill text in 0.7.0)"
  at the end of this file. Start step 2 points at rule 2 instead of saying it again. SKILL.md 14,682 -> 14,583
  bytes; one byte cap for every size test (`tests/caps.py` `SKILL_CAP = 14730`, was 14,820 to 14,840).
- **Stay inside the task (item 21):** "Findings (not touched)" holds only what was seen while doing the task, never
  searched for. The fresh reader reports nothing outside its locked scope except at most 3 one-line items it
  happened to see, never into a fix pass (`references/qa.md` > QA scope, The fresh reader). Recommended additions at
  the plan: one line from what the task already knows, never a review of the five areas (SKILL.md > Start,
  `references/start.md`, the plan's proof line); the attribution standard stays built by default.
- **Right the first time (item 22):** build to the checklist: the plan's pass or fail lines run after each section,
  a failing line fixed on the spot; every deliberate difference from the designer's page, Figma or the task is
  written as a decision when it is made, so QA does not flag it (`references/qa.md` > The look check). A content
  task may prove its text with the zoho-command-center skill's shared `scripts/doc_check.py`, in any AI tool
  (`references/qa.md` > QA sized to the task).
- Tests: `tests/test_lean_release.py` (every edited rule's operative words, no dated tag left, every moved tag in
  Rule history, the items 21 and 22 lines); older tests point at the new lines and the one cap.

## [0.6.0] - 2026-12-12

Faster QA without lowering quality (the lead, 11 and 12 Dec 2026; convert-to-wordpress 0.18.0 and figma-to-wordpress
0.10.0 have the same rules). On real tasks the read-only reader re-ran every check the build had already proved, a
page on an existing template got the full three-width sweep, decisions already logged came back as findings, and one
task ran about nine QA passes because each pass searched wider. Documentation and tests only; no script changed.

### Item 17: faster QA

- **Proves, not repeats** (`references/qa.md` > The fresh reader): the reader first proves the evidence it is given
  is real (the script summaries and JSON in `_landing/qa/`, the phase's `Pass|Fail` lines: the output exists and says
  what is claimed). Weak evidence: no output, a check that cannot fail, output that does not match. It re-runs only
  the risky items (forms, payments, tracking, SEO tags, live status), weak lines, the visual check and speed, plus one
  or two strong lines as a sample; a sample that does not reproduce is a finding, and then it re-runs everything.
- **QA sized to the task** (> Responsive QA, and the reader's brief): the full run after phase 4 stays the one full
  sweep at 1440, 768 and 390. A change after launch that is a page or content on an existing template: 1440 and 390
  only, about 15 tool calls. A layout, template, CSS, header or footer change: 768 too.
- **Decisions for the lead:** plan or notes decisions logged before the pass started, and wording, tone or judgment
  items that break no rule, check or source line, are one line each for the lead, never findings. Still a finding: a
  decision that breaks a hard rule, security, a form or the page; one logged after the pass started; source text not
  copied 1:1 with no logged decision.
- **QA in the background:** while the reader runs, the chat drafts its stop report; nothing is shown as done before
  the loop ends.
- **Pass 2 re-checks only pass 1's findings** and what their fixes touched; anything new goes on one "Seen after
  pass 1" list for the lead (something serious named first), never a new finding or pass.
- **Pass 1, then only what needs it (at most 3)** (the loop paragraph, > QA scope, > What each phase must prove, the
  SKILL.md phase table and QA paragraph): pass 1, the full run, always; 0 is QA 0, with no pass 2. Otherwise one fix
  pass and one re-check. Re-check 0: QA 0. Real
  errors that would reach the client left (wrong text, a broken link, a form, the layout): fixed, and pass 3
  re-checks only those; never for wording or judgment items. Then what is left goes to the lead in one list, each
  with the proposed fix; the lead's word decides (fix and the chat's own check, no further reader; or accept as
  `decided`). Every pass after pass 1 reads only what it re-checks.
- **Every tool** (`references/other-tools.md` > Any other tool): an agent with no line of its own (e.g. Muse Code)
  runs the fresh reader as a read-only subagent if it has one, else a new chat with the same brief; the rules stay in
  `references/qa.md`, tool-neutral.
- **Not checked:** the reader's reply and the report's "what is not checked" name any assumption the result rests on;
  no list of the files read.
- Tests: `test_faster_qa_060.py`.

## [0.5.0] - 2026-12-11

Global values (the dev meeting, 11 Dec 2026): a value shown in more than one place (phone, email, a price, the hours)
is written once and shown everywhere through a token, `{phone}`, so one change shows on every page. The same token
names as convert-to-wordpress 0.17.0 and the PHP landing boilerplate v2.4.0; the names live in one place per stack.

### Added

- Next.js starter: `values` in `src/content/site.ts` (custom global values) and `src/lib/tokens.ts`
  (`tokenMap()`, `applyTokens()`): built-ins `{phone}`, `{tel}`, `{email}`, `{year}` from `site`; a built-in wins over
  a custom value of the same name; an unknown token stays as typed so QA sees it. The sample page and its metadata
  use it. `npm run test:tokens` (9 checks), also in the check workflow.
- `references/nextjs.md` > Global values: content and SEO text use the token, never the typed value. `references/qa.md`
  lists `test:tokens` with the other gates.

## [0.4.0] - 2026-12-11

The company's new attribution standard, as convert-to-wordpress 0.16.0 has it. Clients read the lead email first,
and the old "Lead Attribution" table of eleven rows told them little: the new email says how ready the visitor is
(the intent score), where the lead came from and what the visitor did before enquiring. The auto-reply gets value
blocks, and the PHP landing boilerplate's handler sends the same email and an auto-reply from its v2.3.0.

### Changed

- The lead form posts one `attribution` field (JSON) instead of 30 hidden fields; the server reads only that field,
  so a forged plain field never counts (`src/lib/attribution.ts`, `src/app/api/lead/route.node.ts`).
- `src/lib/attribution.ts`: one browser record (`kitwp_attr`) with the first and latest touch, each kept 90 days
  from its own time, and the journey since the last enquiry: visits, engaged time, pages viewed, the last 20 page
  names, device, clicks and earlier enquiries. The site's own host with or without www and the referral exclusions
  are never a referrer; a reload is not a new page. Stored visits from 0.3.0 and earlier carry over once.
- `src/lib/lead-email.ts`: the lead email opens with "HOT LEAD · Intent 45/100" (WARM LEAD 20 to 39, NEW LEAD
  under 20), then the form's rows without the "Sent from ... on ..." line, then "Where this lead came from" (Source,
  Campaign, Keyword, Ad, Landing page, Referral URL, First visit) and "What they did" (visits, engaged time and
  pages, Path, Device, Clicked, Sent from in the site's time zone, Previous enquiry); a row without a value is left
  out. The landing page is a link only on the site's own host; the plain-text part ends with the lead record.
- `src/lib/attribution-server.ts`: the standard's checks, the eleven record values (Lead Source is now the channel
  label, "Paid Search (Google Ads)") and the new columns, every value spreadsheet-safe.
- `src/lib/attribution-fields.ts`: the names, the nine channel rules with the platform from the click id (ttclid
  and li_fat_id added), and the intent score, shared by the browser and the server.
- `generate_lead` carries `lead_channel` and `intent_score`.
- `scripts/self_check.py`: checks the one `attribution` field and the lead email's sections and rows in order,
  instead of the hidden names and the eleven labels; `scripts/form-check.mjs` reads the one field and checks
  `lead_channel` and `intent_score`.
- The PHP landing boilerplate is pinned at v2.3.0 (SKILL.md, `references/php.md`, `scripts/add_php_mail.py`, the
  READMEs): its handler now sends the auto-reply with the badge, so the recorded gap is gone.
- SKILL.md rules 4 and 5 and Done means, `references/qa.md`, `references/start.md`: the new email format in place
  of the eleven rows; SKILL.md is smaller than 0.3.0.

### Added

- `src/content/site.ts`: the `attribution` settings (days, consent, page names, referral exclusions, click names,
  platforms, host lists, intent weights, words and labels), used by the browser and the server; the auto-reply's
  value blocks in `leadForm.autoReply` (rating text and reviews link, up to 4 services, up to 2 next steps), each
  left out while empty. The visitor's name is capped at 40 characters and never in the subject.
- `references/nextjs.md` > Upgrading a landing site on the 11-field block: the files to copy, the new `site.ts`
  keys, then one test lead.
- `scripts/lead-test.mjs`: the intent line, the two sections and their row order, no Page or Received row, the
  nine channel rules, a forged plain field, an off-site landing page, spreadsheet-safe values, no script data, the
  auto-reply's value blocks empty and set, no visitor name in its subject.
- `tests/test_attribution_040.py`: the field contract, the settings, the email format, the record, the auto-reply
  blocks, self-check and form-check on the new contract, the v2.3.0 pin, the docs and the version.

### Fixed

- `scripts/add_php_mail.py` (static export) now copies `config/lead-email.php` and `config/autoreply.php`, which the
  v2.3.0 handler requires, and refuses a handler that requires a file it did not copy.
- `LeadForm.tsx` posts a hidden `form_name` (`site.ts` `leadForm.name`), so the PHP handler's "Sent from" names the
  form as the API route does.
- A recent paid click is no longer lost when the first visit expires: each touch has its own 90 days.
- Personal values in a landing address (a parameter named for an email, phone or name) are removed, not only
  values holding an "@".

## [0.3.0] - 2026-12-11

Faster QA, same quality. Responsive checks took screenshots per section, per width and per pass (image tokens
multiplied), and QA passes could wander outside the task; both made QA run long.

### Changed

- Responsive QA uses three widths: 1440 (desktop), 768 (tablet), 390 (phone; a Figma source: its mobile frame);
  no other breakpoint sweep. Per page and width: one DOM run to `_landing/logs/` (check.mjs's page rows plus a short
  script for text size, tap targets, stretched images and anything past the edge), then one scaled-down screenshot
  read once for layout, spacing and order. Re-check passes look again only at changed pages (`references/qa.md` >
  Responsive QA, with the script).
- The look check stays in numbers: check.mjs against the designer's original renders at 1440 and 390, overflow at
  768 (`--widths 1440,390 --tol 1440:1,390:2 --sweep 768`: the phone keeps its 2 px box tolerance), a before and
  after check of the same page, not a pixel-perfect pass. A Figma source: its spec lines (`--tol 1440:1,<frame>:2`);
  Figma renders and their pixel diff only when the brief or the lead says
  pixel-perfect.
- `scripts/baseline.mjs`: the default widths are 1440 and 390 (were 1440 and 375).
- SKILL.md: the baseline row, the figma-to-wordpress kit line, rule 3 (numbers; Figma renders only if
  pixel-perfect) and rule 10 (QA's scaled shot per page and width); the QA section names the scope and the three
  widths; the yardstick reads "kept by numbers". Shorter intro and deploy lines, so SKILL.md does not grow.
- `references/start.md` and `references/nextjs.md`: overflow is checked at 390; the README matches.
- `tests/test_guard_022.py`: the version pin moves to the 0.3.0 test.

### Added

- `references/qa.md` > QA scope, fixed before pass 1: the pages, sections or files the task changed or named, plus
  the shared parts they touch (a full build: the page and its thank-you page). Anything outside it goes under
  "Findings (not touched)", never into a fix pass or an option that grows the task; no "A or B" option that adds
  scope; a fix pass adds no pages. The fresh reader gets the scope line.
- The plan (`references/start.md`): `Design skill: none (1:1 guard: the design is the spec)` and the `QA scope:`
  line; the Plan proof lists both.
- `tests/test_qa_030.py`: three widths, no sweep, the baseline default, no pixel diff by default, the scope lock,
  the design skill line, SKILL.md no larger than 0.2.2, the version.

## [0.2.2] - 2026-12-03

hallmark under the 1:1 guard. hallmark (a design skill for new pages) triggers on "build or design something new",
so on a landing page it could restyle the design the build must copy, like impeccable and unslop-anything.

### Changed

- SKILL.md rule 14: a 1:1 build never loads or follows impeccable, unslop-anything or hallmark.
- SKILL.md stays under the last release's size: "(the time from the clock)" is now "(clock time)".
- `tests/test_guard.py`: rule 14 word for word with hallmark.

### Added

- `tests/test_guard_022.py`: hallmark in rule 14, SKILL.md no larger than 0.2.1, the version.

## [0.2.1] - 2026-12-03

The 1:1 guard. The design and anti-slop helper skills (impeccable, unslop-anything) trigger on "landing page",
"audit" and "polish", so they could restyle the designer's look this skill must keep.

### Added

- SKILL.md rule 14: a 1:1 build never loads or follows impeccable or unslop-anything; the source design is the spec.
  security-and-hardening is welcome for forms and uploads; vercel-react-best-practices where the type is Next.js.
- `tests/test_guard.py`: rule 14 word for word, rules 1 to 14, the blocker rule kept, SKILL.md no larger than 0.2.0.

### Changed

- SKILL.md stays under 0.2.0's size: the opening paragraph is one sentence shorter; rule 1 drops "(a subagent with
  no history)" (the QA section says it); rule 10 drops the big-output line (Long output says it); the phases'
  blocker paragraph moves into the QA section's "nothing is fixed now except a blocker" with its meaning.

## [0.2.0] - 2026-12-01

The deploy the way the team does it: Next.js to Vercel; without Vercel, and for type PHP, GitHub to cPanel over
FTPS with the `.env` uploaded by hand.

### Changed

- The Next.js default deploy is Vercel: the GitHub repo imported into a Vercel project, the env values in its
  settings (Production; Preview only when asked), no GitHub deploy workflow (the starter's is deleted there), the
  domain and DNS step, the lead route checked on the Node runtime, Instant Rollback. `references/deploy.md`
  rewritten around the four modes.
- Next.js without Vercel goes to the client's cPanel as a static export plus PHP mail by default (Node on cPanel
  only when the host has it and it is picked); type PHP keeps the boilerplate's workflow. Every cPanel deploy goes
  over FTPS (FTP over TLS, a cPanel FTP account for the site's folder); SFTP with a pinned host key stays an
  option; plain FTP stays refused (no TLS: stop and ask the lead).
- The `.env` of the PHP mail handler and of type PHP is uploaded by hand once; the deploy never uploads or removes
  it, and the skill gives its names and checks it on live.
- The starter's `deploy.yml`: `DEPLOY_PROTOCOL` `ftps` (default) or `sftp`, `DEPLOY_MODE` `export` (default) or
  `standalone`, and the PHP landing boilerplate's names (`DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_PASSWORD`,
  `DEPLOY_PATH`, `DEPLOY_PORT`, `DEPLOY_SSH_KEY`, `DEPLOY_HOST_KEY`) instead of `SFTP_*` and `REMOTE_PATH`; still
  run by hand, never deleting on the server, never uploading a `.env`.
- Intake asks once: Next.js on Vercel (default) or not; for a cPanel deploy, whether the FTP account and folder
  exist. The plan names where the env values live. SKILL.md (not larger), `start.md`, `nextjs.md`, `php.md`, the
  README and the starter's README follow.
- `live_check.py`: `/.env` must answer 401, 403, 404 or 410 after any redirect (a redirect to the file fails).

### Added

- `tests/test_deploy.py`: the Next.js default is Vercel with no workflow, the lead route on Node, FTPS the default
  with plain FTP refused, the boilerplate's names, and no `.env` in the upload; a live-check test for `/.env` behind
  a redirect.

## [0.1.0] - 2026-11-30

The first release: a designer's landing page (vibe-coded Next.js, plain HTML or a Figma design) to a production page
with the same look, a working lead form, the company's lead attribution and tracking, SEO, speed and security, and a
GitHub to cPanel deploy. The same Lean flow as zoho-command-center 3.0.0, convert-to-wordpress 0.14.0 and
figma-to-wordpress 0.6.0, and one form contract with the PHP landing boilerplate v2.1.0.

### Added

- SKILL.md: 13 rules (one chat, the task first, the same look by numbers, one form contract for two endpoints, every
  lead form's standard, best practice, secrets out, straightforward, live after the go, spend less, never stop
  silently, context watch at 60% and 80% with the continue line, clean code), long output to `_landing/logs/`, the
  start and the plan gate in the chat, two types (Next.js, the PHP landing boilerplate) and four deploy modes,
  phases 1 to 7 with QA by a fresh reader and the loop until 0, live checks, project files, done means.
- References: `start.md` (intake, inventory, plan, plan-ready report), `nextjs.md` (setup from the designer's app,
  the starter's pieces, clean-up rules that keep the look, form, build-time and run-time values, SEO, speed,
  security), `php.md` (the boilerplate v2.1.0 by its README, sections into partials, its form and handler, the
  handler behind a static export), `deploy.md` (modes, the deploy key and pinned host key, host settings including
  the host's own `.htaccess` blocks and Force HTTPS, rollback by commit), `qa.md` (the look check with Figma renders
  in `_landing/`, code gates, the fresh reader, findings, phase proof, live checks), `other-tools.md`.
- Scripts: `baseline.mjs` (the designer's original sections rendered at 1440 and 375, in the file names
  figma-to-wordpress's `check.mjs` reads), `form-check.mjs` (the lead form in a real browser on a local site: every
  campaign tag and click id in, all 28 hidden attribution fields filled and carried back, a test lead, the thank-you
  page, one `generate_lead`, none after a refresh), `add_php_mail.py` (the boilerplate's handler and its includes,
  read at a tag with `git archive`, into a static export's `php/`, keeping the site's `config.php` and data file), `self_check.py` (the local gate; passes the boilerplate as shipped: `robots.php`, placeholder env lines),
  `live_check.py` (HTTP checks on live, including a reCAPTCHA site key and a robots.txt that blocks nothing).
- The Next.js starter (`assets/nextjs-starter/`): Next 16, React 19, TypeScript, Tailwind 4, exact versions and a
  lock file; the lead API route (zod, honeypot, reCAPTCHA v3, a size-capped body, nodemailer over SMTP, a dry-run
  mode) with the boilerplate's field names, env names, JSON answers and codes, and limits (5 sent leads and 30 posts
  per address per 10 minutes); reCAPTCHA required on live (no secret: every lead refused, as the boilerplate);
  `SITE_TIMEZONE` checked (a wrong zone falls back to UTC); every error in the contract's shape; the company
  attribution standard ported from convert-to-wordpress (same storage keys,
  same eleven fields and order, the email table); the branded lead email and auto-reply with the agency badge; a
  noindex `/thankyou/` with `generate_lead` (also to gtag and fbq when loaded directly, waiting for them up to
  10 seconds); `/form-error/` for posts
  without JavaScript, and the boilerplate's `?form_error` answer shown when the page loads; Metadata API,
  `sitemap.ts`, `robots.ts`, JSON-LD; GTM, GA4 and Meta Pixel from the environment; security headers with HSTS and
  a CSP in Report-Only; three build modes (`next start`, a cPanel Node app, a static export posting to the
  boilerplate's `partials/form.php`, with its `.htaccess`); a package gate that also checks `server.js` and every
  lead form's target; an end-to-end lead test (31 checks, three server set-ups); a GitHub to cPanel workflow (SFTP, pinned host key, a
  `ref` input for rollbacks, nothing deleted on the server).
- Tests for the skill's shape, the starter, `self_check.py`, `live_check.py` and `add_php_mail.py`; the `check`
  workflow also lints, type-checks, builds and lead-tests the starter in all three modes; the `release` workflow
  (with the skill zip for claude.ai and the desktop app) and the release guard, which also passes a first release.

## Rule history (moved from the skill text in 0.7.0)

The dated tags and origin stories that were in the skill text, word for word, by file and rule. The rules
themselves stay in the skill with their operative words.

- references/qa.md > QA sized to the task: (0.6.0, the lead, 11 Dec 2026: a real task's QA took 20 minutes on one page built on an existing template)
- references/qa.md > The fresh reader > Proves, not repeats: (0.6.0, the lead, 11 Dec 2026: a real task's reader re-ran all 19 checks the build had already proved)
- references/qa.md > The fresh reader > Pass 2 checks only pass 1's findings: (0.6.0)
- references/qa.md > The fresh reader > Decisions for the lead, not findings: (0.6.0, the lead, 11 and 12 Dec 2026: on a real task 3 of 4 findings were decisions already logged; another counted wording as findings)
- references/qa.md > The fresh reader > Not checked: (0.6.0)
- references/qa.md > The fresh reader > the loop: 0.6.0,
- references/qa.md > Pass 1, then only what needs it (at most 3): (0.6.0, the lead, 12 Dec 2026: a real task ran about nine QA passes in three chats, because each pass searched wider; then "1 pass diba? if kailangan then 2 and if reallyneede 3 dun palang diba?")
- references/qa.md > QA in the background: (0.6.0)
- references/other-tools.md > Any other tool: 0.6.0,
