# Maridady Motors – website

Node.js (22.13+) + Express + SQLite (built into Node) + EJS. No separate database server.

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

## Needed from the owners
1. **Hosting / server access** (any host that runs Node 22) and **DNS** for maridadymotors.com.
2. **Current database export** – cars, users and photos are not public, so they must be migrated from the old system into `cars`/`users` (same IDs keep old car links working).
3. **Admin email + password** → `ADMIN_EMAIL`, `ADMIN_PASSWORD`.
4. **SMTP mail account** → `SMTP_URL`, so leads are emailed to staff.

Not rebuilt (were payment/investment flows on the old site; handled as enquiries for now): M-Pesa/card payments, Importers Club investment purchase and subscriptions, shop checkout.
