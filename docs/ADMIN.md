# Administration guide

This guide is for the owner and staff of the site. Everything is under **`/admin`**.

## Signing in and roles

**How to sign in as admin (step by step)**
1. Open `https://<your-site>/admin` (for example `https://maridady-motors-concept.vercel.app/admin`).
2. Owner: leave **Staff email** empty and type the owner password (the `ADMIN_PASSWORD` value in Vercel → your project → Settings → Environment Variables; to change it, edit that value and redeploy).
3. Staff: type your **email** and the password an administrator set for you in **Staff**.
4. Click **Sign in**. You land on **Leads** (or on the first section your role can open). **Sign out** is at the top right of Leads.


- **Owner**: leave the email empty and enter `ADMIN_PASSWORD`. The owner can open everything.
- **Staff**: email + password. Create accounts in **Staff** (owner or administrators only). Deactivating an account signs that person out immediately.
- A role decides which sections appear in the menu and which pages and downloads work:

| Role | Can open |
| --- | --- |
| Administrator | everything, including Staff, Activity and Backup |
| Sales | Leads, Stock, Members, Reports (no payment figures) |
| Content editor | Site content, Blog, Reviews, Newsletter, Stock |
| Finance | Payments, Reports, Members |

Every sign-in (and failed sign-in) and every change made in the back office is written to **Activity** and kept for a year.
Passwords are stored hashed (scrypt). To reset a staff password, set a new one on the Staff page. To change the owner password, change `ADMIN_PASSWORD` in Vercel and redeploy.

## Leads and requests (the CRM)

Every form (contact, vehicle enquiry, import, sale on behalf, dealer, careers, quick enquiry, call-back) becomes a **lead** with a reference such as `3F9A1C07BD`.

- **Status**: New → Contacted → Quote sent → Approved → In progress → Completed (or Closed). Changing it posts an update the customer can see.
- **Assigned to** and **Follow up on**: pick a colleague and a date. *Follow-ups due* lists everything due today or earlier (a customer reply sets it to today).
- **Save internal note**: only staff ever see it.
- **Message customer**: appears on the customer's tracking page, in their account (if their email matches) and is emailed when email is configured.
- **Send quote** (import, sale, vehicle, trade-in and finance leads): amount and terms (for a trade-in, the valuation offered; for finance, the proposed plan). The customer accepts or declines on the tracking page; accepting sets the lead to *Approved*.
- **Photos** sent with a sale-on-behalf request are shown on the lead and deleted with it.
- Customers follow their request at **`/track`** with the reference and the email they used. A signed-in member keeps a request in their account when they made it while signed in, or after tracking it with its reference and email. Having the same email address as someone else's request is never enough, so nobody can read another person's request by registering with their email.
- Leads and their timeline are deleted automatically `FORMS_RETENTION_DAYS` (default 90) days after the last update; photos sent with a request are deleted that many days after they were uploaded.

## Stock

- First visit: **Import** the 39-listing snapshot once. After that every vehicle is editable.
- **Stand-in photos**: until a car has its own photos it shows a labelled photo of the same model (marked *Stand-in* on the edit form and *Representative photo* on the website). Add the car's own photos and save: the stand-in is removed automatically.
- **Statuses**: Pending review, Available (shown as *Live*), Reserved, Sold, Rejected. Reserved vehicles stay visible with a badge; sold ones keep their page with a notice but leave the catalogue.
- **Featured**: tick *Feature on the homepage*, optionally with a *Featured until* date. Paid features set the date themselves and stop automatically.
- **Catalogue filters**: visitors can filter by *Location* (Nairobi, On Ship, At Port Clearing, Imports, the same choices as the original site) and *Availability* (available now, reserved, or recently sold: the latest 60 sold cars). Set a car's location when you add or edit it; cars without one still appear under *Anywhere*.
- **Member listings** arrive as *Pending*. Approve, or reject with a reason; the member is notified on their account page.
- **CSV**: *Export CSV* downloads all stock and doubles as the template. *Import vehicles from a CSV file* needs at least `make, model, year, transmission, fuel, body, condition` (price, mileage, colour, engineCc, seats, duty, interior, location, description, features separated by `;`, status and featured are optional). Every row is checked first and nothing is saved unless all rows are valid. Imported vehicles get a "photos coming soon" placeholder: open each one to add photographs before publishing.
- **Keeping stock live**: the site shows exactly what is in Stock. Add a car with **New vehicle** (or a CSV), change its price or status as things happen, and use **Reserve** / **Mark sold** the day a car is taken. There is no automatic link to Maridady's own website or system: copying it would need Maridady's written permission, and its website offers no data feed. If Maridady wants one, ask them for an export or feed and it can be connected.
- Photos are resized in the browser, checked on the server (type, magic bytes, size) and stored privately.

## Members and dealers

**Members** lists registered sellers and dealers: reset a password (a one-time temporary password is shown once), delete an account (this also deletes their listings and photos), export CSV. A paid plan shows on the member's account.

## Payments

Open **Payments** for transactions, filters, CSV export, products and refunds.

- **Mode** is shown at the top. With no M-Pesa credentials the site is in *simulation*: members can start a payment, nothing is charged, and you confirm or fail it by hand (**Simulate: customer paid**). This runs the same code as a real confirmation. See `docs/OPERATIONS.md` for sandbox and live.
- **Listing fee**: what members pay by M-Pesa to post a vehicle (starts at KES 500; change it, or switch it off to make posting free, under **Listing fee**). A new member listing waits as *Awaiting payment* until the fee is paid, then goes to the review queue. In **Stock** an unpaid listing shows *Listing fee not paid* and has **Waive fee…** instead of **Approve** (for a fee paid in cash, or a goodwill gesture; recorded in the activity log). Members with an active dealer subscription list without paying the fee. If a listing needs changes, the member edits and resubmits it without paying again.
- **Developer share**: as agreed with the website developer, 10% of every payment taken through the site (listing fees, featured listings, plans and adverts) is their share. Each payment keeps the rate in force when it was made; the share is worked out on what was kept after refunds, and only live M-Pesa payments count towards what is owed. The **Developer share** section shows what was earned, what has been paid out and what is still owed. The money itself reaches the developer outside the site (M-Pesa or bank): record each payout with **Record payout** so both sides see the same figures. The CSV export has the share for every payment. The rate is set with `DEVELOPER_SHARE_PERCENT` (see `docs/OPERATIONS.md`).
- **Products**: the two featured-listing prices (KES 900 for 15 days, KES 1,200 for 30 days) are the ones published by Maridady Motors. Add subscriptions and adverts with your own prices; nothing is priced for you.
- **Needs action**: a payment can be paid but not applied (an advert to arrange by hand, a listing that was removed, or a temporary storage error). It shows a red *Needs action* label with **Try again** and **Mark as done**; nothing is lost.
- **Refunds**: a member can request one from their receipt. Money is returned outside the site (for example by M-Pesa reversal); record the amount and reference with **Record refund** so the books match. A fully refunded featured listing is *not* switched off automatically: edit the listing.
- Receipts at `/receipt/<number>` are private to the payer and to finance staff, and are stamped **TEST RECEIPT** unless the mode is live.

## Content

- **Site content** (Administrator and Content editor). Nothing here needs a developer; changes show on the website as soon as you click save.
  - **Contact details & figures**: main phone, WhatsApp number, main email, separate dealers' phone and email, address (full, short and postal), Google Maps link, the departments listed on the contact page, social media links, the homepage figures (for example "5,000+ cars imported"; the number of cars in stock is added automatically), and the finance estimate (deposit, rate and term) used for the "about KES … per month" line on car pages and as the loan calculator's starting values. Every call button, WhatsApp button, the header, the footer, emails sent by the site and the search-engine details use these. If something is wrong (for example a phone number with letters in it), nothing is saved and the field is marked.
  - **Team**: add, edit, reorder or remove people on the Our Team page, with an optional photo. The first person is shown large at the top and new people are added at the end; anyone without a photo shows their initials.
  - **New owners (handover photos)**: the #NewestOwners photos on the homepage. Each needs a photo, a title and a date; a caption is optional. Post only clients who agreed to appear.
  - **Testimonials**: the testimonials on the Reviews page. Tick "in the customer's own words" only for real quotes; those can also appear on the homepage. Visitor reviews are approved separately under **Reviews**.
  - Replaced or deleted photos are removed from storage. Site content is included in backups.
  - Fixed in the code on purpose: the company name, the wording of the pages, and the legal pages (Terms, Privacy), which should only change after a legal review.
- **Blog**: write articles with a cover photo. Format: blank line between paragraphs, `## ` heading, `- ` list item, `> ` quote. Drafts are private. The six reproduced maridadymotors.com articles are read-only.
- **Reviews**: visitors submit; nothing shows until you approve it, and only as first name + last initial. Approve only reviews you believe are genuine. There are no pre-written reviews.
- **Newsletter**: confirmed subscribers only. Compose, save a draft, send yourself a test, then send once. Every email carries the subscriber's own unsubscribe link. Sending needs an email provider (`RESEND_API_KEY`, `FORMS_FROM_EMAIL`). A campaign cannot be sent twice at once; if the provider refuses a batch, **Retry those** re-sends only to the people who did not receive it.

## Selling flow for members

`/sell` explains the steps to anyone (create an account, details, 3–12 photos, pay the listing fee, review, go live, keep it up to date). In **their account**, each listing shows a progress strip (Submitted → In review → Live → Sold) and the one thing to do next, including the reason when a listing needs changes. New sellers see a get-started checklist.

## Email setup

**Admin → Email** (administrators and the owner) shows whether email is on, what address it sends from, where enquiries are emailed, and a step-by-step guide to set up Resend. You can paste the API key, From address and recipient inboxes there; the key is stored encrypted and is never shown again or included in backups. Send a test email from the same page. Variables set in Vercel (`RESEND_API_KEY`, `FORMS_FROM_EMAIL`, `FORMS_TO_EMAIL`) take priority over what is saved there. Making enquiries go to Maridady (`FORMS_DELIVERY=live`) stays a Vercel setting and should wait for the dealership's approval.

## Reports

**Reports** shows leads by status and source, a 14-day lead chart, quotes, stock by status and make, members, newsletter, reviews and (finance/admin) payments. CSV downloads for leads, stock, members, payments and subscribers are on the same page. The site does not track visitors; enable Vercel Web Analytics for page views.

## Backup and restore

See **Backup**. Download a full JSON backup whenever you like; with `CRON_SECRET` set, a copy is also saved nightly and kept 30 days. *Restore missing records* puts back deleted records and never overwrites existing ones. Photographs are separate files in the private Vercel Blob store and are not in the JSON file.
