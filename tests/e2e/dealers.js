// Dealer platform and demo content: public dealer pages, demo inventory, dealer enquiries and dashboard, ownership,
// suspension, the shop, old-site links and the demo cleanup. Run against `next dev` with an empty .data folder
// (see the other suites for the environment variables).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const base = process.env.VZ_BASE || 'http://localhost:3101';
const DATA = path.join(process.cwd(), '.data');
const OWNER = 'test-password-for-local-run';
const results = [];
const check = (n, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${n} ${extra}`);
const step = async (name, fn) => { try { await fn(); } catch (e) { check(name, false, String(e.message).split('\n')[0]); } };
const readDir = (d) => (fs.existsSync(path.join(DATA, d)) ? fs.readdirSync(path.join(DATA, d)).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(DATA, d, f), 'utf8'))) : []);
const demo = JSON.parse(fs.readFileSync('src/data/demo-stock.json', 'utf8'));
const RIDGEWAYS = 'd3d0000000000001';
// Car pages stream behind loading.tsx, so a missing car can arrive as the not-found page with status 200.
const notFoundPage = async (r) => r.status() === 404 || /NEXT_HTTP_ERROR_FALLBACK;404/.test(await r.text());
const LAKESIDE = 'd3d0000000000007';

(async () => {
  const browser = await chromium.launch();
  const mk = async () => { const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); p.setDefaultTimeout(30000); return { c, p }; };
  const errs = [];
  const O = await mk(); O.p.on('pageerror', (e) => errs.push('owner: ' + e.message));
  const V = await mk(); V.p.on('pageerror', (e) => errs.push('visitor: ' + e.message));
  const D = await mk(); D.p.on('pageerror', (e) => errs.push('dealer: ' + e.message));

  await step('demo inventory data', async () => {
    const photos = demo.flatMap((v) => v.images);
    check('100 to 160 demo vehicles', demo.length >= 100 && demo.length <= 160, String(demo.length));
    check('every photo is used once only', new Set(photos).size === photos.length);
    check('every photo file exists', photos.every((p) => fs.existsSync(path.join('public', p))));
    check('every photo has 320 and 640 px versions', photos.every((p) => ['-320', '-640'].every((s) => fs.existsSync(path.join('public', p.replace(/\.webp$/, s + '.webp'))))));
    check('one credit per photo where photographers differ', demo.every((v) => !v.photoCredits || v.photoCredits.length === v.images.length));
    check('at most 11 photos per vehicle, at least one', demo.every((v) => v.images.length >= 1 && v.images.length <= 11));
    check('every demo car is credited, marked demo and owned by a demo account', demo.every((v) => v.demo && v.photoCredit?.author && v.photoCredit?.license && /^d3d0/.test(v.ownerId)));
    check('spread across all seven demo dealers', new Set(demo.filter((v) => v.source === 'dealer').map((v) => v.ownerId)).size === 7);
    check('realistic KES prices', demo.every((v) => v.price >= 500000 && v.price <= 30000000 && v.price % 50000 === 0));
    check('unique slugs', new Set(demo.map((v) => v.slug)).size === demo.length);
  });

  await step('public dealer pages', async () => {
    await V.p.goto(base + '/dealers', { waitUntil: 'networkidle' });
    const text = await V.p.locator('main').innerText();
    check('directory lists the demo dealers', /Ridgeways Prestige Autos/.test(text) && /Lakeside Car Yard/.test(text));
    await V.p.goto(base + `/dealers/${RIDGEWAYS}`, { waitUntil: 'networkidle' });
    const own = demo.filter((v) => v.ownerId === RIDGEWAYS && (v.status === 'published' || v.status === 'reserved'));
    const cards = await V.p.locator('main a[href^="/vehicles/"]').evaluateAll((as) => [...new Set(as.map((a) => a.getAttribute('href')))]);
    check('dealer profile shows exactly their available cars', cards.length === own.length && own.every((v) => cards.includes(`/vehicles/${v.slug}`)), `${cards.length}/${own.length}`);
    check('dealer profile never shows an email address', !/@example\.com/.test(await V.p.locator('main').innerText()));
  });

  const car = demo.find((v) => v.ownerId === RIDGEWAYS && v.status === 'published' && v.images.length >= 2);
  await step('demo car page', async () => {
    await V.p.goto(base + `/vehicles/${car.slug}`, { waitUntil: 'networkidle' });
    const text = await V.p.locator('main').innerText();
    check('shows who lists it', /Ridgeways Prestige Autos/.test(text) && /Demo dealer/i.test(text));
    check('labelled as a demo listing with the photographer credited', /Demo listing/i.test(text) && text.includes(car.photoCredit.author));
    const imgs = await V.p.locator('main img').evaluateAll((els) => els.filter((e) => e.complete && e.naturalWidth > 0).length);
    check('photos load', imgs >= 1);
  });

  await step('catalogue', async () => {
    await V.p.goto(base + '/vehicles', { waitUntil: 'networkidle' });
    const count = Number(((await V.p.locator('main').innerText()).match(/(\d+)\s+listings/i) || [])[1] || 0);
    check('catalogue includes the demo inventory', count >= 100, String(count));
    await V.p.goto(base + '/car-listing/1/toyota', { waitUntil: 'networkidle' });
    check('old make link opens the make filter (any letter case)', /make=toyota/.test(V.p.url()) && (await V.p.locator('main a[href^="/vehicles/"]').count()) > 0);
    await V.p.goto(base + '/car-listing/1?type=import-cars', { waitUntil: 'networkidle' });
    check('old import-cars link opens the Imports location', /location=Imports/.test(V.p.url()));
    await V.p.goto(base + '/new-cars', { waitUntil: 'networkidle' });
    check('old new-cars link opens the New condition', /condition=New/.test(V.p.url()));
  });

  // owner: sign in, import stock
  await O.p.goto(base + '/admin', { waitUntil: 'networkidle' });
  await O.p.locator('#admin-password').fill(OWNER);
  await O.p.getByRole('button', { name: 'Sign in' }).click();
  await O.p.getByRole('heading', { name: 'Leads' }).waitFor();
  await O.p.goto(base + '/admin/stock', { waitUntil: 'networkidle' });
  if (await O.p.getByRole('button', { name: /^Import \d+ listings/ }).count()) { await O.p.getByRole('button', { name: /^Import \d+ listings/ }).click(); await O.p.getByText('The listing snapshot was imported').waitFor(); }
  check('snapshot import copies the demo cars into storage', readDir('stock').filter((v) => v.demo).length === demo.length);

  let password = '';
  await step('load demo accounts', async () => {
    await O.p.goto(base + '/admin/demo', { waitUntil: 'networkidle' });
    await O.p.getByRole('button', { name: 'Load demo content' }).click();
    const code = O.p.locator('code').first();
    await code.waitFor();
    password = (await code.innerText()).trim();
    const users = readDir('users');
    check('demo accounts created and marked demo', users.filter((u) => u.demo).length === 9 && users.filter((u) => u.demo && u.type === 'dealer').length === 7);
    check('sample enquiries are marked demo and belong to a dealer', readDir('leads').filter((l) => l.demo).length > 0 && readDir('leads').filter((l) => l.demo).every((l) => /^d3d0/.test(l.dealerId)));
  });

  let realLeadId = '';
  await step('enquiry about a dealer car goes to that dealer', async () => {
    const send = () => V.c.request.post(base + '/api/enquiries', { data: { kind: 'vehicle', context: { vehicle: car.slug }, startedAt: Date.now() - 6000, fields: { name: 'Test Buyer', phone: '0711000222', email: 'buyer@test.local', request: 'Request more information', message: `Is the ${car.model} still available?` } } });
    const r1 = await (await send()).json();
    const r2 = await (await send()).json();
    realLeadId = r1.id;
    const lead = readDir('leads').find((l) => l.id === r1.id);
    check('lead recorded against the dealer (from the listing, not the request)', r1.ok && lead && lead.dealerId === RIDGEWAYS && !lead.demo, JSON.stringify(r1));
    check('a double submission is not stored twice', r2.ok && r2.id === r1.id && readDir('leads').filter((l) => l.name === 'Test Buyer').length === 1);
    check('dealer gets an in-site notification', readDir(`notifications/${RIDGEWAYS}`).some((n) => /enquiry/i.test(n.text)));
    const forged = await (await V.c.request.post(base + '/api/enquiries', { data: { kind: 'vehicle', context: { vehicle: car.slug }, dealerId: LAKESIDE, ownerId: LAKESIDE, startedAt: Date.now() - 6000, fields: { name: 'Forger', phone: '0711000333', email: 'forger@test.local', request: 'Request more information', message: 'Trying to route this elsewhere.' } } })).json();
    check('a request cannot choose the dealer', readDir('leads').find((l) => l.id === forged.id)?.dealerId === RIDGEWAYS, JSON.stringify(forged));
  });

  await step('dealer dashboard', async () => {
    await D.p.goto(base + '/account', { waitUntil: 'networkidle' });
    await D.p.locator('input[name=email]').first().fill('ridgeways-prestige@example.com');
    await D.p.locator('input[name=password]').first().fill(password);
    await D.p.getByRole('button', { name: 'Sign in' }).click();
    await D.p.locator('#enquiries').waitFor();
    const text = await D.p.locator('main').innerText();
    const mineLeads = readDir('leads').filter((l) => l.dealerId === RIDGEWAYS);
    const others = readDir('leads').filter((l) => l.dealerId && l.dealerId !== RIDGEWAYS);
    check('dealer sees the enquiries about their cars', mineLeads.every((l) => text.includes(l.id)), `${mineLeads.length}`);
    check('dealer never sees another dealer\'s enquiries', others.every((l) => !text.includes(l.id)));
    const row = D.p.locator('#enquiries li', { hasText: realLeadId });
    await row.getByRole('button', { name: 'Mark contacted' }).click();
    await row.getByRole('button', { name: 'Mark contacted' }).waitFor({ state: 'detached' });
    check('dealer can update the enquiry status', readDir('leads').find((l) => l.id === realLeadId)?.status === 'contacted');
    const mine = readDir('stock').filter((v) => v.ownerId === RIDGEWAYS);
    check('dashboard counts their listings', new RegExp(`Live\\s*${mine.filter((v) => v.status === 'published').length}\\b`).test(text.replace(/\n/g, ' ')) || text.includes(String(mine.length)));
    // unpublish and publish again
    await D.p.goto(base + `/account?q=${encodeURIComponent(car.model)}#listings`, { waitUntil: 'networkidle' });
    const li = D.p.locator('main li', { has: D.p.locator(`a[href="/account/listings/${car.slug}/edit"]`) }).first();
    await li.getByRole('button', { name: 'Unpublish' }).click();
    await li.getByRole('button', { name: 'Publish again' }).waitFor();
    check('dealer can unpublish their car', readDir('stock').find((v) => v.slug === car.slug).status === 'hidden');
    const gone = await V.c.request.get(base + `/vehicles/${car.slug}`);
    check('an unpublished car is no longer public', await notFoundPage(gone));
    await D.p.locator('main li', { has: D.p.locator(`a[href="/account/listings/${car.slug}/edit"]`) }).first().getByRole('button', { name: 'Publish again' }).click();
    await li.getByRole('button', { name: 'Unpublish' }).waitFor();
    check('dealer can publish it again without review', readDir('stock').find((v) => v.slug === car.slug).status === 'published');
    const admin = await D.c.request.get(base + '/admin/demo', { maxRedirects: 0 });
    check('a dealer cannot open the admin', admin.status() !== 200 || !/Remove demo content/.test(await admin.text()));
  });

  await step('admin assigns a real car to a dealer', async () => {
    const real = readDir('stock').find((v) => !v.demo && v.status === 'published');
    await O.p.goto(base + `/admin/stock/${real.slug}`, { waitUntil: 'networkidle' });
    await O.p.locator('select[name=ownerId]').selectOption(RIDGEWAYS);
    await O.p.getByRole('button', { name: 'Assign', exact: true }).click();
    await O.p.getByText('Owner updated').waitFor();
    const after = readDir('stock').find((v) => v.slug === real.slug);
    check('ownership changed to the dealer', after.ownerId === RIDGEWAYS && after.source === 'dealer');
    await V.p.goto(base + `/vehicles/${real.slug}`, { waitUntil: 'networkidle' });
    check('the car now shows the dealer', /Ridgeways Prestige Autos/.test(await V.p.locator('main').innerText()));
    globalThis.assigned = real.slug;
  });

  await step('suspend a dealer', async () => {
    await O.p.goto(base + '/admin/users?view=dealers', { waitUntil: 'networkidle' });
    await O.p.locator('li', { hasText: 'lakeside-car-yard@example.com' }).getByRole('button', { name: 'Suspend' }).click();
    await O.p.locator('li', { hasText: 'lakeside-car-yard@example.com' }).getByRole('button', { name: 'Reactivate' }).waitFor();
    check('their live cars are taken off the site', readDir('stock').filter((v) => v.ownerId === LAKESIDE).every((v) => v.status !== 'published' && v.status !== 'reserved'));
    const ctx = await mk();
    await ctx.p.goto(base + '/account', { waitUntil: 'networkidle' });
    await ctx.p.locator('input[name=email]').first().fill('lakeside-car-yard@example.com');
    await ctx.p.locator('input[name=password]').first().fill(password);
    await ctx.p.getByRole('button', { name: 'Sign in' }).click();
    await ctx.p.getByText('This account is suspended').waitFor();
    check('a suspended dealer cannot sign in', !/\/account$/.test(ctx.p.url()) || (await ctx.p.locator('#enquiries').count()) === 0);
    await V.p.goto(base + '/dealers', { waitUntil: 'networkidle' });
    check('a suspended dealer leaves the directory', !/Lakeside Car Yard/.test(await V.p.locator('main').innerText()));
    await ctx.c.close();
  });

  await step('shop', async () => {
    await O.p.goto(base + '/admin/content/shop', { waitUntil: 'networkidle' });
    const f = O.p.locator('form', { has: O.p.getByRole('button', { name: 'Add product' }) });
    await f.locator('input[name=name]').fill('Rubber floor mats, set of 4');
    await f.locator('select[name=category]').selectOption('Interior');
    await f.locator('input[name=price]').fill('4500');
    await f.locator('textarea[name=text]').fill('Heavy-duty mats cut for most saloons and SUVs.');
    await f.getByRole('button', { name: 'Add product' }).click();
    await O.p.getByText('Added Rubber floor mats').waitFor();
    await V.p.goto(base + '/shop', { waitUntil: 'networkidle' });
    const text = await V.p.locator('main').innerText();
    check('product appears in its category with its price', /Interior/.test(text) && /Rubber floor mats/.test(text) && /4,500/.test(text));
    await V.p.getByRole('link', { name: /Add .* to your order/ }).first().click();
    await V.p.waitForURL(/item=/);
    check('order button fills in the product', (await V.p.locator('textarea[name=item]').inputValue()) === 'Rubber floor mats, set of 4');
    await V.p.waitForTimeout(3500);
    await V.p.locator('input[name=name]').fill('Shop Tester');
    await V.p.locator('input[name=phone]').fill('0711000444');
    await V.p.locator('input[name=email]').fill('shop@test.local');
    await V.p.locator('select[name=delivery]').selectOption({ index: 1 });
    await V.p.getByRole('button', { name: 'Send order' }).click();
    await V.p.getByRole('heading', { name: /thank|received|sent/i }).first().waitFor();
    check('shop order stored as a lead', readDir('leads').some((l) => l.kind === 'shop' && l.name === 'Shop Tester'));
  });

  await step('remove demo content', async () => {
    await O.p.goto(base + '/admin/demo', { waitUntil: 'networkidle' });
    await O.p.locator('input[name=confirm]').fill('remove');
    await O.p.getByRole('button', { name: 'Remove demo content' }).click();
    await O.p.getByText('Type REMOVE DEMO to confirm.').waitFor();
    check('wrong confirmation removes nothing', readDir('stock').filter((v) => v.demo).length === demo.length);
    await O.p.locator('input[name=confirm]').fill('REMOVE DEMO');
    await O.p.getByRole('button', { name: 'Remove demo content' }).click();
    await O.p.getByText(/^Removed \d+ demo listings/).waitFor();
    const stock = readDir('stock');
    check('every demo car removed, real stock kept', stock.every((v) => !v.demo) && stock.length >= 39);
    check('real car assigned to a demo dealer returned to Maridady stock', (() => { const v = stock.find((x) => x.slug === globalThis.assigned); return v && !v.ownerId && v.source === 'maridady'; })());
    check('demo accounts removed', readDir('users').every((u) => !u.demo));
    const leads = readDir('leads');
    check('demo enquiries removed, real visitor enquiries kept', leads.every((l) => !l.demo) && leads.some((l) => l.id === realLeadId) && leads.some((l) => l.kind === 'shop'));
    await V.p.goto(base + '/dealers', { waitUntil: 'networkidle' });
    check('demo dealers leave the directory', !/Ridgeways Prestige Autos/.test(await V.p.locator('main').innerText()));
    const gonePage = await V.c.request.get(base + `/vehicles/${demo[0].slug}`);
    check('demo car pages are gone', await notFoundPage(gonePage), demo[0].slug);
    check('removal is remembered for later snapshot imports', fs.existsSync(path.join(DATA, 'meta', 'demo-removed.json')));
  });

  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  await browser.close();
  console.log(results.join('\n'));
  const failed = results.filter((r) => r.startsWith('FAIL')).length;
  console.log(`${results.length - failed} passed, ${failed} failed`);
  process.exit(failed ? 1 : 0);
})();
