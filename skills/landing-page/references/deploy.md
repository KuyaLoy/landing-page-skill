# Deploy: Vercel, or GitHub to cPanel over FTPS

Only after the developer's go-live (SKILL.md rule 9). The repo is the client's own, private, in the company's
GitHub account; the developer creates it, the host settings and every secret (every value is typed by them, never
by this chat, never in a file of the repo or of `_landing/`).

## The modes

| Mode | When | Build | Goes to | Env values |
|---|---|---|---|---|
| **Vercel** (Next.js default) | Next.js, the client accepts Vercel | `npm run build` on Vercel | Vercel, from the GitHub repo | Vercel's project settings |
| **Static export plus PHP mail** (Next.js on cPanel, default) | Next.js, no Vercel, the client has cPanel | `npm run build:export` | The web root, over FTPS | A `.env` uploaded by hand |
| Node on cPanel | Next.js, no Vercel, the host has "Setup Node.js App" and the developer picks it | `npm run build:standalone` | The Node app's folder, in `app/` | The Node app's screen |
| **The boilerplate** (type PHP) | Type PHP | Its own build and workflow | The web root, over FTPS | A `.env` uploaded by hand |

Vercel has no GitHub deploy workflow: Vercel builds every push itself. The cPanel modes use a workflow: the
starter's `.github/workflows/deploy.yml` (export and standalone) or the boilerplate's (type PHP). Both build on the
runner, run a package gate (no `.env`, Markdown, source map or `.git` in the upload), and upload over **FTPS**
(`DEPLOY_PROTOCOL=ftps`, FTP over TLS on port 21, the certificate verified: the default) or SFTP with a pinned host
key. **Plain FTP is refused** (it sends the password in clear): a host without TLS on FTP and without SFTP is a
blocker, so stop and ask the lead. The starter's workflow never deletes on the server; the boilerplate's removes
only files it deployed before. Neither ever uploads or removes a `.env`.

## Vercel (Next.js)

1. **The project:** Vercel > Add New > Project > import the GitHub repo (the developer signs in). Framework Next.js,
   the root directory where `package.json` is, the build command `npm run build` (leave `BUILD_MODE` unset), Node
   20 or 22 (Settings > Build and Deployment, the same major as `.nvmrc`). Delete the starter's
   `.github/workflows/deploy.yml` from the repo: it is for cPanel only.
2. **Env values** in Settings > Environment Variables, **Production** only (Preview too only when the task asks for
   working previews), never in the repo: `NEXT_PUBLIC_SITE_URL` (the live URL), `RECAPTCHA_SITE_KEY`, `GTM_ID`,
   `GA4_ID`, `META_PIXEL_ID` (read when the page is built: redeploy after a change), `SMTP_HOST`, `SMTP_PORT` (587
   or 465: Vercel blocks port 25), `SMTP_USER`, `SMTP_PASS`, `SMTP_ENCRYPTION`, `SMTP_FROM_NAME`, `SMTP_FROM_EMAIL`,
   `FORM_ADMIN_EMAIL`, `FORM_CC_EMAIL`, `FORM_BCC_EMAIL`, `RECAPTCHA_SECRET_KEY`, `RECAPTCHA_MIN_SCORE`,
   `FORM_RATE_*`, `SITE_TIMEZONE` (the names in `.env.example`). Never `MAIL_DRY_RUN`. The app reads no
   `ALLOWED_HOSTS`: the live domain goes into the reCAPTCHA key's domains instead.
3. **Domain and DNS:** Settings > Domains: add the domain and `www`, one redirecting to the other (the canonical
   one is `NEXT_PUBLIC_SITE_URL`). Vercel shows the DNS records to add (an A record for the apex, a CNAME for
   `www`): copy them from that screen, never from memory, and tell the client exactly what to add when the DNS is
   theirs. HTTPS comes by itself once the records resolve. The email domain's SPF, DKIM and DMARC as below.
4. **The lead route on Node:** `src/app/api/lead/route.node.ts` sets `runtime = 'nodejs'` (nodemailer needs Node).
   Check it on the deployment: Deployments > the latest > the build log lists `ƒ /api/lead` (dynamic), and its
   Functions tab shows the route on the Node.js runtime.
5. **Limits there:** the per-IP limit counts per running instance, so on Vercel it is best effort; reCAPTCHA and the
   honeypot stay the guards (a decision in the plan). Vercel sends its own HSTS header too; both are fine.

Each deploy: a push to `main` is a production deploy (the developer's go first); note the deployment URL and its
commit. **Rollback:** Deployments > the previous production deployment > Instant Rollback (or Promote).

## cPanel over FTPS (static export, Node app, type PHP)

Once per project (the developer):

1. **An FTP account for the site:** cPanel > FTP Accounts > Add: its directory the site's folder (the web root, a
   subfolder for a page inside a client's site, or the Node app's folder). Note the FTP server name cPanel shows
   (Configure FTP Client): the TLS certificate must match the host name, so a certificate error means using that
   server name as `DEPLOY_HOST`. Ask at intake whether this account (and the folder) already exists.
2. **The `.env`, uploaded by hand once** (static export and type PHP): File Manager, or an FTP client over
   "explicit FTP over TLS", into the site's folder next to `index`, never through git or the workflow. Give the
   developer its names from the boilerplate's `.env.example` at its tag (a static export: `references/php.md` > The
   mail handler behind a static export; type PHP: its `.env.example` and README > What to Edit > Site Info) and say which are required
   on live: `FORM_ADMIN_EMAIL`, `RECAPTCHA_SITE_KEY`, `RECAPTCHA_SECRET_KEY`, `ALLOWED_HOSTS` (the live domain and
   `www`), the `SMTP_*` when sending over SMTP. The developer types the values; nobody pastes them in the chat.
   After the first deploy, `scripts/live_check.py` proves `/.env` answers 403 or 404.
3. **GitHub > Settings > Environments > `production`**, then Secrets and variables > Actions:
   - Secrets: `DEPLOY_HOST`, `DEPLOY_USER` (the FTP account, `name@domain`), `DEPLOY_PASSWORD`. SFTP instead:
     `DEPLOY_SSH_KEY` (an ed25519 key for this site, authorised in cPanel > SSH Access) and `DEPLOY_HOST_KEY`
     (`ssh-keyscan -p <port> <host>`, its fingerprint compared with the one the host shows).
   - Variables: `DEPLOY_PROTOCOL` (`ftps`, the default from boilerplate v2.2.0: set it anyway on an older tag,
     or `sftp`), `DEPLOY_PORT` (21, or the SSH port),
     `DEPLOY_PATH` (`.` when the FTP account's own folder is the site's folder, else the path from its root),
     `DEPLOY_ENABLED=true` (the boilerplate only). The Next.js starter also reads `DEPLOY_MODE` (`export`, the
     default, or `standalone`), `NEXT_PUBLIC_SITE_URL`, `RECAPTCHA_SITE_KEY`, `GTM_ID`, `GA4_ID`, `META_PIXEL_ID`
     (read when the page is built).
4. **The host:**
   - Static export and type PHP: PHP 8.1 or later in MultiPHP, `expose_php` off. The deploy replaces the server's
     `.htaccess`: before the first deploy, copy any block the host wrote into it (MultiPHP's "cPanel-generated
     handler" lines, for one) to the end of `php/.htaccess` (the boilerplate: its `.htaccess`), and commit it. The
     handler's `storage/` must be writable by PHP (created on the first lead; blocked by the same file).
   - Node on cPanel: Setup Node.js App > Create: Node 20.9 or later (22 when offered), the application root (for
     example `apps/<site>`, outside the web root: the FTP account's folder), the domain as the application URL,
     startup file `app/server.js`. Environment variables in that screen: `SMTP_*`, `FORM_*_EMAIL`,
     `RECAPTCHA_SECRET_KEY`, `RECAPTCHA_MIN_SCORE`, `FORM_RATE_*`, `SITE_TIMEZONE`, `NODE_ENV=production`. The build
     sits in `app/` because the selector keeps its own `node_modules` link in the application root; confirm on the
     first deploy that the app starts (its log in cPanel). Force HTTPS Redirect on (the app sends none itself).
   - All: SSL active (AutoSSL); the domain's SPF, DKIM and DMARC let the site's sending address deliver (the
     client's DNS: say exactly what to add when it is theirs to change).

Each deploy: Actions > deploy > Run workflow on `main` (the boilerplate's also runs on a push to `main` once
enabled), after the go. Its log is the evidence: the commit it deployed (the full hash), the package gate's OK line
and the upload summary. Node mode restarts the app by uploading `tmp/restart.txt`. Note the deployed commit's full
hash in the task notes: it is the next rollback's target.

**Rollback:** the starter's workflow again with its `ref` input set to the previous release's full 40-character
commit hash (or a tag): the same build comes back. It never deletes, so files only the bad release added stay on
the server, unused unless a route was added (then removed by hand). The boilerplate: revert the commit on `main` and
push (its workflow re-uploads the changed files). A first deploy has no previous release: the rollback is the
site's previous files, backed up by the developer before the first upload (named in the plan).

## After the deploy

`references/qa.md` > Live checks: `scripts/live_check.py` on the live address (it fails a `/.env` that is not a
401, 403, 404 or 410), the test leads, PageSpeed Insights.
