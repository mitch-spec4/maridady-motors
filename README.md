# Maridady Motors – website

Node.js 22 + Express + libSQL/SQLite (local file in development, Turso in production) + EJS.

```bash
npm install
cp .env.example .env      # fill in, then export the values (or use your host's env settings)
npm run seed              # copies makes, models, filters, pages and blog from the current site
npm start                 # http://localhost:3000 – admin at /admin
```

## What's where
- `server.js` – public site: search/listing, car pages, sell-a-car, accounts, blog, content pages, every form.
- `admin.js` – back office at `/admin`: cars (approve submitted cars: status `pending` → `available`), makes, models, blog, pages, filter lists, users, leads.
- `views/` – templates; `public/` – CSS, JS, images, uploads.
- Data lives in `data/maridady.db`, photos in `public/uploads/` – **back up both**.

Old URLs (`/car-listing/1/toyota`, `/car-detail/:id`, `/blog-detail/:id`, `/sacco`…) and form addresses are kept, so links and search rankings survive.

## Security
- Logins: signed JWT (HS256) in an `HttpOnly`, `SameSite=Lax`, `Secure` cookie; re-checked against the database on protected pages, so a password change or deleted user signs out everywhere.
- Passwords: bcrypt (cost 12), minimum 8 characters; reset links are single-use, hashed in the database and expire after 1 hour.
- Cross-site form posts are rejected; login/sign-up and forms are rate limited; strict security headers (CSP, HSTS, no framing).
- Uploads: images (and PDF for documents) only, 8 MB max, random file names.
- **Secrets live only in environment variables** (see `.env.example`). `.env`, the database and uploads are git-ignored. The app refuses to start in production without `SESSION_SECRET`.

## Needed from the owners
1. **Hosting / server access** (any host that runs Node 22) and **DNS** for maridadymotors.com.
2. **Current database export** – cars, users and photos are not public, so they must be migrated from the old system into `cars`/`users` (same IDs keep old car links working).
3. **Admin email + password** → `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
4. **SMTP mail account** → `SMTP_URL`, so leads are emailed to staff.

Not rebuilt (were payment/investment flows on the old site; handled as enquiries for now): M-Pesa/card payments, Importers Club investment purchase and subscriptions, shop checkout.
