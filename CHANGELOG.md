# Changelog

Every change to the skill, newest first. Versions follow [Semantic Versioning](https://semver.org); the format
follows [Keep a Changelog](https://keepachangelog.com).

## [Unreleased]

## [0.1.0] - 2026-11-30

The first release: a designer's landing page (vibe-coded Next.js, plain HTML or a Figma design) to a production page
with the same look, a working lead form, the company's lead attribution and tracking, SEO, speed and security, and a
GitHub to cPanel deploy. The same Lean flow as zoho-command-center 3.0.0, convert-to-wordpress 0.14.0 and
figma-to-wordpress 0.6.0.

### Added

- SKILL.md: 13 rules (one chat, the task first, the same look by numbers, one form contract for two endpoints, every
  lead form's standard, best practice, secrets out, straightforward, live after the go, spend less, never stop
  silently, context watch at 60% and 80% with the continue line, clean code), long output to `_landing/logs/`, the
  start and the plan gate in the chat, two types (Next.js, the PHP landing boilerplate) and four deploy modes,
  phases 1 to 7 with QA by a fresh reader and the loop until 0, live checks, project files, done means.
- References: `start.md` (intake, inventory, plan, plan-ready report), `nextjs.md` (setup from the designer's app,
  the starter's pieces, clean-up rules that keep the look, form, SEO, speed, security), `php.md` (the boilerplate
  v2.1.0, sections into partials, its form and mail, the handler behind a static export), `deploy.md` (modes, the
  deploy key and pinned host key, host settings, rollback), `qa.md` (the look check, code gates, the fresh reader,
  findings, phase proof, live checks), `other-tools.md`.
- Scripts: `baseline.mjs` (the designer's original sections rendered at 1440 and 375, in the file names
  figma-to-wordpress's `check.mjs` reads), `form-check.mjs` (the lead form in a real browser on a local site: campaign
  tags in the hidden fields, a test lead, the thank-you page, one `generate_lead`, none after a refresh),
  `self_check.py` (the local gate), `live_check.py` (HTTP checks on live).
- The Next.js starter (`assets/nextjs-starter/`): Next 16, React 19, TypeScript, Tailwind 4, exact versions and a
  lock file; the lead API route (zod, honeypot, reCAPTCHA v3, per-IP limit, nodemailer over SMTP from the PHP
  boilerplate's env names, a dry-run mode), the company attribution standard ported from convert-to-wordpress (same
  storage keys, same eleven fields and order, the email table), the branded lead email and auto-reply with the
  agency badge, a noindex `/thankyou/` with `generate_lead`, `/form-error/` for posts without JavaScript, Metadata
  API, `sitemap.ts`, `robots.ts`, JSON-LD, GTM, GA4 and Meta Pixel from the environment, security headers with HSTS
  and a CSP in Report-Only, three build modes (`next start`, a cPanel Node app, a static export whose form posts to
  the PHP mail handler, with its `.htaccess`), a package gate, an end-to-end lead test (28 checks) and a GitHub to
  cPanel workflow (SFTP, pinned host key, nothing deleted on the server).
- Tests for the skill's shape, the starter, `self_check.py` and `live_check.py`; the `check` workflow also lints,
  type-checks, builds and lead-tests the starter in all three modes; the `release` workflow and the release guard.
