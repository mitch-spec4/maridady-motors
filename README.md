# Maridady Motors — Premium Website Redesign (Concept)

The new Maridady Motors website (concept for approval), built on an existing dealership design system and adapted to
Maridady's business, content, logo and colours. Until Maridady Motors approves it, it asks search engines not to index it.

## Stack

- Next.js 16 (App Router, Cache Components, all routes statically generated)
- TypeScript, Tailwind CSS v4, Framer Motion, Lucide React

```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
npm run lint
```

Set `NEXT_PUBLIC_SITE_URL` to the deployed URL so metadata and the sitemap use absolute links.

## Documentation

- [`docs/ADMIN.md`](docs/ADMIN.md): running the back office: roles, leads and requests, stock and CSV, payments, content, reports, backups.
- [`docs/OPERATIONS.md`](docs/OPERATIONS.md): configuration, email and M-Pesa integrations, deployment, backups and restore, security and data protection, launch checklist, tests.

## Pages

| Route | Purpose |
| --- | --- |
| `/` | Hero with quick search and live stock count, dealership introduction with key figures, featured vehicles, services (imports, financing, trade-ins, selling), categories, makes, recent arrivals, import, sell or trade in, #NewestOwners client deliveries and approved reviews, partners, journal, contact |
| `/about` | Who we are, what we do, mission, vision and values from the existing About Us page |
| `/vehicles` | Searchable inventory: make, model, price, year, mileage, body, transmission and fuel filters, sorting (incl. lowest mileage) and pagination (state kept in the URL) |
| `/vehicles/[slug]` | Gallery with full-screen lightbox, price and illustrative monthly payment, stock ID, specifications, listing notes, enquiry form, WhatsApp enquiry (vehicle, price, stock ID and link), apply for finance, trade in, similar vehicles, loading skeleton |
| `/trade-in` | Trade-in benefits, proposed process and a valuation form with photos; opened from a vehicle page it is linked to that car |
| `/book-appointment` | Office visit, representative visit or online meeting, with date and time; linked to a car when opened from one |
| `/make-an-offer`, `/reserve` | Offer or reservation request on a specific car (from its page) |
| `/car-alerts` | The old "Email and SMS alerts": matching stock is emailed at once, new matches when listed; one-click stop link (`/alerts/stop`) |
| `/referral`, `/car-carrier`, `/review-your-car` | Referral with gift choice, car-carrier trip booking, and a review of the car bought (moderated with other reviews) |
| `/team` | The old "My Team" page |
| `/importers-club`, `/smart-cab`, `/sacco`, `/driving-school` | Service content from the old site, each with its own form (investment registration, SACCO account opening, driving lessons) |
| `/import-on-behalf` | The four-step importation process, current import offers and an import enquiry form |
| `/sale-on-behalf` | Service explanation, benefits, proposed process and a vehicle submission form |
| `/partners` | Partner benefits, posting information and dealer registration |
| `/car-loan-calculator` | Finance highlights, repayment calculator, finance application (bank asset finance or Flexi-Pay; prefilled from a vehicle page), bank requirements and procedure |
| `/blog`, `/blog/[slug]` | The six existing blog articles with a category filter and article layout |
| `/account`, `/account/listings/new`, `/account/listings/[slug]/edit` | Dealer and private-seller accounts: sign up, post and edit vehicles with photo upload, mark sold, delete listings or the whole account |
| `/search` | Search results for vehicles, articles and pages (also reachable from the header search box) |
| `/saved` | The visitor's saved vehicles, with a single enquiry about all of them |
| `/careers` | The old Careers posting (closed) and an expression-of-interest form |
| `/terms`, `/privacy` | Terms of use and a privacy notice that reflects the current delivery mode |
| `/newsletter/confirm`, `/newsletter/unsubscribe` | Signed one-click newsletter confirmation and unsubscribe |
| `/admin` | Back office (owner + staff roles): **Leads** CRM, **Stock** (CSV import/export, statuses incl. reserved, featured), **Members**, **Payments**, **Blog**, **Reviews**, **Newsletter** campaigns, **Reports**, **Staff**, **Activity** log, **Backup**. See `docs/ADMIN.md` |
| `/track` | Customers follow an import, sale or vehicle request with their reference and email, answer quotes and send messages |
| `/reviews`, `/receipt/[id]` | Moderated customer reviews, private payment receipts |
| `/contact` | Contact details, Google Maps link, WhatsApp and contact form |

## Content sources and honesty rules

- **Business information** (`src/lib/site.ts`): taken from the live site. Inconsistent details, such as the
  second dealer phone number, are kept in `needsConfirmation` and shown with a label.
- **Vehicles**: `src/data/stock.json` is a snapshot of the 39 listings on maridadymotors.com (2 December 2026): make, model,
  year, price, mileage, fuel, transmission, engine, colour, duty, drive type and stock ID, in the site's own order. It is served
  read-only until the owner imports it into live storage from `/admin/stock`. Honesty rules for the snapshot:
  - Mileage figures under 1,000 km on the old site (e.g. "85") are clearly placeholders and are shown as "Not stated".
  - One listing (2021 RAV4) has no fuel type; it is shown as petrol with a note asking buyers to confirm.
  - Body style and seat count are inferred from the model (the old site does not publish them); no equipment list was invented.
  - Condition is "Foreign used" for cars the old site marks as imported from Japan, "Locally used" for Kenyan-registered ones.
  - **Photos**: until the dealership's own photos are added (see "Vehicle photos" below), each listing shows a freely licensed
    photo of the same model from Wikimedia Commons, labelled "Representative photo" on the card and credited (photographer and
    licence) under the gallery. Adding a listing's real photos removes the label automatically.
- **Payments**: featured listing prices and the M-Pesa paybill are placeholders until Maridady Motors confirms them.
  Both figures were verified on the live Dealers' Corner page. Partner and banner advertising prices are not
  published, so they are marked "Needs confirmation".
- **Sale on Behalf**: the live site has no dedicated page, so the process is shown as a proposal to confirm.
- **Journal**: the six articles published on maridadymotors.com (2020–2024), with their original wording, dates and
  images. Categories and reading times are added by the redesign. Rules and rates in them may be out of date.
- **About**: Mission, vision and "what we do" come from the existing About Us page, and the company history
  (formerly Kegeco International Limited, started 2013) from the blog. Unverifiable superlatives such as "best car
  dealers in Kenya" were left out.
- **Forms**: see "Backend" below. In the default demo mode, visitors are told plainly that their enquiry is
  kept in the site owner's private inbox and was **not** sent to Maridady Motors.
- **Client deliveries**: the six #NewestOwners stories in `src/data/deliveries.ts` are the "Reviews" carousel from the
  maridadymotors.com home page, paired with the matching photographs. No testimonials were written for the redesign; visitor
  reviews appear only after the owner approves them.
- **Trade-in**: the old site links to a trade-in page with no content, so the trade-in process is shown as a proposal to confirm.
- **Images**: every image comes from the existing Maridady website: vehicle photos, logo, import and finance
  banners, About Us photos and blog images. None are AI-generated. Until the listings' own photos are added, vehicles show labelled, credited model photos from
  Wikimedia Commons. See `public/images/SOURCES.md`.

## Backend

All forms (contact, vehicle enquiry, import, sale on behalf with photos, trade-in with photos, finance application, dealer registration, careers, quick enquiry, call-back, review) post to `POST /api/enquiries`. Trade-in and finance requests started from a vehicle page are linked to that listing. Each enquiry also becomes a lead in the CRM.

- **Validation**: the same rules (`src/lib/forms/validate.ts`) run in the browser and again on the server. The server
  accepts only the fields each form defines, enforces select options, number ranges and length limits, and checks a
  vehicle enquiry points at a real vehicle.
- **Abuse protection**: same-origin check, JSON-only, 32 KB body cap, hidden honeypot field, minimum fill time, and a
  best-effort in-memory limit of 5 submissions per IP per 10 minutes. For strict limits add a Vercel Firewall rate rule.
- **Storage**: a **private** Vercel Blob store (`BLOB_READ_WRITE_TOKEN`). Every record is deleted automatically after
  `FORMS_RETENTION_DAYS` (default 90). IP addresses are never stored. In local development, with no token, records
  go to `./.data` (git-ignored); production never falls back to disk.
- **Delivery modes** (`FORMS_DELIVERY`):
  - `demo` (default): enquiries stay in the owner's inbox. Visitors are told they were not sent to Maridady.
  - `live`: each enquiry is emailed through [Resend](https://resend.com) to `FORMS_TO_EMAIL`, and visitors are told it
    was sent to Maridady **only if sending succeeded**. If email is not configured, or the send fails, the visitor sees
    an error with phone/WhatsApp fallbacks (a failed send is still saved). It never silently falls back to demo wording.
  - `live` is also the go-live switch for the wording: every "concept" and "demo" note disappears from the public pages.
  - Set `live` only after Maridady Motors has authorised this site to receive enquiries on its behalf.
- **Back office**: `/admin`. The owner signs in with `ADMIN_PASSWORD`; staff sign in with email and password and see only what their role allows
  (signed, HttpOnly, SameSite=Strict cookie, 8 hours). Sign-in attempts are rate limited and every sign-in and change is written to the activity log.
  CSV exports neutralise spreadsheet formulas.

| Variable | Purpose |
| --- | --- |
| `BLOB_READ_WRITE_TOKEN` | Set automatically when a private Blob store is connected to the project |
| `ADMIN_PASSWORD` | Password for `/admin` |
| `SESSION_SECRET` | 32+ random characters used to sign admin, member and newsletter-link tokens. Accounts, uploads and the newsletter switch off without it |
| `FORMS_DELIVERY` | `demo` (default) or `live` |
| `FORMS_RETENTION_DAYS` | Days before records are deleted (default 90, max 730) |
| `RESEND_API_KEY`, `FORMS_FROM_EMAIL`, `FORMS_TO_EMAIL` | Email delivery (comma-separate multiple recipients). In demo mode this only notifies the owner |
| `RESEND_API_URL` | Testing only: points email at a local stand-in (see `tests/e2e/launch.js`). Leave unset in production |
| `NEXT_PUBLIC_PRIVACY_CONTACT` | Email address shown on the privacy page for data requests |
| `NEXT_PUBLIC_SITE_URL` | Public https URL, for metadata, the sitemap and M-Pesa callbacks |
| `ALLOW_INDEXING` | `true` lets search engines index the site. Leave unset until Maridady Motors has approved it |
| `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY` | Daraja credentials. Without them payments run in simulation; with them, in the Safaricom sandbox |
| `MPESA_ENV` | `production` switches to live payments (the business's own credentials and Safaricom approval required) |
| `CRON_SECRET` | Enables the nightly backup (`vercel.json`) |
| `AT_USERNAME`, `AT_API_KEY`, `AT_SENDER_ID` | Africa's Talking SMS for "Email and SMS" car alerts (secret key; sender ID optional). Without them no SMS is sent and the alerts page says so. `AT_USERNAME=sandbox` uses their sandbox |
| `NEXT_PUBLIC_ZOHO_SALESIQ_WIDGET` | Zoho SalesIQ live chat widget code (public, from Zoho SalesIQ → Brands → Installation). Unset: no chat and no Zoho in the security policy |

Changing any variable needs a redeploy. Forms wording is decided at build time, so `FORMS_DELIVERY` must be changed
together with a redeploy.

## Vehicle photos

The snapshot's photos live on maridadymotors.com, which only serves them to its own pages. With Maridady's permission,
copy them with:

```bash
node scripts/import-stock-photos.mjs   # downloads each listing's gallery into public/images/stock/<id>/, resized to 1600 px
```

then commit `public/images/stock` and `src/data/stock.json` and redeploy. Cards, galleries, search results and category
tiles use them automatically. Photos can also be uploaded per listing in `/admin/stock` after importing the snapshot.

## Search, enquiry and saved vehicles

- **Site search**: the header search opens a dialog (also `/` or Ctrl/⌘+K anywhere). It searches vehicles, articles and pages as you type
  and is fully keyboard operable. Queries are understood in plain language: `prado diesel`, `suv under 6m`, `2018 hybrid`, `1m-2m`,
  `auto toyota` (prices, years, and words like *auto*, *sedan*, *4x4*). The same matching powers `/search` and the catalogue's search
  box (`src/lib/search`). Recent searches stay in the visitor's browser.
- **Enquiry panel**: a floating "Enquire" button (and buttons across the site) opens a slide-over with WhatsApp, a phone link, a quick
  message form and a "call me back" request. Opened from a vehicle it becomes a vehicle enquiry. On phones, vehicle pages get a sticky
  bar with Enquire, WhatsApp and call. All forms use the same honest demo/live wording as before.
- **Saved vehicles**: a heart on every card and vehicle page saves to the visitor's own browser (no account). `/saved` lists them and
  can enquire about all of them at once or send the list on WhatsApp.
- **Polish**: hero photo settles in with a light parallax, cards fade to a second photo on hover, galleries swipe and respond to arrow
  keys, a hairline reading-progress bar, and a "shop by manufacturer" index on the home page. All motion respects *reduce motion*.

## Stock, accounts and the newsletter

- **Stock admin** (`/admin/stock`): add and edit vehicles (with photos), approve or reject
  member listings with a reason, mark sold, relist, feature on the homepage, or delete.
- **Member accounts** (`/account`): private sellers and dealers sign up, post vehicles (3–12 photos) and manage them. New
  and edited listings stay **pending** until the owner approves them; nothing a member posts is public before that. Names,
  emails and phone numbers are never shown on listings. Passwords are hashed with scrypt, sessions are signed HttpOnly
  cookies, sign-up and sign-in are rate limited, and members can delete their account, listings and photos themselves.
  Members can reset a forgotten password by email link when an email provider is configured; otherwise the owner resets it in `/admin/users`.
- **Photos**: resized to 1600 px in the browser, checked on the server (type, magic bytes, size), stored privately and served
  through `/media/...` with random names and a five-minute cache, so deleted photos vanish quickly. They are deleted with their listing or account.
- **Newsletter**: footer sign-up, confirmation by signed link, one-click unsubscribe, suppression list, and a CSV export of
  **confirmed** addresses only. Without an email provider, sign-ups stay *pending* and the form says so. Campaigns (draft, test, send once to confirmed
  subscribers, with each person's unsubscribe link) are sent from `/admin/subscribers` when an email provider is configured.
- **Careers / Terms**: Careers reproduces the old posting (now closed) with an interest form. The terms of use were written for
  this concept site (the old site publishes none) and must be reviewed by a lawyer before real use.

## Structure

```
src/
  app/                 routes: public pages, /account, /admin, /track, /receipt, /api (enquiries, newsletter, uploads, payments, mpesa, cron), /media,
                       /newsletter, sitemap, robots, page transition template
  components/
    layout/            header (desktop dropdown + mobile menu), footer, newsletter form, wordmark
    ui/                buttons, section headings, page hero, reveal animation, timeline, notices
    vehicles/          vehicle card, inventory browser, gallery, share buttons
    forms/             enquiry form and context
    enquiry/           enquiry panel, floating launcher, provider
    search/            search dialog and its shortcuts
    stock/             listing form (photo upload, reorder, validation echo)
    blog/              post card, blog index
    LoanCalculator.tsx
  data/                stock snapshot, make list, blog articles
  lib/
    search/            query parser/matcher, page index, site-wide search
    stock/             types, snapshot seed, store, cached queries, validation, service
    accounts/          password hashing, signed sessions, user store
    forms/             validation, definitions, storage, email, rate limiting
    admin/             owner session
    storage.ts         one private-storage layer (Vercel Blob in production, ./.data in development)
    newsletter.ts, email.ts, origin.ts, site.ts, format.ts
```

## Maridady content

- Blog: the 113 articles from maridadymotors.com (`src/data/posts.ts`, images in `public/images/blog/`).
- Service pages: SACCO, Importers Club, Smart Cab and Driving Academy (`src/data/pages.ts`, route `src/app/[page]`).
- Old maridadymotors.com links (`/about-us`, `/car-listing/...`, `/blog-detail/<id>`, ...) redirect to the new pages (`next.config.ts`).
