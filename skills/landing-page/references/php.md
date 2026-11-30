# Type PHP: the landing boilerplate

The PHP landing boilerplate (github.com/KuyaLoy/tw-landing-boirlerplate) is the base: PHP partials, a data file
for the copy, Tailwind optional (custom CSS works without converting it), its own form handler (`mail()` by
default, PHPMailer over SMTP when `SMTP_HOST` is set), attribution, tracking, SEO pack, security and a GitHub to
cPanel workflow from **v2.1.0**. Its README and its CLAUDE.md are the manual: this file says the order and what
this skill adds. Its `.claude/` kit (agents and recipes such as section extraction, Figma frames, merging mobile
and desktop, form rewiring) stays in the boilerplate for now: read the one recipe a step needs, there.

## Phase 1: setup

1. **The boilerplate at its tag:** clone the latest tag (v2.1.0 or later) into the project folder without its
   history (`git clone --depth 1 --branch <tag> ...`, then a fresh `git init`), and commit it as "boilerplate <tag>".
   The project is the client's own repo; the boilerplate repo is never pushed to.
2. **Its setup, as its README says:** the project notes from its template (brand tokens, fonts, breakpoints,
   container), `.env` from `.env.example` (names only in git; the developer types the values), `npm ci`, its build.
3. **Tailwind or custom CSS:** the designer's CSS is kept as it is when it is not Tailwind; Tailwind only when the
   source uses it or the build is from Figma.
4. **Baseline renders of an HTML source:** serve the designer's HTML locally (Laragon or `npx serve`), add
   `data-section` markers to its section roots (attributes only), and run `scripts/baseline.mjs` as for Next.js
   (`references/nextjs.md` > Phase 1, step 3). A Figma source: Figma's renders (figma-to-wordpress's qa.md section 3).

## Phase 2: sections

One partial per section, in page order, each root with its `data-section`; the copy in the data file, verbatim;
images through the boilerplate's image helper (AVIF and WebP, sized, the LCP one eager with high priority), icons
through its SVG helper or sprite. From HTML: the markup moves as it is, classes kept. From JSX: the markup moves
with `className` as `class` and the expressions as PHP echoes, escaped. `check.mjs` on each section before the next.

## Phase 3: form, mail, attribution

The boilerplate's form partial and handler as shipped: the field names of SKILL.md rule 4, honeypot, reCAPTCHA v3,
its rate limit, the attribution hidden fields and the email table, inline errors, the thank-you page's
`generate_lead`. An extra field goes into the form, the handler's checks and the email. A local test lead with
mail off or captured (Laragon's mail catcher, or the handler's dry-run mode when the README names one), sent by
`node <skill>/scripts/form-check.mjs --base http://<site>.test` (campaign tags in, the thank-you page, one
`generate_lead`): the email shows the eleven rows.

## Phase 4: SEO, speed, security

Fill what the boilerplate ships: the page title apart from the brand, the JSON-LD data, robots.txt and the sitemap,
the tracking IDs in `.env`, the security headers and the CSP (Report-Only first). Gates: `php -l` on every PHP file
and the build (both inside `scripts/self_check.py <project> --type php` for PHP), plus the look check.

## The mail handler behind a static export

A Next.js static export (`references/deploy.md`) posts its form to the boilerplate's handler, copied from the same
tag into the app's `php/` folder as `lead.php` with the files it includes; `npm run build:export` copies `php/` into
`out/` and refuses to finish without `lead.php`. The handler redirects to `thankyou` on success (the starter's
`/thankyou/` route matches) and sends an error back to the posting page, or answers JSON when the form asks for it.
Its `.env` sits where the boilerplate's README says (outside the web root when it allows), and `php/.htaccess` keeps
its include folders and every dot file out of reach.
