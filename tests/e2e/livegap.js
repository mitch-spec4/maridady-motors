// Features carried over from the original maridadymotors.com in the live-site gap pass: redirects, Importers Club
// opportunities, private documents, finance plans, drive type, stock-list FAQ, popular cars, deliveries, footer
// ethos, sign-up details, richer forms, review photos and the shop basket.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const base = process.env.VZ_BASE || 'http://localhost:3101';
const DATA = path.join(process.cwd(), '.data');
const OWNER = 'test-password-for-local-run';
const JPG = path.join(__dirname, 'fixtures', 'p0.jpg');
const results = [];
const check = (n, ok, x = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`);
const step = async (n, fn) => { try { await fn(); } catch (e) { check(n, false, String(e.message).split('\n').slice(0, 3).join(' | ').slice(0, 220)); } };
const readDir = (d) => (fs.existsSync(path.join(DATA, d)) ? fs.readdirSync(path.join(DATA, d)).map((f) => JSON.parse(fs.readFileSync(path.join(DATA, d, f), 'utf8'))) : []);

(async () => {
  const browser = await chromium.launch();
  const mk = async () => { const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); p.setDefaultTimeout(30000); return { c, p }; };
  const main = async (p, u) => { await p.goto(base + u, { waitUntil: 'networkidle' }); return p.locator('main').innerText(); };

  await step('redirects', async () => {
    const loc = async (u) => (await fetch(base + u, { redirect: 'manual' })).headers.get('location') || '';
    check('/import-to-sell goes to the Importers Club', /\/importers-club$/.test(await loc('/import-to-sell')));
    check('/private-seller-signup opens the sign-up tab', /\/account\?tab=register$/.test(await loc('/private-seller-signup')));
    check('/dealer goes to the dealer directory', /\/dealers$/.test(await loc('/dealer')));
    check('/training goes to the driving school', /\/driving-school$/.test(await loc('/training')));
    check('an old opportunity id goes to its page', /\/importers-club\/subaru-forester-2016$/.test(await loc('/importers-club/detail/50')));
    check('an unknown opportunity id goes to the list', /\/importers-club#opportunities$/.test(await loc('/importers-club/detail/9999')));
  });

  const { p } = await mk();

  await step('importers club', async () => {
    const t = await main(p, '/importers-club');
    check('Importers Club lists the 12 opportunities', (await p.locator('#opportunities li').count()) === 12 && /Nissan Juke 2018/.test(t) && /Subaru Forester 2016/.test(t));
    const d = await main(p, '/importers-club/subaru-forester-2016');
    check('opportunity page shows the import, selling price and returns', /KES 2,900,000/.test(d) && /KES 3,045,000/.test(d) && /KES 145,000/.test(d) && /KES 580,000/.test(d) && /16 months/.test(d) && /AWD/.test(d));
    const form = p.locator('#register');
    check('register form has the original fields', (await form.locator('select[name=tat]').count()) === 1 && (await form.locator('select[name=payout]').count()) === 1 && (await form.locator('select[name=payVia]').count()) === 1 && (await form.locator('select[name=kinRelation]').count()) === 1);
    check('the opportunity is preselected', (await form.locator('select[name=vehicle]').inputValue()) === 'Subaru Forester 2016');
    check('the register form takes private ID and passport documents', /Passport photo/.test(await form.innerText()) && (await form.locator('input[type=file]').count()) === 3);
  });

  let docId = '';
  await step('investment registration with documents', async () => {
    const form = p.locator('#register');
    await form.locator('input[name=name]').fill('Ivy Investor');
    await form.locator('input[name=phone]').fill('0722000111');
    await form.locator('input[name=email]').fill('ivy@test.local');
    await form.locator('input[name=amount]').fill('2900000');
    await form.locator('select[name=tat]').selectOption('120 days');
    await form.locator('select[name=payVia]').selectOption('M-Pesa');
    await form.locator('input[type=file]').first().setInputFiles(JPG);
    await form.getByText('p0.jpg').waitFor();
    await p.waitForTimeout(1600);
    await form.getByRole('button', { name: 'Click to register' }).click();
    await p.getByText(/Reference [0-9A-F]{10}/).waitFor();
    const e = readDir('enquiries').find((x) => x.kind === 'investment');
    docId = e?.documents?.[0]?.id || '';
    check('the registration stores the vehicle, TAT and payment choice', e && e.fields.some((f) => f.name === 'vehicle' && f.value === 'Subaru Forester 2016') && e.fields.some((f) => f.name === 'tat' && f.value === '120 days'));
    check('the passport photo is stored privately with the request', /^[a-f0-9]{32}\.jpg$/.test(docId) && e.documents[0].label === 'Passport photo' && fs.existsSync(path.join(DATA, 'documents', docId)));
  });

  await step('private documents', async () => {
    check('nobody signed out can open a private document', (await fetch(base + '/admin/documents/' + docId)).status === 404);
    const bad = await fetch(base + '/api/documents', { method: 'POST', headers: { 'Content-Type': 'text/html' }, body: '<script>alert(1)</script>' });
    check('only photos and PDFs are accepted', bad.status === 415);
    const fake = await fetch(base + '/api/documents', { method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: 'not a pdf' });
    check('a file pretending to be a PDF is refused', fake.status === 415);
    const cross = await fetch(base + '/api/documents', { method: 'POST', headers: { 'Content-Type': 'image/jpeg', Origin: 'https://evil.example' }, body: fs.readFileSync(JPG) });
    check('uploads from other sites are refused', cross.status === 403);
    const O = await mk();
    await O.p.goto(base + '/admin', { waitUntil: 'networkidle' });
    await O.p.locator('#admin-password').fill(OWNER); await O.p.getByRole('button', { name: 'Sign in' }).click(); await O.p.getByRole('heading', { name: 'Leads' }).waitFor();
    const e = readDir('enquiries').find((x) => x.kind === 'investment');
    await O.p.goto(base + '/admin?open=' + e.id, { waitUntil: 'networkidle' });
    check('staff see the private document on the lead', (await O.p.locator(`a[href="/admin/documents/${docId}"]`).count()) === 1);
    const r = await O.c.request.get(base + '/admin/documents/' + docId);
    check('staff can open it, and it is never cached', r.status() === 200 && r.headers()['content-type'] === 'image/jpeg' && /no-store/.test(r.headers()['cache-control']));
    await O.c.close();
  });

  await step('finance plans', async () => {
    const t = await main(p, '/car-loan-calculator');
    check('finance page has the four plans with their actions', ['Bank finance', 'SACCO purchase', 'Hire purchase', 'Flexi purchase'].every((x) => t.includes(x)) && /50% deposit|minimum deposit of 50%/.test(t) && (await p.locator('#sacco a[href="/sacco"]').count()) === 1);
    check('the finance form offers hire purchase', (await p.locator('select[name=plan] option', { hasText: 'Hire purchase' }).count()) === 1);
  });

  await step('stock list', async () => {
    await p.goto(base + '/vehicles', { waitUntil: 'networkidle' });
    await p.locator('#inventory-results').waitFor();
    const t = await p.locator('main').innerText();
    check('stock list has the FAQ and a Create alert prompt', /Frequently asked questions/.test(t) && /Are prices negotiable\?/.test(t) && (await p.getByRole('link', { name: 'Create alert' }).count()) === 1);
    check('stock list has the top ten popular cars', /Top ten popular cars/.test(t) && /Budget cars/i.test(t) && /4WD & SUVs/i.test(t) && (await p.getByRole('link', { name: 'Toyota Passo' }).count()) === 1);
    await p.goto(base + '/vehicles?drive=AWD', { waitUntil: 'networkidle' });
    await p.locator('#inventory-results').waitFor();
    const r = await p.locator('#inventory-results').innerText();
    const n = Number((/(\d+) listings?/.exec(r) || [])[1]);
    check('drive type filter narrows the catalogue to AWD cars', n > 0 && n < 200 && (await p.getByRole('button', { name: 'AWD' }).count()) >= 1);
    check('the homepage shows the popular cars too', /Top ten popular cars/.test(await main(p, '/')));
  });

  await step('vehicle page', async () => {
    const t = await main(p, '/vehicles/toyota-harrier-2019-9521');
    check('car page states the drive type', /Drive type\s*AWD/.test(t));
    check('car page shows the latest deliveries', /Latest deliveries/.test(t) && (await p.locator('section[aria-labelledby=deliveries-heading] li').count()) > 0);
  });

  await step('footer and about', async () => {
    const f = await (async () => { await p.goto(base + '/', { waitUntil: 'networkidle' }); return p.locator('footer').innerText(); })();
    check('footer has the vision, mission and eight values', /most trusted car dealer in Kenya/.test(f) && /Our mission/i.test(f) && /Respect & dignity/.test(f));
    check('footer links new and used cars', (await p.locator('footer a[href="/vehicles?condition=New"]').count()) === 1 && (await p.locator('footer a[href="/vehicles?condition=Foreign%20used"]').count()) === 1);
    check('about page states the vision and mission', /most trusted car dealer in Kenya/.test(await main(p, '/about')));
  });

  await step('forms', async () => {
    await p.goto(base + '/sale-on-behalf', { waitUntil: 'networkidle' });
    const sale = ['stock', 'ship', 'eta', 'month', 'origin', 'registration', 'currency', 'priceType', 'landed', 'duty', 'drive', 'interior', 'viewing', 'video', 'features'];
    const missing = [];
    for (const n of sale) if (!(await p.locator(`[name=${n}]`).count())) missing.push(n);
    check('sell form has the original fields', missing.length === 0, missing.join(','));
    check('sell form takes a private logbook and bill of lading', /Bill of lading/.test(await p.locator('main').innerText()) && (await p.locator('main input[type=file][accept*=pdf]').count()) === 2);
    await p.goto(base + '/car-alerts', { waitUntil: 'networkidle' });
    check('alerts can be email or email and SMS, by area and price range', (await p.locator('select[name=channel] option', { hasText: 'Email and SMS' }).count()) === 1 && (await p.locator('select[name=location]').count()) === 1 && (await p.locator('input[name=minPrice]').count()) === 1);
    check('the alerts page is honest that SMS is not switched on yet', /Text alerts start once the SMS service is switched on/.test(await p.locator('main').innerText()));
    await p.goto(base + '/import-on-behalf', { waitUntil: 'networkidle' });
    check('buy-a-car request asks urgency, colour, interior and mileage', (await p.locator('[name=urgency]').count()) >= 1 && (await p.locator('[name=interiorColour]').count()) >= 1 && (await p.locator('[name=mileage]').count()) >= 1);
    await p.goto(base + '/car-carrier', { waitUntil: 'networkidle' });
    check('car carrier asks client or agent, who releases the car and extra stops', (await p.locator('[name=client]').count()) === 1 && (await p.locator('[name=receiveFrom]').count()) === 1 && (await p.locator('[name=stops]').count()) === 1);
  });

  await step('alert matching', async () => {
    const r = await fetch(base + '/api/enquiries', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: 'alert', fields: { name: 'Al Ert', email: 'al@test.local', phone: '0711000222', channel: 'Email and SMS', location: 'Nairobi', make: 'Any make', body: 'Any body style', fuel: 'Any fuel', minPrice: '2000000', maxPrice: '5000000' }, startedAt: Date.now() - 5000 }) });
    const a = readDir('alerts').find((x) => x.email === 'al@test.local');
    check('an alert keeps the area, minimum price and SMS choice', r.ok && a && a.location === 'Nairobi' && a.minPrice === 2000000 && a.sms === true);
  });

  await step('sign-up', async () => {
    const M = await mk();
    await M.p.goto(base + '/account?tab=register', { waitUntil: 'networkidle' });
    const reg = M.p.locator('#panel-register');
    await reg.getByText('Dealer (needs approval)').click();
    check('dealer sign-up asks dealer type, country and a comment', (await reg.locator('select[name=dealerKind]').count()) === 1 && (await reg.locator('select[name=country]').count()) === 1 && (await reg.locator('textarea[name=comment]').count()) === 1);
    await reg.getByText('Private seller', { exact: true }).click();
    check('private seller sign-up takes referees, ID and logbook', (await reg.locator('input[name=refereeName]').count()) === 1 && /Government ID/.test(await reg.innerText()) && /Logbook/.test(await reg.innerText()));
    await reg.locator('input[name=refereeName]').fill('Rita Referee'); await reg.locator('input[name=refereePhone]').fill('0733000444');
    await reg.locator('input[type=file]').first().setInputFiles(JPG); await reg.getByText('p0.jpg').waitFor(); await M.p.waitForTimeout(1600);
    await reg.locator('input[name=name]').fill('Pat Seller'); await reg.locator('input[name=email]').fill('pat@test.local'); await reg.locator('input[name=phone]').fill('0711333444');
    await reg.locator('input[name=password]').fill('member-pass-12345'); await reg.locator('input[name=confirm]').fill('member-pass-12345'); await reg.locator('input[name=terms]').check();
    await reg.getByRole('button', { name: 'Create account' }).click(); await M.p.getByRole('heading', { name: /Hello, Pat/ }).waitFor();
    const u = readDir('users').find((x) => x.email === 'pat@test.local');
    check('the seller verification is saved, with the ID stored privately', u && u.verification?.refereeName === 'Rita Referee' && /^[a-f0-9]{32}\.jpg$/.test(u.verification?.idDoc || '') && fs.existsSync(path.join(DATA, 'documents', u.verification.idDoc)));
    await M.c.close();
    const B = await mk();
    await B.p.goto(base + '/account?tab=register', { waitUntil: 'networkidle' });
    const b = B.p.locator('#panel-register');
    await b.getByText('Buyer', { exact: true }).click();
    await b.locator('input[name=name]').fill('Bea Buyer'); await b.locator('input[name=email]').fill('bea@test.local'); await b.locator('input[name=phone]').fill('0711555666');
    await b.locator('input[name=password]').fill('member-pass-12345'); await b.locator('input[name=confirm]').fill('member-pass-12345'); await b.locator('input[name=terms]').check();
    await b.getByRole('button', { name: 'Create account' }).click(); await B.p.getByRole('heading', { name: /Hello, Bea/ }).waitFor();
    check('a buyer account can be created', readDir('users').find((x) => x.email === 'bea@test.local')?.type === 'buyer' && /Buyer/i.test(await B.p.locator('main').innerText()));
    await B.c.close();
  });

  await step('shop basket', async () => {
    const t = await main(p, '/shop?item=' + encodeURIComponent('Floor mats; Seat covers'));
    check('the shop order collects several items', /Your order: 2 items/.test(t) && /Floor mats; Seat covers/.test(await p.locator('textarea[name=item]').inputValue()));
  });

  await step('live chat is off without a widget code', async () => {
    const h = await (await fetch(base + '/')).text();
    check('no third-party chat script loads unless configured', !/salesiq/.test(h));
  });

  await browser.close();
  console.log(results.join('\n'));
  const failed = results.filter((r) => r.startsWith('FAIL')).length;
  console.log(`\n${results.length - failed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
