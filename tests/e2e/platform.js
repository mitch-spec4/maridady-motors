// End-to-end checks for the back office: roles, audit log, CRM, tracking, uploads, CSV, reserved, recently viewed, notifications.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const base = process.env.VZ_BASE || 'http://localhost:3101';
const IMG = path.join(__dirname, 'fixtures');
const DATA = path.join(process.cwd(), '.data');
const OWNER = process.env.VZ_ADMIN_PASSWORD || 'test-password-for-local-run';
const results = [];
const check = (n, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${n} ${extra}`);
const step = async (name, fn) => { try { await fn(); } catch (e) { check(name, false, String(e.message).split('\n').slice(0, 4).join(' | ') + ' @ ' + (String(e.stack).split('\n').find((l) => l.includes('platform.js')) || '')); } };

async function api(kind, fields, extra = {}) {
  const r = await fetch(base + '/api/enquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind, fields, startedAt: Date.now() - 5000, ...extra }) });
  return { status: r.status, body: await r.json() };
}

(async () => {
  const browser = await chromium.launch();
  const mk = async () => { const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); p.setDefaultTimeout(20000); return { c, p }; };
  const login = async (p, email, pw) => {
    await p.goto(base + '/admin', { waitUntil: 'networkidle' });
    if (email) await p.locator('#admin-email').fill(email);
    await p.locator('#admin-password').fill(pw);
    await p.getByRole('button', { name: 'Sign in' }).click();
  };
  const pageErrors = [];

  // ---------- owner: import stock, create staff ----------
  const O = await mk(); O.p.on('pageerror', (e) => pageErrors.push('owner: ' + e.message));
  await login(O.p, '', OWNER);
  await O.p.getByRole('heading', { name: 'Leads' }).waitFor();
  check('owner sign-in shows the Leads page', true);
  await O.p.goto(base + '/admin/stock', { waitUntil: 'networkidle' });
  if (await O.p.getByRole('button', { name: /^Import \d+ listings/ }).count()) {
    await O.p.getByRole('button', { name: /^Import \d+ listings/ }).click();
    await O.p.getByText('The listing snapshot was imported').waitFor();
  }
  check('stock imported', /Live 39/.test(await O.p.locator('main').innerText()));

  await step('create staff', async () => {
    await O.p.goto(base + '/admin/staff', { waitUntil: 'networkidle' });
    for (const [name, email, role] of [['Sam Sales', 'sam@test.local', 'sales'], ['Cora Content', 'cora@test.local', 'content'], ['Fin Finance', 'fin@test.local', 'finance']]) {
      const form = O.p.locator('form', { has: O.p.locator('input[name=password][placeholder^="Initial"]') });
      await form.locator('input[name=name]').fill(name);
      await form.locator('input[name=email]').fill(email);
      await form.locator('select[name=role]').selectOption(role);
      await form.locator('input[name=password]').fill('staff-pass-12345');
      await form.getByRole('button', { name: 'Add staff member' }).click();
      await O.p.getByText(`Added ${name}.`).waitFor();
    }
    check('three staff accounts created', (await O.p.locator('main ul > li').count()) === 3);
  });

  // ---------- sales staff: allowed and forbidden areas ----------
  const S = await mk(); S.p.on('pageerror', (e) => pageErrors.push('staff: ' + e.message));
  await step('staff access', async () => {
    await login(S.p, 'sam@test.local', 'staff-pass-12345');
    await S.p.getByRole('heading', { name: 'Leads' }).waitFor();
    const nav = await S.p.locator('nav[aria-label=Admin]').innerText();
    check('sales role sees Leads/Stock/Members/Reports only', /Leads/.test(nav) && /Stock/.test(nav) && !/Staff/.test(nav) && !/Payments/.test(nav) && !/Blog/.test(nav), nav.replace(/\n/g, ' | '));
    await S.p.goto(base + '/admin/staff', { waitUntil: 'networkidle' });
    check('sales role is turned away from /admin/staff', !(await S.p.getByText('Staff accounts').count()) && S.p.url().endsWith('/admin'), S.p.url());
    const exportStatus = (await S.c.request.get(base + '/admin/subscribers/export')).status();
    check('sales role cannot export subscribers', exportStatus === 401, String(exportStatus));
    check('anonymous cannot export leads', (await fetch(base + '/admin/export')).status === 401);
    check('anonymous cannot export stock', (await fetch(base + '/admin/stock/export')).status === 401);
  });

  // ---------- CRM flow ----------
  let ref = '';
  const buyer = { name: 'Buyer Test', phone: '0712345678', email: 'buyer@test.local', make: 'Toyota', model: 'Land Cruiser Prado', yearFrom: '2019', budget: '4500000', notes: 'Diesel, white, low mileage please' };
  await step('crm', async () => {
    const r = await api('import', buyer);
    ref = r.body.id;
    check('import request accepted with a reference', r.status === 200 && /^[0-9A-F]{10}$/.test(ref), JSON.stringify(r.body));
    const li = () => S.p.locator('li', { hasText: ref }).first();
    await S.p.goto(base + `/admin?open=${ref}`, { waitUntil: 'networkidle' });
    await li().waitFor();
    check('lead shows as New and opens from the link', /New/.test(await li().innerText()) && (await li().locator('select[name=status]').isVisible()));
    await li().locator('select[name=status]').selectOption('contacted');
    await li().locator('select[name=assignee]').selectOption({ label: 'Sam Sales' });
    const today = new Date().toISOString().slice(0, 10);
    await li().locator('input[name=followUp]').fill(today);
    await li().getByRole('button', { name: 'Save', exact: true }).click();
    await li().getByText('Status changed to Contacted').waitFor();
    const t1 = await li().innerText();
    check('status, assignee and follow-up saved', /Contacted/.test(t1) && /Sam Sales/.test(t1) && /Follow up/.test(t1), t1.slice(0, 120).replace(/\n/g, ' '));
    await li().locator('textarea[name=text]').first().fill('Internal only secret note');
    await li().getByRole('button', { name: 'Save internal note' }).click();
    await li().getByText('Internal only secret note').waitFor();
    await li().locator('textarea[name=text]').first().fill('We found two matching cars for you');
    await li().getByRole('button', { name: 'Message customer' }).click();
    await li().getByText('We found two matching cars for you').waitFor();
    await li().locator('input[name=amount]').fill('4,500,000');
    await li().locator('input[name=text][aria-label="Quote terms"]').fill('Includes duty and delivery to Nairobi');
    await li().getByRole('button', { name: 'Send quote' }).click();
    await li().getByText('Quote sent: KES 4,500,000').waitFor();
    check('note, message and quote recorded on the timeline', true);
  });

  // ---------- customer tracking ----------
  const C = await mk(); C.p.on('pageerror', (e) => pageErrors.push('customer: ' + e.message));
  await step('tracking', async () => {
    await C.p.goto(base + '/track', { waitUntil: 'networkidle' });
    await C.p.locator('#track-ref').fill(ref);
    await C.p.locator('#track-email').fill('wrong@test.local');
    await C.p.getByRole('button', { name: 'Track request' }).click();
    await C.p.getByText('We could not find a request').waitFor();
    check('wrong email is refused', true);
    await C.p.locator('#track-email').fill('Buyer@Test.Local');
    await C.p.getByRole('button', { name: 'Track request' }).click();
    await C.p.getByRole('heading', { name: 'Updates' }).waitFor();
    const t = await C.p.locator('main').innerText();
    check('customer sees status, quote and public updates', /Contacted/.test(t) && /KES 4,500,000/.test(t) && /We found two matching cars/.test(t) && /Includes duty/.test(t));
    check('customer never sees the internal note', !/Internal only secret note/.test(t));
    await C.p.getByRole('button', { name: 'Accept quote' }).click();
    await C.p.getByText(/You accepted this quote/).waitFor();
    await C.p.locator('#track-reply').fill('Please call me after 5pm');
    await C.p.getByRole('button', { name: 'Send message' }).click();
    await C.p.getByText('Your message was added to this request.').waitFor();
    check('customer accepted the quote and sent a message', true);
  });
  await step('staff sees the customer reply', async () => {
    await S.p.goto(base + `/admin?open=${ref}`, { waitUntil: 'networkidle' });
    const t = await S.p.locator('li', { hasText: ref }).first().innerText();
    check('lead is Approved, with the customer message and quote answer', /Approved/.test(t) && /Please call me after 5pm/.test(t) && /Customer accepted the quote/.test(t) && /customer accepted/.test(t));
    await S.p.goto(base + '/admin?view=due', { waitUntil: 'networkidle' });
    check('customer reply appears under follow-ups due', (await S.p.locator('li', { hasText: ref }).count()) > 0);
  });

  // ---------- sale form with photographs ----------
  await step('sale form photos', async () => {
    const p = C.p;
    await p.goto(base + '/sale-on-behalf', { waitUntil: 'networkidle' });
    const main = p.locator('main');
    await main.getByLabel(/Full name/).fill('Seller Photo');
    await main.getByLabel(/Phone number/).fill('0722000111');
    await main.getByLabel(/Email address/).fill('seller@test.local');
    await main.getByLabel(/^Make/).selectOption('Toyota');
    await main.getByLabel(/^Model/).fill('Vitz');
    await main.getByLabel(/Year of manufacture/).fill('2016');
    await main.getByLabel(/Mileage/).fill('80000');
    await main.getByLabel(/Condition and history/).fill('Single owner, full service history, no accidents.');
    await main.locator('input[type=file][multiple]').setInputFiles([path.join(IMG, 'p0.jpg'), path.join(IMG, 'p1.jpg')]);
    await main.locator('img[alt=""]').nth(0).waitFor({ timeout: 20000 });
    await p.waitForFunction(() => document.querySelectorAll('main form img').length >= 2, null, { timeout: 20000 });
    await p.waitForTimeout(1600); // the server rejects forms submitted faster than a person could fill them
    await main.getByRole('button', { name: 'Submit vehicle details' }).click();
    await main.getByText(/Received/).first().waitFor();
    const link = main.getByRole('link', { name: 'Track this request' });
    check('sale request with 2 photos accepted, tracking link offered', (await link.count()) === 1);
    const sref = (await main.getByText(/^Reference/).first().innerText()).replace(/Reference\s*/i, '').trim();
    await S.p.goto(base + `/admin?open=${sref}`, { waitUntil: 'networkidle' });
    const thumbs = S.p.locator('li', { hasText: sref }).first().locator('img[alt="Photo supplied with the request"]');
    check('staff see the 2 uploaded photographs', (await thumbs.count()) === 2, String(await thumbs.count()));
    const src = await thumbs.first().getAttribute('src');
    const media = decodeURIComponent((src || '').replace(/^.*url=/, '').replace(/&.*$/, ''));
    check('request photos are stored under uploads/requests', /\/media\/uploads\/requests\/[a-f0-9]{32}\.jpg/.test(media + (src || '')), src || '');
  });
  await step('upload rules', async () => {
    const jpg = fs.readFileSync(path.join(IMG, 'p0.jpg'));
    const post = (q) => fetch(base + '/api/uploads' + q, { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: jpg });
    check('anonymous listing upload refused', (await post('')).status === 401);
    check('fake image refused for request scope', (await fetch(base + '/api/uploads?scope=request', { method: 'POST', headers: { 'Content-Type': 'image/jpeg' }, body: fs.readFileSync(path.join(IMG, 'fake.jpg')) })).status === 415);
  });

  // ---------- reserved, recently viewed ----------
  await step('reserved status', async () => {
    // The stock list is paginated: search for the car so it is on the first page.
    await O.p.goto(base + '/admin/stock?q=toyota%20harrier', { waitUntil: 'networkidle' });
    const row = O.p.locator('li', { hasText: 'Toyota Harrier' }).first();
    await row.getByRole('button', { name: 'Reserve' }).click();
    await O.p.waitForURL(/\/admin\/stock$/);
    const d = await (await fetch(base + '/vehicles/toyota-harrier-2019-9521')).text();
    check('reserved vehicle page shows the reserved notice and tag', d.includes('This vehicle is reserved') && d.includes('Reserved'));
    const list = await (await fetch(base + '/vehicles')).text();
    check('reserved vehicle still listed with a Reserved badge', list.includes('Reserved'));
    check('enquiry form still offered while reserved', d.includes('Send enquiry'));
    await O.p.goto(base + '/admin/stock?q=toyota%20harrier', { waitUntil: 'networkidle' });
    await O.p.locator('li', { hasText: 'Toyota Harrier' }).first().getByRole('button', { name: 'Make available' }).click();
    await O.p.waitForURL(/\/admin\/stock$/);
  });
  await step('recently viewed', async () => {
    const p = C.p;
    await p.goto(base + '/vehicles/toyota-v8-2017-9527', { waitUntil: 'networkidle' });
    await p.goto(base + '/vehicles/toyota-harrier-2019-9521', { waitUntil: 'networkidle' });
    await p.getByRole('heading', { name: 'Recently viewed' }).waitFor();
    check('recently viewed lists the earlier vehicle', /Land Cruiser/i.test(await p.locator('#recent-heading').locator('xpath=ancestor::section').innerText()));
  });

  // ---------- editing a car that still shows a model photo ----------
  await step('edit a car with a model photo', async () => {
    const slug = 'subaru-impreza-2019-9555';
    await O.p.goto(base + `/admin/stock/${slug}`, { waitUntil: 'networkidle' });
    check('the model photo is marked as a stand-in on the edit form', (await O.p.getByText('Stand-in', { exact: true }).count()) === 1);
    await O.p.locator('#f-price').fill('2200000');
    await O.p.getByRole('button', { name: 'Save changes' }).click();
    await O.p.waitForURL(/\/admin\/stock\?saved=1$/);
    let d = await (await fetch(base + `/vehicles/${slug}`)).text();
    check('a car showing a model photo can be edited and keeps the photo', d.includes('2,200,000') && d.includes('/images/representative/'));
    await O.p.goto(base + `/admin/stock/${slug}`, { waitUntil: 'networkidle' });
    await O.p.locator('input[type=file][accept^="image"]').setInputFiles(path.join(IMG, 'p0.jpg'));
    await O.p.waitForFunction(() => document.querySelector('input[name=images]').value.includes('/media/uploads/'), null, { timeout: 20000 });
    await O.p.getByRole('button', { name: 'Save changes' }).click();
    await O.p.waitForURL(/\/admin\/stock\?saved=1$/);
    // Read the saved listing: the page itself also shows related cars, which keep their own model photos.
    const saved = JSON.parse(fs.readFileSync(path.join(DATA, 'stock', `${slug}.json`), 'utf8'));
    check('the car\'s own photo replaces the model photo', saved.images.length === 1 && saved.images[0].startsWith('/media/uploads/'), JSON.stringify(saved.images));
    d = await (await fetch(base + `/vehicles/${slug}`)).text();
    check('its page no longer credits a model photo', !d.includes('not the actual vehicle'));
  });

  await step('stock search', async () => {
    await O.p.goto(base + '/admin/stock?q=land%20cruiser', { waitUntil: 'networkidle' });
    const n = await O.p.locator('main ul > li').count();
    await O.p.goto(base + '/admin/stock', { waitUntil: 'networkidle' });
    const all = await O.p.locator('main ul > li').count();
    check('admin stock search narrows the list', n > 0 && n < all, `${n} of ${all}`);
  });

  // ---------- CSV import ----------
  await step('csv import', async () => {
    await O.p.goto(base + '/admin/stock', { waitUntil: 'networkidle' });
    await O.p.getByText('Import vehicles from a CSV file').click();
    const bad = 'make,model,year,price,transmission,fuel,body,condition\nToyota,Vitz,1850,900000,Automatic,Petrol,Hatchback,Foreign used\n';
    await O.p.locator('input[type=file]').setInputFiles({ name: 'bad.csv', mimeType: 'text/csv', buffer: Buffer.from(bad) });
    await O.p.getByRole('button', { name: 'Import', exact: true }).click();
    await O.p.getByText(/Row 2:/).waitFor();
    check('invalid CSV is rejected with the row number', true);
    const good = 'make,model,year,price,mileage,transmission,fuel,body,condition,features,status\nToyota,Passo CSV Test,2018,950000,60000,Automatic,Petrol,Hatchback,Foreign used,Air Conditioning;Airbags,pending\nMazda,Demio CSV Test,2017,880000,70000,Automatic,Petrol,Hatchback,Foreign used,,pending\n';
    await O.p.locator('input[type=file]').setInputFiles({ name: 'good.csv', mimeType: 'text/csv', buffer: Buffer.from(good) });
    await O.p.getByRole('button', { name: 'Import', exact: true }).click();
    await O.p.getByText('Imported 2 vehicles.').waitFor();
    await O.p.goto(base + '/admin/stock?status=pending', { waitUntil: 'networkidle' });
    check('imported vehicles are pending, not public', /Passo CSV Test/.test(await O.p.locator('main').innerText()) && !(await (await fetch(base + '/vehicles')).text()).includes('Passo CSV Test'));
    const exp = await O.c.request.get(base + '/admin/stock/export');
    const csv = await exp.text();
    check('stock CSV export contains the imported rows', exp.status() === 200 && csv.includes('Passo CSV Test') && csv.includes('Land Cruiser'));
  });

  // ---------- member: notifications, request history, data export, password reset ----------
  const M = await mk(); M.p.on('pageerror', (e) => pageErrors.push('member: ' + e.message));
  await step('member features', async () => {
    const p = M.p;
    await p.goto(base + '/account', { waitUntil: 'networkidle' });
    await p.getByRole('tab', { name: 'Create account' }).click();
    const reg = p.locator('#panel-register');
    await reg.getByText('Private seller').click();
    await reg.locator('input[name=name]').fill('Member Mary');
    await reg.locator('input[name=email]').fill('mary@test.local');
    await reg.locator('input[name=phone]').fill('0733000222');
    await reg.locator('input[name=password]').fill('member-pass-12345');
    await reg.locator('input[name=confirm]').fill('member-pass-12345');
    await reg.locator('input[name=terms]').check();
    await reg.getByRole('button', { name: 'Create account' }).click();
    await p.getByRole('heading', { name: /Hello, Member/ }).waitFor();
    const user = fs.readdirSync(path.join(DATA, 'users')).map((f) => JSON.parse(fs.readFileSync(path.join(DATA, 'users', f), 'utf8'))).find((u) => u.email === 'mary@test.local');
    // a pending listing owned by the member (the photo flow itself is covered by stock.js)
    const src = JSON.parse(fs.readFileSync(path.join(DATA, 'stock', 'honda-grace-2019-9546.json'), 'utf8'));
    const slug = 'mary-pending-listing-abc123';
    fs.writeFileSync(path.join(DATA, 'stock', slug + '.json'), JSON.stringify({ ...src, slug, ownerId: user.id, source: 'seller', status: 'pending', featured: false }));
    await O.p.goto(base + '/admin/stock?status=pending', { waitUntil: 'networkidle' });
    await O.p.locator('li', { hasText: 'Grace' }).filter({ hasText: 'Private seller' }).first().getByRole('button', { name: 'Approve' }).click();
    await O.p.waitForURL(/\/admin\/stock$/);
    await p.goto(base + '/account', { waitUntil: 'networkidle' });
    const t = await p.locator('main').innerText();
    check('member is notified when their listing is approved', /Notifications/.test(t) && /was approved and is now live/.test(t));
    await p.getByRole('button', { name: 'Mark all as read' }).click();
    await p.getByRole('button', { name: 'Mark all as read' }).waitFor({ state: 'detached' });
    check('notifications can be marked as read', !(await p.getByText(/\d+ new/).count()));
    await p.locator('li', { has: p.getByRole('button', { name: 'Mark reserved' }) }).getByRole('button', { name: 'Mark reserved' }).click();
    await p.getByRole('button', { name: 'Mark available' }).waitFor();
    check('member can mark their own listing reserved', /reserved/i.test(await p.locator('main').innerText()));
    // request history: only requests the member made (or proved with reference + email) are theirs
    const mine = await M.c.request.post(base + '/api/enquiries', { data: { kind: 'contact', fields: { name: 'Member Mary', email: 'mary@test.local', subject: 'Other', message: 'Hello, testing request history here.' }, startedAt: Date.now() - 5000 } });
    const myRef = (await mine.json()).id;
    const stranger = await api('contact', { name: 'Someone Else', email: 'mary@test.local', subject: 'Other', message: 'Sent by a different person using the same email.' });
    await p.goto(base + '/account', { waitUntil: 'networkidle' });
    check('member sees the request they made while signed in', (await p.getByText(`Ref ${myRef}`).count()) > 0);
    check('a request made by someone else with the same email is NOT shown', (await p.getByText(`Ref ${stranger.body.id}`).count()) === 0);
    await p.goto(base + `/track?ref=${stranger.body.id}`, { waitUntil: 'networkidle' });
    await p.getByRole('button', { name: 'Track request' }).click();
    await p.getByRole('heading', { name: 'Updates' }).waitFor();
    await p.goto(base + '/account', { waitUntil: 'networkidle' });
    check('tracking a request with its reference and email adds it to the account', (await p.getByText(`Ref ${stranger.body.id}`).count()) > 0);
    const exp = await M.c.request.get(base + '/account/export');
    const data = await exp.json();
    check('member can download their own data', exp.status() === 200 && data.profile.email === 'mary@test.local' && Array.isArray(data.requests) && data.requests.length === 2 && !JSON.stringify(data).includes('passwordHash'));
    // a second device signed in before the password changes
    const other = await mk();
    await other.p.goto(base + '/account', { waitUntil: 'networkidle' });
    await other.p.locator('#login-email').fill('mary@test.local');
    await other.p.locator('#login-password').fill('member-pass-12345');
    await other.p.getByRole('button', { name: 'Sign in' }).first().click();
    await other.p.getByRole('heading', { name: /Hello, Member/ }).waitFor();
    // profile and password
    await p.locator('input[name=name]').first().fill('Member Mary Updated');
    await p.locator('input[name=phone]').first().fill('0733999888');
    await p.getByRole('button', { name: 'Save details' }).click();
    await p.getByText('Your details were saved.').waitFor();
    const saved = JSON.parse(fs.readFileSync(path.join(DATA, 'users', user.id + '.json'), 'utf8'));
    check('member can edit their details', saved.name === 'Member Mary Updated' && saved.phone === '0733999888');
    const pw = p.locator('form', { has: p.locator('input[name=current]') });
    await pw.locator('input[name=current]').fill('wrong-password-here');
    await pw.locator('input[name=password]').fill('brand-new-pass-123');
    await pw.locator('input[name=confirm]').fill('brand-new-pass-123');
    await p.getByRole('button', { name: 'Change password' }).click();
    await p.getByText('Your current password is not correct.').waitFor();
    await pw.locator('input[name=current]').fill('member-pass-12345');
    await pw.locator('input[name=password]').fill('brand-new-pass-123'); // the form clears itself after a failed attempt
    await pw.locator('input[name=confirm]').fill('brand-new-pass-123');
    await p.getByRole('button', { name: 'Change password' }).click();
    await p.getByText('Your password was changed.').waitFor();
    check('member can change their password (current one required)', true);
    const again = await mk();
    await again.p.goto(base + '/account', { waitUntil: 'networkidle' });
    await again.p.locator('#login-email').fill('mary@test.local');
    await again.p.locator('#login-password').fill('brand-new-pass-123');
    await again.p.getByRole('button', { name: 'Sign in' }).first().click();
    await again.p.getByRole('heading', { name: /Hello, Member/ }).waitFor();
    check('the new password signs in', true);
    await other.p.goto(base + '/account', { waitUntil: 'networkidle' });
    check('changing the password signs out other devices', (await other.p.getByRole('heading', { name: /Post your vehicle/ }).count()) === 1);
    await p.goto(base + '/account', { waitUntil: 'networkidle' });
    check('this device stays signed in', (await p.getByRole('heading', { name: /Hello, Member/ }).count()) === 1);
    // password reset without email configured
    await C.p.goto(base + '/account/forgot', { waitUntil: 'networkidle' });
    await C.p.locator('#forgot-email').fill('mary@test.local');
    await C.p.getByRole('button', { name: 'Send reset link' }).click();
    await C.p.getByText(/not switched on/).waitFor();
    await C.p.goto(base + '/account/reset?t=bad.token.value', { waitUntil: 'networkidle' });
    check('reset page honest when email is off, and rejects a bad link', /expired or was already used/.test(await C.p.locator('main').innerText()));
  });

  // ---------- activity log, then deactivation ----------
  await step('audit log and deactivation', async () => {
    const bad = await mk();
    await login(bad.p, '', 'definitely-wrong-password');
    await bad.p.getByText('That password is not correct.').waitFor();
    await O.p.goto(base + '/admin/activity', { waitUntil: 'networkidle' });
    const t = await O.p.locator('main').innerText();
    check('activity log records sign-ins, staff, quotes and listing changes', /Signed in/.test(t) && /Created staff account/.test(t) && /Sent quote/.test(t) && /Marked listing reserved/.test(t) && /Failed sign-in/.test(t) && /Imported listings from CSV/.test(t));
    await O.p.goto(base + '/admin/staff', { waitUntil: 'networkidle' });
    const row = O.p.locator('li', { hasText: 'sam@test.local' });
    await row.locator('input[name=active]').uncheck();
    await row.getByRole('button', { name: 'Save' }).click();
    await O.p.getByText('Updated Sam Sales.').waitFor();
    await S.p.goto(base + '/admin', { waitUntil: 'networkidle' });
    check('a deactivated staff member is signed out at once', (await S.p.locator('#admin-password').count()) === 1);
  });

  console.log(results.join('\n'));
  console.log(pageErrors.length ? 'PAGE ERRORS:\n' + pageErrors.join('\n') : 'no page errors');
  console.log(`\nPASS ${results.filter((r) => r.startsWith('PASS')).length}  FAIL ${results.filter((r) => r.startsWith('FAIL')).length}`);
  await browser.close();
})();
