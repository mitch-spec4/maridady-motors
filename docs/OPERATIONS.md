# Operations guide: configuration, integrations, deployment, backups, security

## 1. Configuration

Set these in the Vercel project (Settings → Environment Variables). Mark secrets **Sensitive**. Changing any variable needs a redeploy. `.env.example` lists every variable with placeholders; copy it to `.env.local` for local work (all `.env*` files except the example are git-ignored).

| Variable | Needed for | Notes |
| --- | --- | --- |
| `BLOB_READ_WRITE_TOKEN` | all stored data and photos | Added automatically when a **private** Blob store is connected |
| `ADMIN_PASSWORD` | owner sign-in to `/admin` | Long and random. Staff use their own accounts |
| `SESSION_SECRET` | sessions, newsletter links, password-reset links, M-Pesa callback address | 32+ random characters. Changing it signs everyone out and changes the M-Pesa callback address |
| `NEXT_PUBLIC_SITE_URL` | absolute links, sitemap, M-Pesa callbacks | The public **https** address |
| `FORMS_DELIVERY` | go-live switch | `demo` (default) or `live`. `live` emails enquiries to Maridady and removes every "concept"/"demo" note from the public pages. Use it only once Maridady Motors has approved the site and email is set up |
| `DEMO_INVENTORY` | demo cars | `on` (default) shows the demo inventory from `src/data/demo-stock.json` until it is removed in Admin → Demo content; `off` hides it everywhere. Set `off` before launch unless the demo is wanted |
| `FORMS_RETENTION_DAYS` | leads and enquiries | Default 90, maximum 730 |
| `RESEND_API_KEY`, `FORMS_FROM_EMAIL` | any email: customer messages, newsletter, password reset | From address must belong to a domain verified in Resend |
| `FORMS_TO_EMAIL` | emailing enquiries to the team | Comma-separated. Required for `live` delivery |
| `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY` | M-Pesa STK Push | All four together switch from *simulation* to *sandbox* |
| `MPESA_ENV` | real payments | `production` switches from sandbox to **live**. See section 2 |
| `CRON_SECRET` | nightly backup | Any long random string. Vercel sends it to the cron endpoint |
| `ALLOW_INDEXING` | search engines | `true` only after Maridady Motors has approved this site. Until then every page is `noindex` and `robots.txt` blocks everything |
| `NEXT_PUBLIC_PRIVACY_CONTACT` | privacy page | Optional address for data-protection requests; without it the page points to the contact form |

Without a storage token (for example a local `next build`) the site serves the built-in listing snapshot read-only and forms report that they cannot save.

## 2. Integrations

### Email (Resend)
Set it up from **Admin → Email** (guide, form and test send), or with the variables below.
Create a Resend account, verify the sending domain, and set `RESEND_API_KEY` and `FORMS_FROM_EMAIL`. This enables: messages and quotes emailed to customers, newsletter confirmation links and campaigns, password-reset links, and (with `FORMS_TO_EMAIL`) enquiry notifications. Without it the site says so wherever it matters (for example *"Resetting by email is not switched on"*) and never claims an email was sent.

### M-Pesa (Safaricom Daraja) STK Push
The code supports three modes and always shows which one is active (Payments page, member payment panel, receipts):

| Mode | When | What happens |
| --- | --- | --- |
| Simulation | no `MPESA_*` credentials | Nothing leaves the site. Staff confirm or fail the test payment in **Payments** |
| Sandbox | the four credentials set | Requests go to `sandbox.safaricom.co.ke`. No real money moves |
| Live | credentials + `MPESA_ENV=production` | Real payments |

**Setting up the sandbox**: create an app at developer.safaricom.co.ke, copy the Consumer Key and Secret, and use the sandbox shortcode and passkey Safaricom shows for *Lipa Na M-Pesa Online*. Set the four variables, make sure `NEXT_PUBLIC_SITE_URL` is the public https address, redeploy, and pay from a member account.

**How a payment is protected**: the callback address contains a secret; the amount in the callback must equal the amount requested; a success is confirmed with Safaricom's status query before anything is marked paid; the effect (feature a listing, start a plan) happens exactly once however many confirmations arrive; a pending payment is also re-checked every few seconds while the member waits.

**Going live is the business's decision.** It needs the business's own Paybill or Till, its own passkey and credentials, and Safaricom's go-live approval. Do not enable it with anyone else's credentials, and do not point it at Paybill 7047459 (published by Maridady Motors) unless Maridady Motors has authorised this site to take payments.

### Vercel Cron
`vercel.json` calls `/api/cron/backup` nightly at 02:00 UTC. It refuses to run unless `CRON_SECRET` is set and sent.

## 3. Deployment

1. Vercel project linked to the GitHub repository; production branch = the repository's default branch. Every pull request gets a preview deployment.
2. Connect a **private** Blob store (Storage → Create → Blob → private). Set the variables above.
3. Add the production domain (Domains) and set `NEXT_PUBLIC_SITE_URL` to it.
4. Recommended: a Vercel Firewall rule rate-limiting `/api/*` and `/admin` (the built-in limiter is per server instance and is a first line of defence only), and 2-factor sign-in on Vercel and GitHub.
5. Roll back from the Vercel Deployments list (instant); data lives in Blob and is unaffected by a rollback.

Quality gates before each release: `npx tsc --noEmit`, `npm run lint`, `npm run build`, then the browser suites below.

## 4. Backups and restore

| What | Where | Kept |
| --- | --- | --- |
| Every JSON record (listings, members, staff, leads, payments, articles, reviews, subscribers, audit log) | **Admin → Backup → Download**, and nightly in the private store (`backups/YYYY-MM-DD.json`) | download: yours; nightly: 30 days |
| Photographs | private Blob store (`uploads/…`) | until their listing, request or account is deleted |
| Source code, built-in snapshot photos | GitHub | forever |

Restore: **Admin → Backup → Restore missing records**, upload a backup and type `RESTORE`. Existing records are never overwritten, so the restore only fills gaps. To recover a single old value, open the backup JSON and re-enter it by hand. Keep an offline copy of a recent download; it contains personal data and password hashes, so store it privately.

## 5. Security and data protection

Implemented: signed HttpOnly session cookies (SameSite Strict for staff, Lax for members) that stop working as soon as the password is changed or reset, scrypt password hashing, role-based access checked on every page, action and download, an audit log, same-origin checks, per-IP and per-account rate limits, honeypot and minimum-fill-time on forms, body-size caps, server-side validation of every field, safe uploads (type, magic bytes, size, random names, `nosniff`), formula-safe CSV exports, private storage with no public listing, secrets only in environment variables, a Content-Security-Policy, HSTS and other security headers, no analytics or tracking cookies, retention limits with automatic deletion, member self-service data download and deletion.

Owner responsibilities (not something code can do):

- Register with the Office of the Data Protection Commissioner if the business requires it, appoint a privacy contact, and have the Terms and Privacy notice reviewed by a lawyer (both are drafts written for this concept site).
- Personal data is stored on Vercel's infrastructure outside Kenya (the Blob store is in `iad1`). Decide, with legal advice, whether that is acceptable and how to document it; choose a different region if needed.
- Answer data requests (access, correction, deletion): Members can download and delete their own data; for others use Leads, Members and Backup.
- Keep `ADMIN_PASSWORD`, `SESSION_SECRET`, `CRON_SECRET` and the M-Pesa credentials private, rotate them if exposed, and turn on 2-factor sign-in for Vercel and GitHub.
- The photographs and logo come from maridadymotors.com and belong to Maridady Motors. Keep the repository private and get written permission before publishing the site.

## 6. Launch checklist (what needs credentials or approval)

1. Written approval from Maridady Motors to publish this site (name, logo, photos), and the legal review of Terms and Privacy (item 5). Agree the listing fee in the same agreement.
2. Resend account and verified domain (`RESEND_API_KEY`, `FORMS_FROM_EMAIL`, `FORMS_TO_EMAIL`).
   Then set `FORMS_DELIVERY=live` and `ALLOW_INDEXING=true` and redeploy. This is the go-live switch: enquiries are emailed to Maridady, and every "concept" and "demo" note (header banner, footer, page titles, form notes, Terms, Privacy, account and listing notes) disappears at once. Until then those notes stay, so visitors are never told their enquiry reached Maridady when it did not.
   To check a build before switching, run the go-live check in `tests/e2e/launch.js` (instructions at the top of the file); it uses a stand-in email service (`RESEND_API_URL`) so nothing is sent.
3. M-Pesa: sandbox first, then the business's own live credentials and Safaricom approval.
4. Strong `ADMIN_PASSWORD`, `SESSION_SECRET`, `CRON_SECRET`; staff accounts instead of sharing the owner password.
5. Legal review of Terms and Privacy; privacy contact; ODPC registration if required.
6. Vercel Firewall rate-limit rule; custom domain.
7. Optional: exported Instagram photos (the build environment cannot reach Instagram); WhatsApp Business API if automated messages are wanted (the site currently opens WhatsApp links only).

## 7. Testing

`tests/e2e` holds browser suites (Playwright, plain Node). Install Playwright's Chromium once (`npx playwright install chromium`), start the site with local test credentials, and run them one at a time, restarting the server (and deleting `.data`) between suites because the in-memory rate limiter is per process:

```bash
rm -rf .data
ADMIN_PASSWORD='test-password-for-local-run' SESSION_SECRET='local-test-secret-0123456789abcdef0123456789' npx next dev -p 3101
node tests/e2e/platform.js   # roles, audit log, CRM, tracking, uploads, CSV, reserved, recently viewed, notifications
node tests/e2e/payments.js   # simulated M-Pesa, receipts, refunds, callback safety, products, plans
node tests/e2e/content.js    # blog CMS, reviews, campaigns, reports, backup/restore, SEO
node tests/e2e/extras.js     # listing extras
node tests/e2e/redesign.js   # home sections, filters, vehicle actions, trade-in and finance forms, redirects, phone/tablet/desktop layouts
```

They use the local file store (`.data`, git-ignored) and the test credentials above, never production data.
