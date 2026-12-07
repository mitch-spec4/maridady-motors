// Features carried over from the original maridadymotors.com: every request form submits, car alerts are stored,
// stock-ID search, colour and engine filters, team and testimonials, and old addresses redirect.
// Run against a fresh local server with a SESSION_SECRET (see docs/OPERATIONS.md, section 7).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const base = process.env.VZ_BASE || 'http://localhost:3101';
const DATA = path.join(process.cwd(), '.data');
const V = 'toyota-harrier-2019-9521';
const results = [];
const check = (n, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${n} ${extra}`);
const step = async (name, fn) => { try { await fn(); } catch (e) { check(name, false, String(e.message).split('\n')[0]); } };
let ip = 10;

const tomorrow = new Date(Date.now() + 86_400_000).toISOString().slice(0, 10);

/** Fills every empty field of the form with a valid value, then submits it. */
async function fillAndSubmit(p, form, submit) {
  await p.waitForTimeout(1700); // the server rejects forms filled faster than a person could
  for (const el of await form.locator('input:not([type=hidden]):not([type=file]):not([tabindex="-1"]), select, textarea').all()) {
    const tag = await el.evaluate((n) => n.tagName.toLowerCase());
    const type = (await el.getAttribute('type')) || '';
    const label = (await el.evaluate((n) => n.labels?.[0]?.textContent || '')).toLowerCase();
    if (tag === 'select') {
      if (!(await el.inputValue())) await el.selectOption({ index: 1 });
      continue;
    }
    if (await el.inputValue()) continue;
    if (type === 'date') await el.fill(tomorrow);
    else if (type === 'time') await el.fill('10:30');
    else if (type === 'email') await el.fill('parity@test.local');
    else if (type === 'tel') await el.fill('0712345678');
    else if (/year/.test(label)) await el.fill('2018');
    else if (type === 'number') await el.fill(/mileage/.test(label) ? '90000' : /saving|each time/.test(label) ? '5000' : '1500000');
    else if (tag === 'textarea') await el.fill('This is a test submission from the parity suite.');
    else if (/name/.test(label)) await el.fill('Parity Tester');
    else await el.fill('Test value');
  }
  await form.getByRole('button', { name: submit }).click();
}

(async () => {
  const browser = await chromium.launch();
  const errs = [];
  const page = async () => {
    const c = await browser.newContext({ viewport: { width: 1280, height: 900 }, extraHTTPHeaders: { 'x-forwarded-for': `10.0.0.${ip++}` } });
    const p = await c.newPage();
    p.setDefaultTimeout(25000);
    p.on('pageerror', (e) => errs.push(e.message));
    return p;
  };

  const forms = [
    ['/book-appointment', 'Book appointment', '#form form'],
    [`/book-appointment?vehicle=${V}`, 'Book appointment', '#form form'],
    [`/make-an-offer?vehicle=${V}`, 'Send my offer', '#form form'],
    [`/reserve?vehicle=${V}`, 'Request reservation', '#form form'],
    ['/car-alerts', 'Set my alert', '#form form'],
    ['/referral', 'Send referral', '#form form'],
    ['/car-carrier', 'Book the carrier', '#form form'],
    ['/importers-club', 'Register interest', 'aside form'],
    ['/smart-cab', 'Register interest', 'aside form'],
    ['/sacco', 'Apply to join', 'aside form'],
    ['/driving-school', 'Book lessons', 'aside form'],
  ];
  for (const [url, submit, sel] of forms) {
    await step(`form ${url}`, async () => {
      const p = await page();
      await p.goto(base + url, { waitUntil: 'networkidle' });
      await fillAndSubmit(p, p.locator(sel).first(), submit);
      await p.getByText(/Received|has been sent|alert is set/).first().waitFor();
      check(`${url} submits`, true);
      await p.context().close();
    });
  }

  await step('car review goes to moderation', async () => {
    const p = await page();
    await p.goto(base + '/review-your-car', { waitUntil: 'networkidle' });
    await fillAndSubmit(p, p.locator('#form form'), 'Submit review');
    await p.getByText('waiting for approval').waitFor();
    const reviews = fs.readdirSync(path.join(DATA, 'reviews')).map((f) => JSON.parse(fs.readFileSync(path.join(DATA, 'reviews', f), 'utf8')));
    check('car review is stored as a pending review of the model', reviews.some((r) => r.status === 'pending' && /^My /.test(r.about)));
    await p.context().close();
  });

  await step('validation', async () => {
    const p = await page();
    await p.goto(base + '/book-appointment', { waitUntil: 'networkidle' });
    const form = p.locator('#form form');
    await form.getByLabel(/Preferred date/).fill('2020-01-01');
    const times = await form.getByLabel(/Preferred time/).locator('option').allTextContents();
    await form.getByRole('button', { name: 'Book appointment' }).click();
    check('a past date is rejected', (await p.getByText('Please choose today or a later date.').count()) > 0);
    check('only times within opening hours can be picked', times[1] === '7:00 am' && times.at(-1) === '7:00 pm', `${times[1]}…${times.at(-1)}`);
    await p.goto(base + '/make-an-offer', { waitUntil: 'networkidle' });
    check('an offer without a car asks you to choose one', (await p.getByText('Choose a car first').count()) === 1);
    await p.context().close();
  });

  await step('car alerts are stored', async () => {
    const files = fs.readdirSync(path.join(DATA, 'alerts'));
    check('the alert was saved for matching', files.length >= 1, `${files.length}`);
  });

  await step('stock ID search and filters', async () => {
    const p = await page();
    await p.goto(base + '/vehicles?q=E118-036', { waitUntil: 'networkidle' });
    const t = await p.locator('#inventory-results').innerText();
    check('stock ID search finds exactly that car', /1 listing/.test(t) && /Harrier/.test(t));
    await p.goto(base + '/vehicles?engine=2501-', { waitUntil: 'networkidle' });
    const big = await p.locator('#inventory-results article h3').allInnerTexts();
    check('engine filter keeps large engines only', big.length > 0 && big.every((m) => /Land Cruiser|Fortuner|V-Cross|GLC/.test(m)), big.join(','));
    await p.goto(base + '/vehicles?colour=White', { waitUntil: 'networkidle' });
    check('colour filter works', /listing/.test(await p.locator('#inventory-results').innerText()));
    await p.context().close();
  });

  await step('content pages', async () => {
    const p = await page();
    await p.goto(base + '/team', { waitUntil: 'networkidle' });
    check('team page lists the team', (await p.locator('h3').count()) >= 10 && (await p.getByText('Eric Mwangi').count()) > 0);
    await p.goto(base + '/reviews', { waitUntil: 'networkidle' });
    check('reviews page shows testimonials from the old site', (await p.getByText('Mr and Mrs Jotham').count()) > 0);
    await p.goto(base + '/contact', { waitUntil: 'networkidle' });
    check('contact page lists the departments', (await p.getByText('investment@maridadymotors.com').count()) > 0 && (await p.getByText('0709 888 333').count()) > 0);
    await p.goto(base + `/vehicles/${V}`, { waitUntil: 'networkidle' });
    for (const a of ['Make an offer', 'Book a viewing', 'Reserve this car', 'Apply for finance', 'Trade in your car', 'Import one like it']) {
      check(`vehicle page offers "${a}"`, (await p.getByRole('link', { name: a }).count()) === 1);
    }
    await p.context().close();
  });

  await step('old addresses', async () => {
    for (const [from, to] of [[`/car-details/2/${V}`, `/vehicles/${V}`], ['/my-team', '/team'], ['/add-alert', '/car-alerts'], ['/sell-car', '/sell'], ['/review-testimonial', '/reviews'], ['/import_to_lease', '/smart-cab'], ['/driving-school', null]]) {
      const r = await fetch(base + from, { redirect: 'manual' });
      if (to === null) check(`${from} still exists`, r.status === 200, String(r.status));
      else check(`${from} redirects to ${to}`, [301, 308].includes(r.status) && (r.headers.get('location') || '').endsWith(to), `${r.status} ${r.headers.get('location')}`);
    }
  });

  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  await browser.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => r.startsWith('PASS')).length} passed, ${results.filter((r) => r.startsWith('FAIL')).length} failed`);
  process.exit(results.some((r) => r.startsWith('FAIL')) ? 1 : 0);
})();
