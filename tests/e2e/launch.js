// Go-live check: run against a copy started with FORMS_DELIVERY=live. Every public page must be free of "concept" and
// "demo" wording, and enquiries must say they were sent to Maridady Motors.
//
//   STORAGE_DRIVER=fs FORMS_DELIVERY=live RESEND_API_URL=http://localhost:3299 RESEND_API_KEY=test \
//   FORMS_FROM_EMAIL="Maridady Motors <noreply@example.com>" FORMS_TO_EMAIL=team@example.com \
//   ADMIN_PASSWORD=... SESSION_SECRET=... npx next build && npx next start -p 3200   (same variables for both)
//   VZ_BASE=http://localhost:3200 node tests/e2e/launch.js
//
// This script starts the stand-in email service on port 3299 itself, so no real email is sent.
const http = require('http');
const { chromium } = require('playwright');
const base = process.env.VZ_BASE || 'http://localhost:3200';
const results = [];
const check = (n, ok, extra = '') => results.push(`${ok ? 'PASS' : 'FAIL'} ${n} ${extra}`);
const FORBIDDEN = /\bconcept\b|\bdemo\b|demonstration|independent (?:site|website|redesign)|not sent to Maridady|preview for/i;

const emails = [];
const mock = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    emails.push({ path: req.url, body });
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(req.url.endsWith('/batch') ? JSON.stringify({ data: [{ id: 'mock' }] }) : JSON.stringify({ id: 'mock' }));
  });
});

(async () => {
  await new Promise((r) => mock.listen(3299, r));
  const browser = await browser_();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(25000);

  // Collect every internal page linked from the home page (header, footer, sections), plus pages only reached from forms.
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  const links = await page.$$eval('a[href^="/"]', (as) => as.map((a) => a.getAttribute('href').split('#')[0].split('?')[0]));
  const pages = [...new Set(['/', ...links, '/terms', '/privacy', '/track', '/sell', '/account', '/reviews', '/review-your-car', '/car-alerts', '/search', '/saved', '/vehicles/toyota-harrier-2019-9521'])]
    .filter((p) => p && !p.startsWith('/admin') && !p.startsWith('/api') && !p.startsWith('/media') && !/\.(jpg|png|webp|xml|txt)$/.test(p));
  const blog = links.find((l) => /^\/blog\/[^/]+$/.test(l));
  if (blog) pages.push(blog);

  const offenders = [];
  for (const p of pages) {
    const res = await page.goto(base + p, { waitUntil: 'load' });
    await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
    const text = await page.evaluate(() => [document.title, document.body.innerText, ...[...document.querySelectorAll('meta[name],meta[property]')].map((m) => m.content)].join('\n'));
    const hit = text.match(FORBIDDEN);
    if (hit || (res && res.status() >= 500)) offenders.push(`${p} (${hit ? `"${text.slice(Math.max(0, hit.index - 40), hit.index + 40).replace(/\s+/g, ' ')}"` : res.status()})`);
  }
  check(`no concept or demo wording on ${pages.length} public pages`, offenders.length === 0, offenders.slice(0, 8).join(' | '));

  // A vehicle enquiry is sent to Maridady Motors.
  await page.goto(base + '/vehicles/toyota-harrier-2019-9521', { waitUntil: 'networkidle' });
  const form = page.locator('#enquire form');
  await form.getByLabel(/Full name|Name/).first().fill('Launch Check');
  await form.locator('input[type=tel]').first().fill('0712345678');
  await form.locator('input[type=email]').first().fill('launch@example.com');
  await page.waitForTimeout(1800);
  await form.getByRole('button', { name: 'Send enquiry' }).click();
  await page.getByText('Your enquiry has been sent to Maridady Motors').waitFor();
  const after = await page.locator('main').innerText();
  check('enquiry says it was sent to Maridady Motors and nothing about a demo', !FORBIDDEN.test(after));
  check('the enquiry email went to the (stand-in) email service', emails.some((e) => e.path === '/emails' && e.body.includes('Launch Check') && e.body.includes('[Maridady website]')));

  // Newsletter sign-up asks the visitor to confirm by email.
  await page.goto(base + '/', { waitUntil: 'networkidle' });
  const nl = page.locator('footer form').first();
  await nl.locator('input[type=email]').fill('subscriber@example.com');
  await page.waitForTimeout(1800);
  await nl.getByRole('button').first().click();
  await page.getByText(/check your inbox|you are on the list/i).first().waitFor();
  check('newsletter sign-up has no concept wording', !FORBIDDEN.test(await page.locator('footer').innerText()));

  console.log(results.join('\n'));
  console.log(`\nPASS ${results.filter((r) => r.startsWith('PASS')).length}  FAIL ${results.filter((r) => r.startsWith('FAIL')).length}`);
  await browser.close();
  mock.close();
})().catch((e) => { console.error('FAILED', e.message.split('\n')[0]); process.exit(1); });

function browser_() { return chromium.launch(); }
