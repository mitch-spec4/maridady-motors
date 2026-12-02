// Redesign checks: live stock snapshot, home sections, filters, vehicle actions, trade-in and finance flows, redirects,
// and layouts at phone, tablet and desktop widths. Run against a fresh server (see docs/OPERATIONS.md, section 7).
const { chromium } = require('playwright');
const base = process.env.VZ_BASE || 'http://localhost:3101';
const results = [];
const check = (n, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${n} ${extra}`);
const step = async (name, fn) => { try { await fn(); } catch (e) { check(name, false, String(e.message).split('\n')[0]); } };
const VEHICLE = 'toyota-harrier-2019-9521';

(async () => {
  const browser = await chromium.launch();
  const errs = [];
  const page = async (width = 1440) => {
    const c = await browser.newContext({ viewport: { width, height: 900 } });
    const p = await c.newPage();
    p.setDefaultTimeout(25000);
    p.on('pageerror', (e) => errs.push(`${width}: ${e.message}`));
    return p;
  };

  await step('home page sections', async () => {
    const p = await page();
    await p.goto(base + '/', { waitUntil: 'networkidle' });
    for (const h of ['A Nairobi dealership built', 'Flagship four-by-fours', 'Every route to your next car', 'Find your body style', 'Another journey begins', 'Shop by manufacturer']) {
      check(`home shows "${h}"`, (await p.getByRole('heading', { name: new RegExp(h) }).count()) > 0);
    }
    check('home lists the live stock count', /\d+ vehicles available/.test(await p.locator('main').innerText()));
    check('service cards link to the four services', (await p.locator('a[href="/trade-in"], a[href="/import-on-behalf"], a[href="/sale-on-behalf"], a[href="/car-loan-calculator#apply"]').count()) >= 4);
    await p.context().close();
  });

  await step('inventory filters', async () => {
    const p = await page();
    await p.goto(base + '/vehicles?make=Toyota', { waitUntil: 'networkidle' });
    const titles = await p.locator('article h3').allInnerTexts();
    const makes = await p.locator('article .eyebrow').allInnerTexts();
    check('make filter returns only that make', titles.length > 0 && makes.every((m) => /toyota/i.test(m)), `${titles.length} cards`);
    await p.goto(base + '/vehicles?mileage=60000&sort=mileage-asc', { waitUntil: 'networkidle' });
    const kms = (await p.locator('article dl dd').allInnerTexts()).filter((t) => /km/.test(t)).map((t) => Number(t.replace(/\D/g, '')));
    check('mileage filter keeps only cars under the limit', kms.length > 0 && kms.every((k) => k <= 60000), kms.join(','));
    check('mileage sort is ascending', kms.every((k, i) => i === 0 || kms[i - 1] <= k));
    await p.goto(base + '/vehicles?price=0-1000000&make=Toyota&body=Pickup', { waitUntil: 'networkidle' });
    check('impossible filters show the empty state', /no vehicles|nothing matches|no matches/i.test(await p.locator('main').innerText()));
    await p.context().close();
  });

  await step('vehicle page actions', async () => {
    const p = await page();
    await p.goto(base + `/vehicles/${VEHICLE}`, { waitUntil: 'networkidle' });
    const wa = await p.getByRole('link', { name: 'Enquire on WhatsApp' }).getAttribute('href');
    const msg = decodeURIComponent(wa.split('text=')[1] || '');
    check('WhatsApp enquiry names the vehicle, price and stock ID', wa.startsWith('https://wa.me/254709888777') && msg.includes('2019 Toyota Harrier') && msg.includes('KES') && /stock ID E\d/.test(msg), msg);
    check('finance link carries the vehicle', (await p.getByRole('link', { name: 'Apply for finance' }).getAttribute('href')).includes(`vehicle=${VEHICLE}`));
    check('trade-in link carries the vehicle', (await p.getByRole('link', { name: 'Trade in your car' }).getAttribute('href')).includes(`vehicle=${VEHICLE}`));
    check('monthly estimate shown', /about KES [\d,]+\/month/i.test(await p.locator('main').innerText()));
    check('similar vehicles listed', (await p.locator('#similar-heading').locator('xpath=ancestor::section').locator('article').count()) === 3);
    await p.context().close();
  });

  await step('trade-in form', async () => {
    const p = await page();
    await p.goto(base + `/trade-in?vehicle=${VEHICLE}`, { waitUntil: 'networkidle' });
    const form = p.locator('#trade-in-form form');
    check('trade-in form is prefilled with the chosen car', (await form.getByLabel('The car you want').inputValue()).includes('Toyota Harrier'));
    await form.getByRole('button', { name: 'Request a trade-in valuation' }).click();
    check('empty submit shows validation errors', (await p.getByText('Please', { exact: false }).count()) > 0);
    await form.getByLabel('Full name').fill('Test Trader');
    await form.getByLabel('Phone number').fill('0712 345 678');
    await form.getByLabel('Email address').fill('trader@test.local');
    await form.getByLabel('Your car: make').selectOption('Honda');
    await form.getByLabel('Your car: model').fill('Fit');
    await form.getByLabel('Year of manufacture').fill('2015');
    await form.getByLabel('Mileage (km)').fill('120000');
    await form.getByLabel('Logbook').selectOption('In my name, no loan');
    await form.getByLabel('Condition and history').fill('Well kept, full service history.');
    await p.waitForTimeout(1600);
    await form.getByRole('button', { name: 'Request a trade-in valuation' }).click();
    await p.getByText(/Received|has been sent/).first().waitFor();
    check('trade-in request is accepted', true);
    await p.context().close();
  });

  await step('finance form', async () => {
    const p = await page();
    await p.goto(base + `/car-loan-calculator?vehicle=${VEHICLE}`, { waitUntil: 'networkidle' });
    const form = p.locator('#apply form');
    check('finance form is prefilled with vehicle and price', (await form.locator('input[id$="-vehicle"]').inputValue()).includes('Toyota Harrier') && Number(await form.getByLabel('Vehicle price (KES)').inputValue()) > 1000000);
    await form.getByLabel('Full name').fill('Test Buyer');
    await form.getByLabel('Phone number').fill('+254 712 345 678');
    await form.getByLabel('Email address').fill('buyer@test.local');
    await form.getByLabel('I am').selectOption('Employed (salaried)');
    await form.getByLabel('Vehicle price (KES)').fill('500');
    await form.getByLabel('Full name').click();
    check('a price below the minimum is rejected', (await p.getByText('Please enter a value of at least 100000').count()) > 0);
    await form.getByLabel('Vehicle price (KES)').fill('3885000');
    await form.getByLabel('Deposit I can pay (KES)').fill('1200000');
    await p.waitForTimeout(1600);
    await form.getByRole('button', { name: 'Request a finance quote' }).click();
    await p.getByText(/Received|has been sent/).first().waitFor();
    check('finance request is accepted', true);
    await p.context().close();
  });

  await step('legacy redirects', async () => {
    for (const [from, to] of [['/trade-in-car', '/trade-in'], ['/get-financing', '/car-loan-calculator'], ['/car-listing/1', '/vehicles']]) {
      const r = await fetch(base + from, { redirect: 'manual' });
      check(`${from} redirects to ${to}`, [301, 308].includes(r.status) && (r.headers.get('location') || '').includes(to), String(r.status));
    }
  });

  await step('no horizontal overflow', async () => {
    for (const width of [360, 768, 1280]) {
      const p = await page(width);
      for (const url of ['/', '/vehicles', `/vehicles/${VEHICLE}`, '/trade-in', '/car-loan-calculator']) {
        await p.goto(base + url, { waitUntil: 'networkidle' });
        const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        check(`${url} fits at ${width}px`, over <= 1, `${over}px`);
      }
      await p.context().close();
    }
  });

  check('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  await browser.close();
  console.log(results.join('\n'));
  console.log(`\n${results.filter((r) => r.startsWith('PASS')).length} passed, ${results.filter((r) => r.startsWith('FAIL')).length} failed`);
  process.exit(results.some((r) => r.startsWith('FAIL')) ? 1 : 0);
})();
