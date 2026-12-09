// Sell guide, seller progress, location and availability filters, header, email setup page, terms notice.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const base = process.env.VZ_BASE || 'http://localhost:3101';
const DATA = path.join(process.cwd(), '.data');
const OWNER = 'test-password-for-local-run';
const results = [];
const check = (n, ok, x = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${n} ${x}`);
const step = async (n, fn) => { try { await fn(); } catch (e) { check(n, false, String(e.message).split('\n').slice(0, 3).join(' | ').slice(0, 220)); } };
const text = async (u) => (await fetch(base + u)).text();

(async () => {
  const browser = await chromium.launch();
  const mk = async () => { const c = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const p = await c.newPage(); p.setDefaultTimeout(25000); return { c, p }; };
  const O = await mk();
  await O.p.goto(base + '/admin', { waitUntil: 'networkidle' });
  await O.p.locator('#admin-password').fill(OWNER); await O.p.getByRole('button', { name: 'Sign in' }).click(); await O.p.getByRole('heading', { name: 'Leads' }).waitFor();
  await O.p.goto(base + '/admin/stock', { waitUntil: 'networkidle' });
  await O.p.getByRole('button', { name: /^Import \d+ listings/ }).click(); await O.p.getByText('The listing snapshot was imported').waitFor();

  await step('sell guide', async () => {
    const t = await (async () => { const p = await browser.newPage(); await p.goto(base + '/sell', { waitUntil: 'networkidle' }); const x = await p.locator('main').innerText(); await p.close(); return x; })();
    check('/sell explains the steps, photos, review and prices', /Create a free account/.test(t) && /3 and 12/.test(t) && /reviews every listing|checks every listing|listing is checked/.test(t) && /KES 900/.test(t) && /KES 1,200/.test(t));
    const s = await (await fetch(base + '/api/search?q=sell%20my%20car')).json();
    check('sell guide is found by site search and is in the sitemap', s.pages.some((p) => p.href === '/sell') && (await text('/sitemap.xml')).includes('/sell'));
  });

  await step('location filter', async () => {
    const view = async (q) => { const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }); await p.goto(base + '/vehicles' + q, { waitUntil: 'networkidle' }); await p.locator('#inventory-results').waitFor(); await p.waitForFunction(() => !document.body.innerText.includes('Loading recently sold')); const t = await p.locator('#inventory-results').innerText(); await p.close(); return t; };
    const nairobi = await view('?location=Nairobi'), imports = await view('?location=Imports'), ship = await view('?location=On%20Ship');
    check('Location filter: all 39 snapshot cars are in Nairobi and none are imports', /39 listings/.test(nairobi) && /0 listings/.test(imports));
    check('Location filter: On Ship has none right now', /0 listings/.test(ship));
  });

  await step('availability filter', async () => {
    const act = async (slug, name) => { await O.p.goto(base + '/admin/stock?q=' + encodeURIComponent(slug), { waitUntil: 'networkidle' }); /* paginated list: search first */ await O.p.locator('main ul > li', { hasText: slug }).first().getByRole('button', { name, exact: true }).click(); await O.p.waitForURL(/\/admin\/stock$/); await O.p.waitForTimeout(600); };
    await act('Toyota Harrier', 'Reserve'); await act('Honda Grace', 'Mark sold');
    const view = async (q) => { const p = await browser.newPage({ viewport: { width: 1440, height: 900 } }); await p.goto(base + '/vehicles' + q, { waitUntil: 'networkidle' }); await p.locator('#inventory-results').waitFor(); await p.waitForFunction(() => !document.body.innerText.includes('Loading recently sold')); const t = await p.locator('#inventory-results').innerText(); await p.close(); return t; };
    const all = await view(''), sold = await view('?status=sold'), res = await view('?status=reserved'), av = await view('?status=available');
    check('default catalogue shows reserved cars but not sold ones (38 of 39)', /38 listings/.test(all));
    check('Availability: Recently sold lists the sold car with a Sold badge', /1 listing/.test(sold) && /sold/i.test(sold) && /Grace/.test(sold));
    check('Availability: Reserved shows only the reserved car', /1 listing/.test(res) && /Harrier/.test(res));
    check('Availability: Available now hides the reserved car (37)', /37 listings/.test(av));
  });

  await step('seller progress', async () => {
    const M = await mk(); await M.p.goto(base + '/account', { waitUntil: 'networkidle' });
    await M.p.getByRole('tab', { name: 'Create account' }).click();
    const reg = M.p.locator('#panel-register'); await reg.getByText('Private seller').click();
    await reg.locator('input[name=name]').fill('Seller Sue'); await reg.locator('input[name=email]').fill('sue@test.local'); await reg.locator('input[name=phone]').fill('0711222333');
    await reg.locator('input[name=password]').fill('member-pass-12345'); await reg.locator('input[name=confirm]').fill('member-pass-12345'); await reg.locator('input[name=terms]').check();
    await reg.getByRole('button', { name: 'Create account' }).click(); await M.p.getByRole('heading', { name: /Hello, Seller/ }).waitFor();
    check('a new seller sees a get-started checklist', /Let.s list your first car/.test(await M.p.locator('main').innerText()) && (await M.p.getByRole('link', { name: 'How selling works' }).count()) === 1);
    const bar = M.p.getByRole('banner');
    check('once signed in the header says Account instead of Login', (await bar.getByRole('link', { name: 'Account', exact: true }).count()) === 1 && (await bar.getByRole('link', { name: 'Login', exact: true }).count()) === 0);
    const user = fs.readdirSync(path.join(DATA, 'users')).map((f) => JSON.parse(fs.readFileSync(path.join(DATA, 'users', f), 'utf8'))).find((u) => u.email === 'sue@test.local');
    const src = JSON.parse(fs.readFileSync(path.join(DATA, 'stock', 'toyota-harrier-2019-9521.json'), 'utf8'));
    const slug = 'sue-listing-abc123'; const put = (status, extra = {}) => fs.writeFileSync(path.join(DATA, 'stock', slug + '.json'), JSON.stringify({ ...src, slug, ownerId: user.id, source: 'seller', status, featured: false, ...extra }));
    const see = async () => { await M.p.goto(base + '/account', { waitUntil: 'networkidle' }); return M.p.locator('main').innerText(); };
    put('pending'); let t = await see();
    check('pending listing shows In review and what happens next', /In review/.test(t) && /Waiting for review/.test(t));
    put('rejected', { rejectionReason: 'Photos are too dark' }); t = await see();
    check('rejected listing shows the reason and how to fix it', /Needs changes: Photos are too dark/.test(t));
    put('published'); t = await see(); check('live listing shows Live and the next actions', /Live\. Mark it reserved/.test(t));
    put('sold'); t = await see(); check('sold listing shows the finished state', /Sold\. Well done/.test(t));
  });

  await step('email setup page', async () => {
    await O.p.goto(base + '/admin/email', { waitUntil: 'networkidle' });
    let t = await O.p.locator('main').innerText();
    check('email page starts with sending off and shows the six setup steps', /Off: no provider set up yet/.test(t) && /Create a Resend account/.test(t) && /Send a test email/.test(t) && /FORMS_DELIVERY/.test(t));
    await O.p.locator('input[name=apiKey]').fill('not-a-key'); await O.p.locator('input[name=from]').fill('Maridady <noreply@example.com>'); await O.p.getByRole('button', { name: 'Save', exact: true }).click();
    await O.p.getByText('Paste the API key from Resend').waitFor(); check('an invalid key is rejected with a plain message', true);
    await O.p.locator('input[name=apiKey]').fill('re_testkey1234567890abcdefgh'); await O.p.locator('input[name=from]').fill('Maridady Motors <noreply@example.com>'); await O.p.locator('form:has(input[name=apiKey]) input[name=to]').fill('sales@example.com, csd@example.com');
    await O.p.getByRole('button', { name: 'Save', exact: true }).click(); await O.p.getByText(/Saved\. Now send a test/).waitFor();
    t = await O.p.locator('main').innerText();
    check('saved settings switch sending on and list the recipients', /On \(saved here\)/.test(t) && /sales@example.com, csd@example.com/.test(t));
    const file = fs.readFileSync(path.join(DATA, 'settings', 'email.json'), 'utf8');
    check('the API key is stored encrypted, never as plain text', !file.includes('re_testkey') && /"key":"[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+"/.test(file));
    check('the key never appears on the page', !(await O.p.content()).includes('re_testkey'));
    await O.p.locator('form:has(button:text-is("Send test")) input[name=to]').fill('me@example.com'); await O.p.getByRole('button', { name: 'Send test' }).click();
    await O.p.getByText(/provider refused|Test email sent/).waitFor(); check('a test send reports honestly (a fake key is refused)', /provider refused/.test(await O.p.locator('main').innerText()));
    check('backups leave the email settings out', !(await (await O.c.request.get(base + '/admin/backup/download')).text()).includes('settings/email.json'));
    await O.p.getByText('Remove saved settings…').click(); await O.p.getByRole('button', { name: /Remove the saved key/ }).click(); await O.p.getByText('The saved email settings were removed.').waitFor();
    check('saved settings can be removed again', /Off: no provider/.test(await O.p.locator('main').innerText()));
  });

  await step('terms notice', async () => { check('terms page says the original site has no published terms', /not published its own terms/.test((await text('/terms')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '))); });

  await step('header', async () => {
    const p = (await mk()).p;
    await p.goto(base + '/', { waitUntil: 'networkidle' });
    const bar = p.getByRole('banner');
    const links = async (names) => { for (const n of names) if (!(await bar.getByRole('link', { name: n, exact: true }).first().isVisible())) return n; return ''; };
    check('the contact bar shows the phone, email, WhatsApp and social links, as on the original site', !(await links(['0706 926 229', 'michchore@gmail.com', 'WhatsApp', 'Facebook', 'Instagram'])), await links(['0706 926 229', 'michchore@gmail.com', 'WhatsApp', 'Facebook', 'Instagram']));
    check('the header has Comments/Complaints, Login and Sell A Car, and the original menu', !(await links(['Comments/Complaints', 'Login', 'Sell A Car', 'Home', 'About Us', 'Stock List', 'Direct Importation', 'Financing Plans', 'SACCO', 'Driving School', 'Shop'])), await links(['Comments/Complaints', 'Login', 'Sell A Car', 'Home', 'About Us', 'Stock List', 'Direct Importation', 'Financing Plans', 'SACCO', 'Driving School', 'Shop']));
    await bar.getByRole('button', { name: 'Investment' }).click();
    check('Investment menu holds Import To Sell and Import To Lease', await bar.getByRole('link', { name: /Import To Sell/ }).isVisible() && await bar.getByRole('link', { name: /Import To Lease/ }).isVisible());
    await bar.getByRole('button', { name: 'Services' }).click();
    check('Services menu holds the other services, such as Sale on Behalf and Trade-in', await bar.getByRole('link', { name: /Sale on Behalf/ }).isVisible() && await bar.getByRole('link', { name: /Trade-in/ }).isVisible());
    for (const w of [360, 1536]) {
      await p.setViewportSize({ width: w, height: 800 }); await p.goto(base + '/', { waitUntil: 'networkidle' });
      const over = await p.evaluate(() => Math.round(document.querySelectorAll('header .container-luxe')[1].lastElementChild.getBoundingClientRect().right - innerWidth));
      check(`Header buttons fit at ${w}px wide`, over <= 0, String(over));
    }
    await p.setViewportSize({ width: 1440, height: 900 }); await p.goto(base + '/vehicles', { waitUntil: 'networkidle' });
    const top = () => p.evaluate(() => Math.round(document.querySelector('header').getBoundingClientRect().top));
    await p.mouse.wheel(0, 900); await p.waitForTimeout(900); const hidden = await top();
    await p.mouse.wheel(0, -150); await p.waitForTimeout(900);
    check('Header hides when scrolling down and returns when scrolling up', hidden < -50 && (await top()) === 0);
  });

  console.log(results.join('\n'));
  console.log(`\nPASS ${results.filter((r) => r.startsWith('PASS')).length}  FAIL ${results.filter((r) => r.startsWith('FAIL')).length}`);
  await browser.close();
})();
