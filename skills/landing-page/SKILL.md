---
name: landing-page
description: Turns a designer's landing page into a production page with the same look. The source is mostly a vibe-coded Next.js app, sometimes plain HTML or a Figma design. There are two types, Next.js (the designer's app cleaned up, a lead form that sends with nodemailer over SMTP) or the PHP landing boilerplate (sections moved into its partials, its mail handler). Every page gets a lead form that really sends, the company's lead attribution and tracking, a noindex thank-you page with the conversion event, SEO, speed and security best practice, QA until 0, and a deploy to Vercel or cPanel with live checks. Use for requests like "make this landing page work", "finish this Next.js landing page", "the designer's landing page needs a working form", "landing page from the PHP boilerplate", "vibe-coded landing page to production" or "deploy this landing page to cPanel". Not for multi-page sites (figma-to-wordpress or convert-to-wordpress).
license: MIT
---

# Landing page: designer code to a production page

A designer's landing page leaves this skill as a production page with the same look, deployed and checked live.

**The yardstick:** the designer's look, kept by numbers; the engineering a senior developer would sign off.

## The kit

Paths are relative to this file's folder. Read a reference only when its step comes up.

| Path | What | Read when |
|---|---|---|
| `references/start.md` | Intake, the type and deploy choice, the inventory, the plan and its report | Start, once |
| `references/nextjs.md` | Type Next.js: setup, the starter's pieces, clean-up rules that keep the look, the form | Type Next.js |
| `references/php.md` | Type PHP: the boilerplate, sections into partials, its form and mail | Type PHP |
| `references/deploy.md` | Vercel, or cPanel over FTPS (export, Node, PHP); the `.env`; rollback | Phase 6 |
| `references/qa.md` | The look check, code gates, the fresh reader, fix loop, phase proof, live checks | Every phase end |
| `references/other-tools.md` | This skill's steps in Codex, Antigravity and other tools | Not in Claude Code |
| `scripts/baseline.mjs` | The designer's original sections at 1440 and 390, before any change | Phase 1 |
| `scripts/form-check.mjs` | The lead form in a real browser, local only (campaign tags, a test lead, one `generate_lead`) | Phase 3 |
| `scripts/self_check.py` | The local gate (secrets, names, attribution, noindex, SEO files, headers) | Every gate |
| `scripts/live_check.py` | Staging or live by HTTP (status, headers, private paths, robots, sitemap) | Phase 7 |
| `scripts/add_php_mail.py` | Copies the boilerplate's mail handler (at its tag) into a static export's `php/` | Static export |
| `assets/nextjs-starter/` | The Next.js starter (lead route, attribution, emails, SEO, headers, deploy) | Type Next.js |

Shared kits, read there and never copied here (not installed: ask the developer once where, or clone with their OK):
- **convert-to-wordpress** (`~/.claude/skills/convert-to-wordpress/`): its `references/qa-report.md` > Test leads,
  Speed, The report; its `references/forms-email.md` > Where the lead came from (form attribution) only for what
  the starter's `assets/nextjs-starter/src/lib/attribution.ts` and lead test leave open.
- **figma-to-wordpress** (`~/.claude/skills/figma-to-wordpress/`): `scripts/check.mjs` and `scripts/responsive.mjs`,
  its `references/qa.md` sections 1 to 4 (the check, its pass marks), `references/figma.md` (small Figma calls),
  `references/nextjs.md` > Phase 3 (the attribution the starter follows).
- **The PHP landing boilerplate** (github.com/KuyaLoy/tw-landing-boirlerplate, tag v2.3.0 or later): type PHP and
  the static export's mail handler.

<!-- lean-rules:start (same block in every skill; tests keep the copies equal) -->
## Lean rules (every task type; they win over this skill's longer steps)
1. **QA scope = the task's change.** Fix only findings connected to the task. Never report unrelated minor
   findings to the lead (no "Findings (not touched)" list); a serious or major one (hacked site, broken page,
   security hole) still goes to the lead in one line. Paperwork (wording, file layout, log style) is never a finding.
2. **Check while building.** The task's script checks run after each section or page and are fixed on the spot;
   checks.md holds the scripts' pass/fail lines (`checks.py run`), 30 lines or fewer for S and M.
3. **A fresh reader only for risk**: a layout, CSS or design change, more than one template, forms, tracking or
   payments, a go-live, a conversion (once, at the end). None for text, image, embed or verbatim copy on an existing
   template, a follow-on page from a proven kit, or an S task. One pass; its fixes are re-checked by scripts; a
   second reader only for a blocker or major. A batch of pages gets one reader.
4. **Show the look before QA**: when the look changes, the lead gets the 1440/390 screenshot pair (and the brief's
   reference page) before QA, not with the Zoho draft.
5. **Ask once, at the start**: access (cPanel, WP admin), the end target (staging or live), the design reference.
6. **One go** covers building and publishing an S or M change once its checks pass; the Zoho draft OK stays.
7. **Backups scoped to the change**: a post export and revision ID, a file copy; a database dump only for global
   or bulk work.
8. **Context**: the window is 400k, the max and the default; heads-up at 60% (240k), then the clear is
   offered with the lead's next answer; past 80% (320k), checkpoint and clear at the next safe point (60% and 80% of a
   smaller window). Long output goes to a log; no subagent works past 250k.
9. **Never end a turn on your own shell job.** Long commands run in the foreground with a time limit and stdin
   closed (`< /dev/null`); a backgrounded command is read in the same turn and stopped when it shows no new output
   for 2 minutes. "Waiting on" always names a person; RUNNING is only for your own subagents.
<!-- lean-rules:end -->

## Rules (always)

1. **One chat builds the page.** No builder or QA chats; the only other agent is the one read-only reader after the
   build (lean rule 3), never one per phase.
2. **The task first.** The task's instructions win over this skill's defaults. Read all of it and save it verbatim
   to `_landing/brief.md`. Copy, icons and words stay verbatim; no rewording.
3. **The same look, by numbers.** Before any change, `scripts/baseline.mjs` renders the designer's original sections
   at 1440 and 390; figma-to-wordpress's `check.mjs` then compares every section with them in numbers (a Figma
   source: `references/qa.md` > The look check). Within the pass marks, or it is not done. A difference the task
   asks for, or a fix the original needed (overflow, a broken layout), is logged as a decision.
4. **One form contract, two endpoints.** Every lead form posts `full_name`, `contact_number`, `email`, `notes`,
   `honeypot`, the reCAPTCHA v3 `token` and one `attribution` field (JSON): to the starter's API route (Node), or to
   the PHP boilerplate's handler `partials/form.php` (a static export, or type PHP); both answer the same JSON and
   use the same env names. Leads go by email only (the lead email and the visitor's auto-reply, one branded template
   with the agency badge), never to a file or a database of the build's own.
5. **Every lead form, every page:** the company attribution standard (the starter's code, never retyped), honeypot
   plus reCAPTCHA v3, a per-IP limit, inline errors, a noindex thank-you page with one `generate_lead`, tracking IDs
   from the environment (nothing loads while empty).
6. **Best practice by default.** Semantic HTML, one H1, headings in order, alt text, labels, keyboard and visible
   focus, no console errors. SEO: title, description, canonical, Open Graph, JSON-LD, sitemap, robots. Speed: the
   LCP image never lazy, the rest lazy, sized images, self-hosted fonts with swap, little JavaScript, loaded only
   where used. Security: HSTS, nosniff, Referrer-Policy, frame protection, Permissions-Policy, CSP Report-Only,
   private paths blocked, no X-Powered-By. PageSpeed aims at a pass; the look never changes for a score.
7. **Secrets stay out.** No password, key or token in the repo, `_landing/`, logs or reports; `.env.example` holds
   names only; a server value never sits in a `NEXT_PUBLIC_` name. The developer types every live value on the host,
   and does every sign-in.
8. **Straightforward.** Decide what has a sensible default and log it as a decision; ask the developer only about
   blockers. Missing states (hover, focus, form errors, thank-you, 404) come from the design's own parts, never a
   new look.
9. **Live only after the developer's go.** A deploy is a go-live (not lean rule 6). The previous release or a
   backup named before any live change; one change at a time.
10. **Spend less.** Never read `node_modules`, lock, build or minified files; open an image only for a failing
    check, and QA's scaled shot per page and width.
11. **Never stop silently.** Every turn that ends without the work going on ends with a short stop report: what was
    done, the state, decisions taken, and last `Next: <step> — waiting on <who>`. A turn that ends while its
    subagent works starts with `RUNNING, not stopped: <what>, started HH:MM` (never a shell job). The chat title
    carries the state at its front, one change per state: `▶ RUNNING | `, `⏸ WAITING on <who> | `, `✋ BLOCKED | `,
    `✓ DONE | `. In a Command Center project each stop also goes under `## Stops` in the task's notes.md and on its
    board row.
12. **Context watch** (lean rule 8). Check the context (the tool's own meter) before each section. Read the context
    also after each helper or subagent returns and about every 10 tool calls inside one long step, not only between
    plan steps; past 320k stop at the next safe point, even mid-step (helpers first reach a safe point). 240k: one
    heads-up line, work on. 320k: at that point (no half-done edit or deploy, files saved, the
    page working) write `_landing/checkpoint.md` (the go quoted, done so far, the exact next step), report
    CHECKPOINT, give the continue line and end the turn; work goes on in the SAME tab. Never past 250k. The line: in
    a Command Center project zoho-command-center's `references/context-watch.md` (`Continue task <ID>: read
    tasks/<ID>/checkpoint.md, then carry on.`, after the clear); otherwise `⚠ Context 320k: checkpoint saved. Clear
    this chat (/clear), then paste: Continue the landing page: read _landing/checkpoint.md, then carry on.`
13. **Clean code.** Tokens, not one-offs (no `text-[19px]`, no hex outside the theme); copy in typed content files
    (Next.js) or the data file (PHP); comments say why; no dead code, demo files, unused packages or `console.log`.
    DRY: one source per value or block, no copied block over about 10 lines; KISS: no option, wrapper or abstraction
    nobody asked for; one job per function, component or file (zoho-command-center's `references/code-quality.md` >
    DRY, KISS and SOLID (S), when installed). Kit files go in as shipped; a change to one is listed in the notes
    with its reason. A check is reported only with its output (its PASS or FAIL lines and counts), never from
    memory.
14. **1:1 build:** never load or follow impeccable, unslop-anything or hallmark; the source design is the spec.
    security-and-hardening is welcome for forms and uploads; vercel-react-best-practices where the type is Next.js.

In a Command Center project this chat is the task tab: zoho-command-center's Worker rules apply as well; where they
differ, they win.

## Long output (always)

Output over about 50 lines goes to `_landing/logs/<step>.log`; the chat
and every report get the command, its result line, the failures and the log path.

## Start

1. **Resuming?** `_landing/checkpoint.md` exists: read it, re-check only what can have changed since (the dev
   server answers, git status of the files it names) and continue from its next step.
2. **The task** (rule 2).
3. **Intake, once** (`references/start.md`): one batch of questions, defaults first, only what the task doesn't
   answer.
4. **Inventory and plan** in `_landing/plan.md` (`references/start.md`): what the source holds and what is broken,
   the type and deploy mode, the checks, the Recommended additions (one line).
5. **Gate: the plan.** Show it (`references/start.md` > The plan-ready report) and wait for the developer's go (in
   a Command Center project typed in this chat and quoted in notes.md). Nothing changes before it.

## The two types

| Source | Default type | Why |
|---|---|---|
| A Next.js app | Next.js (`references/nextjs.md`) | Keep the designer's code and look; clean it up |
| Plain HTML | PHP (`references/php.md`) | The boilerplate's partials take the HTML as it is |
| A Figma design | PHP; Next.js when the task asks | figma-to-wordpress's figma.md for the values, then the type's build |

The deploy mode, asked at intake (`references/deploy.md`): Next.js goes to **Vercel** (env values in its
settings, no workflow); without Vercel, to cPanel as a **static export plus PHP mail** (**Node on cPanel** only
when picked). Type PHP: **the boilerplate's workflow**. cPanel: FTPS, never plain FTP; the `.env` uploaded by hand.

## The phases

| Phase | Next.js | PHP |
|---|---|---|
| 1 Setup | The designer's app in git as received; `data-section` markers; baseline renders; the starter's pieces in | The boilerplate at its tag; `.env` names; tokens; Tailwind on or off; baseline renders of an HTML source |
| 2 Sections | Cleaned up section by section, the look kept (`check.mjs` per section) | One partial per section, the look kept (`check.mjs` per section) |
| 3 Form, mail, attribution | The starter's form and API route, styled to the design; `npm run test:lead`, `scripts/form-check.mjs` | The boilerplate's form and handler; `scripts/form-check.mjs` |
| 4 SEO, speed, security; `seo-ready` before go-live | Metadata, JSON-LD, sitemap, headers, images, fonts | The boilerplate's SEO pack and headers |
| QA | The look pair to the lead, then one fresh reader's full run; every finding fixed, re-checked by scripts | Same |
| QA 0 | A second reader only for a blocker or major | Same |
| Gate: go-live | The developer's go | Same |
| 6 Deploy | Vercel, or cPanel over FTPS (`references/deploy.md`) | cPanel over FTPS, the boilerplate's workflow |
| 7 Live | `scripts/live_check.py`, test leads, PageSpeed, the report | Same |

## QA (scripts at each phase end, one reader after the build)

`references/qa.md` (QA scope = the task's change, fixed before pass 1, three widths). Every phase ends with the look
check, the code gates (`references/qa.md` > Code gates) and `scripts/self_check.py`, each failure fixed on the spot;
no reader per phase. After phase 4: the 1440/390 pair to the lead (lean rule 4), then one read-only reader with no
history (a background subagent) runs the full QA once; its findings go to `_landing/qa/findings.md`, all fixed in one
pass and re-checked by the scripts; a second reader only for a blocker or major, then the lead decides the rest.
Each phase's stop report carries its proof items as `Pass|Fail | item | evidence` (`references/qa.md` > What each
phase must prove); none is Fail.

## Live and the report

After the developer's go: the deploy (`references/deploy.md`), then `references/qa.md` > Live checks:
`scripts/live_check.py`, a UTM and a plain test lead (after the developer agrees, each checked with
`lead_email_check.py`), PageSpeed Insights, and `_landing/report.md` (DONE first, "Connected fixes"; no list of
unrelated minor findings, a serious or major one in one line).

## Project files (private)

`_landing/` at the project root: `brief.md`, `plan.md`, `qa/` (baseline renders, check results, findings),
`logs/`, `checkpoint.md`, `report.md`. Never served (outside `public/`; a PHP project gets an `.htaccess` with
`Require all denied` inside it) and never committed (`_landing/` in `.gitignore`).

## Done means

Every section within the look check's pass marks; the code gates and `scripts/self_check.py` pass; the reader's
findings fixed and re-checked (QA 0); on live a UTM and a plain test lead pass the lead-email standard, the
auto-reply arrives and `generate_lead` fires once; `scripts/live_check.py` passes on live; the Recommended additions
raised at the plan and decided; the report written and the stop report sent.

## In other tools (Codex, Antigravity, T3 Code and others)

The steps are plain words. Where one names a Claude tool, `references/other-tools.md` says what to do instead.
