# Type PHP: the landing boilerplate

The PHP landing boilerplate (github.com/KuyaLoy/tw-landing-boirlerplate, **v2.4.1 or later**) is the base: PHP
partials, a data file for the copy, Tailwind optional (`npm run build -- --no-tailwind` keeps custom CSS as it is),
its form partial `partials/lead-form.php` and handler `partials/form.php` (`mail()` by default, PHPMailer over SMTP
when `SMTP_HOST` is set, `MAIL_DRY_RUN` locally), the attribution standard, GTM, GA4 and Meta from `.env` with
`generate_lead` on the thank-you page, `$page_title`, JSON-LD, robots (`robots.php`), sitemap.xml, security
headers, a per-IP limit, PHP 8.1 or later, and a GitHub to cPanel workflow (FTPS by default from v2.2.0; the
`.env` is uploaded by hand, `references/deploy.md`). Its README and CHANGELOG are the manual;
this file says the order and what this skill adds. Its `.claude/` kit (agents and recipes: section extraction, Figma
frames, merging mobile and desktop) stays in the boilerplate for now: read the one recipe a step needs, there.

**Its handler sends both emails from v2.3.0:** the lead email in the attribution standard's format and the
visitor's auto-reply, both with the agency badge, from one `attribution` field (the Next.js starter's contract).
An older tag has the 11-field email and no auto-reply: start from v2.4.1 or later (from there +61 numbers are taken).

## Phase 1: setup

1. **The boilerplate at its tag:** `git clone --depth 1 --branch v2.4.1 https://github.com/KuyaLoy/tw-landing-boirlerplate <folder>`
   (the latest tag: `git ls-remote --tags` on the repo), remove its `.git`, `git init`, add `_landing/` to its
   `.gitignore` and an `.htaccess` with `Require all denied` inside `_landing/`, and commit it as "boilerplate
   v2.4.1". The project is the client's own repo; the boilerplate repo is never pushed to.
2. **Its setup, by its README** > Getting Started and > What to Edit for Each New Project: site info in
   `config/config.php`, `.env` from `.env.example` (names only in git; the developer types the values), colours,
   fonts, images, `data/global-content.php`; `npm ci`, then its build.
3. **Tailwind or custom CSS:** the designer's CSS stays as it is when it is not Tailwind (README > Tailwind is
   optional); Tailwind when the source uses it or the build is from Figma.
4. **Baseline renders of an HTML source:** serve the designer's HTML locally (Laragon or `npx serve`), add
   `data-section` markers to its section roots (attributes only), and run `scripts/baseline.mjs` as for Next.js
   (`references/nextjs.md` > Phase 1, step 3). A Figma source: `references/qa.md` > The look check.

## Phase 2: sections

One partial per section (README > What to Edit > Page Content), in page order, each root with its `data-section`;
the copy in `data/global-content.php`, verbatim; images through `imgx()` (AVIF and WebP, sized; the LCP one by
README > Hero / above-the-fold image), SVGs through `svgx()` or `svg_inline()`, icons through its sprite. From
HTML: the markup moves as it is, classes kept. From JSX: `className` becomes `class`, expressions become escaped
PHP echoes. `check.mjs` on each section before the next.

## Phase 3: form, mail, attribution

`partials/lead-form.php` restyled to the design (keep its field names, `data-lead-form`, the honeypot, the token
field and the error elements), the handler as shipped (README > Contact Form Setup). An extra field goes into the
form partial, the handler's checks and the lead email. Proof, with `MAIL_DRY_RUN=1` in the local `.env`:
`node <skill>/scripts/form-check.mjs --base http://<site>.test --thankyou /thankyou` (campaign tags in, the
thank-you page, one `generate_lead`), then the dry-run mail in `storage/mail/` passes convert-to-wordpress's
`scripts/report/lead_email_check.py <file> --expect paid` (every lead form's lines of its
`references/forms-email.md` > The lead-email standard: pass/fail lines in checks.md), and the auto-reply is there.
This catches a PHP lead email that ignores the site's branding or the lead's source. Its browser keys are `lp_*`
(the Next.js starter's are `kitwp_*`, as figma-to-wordpress's Next.js spec): each site uses its own.

## Phase 4: SEO, speed, security

Fill what it ships (README > Tracking, SEO, Security): `$page_title` apart from the brand, the JSON-LD data,
`ROBOTS_DISALLOW` empty on live, the tracking IDs in `.env`, `CSP_MODE` (report first), `ALLOWED_HOSTS` on live.
Gates: `scripts/self_check.py <project> --type php` (`php -l` on every PHP file, attribution names, noindex
thank-you, robots, JSON-LD, the dot-file rule), the build, the look check.

## Live checks for type PHP

`live_check.py https://<domain>/ --endpoint /partials/form --thankyou /thankyou` (its `.htaccess` sends a GET for
`form.php` to the address without `.php`, and its thank-you page has no trailing slash).

## The mail handler behind a static export

A Next.js static export (`references/deploy.md`) posts its form to this same handler. From the app's folder:

```
python3 <skill>/scripts/add_php_mail.py <boilerplate clone> . --ref v2.4.1
```

It copies `partials/form.php` and the files it includes (`config/config.php`, `env.php`, `security.php`,
`forms.php`, `attribution.php`, `rate-limit.php`, `data/global-content.php`, `lib/PHPMailer/`) into `php/` with
`git archive` (the clone is never changed), and runs `php -l` on them; a re-run keeps the site's
`config/config.php` and `data/global-content.php` (`--force` after a boilerplate upgrade, then set them again).
Then:
- **The site name:** `$site` in `php/config/config.php` (the email's From name, signature and footer).
- **The email logo:** the handler links `assets/images/logo.png` from the web root: put the logo (a PNG) at
  `public/assets/images/logo.png` in the app, so the export has it.
- **Its `.env`** on the server, in the web root (kept unserved by the dot-file rule in `php/.htaccess`), uploaded
  by hand once by the developer (`references/deploy.md` > cPanel over FTPS, step 2), with the boilerplate's names (its `.env.example` at the tag): `FORM_ADMIN_EMAIL`
  (`FORM_CC_EMAIL`, `FORM_BCC_EMAIL`), `RECAPTCHA_SITE_KEY`, `RECAPTCHA_SECRET_KEY` (without it every live lead is
  refused), `ALLOWED_HOSTS` (every host the site answers on, for example `example.com, www.example.com`: a host
  missing from it gets a 400, so its visitors cannot send a lead; left empty, the Host header reaches the email's
  From and links),
  `SMTP_*` when sending over SMTP, `SITE_TIMEZONE`, `FORM_RATE_*`. It sends from `no-reply@<domain>` with a 0.5
  reCAPTCHA score (the Next.js app's `SMTP_FROM_EMAIL` and `RECAPTCHA_MIN_SCORE` are not its settings).
- **`storage/`** must be writable by PHP (rate limit, dry-run mail); `php/.htaccess` blocks it and the includes.

`npm run build:export` copies `php/` into `out/` and stops without `partials/form.php` or when a lead form posts
anywhere else. The starter's form posts to `/partials/form.php`; the handler answers JSON (`ok`, `code`, `message`,
`errors`) or, without JavaScript, a 303 to `thankyou` or back to the page with `?form_error=<code>`, which the
starter's form shows when the page loads. Prove it locally: `php -S 127.0.0.1:8090 -t out` with an `out/.env`
holding `FORM_ADMIN_EMAIL` and `MAIL_DRY_RUN=1`, then `form-check.mjs --base http://127.0.0.1:8090`.
