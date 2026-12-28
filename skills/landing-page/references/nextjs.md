# Type Next.js: the designer's app, production-ready, the same look

The designer's Next.js app stays a Next.js app. Its look stays; what is under it is brought up to the starter's
standard (`assets/nextjs-starter/`, its README says what each part does). From a Figma source, the starter is the
app (copy it without `node_modules/`, `.next/` or `out/`) and the sections are built from figma.md's values.

## Phase 1: setup

1. **The code in git, as received.** A new repo (or a branch) with the designer's files committed untouched
   ("designer original"), so every later change is a diff. Node 20.9 or later. `npm ci` (or `npm install` when
   there is no lock file), then one build to a log: `npm run build > _landing/logs/build-original.log 2>&1`. A
   build that fails is a blocker only when the page can't be served for the baseline; else it goes in the plan.
2. **Markers.** Add `data-section="<slug>"` to each section's root element (the inventory's slugs, header and footer
   too). Attributes only, nothing else changes; commit "data-section markers".
3. **Baseline renders.** With the original running (`npm run dev`, or `npm start` after the build):
   `node <skill>/scripts/baseline.mjs --base http://localhost:3000 --route / --page home --out _landing/qa`.
   Playwright: the project's, else the global one (`npm root -g`; once per machine `npm i -g playwright`, never
   added to the client's package.json); exit 2 prints a FIX line to follow. Its OK line goes in the phase report. Any later route the page has (a second landing variant): one run per route and page slug.
4. **The starter's pieces**, copied as shipped (only the content files change; any other change is listed with its
   reason in the notes):
   - `src/lib/`: `attribution.ts`, `attribution-fields.ts`, `attribution-server.ts`, `lead-schema.ts`,
     `lead-email.ts`, `mail.ts`, `rate-limit.ts`, `recaptcha.ts`, `recaptcha-client.ts`, `lead-endpoint.ts`,
     `tokens.ts`.
   - `src/components/`: `LeadForm.tsx`, `Attribution.tsx`, `ThankYouEvent.tsx`, `Analytics.tsx`, `JsonLd.tsx`.
   - `src/app/`: `api/lead/route.node.ts`, `thankyou/page.tsx`, `form-error/page.tsx`, `sitemap.ts`, `robots.ts`,
     and `not-found.tsx` when the app has none.
   - `src/content/site.ts` (filled from the task and the profile), `next.config.ts` (merged into the app's own:
     `output` (the `BUILD_MODE` switch: standalone and export builds need it), `pageExtensions`, `trailingSlash`,
     `poweredByHeader`, `images`, `headers`), `.env.example`, `.nvmrc`,
     `.gitignore` lines, `scripts/build.mjs`, `scripts/lead-test.mjs`, `scripts/tokens-test.mjs`, `php/` (static
     export only),
     `.github/workflows/deploy.yml` (cPanel modes only: not on Vercel), the `package.json` scripts and the
     packages it pins (`nodemailer`, `zod`, `server-only`, plus the dev ones the app lacks).
   - An app without the `src/` folder or the `@/` alias: the same files at its own paths, imports adjusted.
   - The root layout gets `<Attribution />` and the analytics parts; the app's own fonts and metadata stay until
     phase 4.
5. **Remove what the starter replaces:** the old form's service (EmailJS, Formspree, `mailto:`, a fake success),
   its keys and packages.

## Phase 2: sections, cleaned up, the look kept

One section at a time, in page order: change, then `check.mjs` on that section (`references/qa.md` > The look
check) until it passes, then the next. Typical vibe-code issues, and the fix that keeps the look:

| Found | Fix |
|---|---|
| `'use client'` on a whole page or section | Server components; `'use client'` only on the small interactive part |
| `<img>` tags, full-size images | `next/image` with width, height and `sizes`; `priority` only on the LCP image; files at 2x of their shown size, WebP or AVIF |
| Fonts from a `<link>` or CSS `@import` | `next/font` (google or local) with `display: 'swap'`, only the weights used, as a CSS variable in the theme |
| Hex colours, `text-[19px]`, inline styles | Tokens in `@theme` (Tailwind 4) or CSS variables; a shared map lives once |
| Copy in the JSX | Typed content in `src/content/`, verbatim |
| An animation library on every section | Kept where the design moves; imported only there; `prefers-reduced-motion` respected |
| A key in a `NEXT_PUBLIC_` name or client code | Removed; the server holds it, or the feature goes |
| Links to `#`, buttons that do nothing | Real targets (the form, the phone, the section), or the task's answer |
| Several H1s, skipped headings, no alt, no labels, no focus style | Fixed in place; the look kept (a focus style from the design's colours) |
| Dead code, demo assets, unused packages, `console.log` | Removed |

A fix the original needed (overflow at 390, a broken layout) changes the look on purpose: log it as a decision and
note the section's expected diff. Anything the task did not ask for: connected work we can do ourselves goes in the
plan's "Connected work" (after the go, small and reversible: "Connected fixes"); the rest under "Findings (not
touched)" (`references/qa.md` > QA scope).

## Global values

A value shown in more than one place (phone, email, a price, the hours) is a token, `{name}`. Content and SEO text in
`src/content/` (titles, descriptions, FAQ answers) write the token, never the typed value, so one change in `site.ts`
shows everywhere. The text renders through `applyTokens()` (`src/lib/tokens.ts`; `tokenMap()` lists every name).

- Built-ins, from `site` in `site.ts`: `{phone}`, `{tel}` (digits and `+` only, for `tel:` links), `{email}`, `{year}`.
- Custom values: `values` in `site.ts`, e.g. `price_day_pass: '$25'`. Names: lowercase `a-z`, `0-9`, `_`.
- A built-in wins over a custom value of the same name. An unknown token, or a built-in still empty, stays as typed:
  QA finds it, nothing is blanked. The result is plain text (React escapes it; never `dangerouslySetInnerHTML`).
- The same names as the PHP landing boilerplate's `tokens()` and convert-to-wordpress's global values.

## Phase 3: the form, mail and attribution

- `LeadForm` takes the design's form look: restyle its markup to the design, keep its field names, its honeypot
  (hidden by its own inline style), its error elements and its `data-lead-form`. Labels stay in the markup; when
  the design shows none, they become `sr-only` and the design's placeholders stay. A form shown in two places is
  the same component twice, each with its own `id` (it prefixes the field ids) and `formName` (the `form_name` of
  the conversion event).
- An extra field (a service, a suburb): in the form, in `lead-schema.ts`, in both emails' detail rows, and (a
  static export) in the PHP handler; the field list in the plan says which.
- Mail: SMTP from the environment (`.env.example` names, the PHP boilerplate's own names; so are the limits
  `FORM_RATE_LIMIT`, `FORM_RATE_ATTEMPTS`, `FORM_RATE_WINDOW` and `SITE_TIMEZONE`). Locally without `SMTP_HOST` the
  emails go to `.mail-dry-run/` (open the `.eml` in a mail client to see the branded template).
- Conversions: the thank-you page pushes one `generate_lead` to the dataLayer. With `GTM_ID` set, set the GA4 and
  Meta conversions up in GTM on that event (leave `GA4_ID` empty); `GA4_ID` is for a page without GTM, and a Meta
  pixel kept outside GTM (`META_PIXEL_ID`) gets its own `Lead` by ID.
- Build-time values: `NEXT_PUBLIC_SITE_URL`, `RECAPTCHA_SITE_KEY`, `GTM_ID`, `GA4_ID` and `META_PIXEL_ID` are read
  when the page is built (server components), so they are set where the build runs; the server's own values
  (SMTP, `FORM_*_EMAIL`, `RECAPTCHA_SECRET_KEY`) at run time on the host.
- Prove it: `npm run build && npm run test:lead > _landing/logs/lead-test.log 2>&1` (the server side: its result
  line and any FAIL in the report); then, with the site running locally and `MAIL_DRY_RUN=1`,
  `node <skill>/scripts/form-check.mjs --base http://localhost:3000` (the browser side: campaign tags in the
  `attribution` field, a test lead, the thank-you page, one `generate_lead`, none after a refresh); then
  convert-to-wordpress's `lead_email_check.py <form-check's lead email in .mail-dry-run/> --expect paid` for every lead
  form's lines of its `references/forms-email.md` > The lead-email standard: pass/fail lines in checks.md, and one
  look at the auto-reply.
- The attribution is the starter's code: `src/lib/attribution.ts`, `attribution-fields.ts`, `attribution-server.ts`
  and `lead-email.ts`, proved by `npm run test:lead` (the standard's text, convert-to-wordpress's
  `references/forms-email.md` > Where the lead came from, only for a question they don't answer). Never rename its
  fields or storage keys. Its settings (days, consent, page names,
  referral exclusions, intent weights and labels) are `attribution` in `site.ts`, used by browser and server alike.
- The auto-reply's value blocks, from the task, in `site.ts` `leadForm.autoReply`: the rating as text and a reviews
  link, up to 4 services, up to 2 next steps (a guide, the FAQ); each one left out while empty.

## Phase 4: SEO, speed, security

- **SEO:** `metadata` per route (title about 50 to 60 characters, description about 150, canonical, Open Graph with
  a 1200x630 image, Twitter), `metadataBase` from `NEXT_PUBLIC_SITE_URL`, one JSON-LD block (LocalBusiness or
  Organization from `site.ts`; FAQPage only with real answers), `sitemap.ts` and `robots.ts`, the thank-you and
  form-error pages noindex and out of the sitemap. The two lengths are only for text we write ourselves: a title or
  description from the SEO team or the task goes in exactly as given, with no remark on its length.
- **Speed:** the build with no warnings; the LCP element known and never lazy; images sized; fonts self-hosted with
  swap; third-party scripts `afterInteractive` or later; heavy packages only where used.
- **Security:** the starter's headers in `next.config.ts` (a static export: `php/.htaccess`), `poweredByHeader:
  false`, no server value in client code (`scripts/self_check.py` checks the bundle).
- Gates at every phase end: `npm run lint`, `npm run typecheck`, the build, `npm run test:lead`, `npm run test:tokens`,
  `scripts/self_check.py <project>`.

## Deploy builds

Vercel (the default) builds with `npm run build` itself; the env values live in its settings. Without Vercel:
`npm run build:export` (static export plus PHP mail, the cPanel default) or `npm run build:standalone` (Node on
cPanel; it stops when `.next/standalone/server.js` is missing); each ends with the package gate. The export needs the PHP
mail handler in `php/` first (`scripts/add_php_mail.py`, `references/php.md` > The mail handler behind a static
export). Steps and secrets: `references/deploy.md`.

## Upgrading a landing site on the 11-field block

A live Next.js landing page built with the starter before landing-page 0.4.0 (the "Lead Attribution" table of
eleven rows) is brought up to the standard's format as its own task: copy over the site's own copies
`src/lib/attribution.ts`, `attribution-fields.ts`, `attribution-server.ts`, `lead-email.ts`,
`src/app/api/lead/route.node.ts`, `src/components/Attribution.tsx` and `scripts/lead-test.mjs`; add the
`attribution` block and the `leadForm.autoReply` keys (`rating`, `reviewsLink`, `services`, `nextSteps`) to its
`site.ts`; then the code gates, `npm run test:lead`, and one test lead with the Prove-it address of
convert-to-wordpress's forms-email.md. Stored visits carry over (`kitwp_attr_first`, `kitwp_attr_last` are read
once). A static export also needs the boilerplate's handler at v2.3.0 (`add_php_mail.py --ref v2.3.0 --force`, then
the site's values set again).
