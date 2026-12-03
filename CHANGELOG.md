# Changelog

Every change to the skill, newest first. Versions follow [Semantic Versioning](https://semver.org); the format
follows [Keep a Changelog](https://keepachangelog.com).

## [Unreleased]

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
