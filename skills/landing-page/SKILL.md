---
name: landing-page
description: Turns a designer's landing page into a production page with the same look. The source is mostly a vibe-coded Next.js app, sometimes plain HTML or a Figma design. There are two types, Next.js (the designer's app cleaned up, a lead form that sends with nodemailer over SMTP) or the PHP landing boilerplate (sections moved into its partials, its mail handler). Every page gets a lead form that really sends, the company's lead attribution and tracking, a noindex thank-you page with the conversion event, SEO, speed and security best practice, QA until 0, and a deploy to Vercel or cPanel with live checks. Use for requests like "make this landing page work", "finish this Next.js landing page", "the designer's landing page needs a working form", "landing page from the PHP boilerplate", "vibe-coded landing page to production" or "deploy this landing page to cPanel". Not for multi-page sites (figma-to-wordpress or convert-to-wordpress).
license: MIT
---

# Landing page: designer code to a production page

A designer's landing page leaves this skill as a production page with the same look: a lead form that really
sends, the company's lead attribution and tracking, SEO, speed and security done right, deployed to Vercel or cPanel
and checked live.

**The yardstick:** the designer's look, kept by numbers; the engineering a senior developer would sign off.

## The kit

Paths are relative to this file's folder. Read a reference only when its step comes up.

| Path | What | Read when |
|---|---|---|
| `references/start.md` | Intake questions, the type and deploy choice, the inventory, the plan and its report | Start, once |
| `references/nextjs.md` | Type Next.js: setup, the starter's pieces, clean-up rules that keep the look, the form | Type Next.js |
| `references/php.md` | Type PHP: the boilerplate, sections into partials, its form and mail | Type PHP |
| `references/deploy.md` | Vercel, or cPanel over FTPS (export, Node, PHP); the `.env`; rollback | Phase 6 |
| `references/qa.md` | The look check, code gates, the fresh reader, the fix loop, phase proof, live checks | Every phase end |
| `references/other-tools.md` | This skill's steps in Codex, Antigravity and other tools | Not in Claude Code |
| `scripts/baseline.mjs` | Renders the designer's original sections at 1440 and 390 before any change | Phase 1 |
| `scripts/form-check.mjs` | The lead form in a real browser, local only: campaign tags in, a test lead, one `generate_lead` | Phase 3 |
| `scripts/self_check.py` | The local gate: secrets, env names, form names, attribution, noindex, SEO files, headers | Every gate |
| `scripts/live_check.py` | Staging or live by HTTP: status, HTTPS, head, headers, private paths, robots, sitemap | Phase 7 |
| `scripts/add_php_mail.py` | Copies the boilerplate's mail handler (at its tag) into a static export's `php/` | Static export |
| `assets/nextjs-starter/` | The Next.js starter: lead route, attribution, emails, SEO files, headers, deploy workflow | Type Next.js |

Shared kits, read there and never copied here (not installed: ask the developer once where, or clone with their OK):
- **convert-to-wordpress** (`~/.claude/skills/convert-to-wordpress/`): its `references/qa-report.md` > Test leads,
  Speed, The report; its `references/forms-email.md` > Where the lead came from (form attribution) only for what
  the starter's `assets/nextjs-starter/src/lib/attribution.ts` and lead test leave open.
- **figma-to-wordpress** (`~/.claude/skills/figma-to-wordpress/`): `scripts/check.mjs` (numbers at desktop and
  phone), `scripts/responsive.mjs` (0.12.0 or later), its `references/qa.md` sections 1 to 4 (the check, its pass
  marks), `references/figma.md` (small Figma calls), `references/nextjs.md` > Phase 3 (the Next.js
  attribution the starter follows).
- **The PHP landing boilerplate** (github.com/KuyaLoy/tw-landing-boirlerplate, tag v2.3.0 or later): type PHP and
  the static export's mail handler.

## Rules (always)

1. **One chat builds the page.** No builder or QA chats; the only other agent is the read-only QA reader at each
   phase end.
2. **The task first.** The task's instructions (Zoho or any tracker) win over this skill's defaults. Read all of it
   and save it verbatim to `_landing/brief.md`. Copy, icons and words stay verbatim; no rewording.
3. **The same look, by numbers.** Before any change, `scripts/baseline.mjs` renders the designer's original
   sections at 1440 and 390; figma-to-wordpress's `check.mjs` then compares every section with them in numbers (a
   Figma source: its spec lines; Figma renders only if pixel-perfect). Within the pass marks, or it is not done. A
   difference the task asks for, or a fix the original needed (overflow, a broken layout), is logged as a decision.
4. **One form contract, two endpoints.** Every lead form posts `full_name`, `contact_number`, `email`, `notes`,
   `honeypot`, the reCAPTCHA v3 `token` and one `attribution` field (JSON): to the starter's API route (Node), or
   to the PHP boilerplate's handler `partials/form.php` (a static export, or type PHP); both answer the same JSON
   and use the same env names. An extra field goes to both ends and the email.
   Leads go by email only (the lead email and the visitor's auto-reply, one branded template with the agency
   badge), never to a file or a database of the build's own.
5. **Every lead form, every page:** the company attribution standard (the starter's code, never retyped),
   honeypot plus reCAPTCHA v3, a per-IP limit, inline errors, a noindex thank-you page
   with one `generate_lead`, tracking IDs from the environment (nothing loads while they are empty).
6. **Best practice by default.** Semantic HTML, one H1, headings in order, alt text, labels, keyboard and visible
   focus, no console errors. SEO: title, description, canonical, Open Graph, JSON-LD, sitemap, robots. Speed: the
   LCP image never lazy, the rest lazy, sized images, self-hosted fonts with swap, little JavaScript, loaded only
   where used. Security: HSTS, nosniff, Referrer-Policy, frame protection, Permissions-Policy, a CSP in Report-Only,
   private paths blocked, no X-Powered-By. PageSpeed aims at a pass; the look never changes for a score.
7. **Secrets stay out.** No password, key or token in the repo, `_landing/`, logs or reports; `.env.example` holds
   names only; a server value never sits in a `NEXT_PUBLIC_` name. The developer types every live value on the
   host, and does every sign-in.
8. **Straightforward.** Decide what has a sensible default and log it as a decision; ask the developer only about
   blockers. Missing states (hover, focus, form errors, thank-you, 404) come from the design's own parts, never a
   new look.
9. **Live only after the developer's go.** The previous release or a backup named before any live change; one
   change at a time.
10. **Spend less.** Never read `node_modules`, lock, build or minified files; open an image only for a failing
    check, and QA's scaled shot per page and width.
11. **Never stop silently.** Every turn that ends without the work going on ends with a short stop report: what was
    done, the state, decisions taken, and last `Next: <step> — waiting on <who>`. A turn that ends while its own
    work runs starts its last message with `RUNNING, not stopped: <what>, started HH:MM; I continue by myself when
    it finishes.` (clock time). The chat title carries the state at its front, one change per state:
    `▶ RUNNING | `, `⏸ WAITING on <who> | `, `✋ BLOCKED | `, `✓ DONE | `. In a Command Center project (handoff.md
    `Mode: Command Center`) each stop also goes under `## Stops` in the task's notes.md and on its board row.
12. **Context watch.** Check the context % (the tool's own meter) before each section. Read the context % also
    after each helper or subagent returns and about every 10 tool calls inside one long step, not only between plan
    steps; at 80% stop at the next safe point, even mid-step (helpers first reach a safe point). 60%: one heads-up
    line, work on. 80% (70% after a jump of 10% in one turn): at the next safe point (no half-done edit or deploy, files
    saved, the page working) write `_landing/checkpoint.md` (the go quoted, done so far, the exact next step),
    report CHECKPOINT, give the continue line and end the turn; work goes on in the SAME tab, never a new tab or
    a chat under a chat. Never work past 85%. The line: in a Command Center project zoho-command-center's
    `references/context-watch.md` (`Continue task <ID>: read tasks/<ID>/checkpoint.md, then carry on.`, after the
    clear); otherwise `⚠ Context 80%: checkpoint saved. Clear this chat (/clear), then paste: Continue the landing
    page: read _landing/checkpoint.md, then carry on.`
13. **Clean code.** Tokens, not one-offs (no `text-[19px]`, no hex outside the theme); copy in typed content files
    (Next.js) or the data file (PHP); comments say why; no dead code, demo files, unused packages or `console.log`;
    one job per file. Kit files go in as shipped; a change to one is listed in the notes with its reason. A check is
    reported only with its output (the tool's PASS or FAIL lines and counts), never from memory.
14. **1:1 build:** never load or follow impeccable, unslop-anything or hallmark; the source design is the spec.
    security-and-hardening is welcome for forms and uploads; vercel-react-best-practices where the type is Next.js.

In a Command Center project this chat is the task tab: zoho-command-center's Worker rules apply as well; where they
differ, they win.

## Long output (always)

Output over about 50 lines (installs, builds, lint, tests, Lighthouse) goes to `_landing/logs/<step>.log`; the chat
and every report get the command, its result line, the failures and the log path.

## Start

1. **Resuming?** `_landing/checkpoint.md` exists: read it, re-check only what can have changed since (the dev
   server answers, git status of the files it names) and continue from its next step.
2. **The task** (rule 2).
3. **Intake, once** (`references/start.md`): one batch of questions, defaults first, only what the task doesn't
   answer: the source, the type, hosting (Vercel or cPanel) and SMTP, the domain, tracking IDs, reCAPTCHA keys, a
   consent banner, the agency badge.
4. **Inventory and plan** in `_landing/plan.md`: the sections, the form, fonts, images, scripts, what is broken or
   missing in the source; the type and deploy mode; the checks; the Recommended additions (one line from what the
   task already knows, never a five-area review).
5. **Gate: the plan.** Show it in the chat in at most 8 lines with numbered options and wait for the developer's go
   (in a Command Center project typed in this chat and quoted in notes.md). Nothing changes before it.

## The two types

| Source | Default type | Why |
|---|---|---|
| A Next.js app | Next.js (`references/nextjs.md`) | Keep the designer's code; clean it up, keep the look |
| Plain HTML | PHP (`references/php.md`) | The boilerplate's partials take the HTML as it is |
| A Figma design | PHP; Next.js when the task asks | figma-to-wordpress's figma.md for the values, then the type's build |

The deploy mode, asked at intake (`references/deploy.md`): Next.js goes to **Vercel** (env values in its
settings, no workflow); without Vercel, to cPanel as a **static export plus PHP mail** (**Node on cPanel** only
when picked). Type PHP: **the boilerplate's workflow**. cPanel: FTPS, never plain FTP; the `.env` uploaded by
hand.

## The phases

| Phase | Next.js | PHP |
|---|---|---|
| 1 Setup | The designer's app in git as received; `data-section` markers; baseline renders; the starter's pieces in | The boilerplate at its tag; `.env` names; tokens; Tailwind on or off; baseline renders of an HTML source |
| 2 Sections | Cleaned up section by section, the look kept (`check.mjs` per section) | One partial per section, the look kept (`check.mjs` per section) |
| 3 Form, mail, attribution | The starter's form and API route, styled to the design; `npm run test:lead`, `scripts/form-check.mjs` | The boilerplate's form and handler; `scripts/form-check.mjs` |
| 4 SEO, speed, security | Metadata, JSON-LD, sitemap, robots, headers, images, fonts | The boilerplate's SEO pack and headers, filled in |
| Fix | One full QA run, then every finding fixed | Same |
| QA until 0 | Each fix pass re-checked until a fresh reader finds 0, 1 to 3 passes | Same |
| Gate: go-live | The developer's go | Same |
| 6 Deploy | Vercel, or cPanel over FTPS (`references/deploy.md`) | cPanel over FTPS, the boilerplate's workflow |
| 7 Live | `scripts/live_check.py`, test leads, PageSpeed, the report | Same |

## QA (after each phase, and the loop at the end)

`references/qa.md` (QA scope fixed before pass 1, three widths). Every phase ends the same way: the look check, the
code gates (lint, types, the build, `npm run test:lead`, or `php -l` and the boilerplate's build),
`scripts/self_check.py`, then one read-only reader with no history (a background subagent) whose findings go to
`_landing/qa/findings.md`; nothing is fixed now except a blocker (the page breaks, or the next phase can't start);
then the phase's stop report, and straight on. After phase 4: one full QA run, then fix passes, each re-checking
what it changed, until a re-check finds 0, 1 to 3 passes (then the lead decides the rest). Each phase's stop
report carries its proof items as `Pass|Fail | item | evidence` (`references/qa.md` > What each phase must prove);
none is Fail.

## Live and the report

After the developer's go: the deploy (`references/deploy.md`), then `scripts/live_check.py` on the live address,
one test lead from a UTM address and one from a plain visit (convert-to-wordpress `references/qa-report.md` > Test
leads, after the developer agrees), PageSpeed Insights, and `_landing/report.md` (DONE first: what changed, the
checks with output, decisions, what the client must do, "Connected fixes", Findings (not touched)).

## Project files (private)

`_landing/` at the project root: `brief.md`, `plan.md`, `qa/` (baseline renders, check results, findings),
`logs/`, `checkpoint.md`, `report.md`. Never served (outside `public/`; a PHP project gets an `.htaccess` with
`Require all denied` inside it) and never committed (`_landing/` in `.gitignore`).

## Done means

Every section within the look check's pass marks; the code gates and `scripts/self_check.py` pass; a fresh
reader's last run found 0; on live the form sends with the intent line and both attribution sections (a UTM
lead and a plain lead), the auto-reply arrives and `generate_lead` fires once; `scripts/live_check.py` passes on
live; the Recommended additions raised at the plan and decided; the report written and the stop report sent.

## In other tools (Codex, Antigravity, T3 Code and others)

The steps are plain words. Where one names a Claude tool, `references/other-tools.md` says what to do instead.
