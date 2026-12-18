# landing-page

An Agent Skill (packaged as a Claude Code plugin) that turns a designer's landing page into a production page with
the same look. The source is mostly a vibe-coded Next.js app, sometimes plain HTML or a Figma design.

- **Two types.** **Next.js**: the designer's app stays, cleaned up section by section; the lead form posts to an
  API route that sends with nodemailer over SMTP. **PHP**: the
  [PHP landing boilerplate](https://github.com/KuyaLoy/tw-landing-boirlerplate) with the design moved into its
  partials and its own mail handler. A Next.js page on a host without Node or without SMTP is built as a static
  export whose form posts to the boilerplate's PHP mail handler.
- **The same look, by numbers.** The designer's original sections are rendered at 1440 and 390 before any change,
  and every section is checked against them in numbers after; then one look per page at 1440, 768 and 390.
- **A form that really sends:** honeypot, reCAPTCHA v3, a per-IP limit, inline errors, a branded lead email and
  an auto-reply with the agency badge, a noindex thank-you page with one `generate_lead` event.
- **The company's lead attribution** on every lead form: the lead email opens with the intent score, then where the
  lead came from (channel, campaign, landing page, first visit) and what the visitor did (visits, engaged time,
  pages, device); the eleven standard record fields stay for any app that reads them.
- **SEO, speed and security** by default: metadata, JSON-LD, sitemap, robots, sized images, self-hosted fonts,
  security headers, private files blocked, no secret in the browser.
- **Deploy the way the team does it:** Next.js to Vercel (env values in its settings, no workflow); without Vercel
  and for PHP, GitHub to cPanel over FTPS (a static export with PHP mail, or a Node app), with the `.env` uploaded
  by hand once and checked unserved; then live checks over HTTP.
- **A small Next.js starter** inside the skill (`skills/landing-page/assets/nextjs-starter/`) with all of the above,
  tested end to end.
- **Lean flow:** one chat per page, a plan in the chat and your go first, QA after each phase by a fresh reader,
  the loop until 0, a context checkpoint past 200k, long output to logs.

## Requirements

- An AI coding tool that reads Agent Skills and runs commands (Claude Code, Codex, Antigravity, Cursor, OpenCode...).
- Node.js 20.9 or later and Python 3. For the look check: `npm i -D playwright pixelmatch pngjs` in the project and
  `npx playwright install chromium`.
- The [figma-to-wordpress](https://github.com/KuyaLoy/figma-to-wordpress-skill) skill (its check script) and the
  [convert-to-wordpress](https://github.com/KuyaLoy/convert-wordpress-skill) skill (the attribution standard, test
  leads, the report). Type PHP: the PHP landing boilerplate, v2.3.0 or later.

## Install

**Claude Code**, in a chat:

```
/plugin marketplace add KuyaLoy/landing-page-skill
/plugin install landing-page@landing-page
```

Then turn on automatic updates (once): `/plugin` > Marketplaces > landing-page > Enable auto-update. Or as a git
clone (updates with `git pull --ff-only`): clone this repository and link `skills/landing-page/` into
`~/.claude/skills/landing-page`.

**Codex** (also Cursor and Devin Desktop): clone this repository and link `skills/landing-page/` into
`~/.agents/skills/landing-page`. **Antigravity:** link it into `~/.gemini/config/skills/landing-page`. **OpenCode:**
`~/.config/opencode/skills/landing-page`. The steps are plain words; `references/other-tools.md` gives the fallback
where a step names a Claude tool. Every script is Python or Node, so it runs in PowerShell too.

**claude.ai or the desktop app:** upload the release zip of `skills/landing-page/` as a skill.

## Use

Open the project folder and say, for example: "Make this landing page work: <repo or zip>" or "Build this landing
page from the PHP boilerplate: <Figma link>". The skill reads the task, asks its intake questions once, shows the
plan in the chat and builds after your go.

## Safety

The skill never writes a password, key or token into the build, its notes or its reports; `.env.example` holds
names only, and you type every live value on the host. Nothing goes live before your go. Its working files
(`_landing/`) are never served and never committed.

## Layout

```
.claude-plugin/plugin.json            the plugin
.claude-plugin/marketplace.json       this repo as a one-plugin marketplace
skills/landing-page/SKILL.md          the workflow and its rules
skills/landing-page/references/       start, nextjs, php, deploy, qa, other-tools
skills/landing-page/scripts/          baseline.mjs (original renders), form-check.mjs (the form in a browser,
                                      local only), self_check.py (local gate), live_check.py (live checks)
skills/landing-page/assets/nextjs-starter/   the Next.js starter
tests/                                tests for the scripts, the skill's shape and the starter
CHANGELOG.md                          what changed in each version
AGENTS.md                             rules for changing the skill
```

## Licence

MIT. See [LICENSE](LICENSE). Next.js is a trademark of Vercel, Inc.; cPanel is a trademark of cPanel, L.L.C.; this
project is not affiliated with either.
