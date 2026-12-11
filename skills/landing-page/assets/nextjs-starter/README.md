# Landing page starter (Next.js)

The landing-page skill's Next.js starter: App Router, TypeScript, Tailwind 4, a working lead form (nodemailer over
SMTP, or the PHP landing boilerplate's mail handler in a static export), the company's lead attribution, SEO files,
security headers, and a deploy to Vercel or GitHub -> cPanel. Placeholders only: the build fills `src/content/` from the task.

## Use

Copy this folder (without `node_modules/`, `.next/` or `out/`) as the project, or bring its pieces into a designer's
Next.js app (the skill's `references/nextjs.md` says which). Node 20.9 or later.

```
npm ci
cp .env.example .env.local     # local values; never committed
npm run dev                    # without SMTP_HOST, emails go to .mail-dry-run/ (local only)
```

## Scripts

| Script | Does |
|---|---|
| `npm run dev` | Local work |
| `npm run build` / `npm start` | A normal build (local; Vercel runs it itself) |
| `npm run build:standalone` | cPanel Node app: `.next/standalone/` plus the package gate |
| `npm run build:export` | Static files for any host, with `php/` (the PHP mail handler, `.htaccess`) in `out/`; stops without `php/partials/form.php` |
| `npm run lint`, `npm run typecheck` | ESLint and TypeScript, clean at every gate |
| `npm run test:lead` | The lead form end to end after `npm run build` (`standalone` after `build:standalone`) |
| `npm run test:tokens` | The global values (`src/lib/tokens.ts`); no build needed |

## Global values

Content and SEO text write a token, never the typed value: `Call {phone}`. Built-ins `{phone}`, `{tel}`, `{email}`,
`{year}` come from `site` in `src/content/site.ts`, custom ones from `values` there; `applyTokens()`
(`src/lib/tokens.ts`) fills them where the text renders. A built-in wins; an unknown token stays as typed.

## The lead form

`src/components/LeadForm.tsx` posts `full_name`, `contact_number`, `email`, `notes`, the `honeypot` field, the
reCAPTCHA v3 `token` and one `attribution` field (JSON, `src/lib/attribution.ts`), the same names as the PHP
landing boilerplate's handler. Node: `src/app/api/lead/route.node.ts` checks the honeypot, reCAPTCHA, the fields
(zod) and a per-IP limit, checks the attribution (`src/lib/attribution-server.ts`; channel and intent score in
`src/lib/attribution-fields.ts`, settings in `src/content/site.ts`), sends the lead email (intent line, "Where this
lead came from", "What they did") and the auto-reply with its value blocks (`src/lib/lead-email.ts`,
`src/lib/mail.ts`), and answers JSON (the enhanced form) or a 303 to
`/thankyou/` or `/form-error/` (no JavaScript). `/thankyou/` is noindex and pushes one `generate_lead`.

Static export (`BUILD_MODE=export`): the API route is left out (`pageExtensions`), and the form posts to
`/partials/form.php`, the PHP landing boilerplate's handler (v2.3.0 or later), which the skill's
`scripts/add_php_mail.py` copies into `php/`. Both endpoints answer the same JSON (`ok`, `code`, `message`,
`errors`) and the same limits (`FORM_RATE_LIMIT` sent leads, `FORM_RATE_ATTEMPTS` posts, per `FORM_RATE_WINDOW`).

## Environment

`.env.example` lists every name, the same as the PHP landing boilerplate's; values live only in `.env.local`
(local) or the host's settings (live). `NEXT_PUBLIC_SITE_URL`, `RECAPTCHA_SITE_KEY`, `GTM_ID`, `GA4_ID` and
`META_PIXEL_ID` are read when the page is built (set them where the build runs); server values (SMTP,
`FORM_*_EMAIL`, `RECAPTCHA_SECRET_KEY`) are read at run time and never go in a `NEXT_PUBLIC_*` name or into the
repo. `MAIL_DRY_RUN=1` is for tests only.

## Deploy

**Vercel (the default):** the GitHub repo imported into a Vercel project, which builds every push with
`npm run build`; the env values go in its project settings. No workflow: delete `.github/workflows/deploy.yml`.

**cPanel (no Vercel):** `.github/workflows/deploy.yml`, run by hand: build on the runner, the package gate, then
an upload over FTPS (FTP over TLS, the default) or SFTP with a pinned host key; plain FTP is refused, nothing is
deleted on the server and a `.env` is never uploaded (its `ref` input redeploys an earlier commit: the rollback).
Repository variable `DEPLOY_MODE` = `export` (the default: static files plus the PHP mail handler, whose `.env` the
developer uploads by hand) or `standalone` (cPanel "Setup Node.js App", startup file `app/server.js`). The same
`DEPLOY_*` names as the PHP landing boilerplate. Steps, secrets and the first-deploy checks: the skill's
`references/deploy.md`.

## Without Tailwind

Delete `@import 'tailwindcss'` and the `@theme`/`@utility` blocks from `src/app/globals.css`, remove
`postcss.config.mjs`, `tailwindcss` and `@tailwindcss/postcss`, and style with CSS Modules or plain CSS on the same
tokens (CSS variables).
