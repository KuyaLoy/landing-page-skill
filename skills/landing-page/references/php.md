# Type PHP: the landing boilerplate

The PHP landing boilerplate (github.com/KuyaLoy/tw-landing-boirlerplate, **v2.1.0 or later**) is the base: PHP
partials, a data file for the copy, Tailwind optional (`npm run build -- --no-tailwind` keeps custom CSS as it is),
its form partial `partials/lead-form.php` and handler `partials/form.php` (`mail()` by default, PHPMailer over SMTP
when `SMTP_HOST` is set, `MAIL_DRY_RUN` locally), the attribution standard, GTM, GA4 and Meta from `.env` with
`generate_lead` on the thank-you page, `$page_title`, JSON-LD, robots.txt, sitemap.xml, security headers, a per-IP
limit, PHP 8.1 or later, and a GitHub to cPanel workflow. Its README and CHANGELOG are the manual; this file says
the order and what this skill adds. Its `.claude/` kit (agents and recipes: section extraction, Figma frames,
merging mobile and desktop) stays in the boilerplate for now: read the one recipe a step needs, there.

## Phase 1: setup

1. **The boilerplate at its tag:** `git clone --depth 1 --branch v2.1.0 https://github.com/KuyaLoy/tw-landing-boirlerplate <folder>`
   (the latest tag: `git ls-remote --tags` on the repo), remove its `.git`, `git init`, and commit it as
   "boilerplate v2.1.0". The project is the client's own repo; the boilerplate repo is never pushed to.
2. **Its setup, by its README** > Getting Started and > What to Edit for Each New Project: site info in
   `config/config.php`, `.env` from `.env.example` (names only in git; the developer types the values), colours,
   fonts, images, `data/global-content.php`; `npm ci`, then its build.
3. **Tailwind or custom CSS:** the designer's CSS stays as it is when it is not Tailwind (README > Tailwind is
   optional); Tailwind when the source uses it or the build is from Figma.
4. **Baseline renders of an HTML source:** serve the designer's HTML locally (Laragon or `npx serve`), add
   `data-section` markers to its section roots (attributes only), and run `scripts/baseline.mjs` as for Next.js
   (`references/nextjs.md` > Phase 1, step 3). A Figma source: `references/qa.md` > The look check, Figma.

## Phase 2: sections

One partial per section (README > What to Edit > Page Content), in page order, each root with its `data-section`;
the copy in `data/global-content.php`, verbatim; images through `imgx()` (AVIF and WebP, sized; the LCP one by
README > Hero / above-the-fold image), SVGs through `svgx()` or `svg_inline()`, icons through its sprite. From
HTML: the markup moves as it is, classes kept. From JSX: `className` becomes `class`, expressions become escaped
PHP echoes. `check.mjs` on each section before the next.

## Phase 3: form, mail, attribution

`partials/lead-form.php` restyled to the design (keep its field names, `data-lead-form`, the honeypot, the token
field and the error elements), the handler as shipped (README > Contact Form Setup). An extra field goes into the
form partial, the handler's checks and both emails. Proof, with `MAIL_DRY_RUN=1` in the local `.env`:
`node <skill>/scripts/form-check.mjs --base http://<site>.test` (campaign tags in, the thank-you page, one
`generate_lead`), then the dry-run email in `storage/mail/` shows the eleven rows. Its browser keys are `lp_*`
(the Next.js starter's are `kitwp_*`, as figma-to-wordpress's Next.js spec): each site uses its own set.

## Phase 4: SEO, speed, security

Fill what it ships (README > Tracking, SEO, Security): `$page_title` apart from the brand, the JSON-LD data,
`ROBOTS_DISALLOW` empty on live, the tracking IDs in `.env`, `CSP_MODE` (report first), `ALLOWED_HOSTS` on live.
Gates: `scripts/self_check.py <project> --type php` (`php -l` on every PHP file, attribution names, noindex
thank-you, robots, JSON-LD, the dot-file rule), the build, the look check.

## The mail handler behind a static export

A Next.js static export (`references/deploy.md`) posts its form to this same handler. From the app's folder:

```
python3 <skill>/scripts/add_php_mail.py <boilerplate clone> . --ref v2.1.0
```

It copies `partials/form.php` and the files it includes (`config/config.php`, `env.php`, `security.php`,
`forms.php`, `attribution.php`, `rate-limit.php`, `data/global-content.php`, `lib/PHPMailer/`) into `php/` with
`git archive` (the clone is never changed), and runs `php -l` on them. Then fill `php/data/global-content.php`
(the site name, phone and email, as `site.ts`), and set the site name and the email logo's path in
`php/config/config.php` as its README says. `npm run build:export` copies `php/` into `out/` and stops without
`partials/form.php`. The starter's form posts to `/partials/form.php`; the handler answers JSON (`ok`, `code`,
`message`, `errors`) or, without JavaScript, a 303 to `thankyou` or back to the page with `?form_error=<code>`,
which the starter's form reads when the page loads. Its `.env` sits in the web root (`out/`), served never thanks
to the dot-file rule in `php/.htaccess`; it writes to `storage/` (rate limit, dry-run mail), which the same file
blocks. Prove it locally: `php -S 127.0.0.1:8090 -t out` with an `out/.env` holding `FORM_ADMIN_EMAIL` and
`MAIL_DRY_RUN=1`, then `form-check.mjs --base http://127.0.0.1:8090`.
