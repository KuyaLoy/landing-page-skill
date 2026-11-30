# Deploy: GitHub to cPanel

Only after the developer's go-live (SKILL.md rule 9). The repo is the client's own, private, in the company's
GitHub account; the developer creates it, the secrets and the host settings (every value is typed by them, never by
this chat, never in a file of the repo or of `_landing/`).

## The modes

| Mode | When | Build | Goes to |
|---|---|---|---|
| Node on cPanel | Next.js; the host has "Setup Node.js App" and the site has SMTP | `npm run build:standalone` | The Node app's folder, in `app/` |
| Static export plus PHP mail | Next.js; no Node or no SMTP | `npm run build:export` | The domain's web root |
| The boilerplate | Type PHP | Its own build and workflow (its README > How to Deploy) | The domain's web root |
| Vercel | Only when the task names it | `npm run build` on Vercel | Vercel; env values in its settings |

The starter's workflow (`.github/workflows/deploy.yml`) does the first two: build on the runner, the package gate
(no `.env`, Markdown, browser source map or `.git` in the upload), then SFTP with a pinned host key. It never
deletes anything on the server. The boilerplate ships the same shape for type PHP (off until `DEPLOY_ENABLED=true`).

## Once per project (the developer)

1. **Deploy key:** an ed25519 key pair for this site only. The public part is authorised in cPanel > SSH Access >
   Manage SSH Keys; the private part goes into the repo's `production` environment as `SFTP_KEY`.
2. **Pinned host key:** `ssh-keyscan -p <port> <host>` on a trusted machine, the fingerprint compared with the one
   cPanel or the host shows, then the lines as `SFTP_HOST_KEY`. The workflow refuses to run without it.
3. **Secrets** (`production` environment): `SFTP_HOST`, `SFTP_PORT` (when not 22), `SFTP_USER`, `SFTP_KEY`,
   `SFTP_HOST_KEY`, `REMOTE_PATH` (absolute). **Variables** (read when the page is built): `DEPLOY_MODE`
   (`standalone` or `export`), `NEXT_PUBLIC_SITE_URL`, `RECAPTCHA_SITE_KEY`, `GTM_ID`, `GA4_ID`, `META_PIXEL_ID`.
4. **The host:**
   - Node on cPanel: Setup Node.js App > Create: Node 20.9 or later (22 when offered), the application root (for
     example `apps/<site>`, outside the web root; this is `REMOTE_PATH`), the domain as the application URL, startup
     file `app/server.js`. Environment variables in that screen: `SMTP_*`, `FORM_ADMIN_EMAIL`, `FORM_CC_EMAIL`,
     `FORM_BCC_EMAIL`, `RECAPTCHA_SECRET_KEY`, `RECAPTCHA_MIN_SCORE`, `FORM_RATE_*`, `SITE_TIMEZONE`,
     `NODE_ENV=production`. The build sits in `app/` because the selector keeps its own `node_modules` link in the
     application root; confirm on the first deploy that the app starts (its log in cPanel), and note the host's
     answer in the task notes if it does not. HTTPS: cPanel > Domains > Force HTTPS Redirect on (the Node app sends
     no redirect of its own).
   - Static export: `REMOTE_PATH` is the domain's document root. PHP 8.1 or later in MultiPHP, `expose_php` off.
     The deploy replaces the server's `.htaccess` with `php/.htaccess`: before the first deploy, copy any block the
     host wrote into the server's file (MultiPHP's "cPanel-generated handler" lines, for one) to the end of
     `php/.htaccess`, and commit it. The mail handler's `.env` goes in the web root, created on the server by the
     developer with the keys `references/php.md` > The mail handler behind a static export lists (`ALLOWED_HOSTS`
     and `RECAPTCHA_SECRET_KEY` included); the dot-file rule keeps it unserved. Its `storage/` folder must be
     writable by PHP (created on the first lead; blocked by the same file).
   - Both: SSL active (AutoSSL); the domain's SPF, DKIM and DMARC let the site's sending address deliver (the
     client's DNS: say exactly what to add when it is theirs to change).

## Each deploy

Actions > deploy > Run workflow, on `main`, after the go. Its log is the evidence: the commit it deployed (the full
hash), the package gate's OK line and the upload summary. Node mode restarts the app by uploading
`tmp/restart.txt`; cPanel's Restart button does the same. Note the deployed commit's full hash in the task notes: it
is the next rollback's target.

## Rollback

Run the workflow again with its `ref` input set to the previous release's full 40-character commit hash (from the
task notes or the previous run's log; a short hash is not accepted by checkout) or a tag: the same build comes back. The deploy never deletes, so files only the bad release added stay
on the server; they are unused (hashed build files) unless a route was added, which then is removed by hand. A
first deploy has no previous release: the rollback is the site's previous files, backed up by the developer before
the first upload (named in the plan).

## After the deploy

`references/qa.md` > Live checks: `scripts/live_check.py` on the live address, the test leads, PageSpeed Insights.
