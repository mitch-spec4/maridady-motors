// Content, reviews, newsletter campaigns, reports, backups and SEO checks.
const { chromium } = require('playwright');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const base = process.env.VZ_BASE || 'http://localhost:3101';
const IMG = path.join(__dirname, 'fixtures');
const DATA = path.join(process.cwd(), '.data');
const OWNER = 'test-password-for-local-run';
const results = [];
const check = (n, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${n} ${extra}`);
const step = async (name, fn) => { try { await fn(); } catch (e) { check(name, false, String(e.message).split('\n')[0]); } };
const text = async (url) => (await fetch(base + url)).text();

(async () => {
  const browser = await chromium.launch();
  const mk = async () => { const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); p.setDefaultTimeout(25000); return { c, p }; };
  const errs = [];
  const signIn = async (x, email, pw) => {
    await x.p.goto(base + '/admin', { waitUntil: 'networkidle' });
    if (email) await x.p.locator('#admin-email').fill(email);
    await x.p.locator('#admin-password').fill(pw);
    await x.p.getByRole('button', { name: 'Sign in' }).click();
    await x.p.locator('nav[aria-label=Admin]').waitFor();
  };

  const O = await mk(); O.p.on('pageerror', (e) => errs.push('owner: ' + e.message));
  await signIn(O, '', OWNER);
  await O.p.goto(base + '/admin/stock', { waitUntil: 'networkidle' });
  if (await O.p.getByRole('button', { name: /^Import \d+ listings/ }).count()) { await O.p.getByRole('button', { name: /^Import \d+ listings/ }).click(); await O.p.getByText('The listing snapshot was imported').waitFor(); }
  await O.p.goto(base + '/admin/staff', { waitUntil: 'networkidle' });
  for (const [name, email, role] of [['Cora Content', 'cora@test.local', 'content'], ['Sam Sales', 'sam@test.local', 'sales'], ['Lia Listings', 'lia@test.local', 'listings']]) {
    const f = O.p.locator('form', { has: O.p.locator('input[placeholder^="Initial"]') });
    await f.locator('input[name=name]').fill(name); await f.locator('input[name=email]').fill(email);
    await f.locator('select[name=role]').selectOption(role); await f.locator('input[name=password]').fill('staff-pass-12345');
    await f.getByRole('button', { name: 'Add staff member' }).click(); await O.p.getByText(`Added ${name}.`).waitFor();
  }

  // ---------- listings-only staff ----------
  await step('listings role', async () => {
    const L = await mk(); L.p.on('pageerror', (e) => errs.push('listings: ' + e.message));
    await signIn(L, 'lia@test.local', 'staff-pass-12345');
    await L.p.waitForURL(/\/admin\/stock/);
    const nav = await L.p.locator('nav[aria-label=Admin]').innerText();
    check('listings role lands on Stock and sees nothing else', /Stock/.test(nav) && !/Leads|Members|Payments|Staff|Blog|Reports/.test(nav), nav.replace(/\n/g, ' | '));
    for (const u of ['/admin/payments', '/admin/staff', '/admin/users']) {
      await L.p.goto(base + u, { waitUntil: 'networkidle' });
      check(`listings role cannot open ${u}`, !L.p.url().endsWith(u), L.p.url());
    }
    await L.p.goto(base + '/admin/stock/new', { waitUntil: 'networkidle' });
    const f = L.p.locator('main form').first();
    await f.locator('#f-make').fill('Toyota'); await f.locator('#f-model').fill('Prado StaffTest'); await f.locator('#f-year').fill('2019'); await f.locator('#f-price').fill('6450000');
    for (const [n, v] of [['transmission', 'Automatic'], ['fuel', 'Diesel'], ['body', 'SUV'], ['condition', 'Foreign used']]) await f.locator(`#f-${n}`).selectOption(v);
    await f.locator('input[type=file]').setInputFiles([path.join(IMG, 'p0.jpg'), path.join(IMG, 'p1.jpg')]);
    await L.p.waitForFunction(() => JSON.parse(document.querySelector('input[name=images]').value).length === 2, null, { timeout: 30000 });
    await f.getByRole('button', { name: 'Save vehicle' }).click();
    await L.p.waitForURL(/\/admin\/stock\?saved=1/);
    check('listings staff can add a vehicle and it goes live', (await text('/vehicles')).includes('Prado StaffTest'));
    await L.c.close();
  });

  // ---------- blog CMS ----------
  const C = await mk(); C.p.on('pageerror', (e) => errs.push('content: ' + e.message));
  let slug = '';
  await step('blog cms', async () => {
    await signIn(C, 'cora@test.local', 'staff-pass-12345');
    const nav = await C.p.locator('nav[aria-label=Admin]').innerText();
    check('content role sees Blog, Reviews, Newsletter, Stock but not Payments or Staff', /Blog/.test(nav) && /Reviews/.test(nav) && /Newsletter/.test(nav) && /Stock/.test(nav) && !/Payments/.test(nav) && !/Staff/.test(nav), nav.replace(/\n/g, ' | '));
    await C.p.goto(base + '/admin/blog/new', { waitUntil: 'networkidle' });
    await C.p.locator('input[name=title]').fill('Importing a car safely into Kenya in 2026');
    await C.p.locator('textarea[name=excerpt]').fill('A short checklist for buyers who want to import a vehicle without surprises at the port.');
    await C.p.locator('select[name=category]').selectOption('Importation');
    await C.p.locator('select[name=status]').selectOption('published');
    await C.p.locator('textarea[name=body]').fill('This is the first paragraph about importing cars safely into Kenya.\n\n## What to check first\n\n- Age of the vehicle\n- Engine size and duty\n\n> Always confirm the current rules with official sources.\n\nA closing paragraph with more detail about shipping and clearing at Mombasa.');
    await C.p.locator('input[type=file]').setInputFiles(path.join(IMG, 'p0.jpg'));
    await C.p.waitForFunction(() => document.querySelector('input[name=image]').value.startsWith('/media/uploads/maridady/'), null, { timeout: 20000 });
    check('date defaults to today', (await C.p.locator('input[name=date]').inputValue()) === new Date().toISOString().slice(0, 10));
    await C.p.getByRole('button', { name: 'Save article' }).click();
    await C.p.getByText('Published.').waitFor();
    slug = fs.readdirSync(path.join(DATA, 'posts'))[0].replace('.json', '');
    const html = await text(`/blog/${slug}`);
    check('published article is public with headings, list and quote', html.includes('Importing a car safely into Kenya in 2026') && html.includes('What to check first') && html.includes('Age of the vehicle') && html.includes('Always confirm the current rules'));
    check('article says it was not written by Maridady', html.includes('Written by the team running this independent concept site'));
    check('article has Article structured data', html.includes('"@type":"Article"') && html.includes('BreadcrumbList'));
    check('article appears in the journal and sitemap', (await text('/blog')).includes('Importing a car safely') && (await text('/sitemap.xml')).includes(`/blog/${slug}`));
    const s = await (await fetch(base + '/api/search?q=importing')).json();
    check('article is found by site search', s.posts.some((p) => p.slug === slug));
    // draft is hidden
    await C.p.goto(base + `/admin/blog/${slug}`, { waitUntil: 'networkidle' });
    await C.p.locator('select[name=status]').selectOption('draft');
    await C.p.getByRole('button', { name: 'Save article' }).click();
    await C.p.getByText('Saved as a draft.').waitFor();
    check('a draft is not public', !(await text('/blog')).includes('Importing a car safely') && /error 404/i.test(await (async () => { const p = await browser.newPage(); await p.goto(base + `/blog/${slug}`, { waitUntil: 'networkidle' }); const t = await p.locator('body').innerText(); await p.close(); return t; })()));
    await C.p.goto(base + `/admin/blog/${slug}`, { waitUntil: 'networkidle' });
    await C.p.locator('select[name=status]').selectOption('published');
    await C.p.getByRole('button', { name: 'Save article' }).click();
    await C.p.getByText('Published.').waitFor();
    // validation
    await C.p.goto(base + '/admin/blog/new', { waitUntil: 'networkidle' });
    await C.p.getByRole('button', { name: 'Save article' }).click();
    await C.p.getByText('Use between 5 and 140 characters.').waitFor();
    check('empty article is rejected with messages', (await C.p.getByText('Upload a cover photo.').count()) === 1);
  });

  // ---------- reviews ----------
  await step('reviews', async () => {
    const P = await mk();
    await P.p.goto(base + '/reviews', { waitUntil: 'networkidle' });
    check('no reviews are shown until some are approved', /No reviews yet/.test(await P.p.locator('main').innerText()));
    const m = P.p.locator('main');
    await m.getByLabel(/Full name/).fill('Test Reviewer');
    await m.getByLabel(/Email address/).fill('reviewer@test.local');
    await m.getByLabel(/Your rating/).selectOption('4 – Good');
    await m.getByLabel(/Your review is about/).selectOption('Buying a vehicle');
    await m.getByLabel(/^Your review/).last().fill('The team answered quickly and the car was as described.');
    await m.getByLabel(/Publishing/).selectOption({ index: 1 });
    await P.p.waitForTimeout(1700); // forms refuse submissions made faster than a person could type
    await m.getByRole('button', { name: 'Submit review' }).click();
    await m.getByText('your review is waiting for approval').waitFor();
    check('review is held for approval, not published', /No reviews yet/.test(await text('/reviews')) || !(await text('/reviews')).includes('answered quickly'));
    await C.p.goto(base + '/admin/reviews', { waitUntil: 'networkidle' });
    check('moderator sees the review and the private email', /answered quickly/.test(await C.p.locator('main').innerText()) && /reviewer@test.local/.test(await C.p.locator('main').innerText()));
    await C.p.getByRole('button', { name: 'Approve' }).click();
    await C.p.getByRole('button', { name: 'Approve' }).waitFor({ state: 'detached' });
    const html = await text('/reviews');
    check('approved review is public with first name and initial only', html.includes('answered quickly') && html.includes('Test R.') && !html.includes('reviewer@test.local') && !html.includes('Test Reviewer'), JSON.stringify({ text: html.includes('answered quickly'), name: html.includes('Test R.'), email: html.includes('reviewer@test.local'), full: html.includes('Test Reviewer') }));
    await C.p.getByText('Delete…').first().click();
    await C.p.getByRole('button', { name: 'Delete permanently' }).first().click();
    await C.p.getByText('No reviews submitted yet.').waitFor();
    check('deleted review disappears', /No reviews yet/.test(await text('/reviews')));
  });

  // ---------- newsletter campaigns ----------
  await step('campaigns', async () => {
    await C.p.goto(base + '/admin/subscribers', { waitUntil: 'networkidle' });
    await C.p.locator('input[name=subject]').fill('November car news');
    await C.p.locator('textarea[name=body]').fill('Three new arrivals this week, plus a reminder about our finance guide.');
    await C.p.getByRole('button', { name: 'Save draft' }).click();
    await C.p.getByText('Draft saved.').first().waitFor();
    check('campaign draft saved', /November car news/.test(await C.p.locator('main').innerText()));
    const li = C.p.locator('li', { hasText: 'November car news' });
    await li.locator('input[name=confirm]').check();
    await li.getByRole('button', { name: 'Send campaign' }).click();
    await C.p.getByText(/Email sending is not configured/).waitFor();
    check('sending is refused honestly when no email provider is configured', true);
    await C.p.locator('input[name=subject]').fill('Another one');
    await C.p.locator('textarea[name=body]').fill('A second draft used to try the test send path.');
    await C.p.locator('input[name=testTo]').fill('me@test.local');
    await C.p.getByRole('button', { name: 'Save and send test' }).click();
    await C.p.getByText(/Email sending is not configured, so no test was sent/).waitFor();
    check('test send says plainly that nothing was sent', true);
    const S = await mk(); await signIn(S, 'sam@test.local', 'staff-pass-12345');
    await S.p.goto(base + '/admin/subscribers', { waitUntil: 'networkidle' });
    check('sales role cannot open the newsletter', S.p.url().endsWith('/admin'));
  });

  // ---------- reports ----------
  await step('reports', async () => {
    await O.p.goto(base + '/admin/reports', { waitUntil: 'networkidle' });
    const t = await O.p.locator('main').innerText();
    check('owner report shows leads, stock, members and payments sections', /Leads/.test(t) && /Stock/.test(t) && /Members & audience/i.test(t) && /Payments/.test(t) && /Live \(available \+ reserved\)\s*40/.test(t));
    const csv = await O.c.request.get(base + '/admin/users/export');
    check('members CSV export works for the owner', csv.status() === 200 && (await csv.text()).startsWith('﻿"Name"'));
    const S = await mk(); await signIn(S, 'sam@test.local', 'staff-pass-12345');
    await S.p.goto(base + '/admin/reports', { waitUntil: 'networkidle' });
    const st = await S.p.locator('main').innerText();
    check('sales role sees reports without the payments card', /Leads/.test(st) && !/Live revenue/.test(st));
  });

  // ---------- site content: contact details, figures, team, new owners, testimonials ----------
  await step('site content', async () => {
    const P = C.p;
    const nav = await P.locator('nav[aria-label=Admin]').innerText();
    check('content role sees Site content', /Site content/.test(nav));
    const settingsFile = path.join(DATA, 'content', 'settings.json');
    await P.goto(base + '/admin/content', { waitUntil: 'networkidle' });
    await P.locator('input[name=phone]').fill('0711 222 333');
    await P.locator('input[name=whatsapp]').fill('0722 444 555');
    await P.locator('input[name=figValue]').first().fill('6,000+');
    await P.locator('input[name=rate]').fill('12');
    await P.getByRole('button', { name: 'Save changes' }).click();
    await P.getByText('Saved. The website now shows these details.').waitFor();
    const home = await text('/');
    check('new phone shows on the homepage (header, footer, call links)', home.includes('0711 222 333') && home.includes('tel:+254711222333') && !home.includes('tel:+254709888777'));
    check('new WhatsApp number is used for WhatsApp links', home.includes('wa.me/254722444555') && !home.includes('wa.me/254709888777'));
    check('edited homepage figure shows', home.includes('6,000+'));
    const contactPage = await text('/contact');
    check('contact page shows the new numbers', contactPage.includes('0711 222 333') && contactPage.includes('0722 444 555') && contactPage.includes('tel:+254711222333'));
    const car = await text('/vehicles/toyota-v8-2017-9527');
    check('car pages use the new numbers', car.includes('tel:+254711222333') && car.includes('wa.me/254722444555'));
    check('finance estimate saved', JSON.parse(fs.readFileSync(settingsFile, 'utf8')).estimate.rate === 12);
    // a mistake is caught and nothing is saved
    await P.locator('input[name=phone]').fill('call us');
    await P.getByRole('button', { name: 'Save changes' }).click();
    await P.getByText('Nothing was saved yet').waitFor();
    check('invalid phone is rejected and the old details stay live', (await P.getByText('Enter a phone number').count()) > 0 && JSON.parse(fs.readFileSync(settingsFile, 'utf8')).contact.phone === '0711 222 333' && (await P.locator('input[name=whatsapp]').inputValue()) === '0722 444 555');

    // team
    await P.goto(base + '/admin/content/team', { waitUntil: 'networkidle' });
    const addTeam = P.locator('details', { has: P.locator('summary', { hasText: '+ Add a team member' }) });
    await addTeam.locator('summary').click();
    await addTeam.locator('input[name=name]').fill('Tess Tester');
    await addTeam.locator('input[name=role]').fill('Service Advisor');
    await addTeam.locator('textarea[name=bio]').fill('Looks after clients after they collect their cars.');
    await addTeam.locator('input[type=file]').setInputFiles(path.join(IMG, 'p1.jpg'));
    await P.waitForFunction(() => document.querySelector('details[open] input[name=photo]').value.startsWith('/media/uploads/maridady/'), null, { timeout: 20000 });
    await addTeam.getByRole('button', { name: 'Add team member' }).click();
    await P.getByText('Added Tess Tester.').waitFor();
    const teamFile = () => JSON.parse(fs.readFileSync(path.join(DATA, 'content', 'team.json'), 'utf8')).items;
    const last = () => teamFile().length - 1;
    const photo = teamFile()[last()].photo;
    const teamHtml = await text('/team');
    check('new team member with photo is added at the end of the team page', teamFile()[last()].name === 'Tess Tester' && teamFile()[0].name !== 'Tess Tester' && teamHtml.includes('Tess Tester') && teamHtml.includes('Service Advisor') && teamHtml.includes(encodeURIComponent(photo)));
    await P.getByRole('button', { name: 'Move Tess Tester up' }).click();
    await P.getByText('Order saved.').waitFor();
    check('team order can be changed', teamFile()[last() - 1].name === 'Tess Tester');
    const row = P.locator('li', { hasText: 'Tess Tester' });
    await row.locator('summary', { hasText: 'Edit' }).click();
    await row.locator('input[name=role]').fill('Head of Aftersales');
    await row.getByRole('button', { name: 'Save', exact: true }).click();
    await P.getByText('Saved Tess Tester.').waitFor();
    check('team member can be edited', (await text('/team')).includes('Head of Aftersales'));
    const photoPath = path.join(DATA, photo.replace(/^\/media\//, ''));
    const hadPhoto = fs.existsSync(photoPath);
    await row.locator('summary', { hasText: 'Delete' }).click();
    await P.getByRole('button', { name: 'Delete Tess Tester' }).click();
    await P.getByText('Deleted.').waitFor();
    check('deleted team member disappears and the photo file is removed', !(await text('/team')).includes('Tess Tester') && hadPhoto && !fs.existsSync(photoPath));

    // new owners
    await P.goto(base + '/admin/content/owners', { waitUntil: 'networkidle' });
    const addOwner = P.locator('details', { has: P.locator('summary', { hasText: '+ Add a handover photo' }) });
    await addOwner.locator('summary').click();
    await addOwner.locator('input[name=title]').fill('Mazda CX-5 handover test');
    await addOwner.locator('input[name=date]').fill('2026-11-20');
    await addOwner.getByRole('button', { name: 'Add photo' }).click();
    await P.waitForTimeout(1000);
    check('a handover cannot be saved without a photo (typed details are kept)', !(await addOwner.locator('input[type=file]').evaluate((el) => el.validity.valid)) && !fs.existsSync(path.join(DATA, 'content', 'deliveries.json')) && (await addOwner.locator('input[name=title]').inputValue()) === 'Mazda CX-5 handover test');
    await addOwner.locator('input[type=file]').setInputFiles(path.join(IMG, 'p0.jpg'));
    await P.waitForFunction(() => document.querySelector('details[open] input[name=image]').value.startsWith('/media/uploads/maridady/'), null, { timeout: 20000 });
    await addOwner.getByRole('button', { name: 'Add photo' }).click();
    await P.getByText('Added Mazda CX-5 handover test.').waitFor();
    check('new handover photo shows on the homepage', (await text('/')).includes('Mazda CX-5 handover test'));

    // testimonials
    await P.goto(base + '/admin/content/testimonials', { waitUntil: 'networkidle' });
    const first = P.locator('li', { has: P.locator('summary', { hasText: 'Edit' }) }).first();
    await first.locator('summary', { hasText: 'Edit' }).click();
    await first.locator('textarea[name=text]').fill('Edited testimonial text for the automated check, thank you Maridady.');
    await first.getByRole('button', { name: 'Save', exact: true }).click();
    await P.getByText(/^Saved /).first().waitFor();
    let seen = false;
    for (let i = 0; i < 10 && !seen; i++) { seen = (await text('/reviews')).includes('Edited testimonial text for the automated check'); if (!seen) await P.waitForTimeout(1000); }
    check('edited testimonial shows on the reviews page', seen);

    // permissions
    const S = await mk(); await signIn(S, 'sam@test.local', 'staff-pass-12345');
    await S.p.goto(base + '/admin/content', { waitUntil: 'networkidle' });
    check('sales role cannot open Site content', S.p.url().endsWith('/admin'));
  });

  // ---------- backup and restore ----------
  await step('backup', async () => {
    await O.p.goto(base + '/admin/backup', { waitUntil: 'networkidle' });
    const res = await O.c.request.get(base + '/admin/backup/download');
    const file = await res.json();
    check('backup download contains stock, staff, articles and site content', res.status() === 200 && file.app === 'maridady-concept' && Object.keys(file.documents).some((k) => k.startsWith('stock/')) && Object.keys(file.documents).some((k) => k.startsWith('staff/')) && Object.keys(file.documents).some((k) => k.startsWith('posts/')) && Object.keys(file.documents).some((k) => k.startsWith('content/')), String(Object.keys(file.documents).length));
    const anon = await fetch(base + '/admin/backup/download');
    check('backup download refuses anonymous visitors', anon.status === 401);
    const victim = path.join(DATA, 'stock', 'toyota-harrier-2019-9521.json');
    fs.rmSync(victim);
    const tmp = path.join(DATA, 'restore.json'); fs.writeFileSync(tmp, JSON.stringify(file));
    await O.p.locator('input[type=file]').setInputFiles(tmp);
    await O.p.locator('input[name=confirm]').fill('nope');
    await O.p.getByRole('button', { name: 'Restore', exact: true }).click();
    await O.p.getByText('Type RESTORE in capitals to confirm.').waitFor();
    check('restore needs the word RESTORE', !fs.existsSync(victim));
    await O.p.locator('input[type=file]').setInputFiles(tmp);
    await O.p.locator('input[name=confirm]').fill('RESTORE');
    await O.p.getByRole('button', { name: 'Restore', exact: true }).click();
    await O.p.getByText(/Restored 1 missing records/).waitFor();
    check('restore puts back only the missing record', fs.existsSync(victim));
    const S = await mk(); await signIn(S, 'sam@test.local', 'staff-pass-12345');
    check('sales role cannot download backups', (await S.c.request.get(base + '/admin/backup/download')).status() === 401);
    check('cron backup refuses calls without the secret', (await fetch(base + '/api/cron/backup')).status === 401 && (await fetch(base + '/api/cron/backup', { headers: { authorization: 'Bearer guess' } })).status === 401);
  });

  // ---------- SEO ----------
  await step('seo', async () => {
    const home = await text('/');
    check('home page has WebSite structured data', home.includes('"@type":"WebSite"') && home.includes('SearchAction'));
    check('dealer structured data is withheld while indexing is off', !home.includes('AutoDealer'));
    const v = await text('/vehicles/toyota-v8-2017-9527');
    check('vehicle page has Car structured data with a price in KES', v.includes('"@type":"Car"') && v.includes('"priceCurrency":"KES"') && v.includes('schema.org/InStock'));
    check('vehicle page has a canonical address', /<link rel="canonical" href="[^"]*\/vehicles\/toyota-v8-2017-9527"/.test(v));
    check('pages ask search engines not to index while the switch is off', /<meta name="robots" content="noindex/.test(v));
    check('robots.txt blocks everything while the switch is off', /Disallow: \/\s/.test(await text('/robots.txt')));
  });

  console.log(results.join('\n'));
  console.log(errs.length ? 'PAGE ERRORS:\n' + errs.join('\n') : 'no page errors');
  console.log(`\nPASS ${results.filter((r) => r.startsWith('PASS')).length}  FAIL ${results.filter((r) => r.startsWith('FAIL')).length}`);
  await browser.close();
})();
