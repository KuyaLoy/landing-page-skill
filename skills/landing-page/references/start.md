# Start: intake, inventory and the plan

Read once at the start (SKILL.md > Start, steps 3 to 5). Nothing in the project changes before the developer's go.

## Intake: one batch of questions, defaults first

Ask only what the task and the developer's profile don't answer, in one message (the tool's question tool, else a
numbered list), the default in brackets so "defaults" is a full answer.

1. **Source:** the designer's repo or zip, a URL, or the Figma link and its frames. [the task's link]
2. **Type:** Next.js or the PHP boilerplate. [by source: SKILL.md > The two types]
3. **Hosting (`references/deploy.md`):** Next.js: Vercel, or no Vercel (the client's cPanel)? [Vercel; no Vercel:
   static export plus PHP mail over FTPS, Node on cPanel only when the host has it and the developer picks it]
   A cPanel deploy (Next.js without Vercel, or type PHP): does an FTP account for the site's folder exist, and
   which folder? [no: the developer creates one in cPanel > FTP Accounts; FTPS, plain FTP never] An SMTP account
   for the site's domain (host, port, a sending address)? [Vercel and a Node app need one; PHP mail can use
   `mail()`]
4. **Address:** the domain and the live URL; a staging step first? [the task's domain; no staging]
5. **Leads:** which inbox gets them (FORM_ADMIN_EMAIL, CC, BCC). The developer types them on the host. [the task's]
6. **reCAPTCHA v3:** keys for the domain? [required on live: the developer creates them in Google's console; without
   the secret both endpoints refuse every live lead, and the live check fails a page without the site key]
7. **Tracking:** a GTM container, GA4 or Meta Pixel ID? [GTM only, when the task gives one; nothing loads without]
8. **Consent banner:** is there one, and does it set Google Consent Mode? [none: attribution consent "auto"]
9. **Agency badge:** from the developer's profile `branding`, shown in the footer and in both emails. [shown;
   hidden only with the client's recorded request] No "Website by", "Site by", "Powered by"
   or "Built by" text beside it (a design's own goes; say so in the plan).
10. **Keep:** anything of the designer's build that must stay (an animation library, an embed, a chat widget).

A blocker (no access to the source, no domain decision for the deploy) stops the plan; everything else gets its
default and is logged as a decision.

## Inventory: once, from the source, read-only

In `_landing/plan.md`, short:
- **Sections** in page order: slug (the `data-section` value), what it holds, its interactive parts.
- **Forms:** fields, labels, where each posts today (often nowhere: `console.log`, a timed fake success, `mailto:`,
  or EmailJS or Formspree with a key in the browser), extra fields beyond the contract (SKILL.md rule 4).
- **Assets:** fonts and how they load; images (sizes, formats, which one is the LCP); videos.
- **Code:** the framework and its version, the router, packages (heavy, unused, duplicated), page-level
  `'use client'`, secrets in `NEXT_PUBLIC_` names or client code, inline styles and one-off values.
- **Broken or missing:** the build (its result line), console errors, overflow at 390, links to `#`, buttons that do
  nothing, metadata, alt text, labels, focus states, heading order, a thank-you page.

A Figma source: figma-to-wordpress's `references/figma.md` (`get_metadata` first, then one node per call).

## The plan: `_landing/plan.md`

- What and where (the project folder, the repo), the type and the deploy mode (with where the env values live:
  Vercel's settings, or a `.env` the developer uploads by hand).
- Sections and their order; the form contract and any extra field (both ends and the email).
- The checks: the task's own done-when lines, plus one per plan item, as pass or fail lines.
- Rule lists at plan time: when the task has a rule list (banned words, compliance phrases, PII patterns), the plan
  writes the full list into checks.md as one grep check over the whole scope, run after each section. The
  attribution and PII cleaner comes from the landing-page starter (its attribution code and lead-test cases), never
  rewritten per project.
- Decisions taken (defaults chosen) and blockers only.
- **Recommended additions**: one line from what the task already knows, never a review of the five areas (form
  attribution is built by default). Built only on the developer's OK, except the
  attribution standard.
- **"Connected work"**, its own plan heading: work connected to the task that we can do ourselves (no client, SEO
  team or CXM needed), even when not badly needed, so the go covers it (`references/qa.md` > QA scope).
- Backup and rollback (a new repo: none needed; a live site: the previous release), and the risks.
- `Design skill: none (1:1 guard: the design is the spec)` (SKILL.md rule 14 wins; a part with no design at all is
  built from the design's own parts, rule 8).
- `QA scope:` the page and its thank-you page, plus the shared parts they touch (`references/qa.md` > QA scope).

## The plan-ready report (in the chat)

At most 8 lines: what, where, type and deploy mode, the checks, rollback, Recommended additions, Connected work,
blockers. Then the
options as a numbered list (1 go as planned, then one or two real alternatives, last "change something") and the
plan's path. Ask for the go and end the turn. An answer that is not a go (a question, a change) gets a re-plan, not
a build.
