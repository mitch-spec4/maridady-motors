// Copies makes, models, filter lists, content pages and blog posts from the current live site.
// Run once: npm run seed   (re-running updates existing rows)
const fs = require('fs');
const OLD = 'https://www.maridadymotors.com/';
fs.mkdirSync('data', { recursive: true });
fs.mkdirSync('public/uploads', { recursive: true });
process.env.SEEDING = '1';
const { all, one, run, ready } = require('../lib/db');
const headers = { Referer: OLD, 'User-Agent': 'Mozilla/5.0' };
const get = async (url, opts) => (await fetch(url.startsWith('http') ? url : OLD + url, { headers, ...opts })).text();
const api = async (fn, body) => JSON.parse(await get('website/HomeController/' + fn, body && { method: 'POST', body: new URLSearchParams(body) }));

// Download an image from the old site into public/uploads, returning its new path
async function image(url) {
  if (!url) return null;
  const name = 'old-' + url.split('/').pop().split('?')[0];
  const file = 'public/uploads/' + name;
  if (!process.env.BLOB_READ_WRITE_TOKEN && fs.existsSync(file)) return '/uploads/' + name;
  const r = await fetch(url, { headers });
  if (!r.ok) return null;
  const buf = Buffer.from(await r.arrayBuffer());
  if (process.env.BLOB_READ_WRITE_TOKEN) { // persistent storage in production
    const { put } = require('@vercel/blob');
    return (await put('uploads/' + name, buf, { access: 'public', addRandomSuffix: false })).url;
  }
  fs.writeFileSync(file, buf);
  return '/uploads/' + name;
}

// Remove whole <div class="modal ..."> blocks (pop-ups) by matching nested divs
function dropModals(html) {
  let i;
  while ((i = html.search(/<div[^>]*class="[^"]*\bmodal\b/)) >= 0) {
    const re = /<\/?div\b/g; re.lastIndex = i; let depth = 0, m;
    while ((m = re.exec(html))) { depth += m[0] === '<div' ? 1 : -1; if (!depth) break; }
    html = html.slice(0, i) + html.slice(m ? html.indexOf('>', m.index) + 1 : html.length);
  }
  return html;
}

// Keep only simple content tags from an old page
function clean(html) {
  return dropModals(html)
    .replace(/<(script|style|form|svg|select|button|noscript|iframe)[\s\S]*?<\/\1>/gi, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(\/?)(h[1-4]|p|ul|ol|li|strong|b|em|br|table|tr|td|th)\b[^>]*>/gi, '\u0001$1$2\u0002')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\u0001/g, '<').replace(/\u0002/g, '>')
    .replace(/[ \t\r\n]+/g, ' ')
    .replace(/<(\w+)>\s*<\/\1>/g, '')
    .replace(/>\s+</g, '>\n<')
    .replace(/(<br>\s*)+/g, '<br>')
    .replace(/^(<br>\s*)+/, '')
    .trim();
}
const cut = html => html.replace(/(Import To Sell\s*)?<p>Click To View<\/p>[\s\S]*?<\/table>/g, '').split(/<h3>\s*Customer Testimonials|Our Vision\.|<h5>/)[0].trim();
const between = (html, a, b) => { const i = html.indexOf(a); const j = html.indexOf(b, i + 1); return i < 0 ? '' : html.slice(i, j < 0 ? undefined : j); };

(async () => {
  await ready;
  // A hosted database keeps admin edits: only seed it once (FORCE_SEED=1 to re-import)
  if (process.env.TURSO_DATABASE_URL && !process.env.FORCE_SEED && (await one('SELECT COUNT(*) n FROM makes')).n) return console.log('Database already seeded – skipping');
  for (const kind of ['years', 'price_range', 'colors', 'mileage', 'engine', 'fuel_type', 'drive_type', 'condition_type', 'body_type']) {
    await run('INSERT OR REPLACE INTO lookups (kind, json) VALUES (:kind, :json)', { kind, json: JSON.stringify((await api('get_' + kind)).data) });
  }
  console.log('filter lists ✓');

  const { popular, alphabetical } = await api('get_make');
  const pop = new Set(popular.map(m => m.id));
  for (const m of alphabetical) {
    const logo = m.logo ? await image(OLD + 'admin-assets/images/car_images/' + m.logo) : null;
    await run('INSERT OR REPLACE INTO makes (id, name, slug, logo, popular) VALUES (:id, :name, :slug, :logo, :pop)',
      { id: +m.id, name: m.name, slug: m.name.toLowerCase().replace(/\s+/g, '-'), logo, pop: pop.has(m.id) ? 1 : 0 });
    for (const md of (await api('get_model', { value: m.id })).data || []) {
      await run('INSERT OR REPLACE INTO models (id, make_id, name) VALUES (:id, :make, :name)', { id: +md.id, make: +m.id, name: md.name });
    }
  }
  console.log(`${alphabetical.length} makes + models ✓`);

  const pages = { 'about-us': 'About Us', sacco: 'Maridady SACCO', 'smart-cab': 'Smart Cab – Import To Lease', 'importers-club': 'Importers Club – Import To Sell',
    'driving-school': 'Driving Academy', 'get-financing': 'Financing', 'privacy-policy': 'Privacy Policy', 'my-team': 'Our Team', shop: 'Shop', import_to_lease: 'Import To Lease', 'add-alert': 'Car Alerts' };
  for (const [slug, title] of Object.entries(pages)) {
    const html = await get(slug);
    const body = cut(clean(between(html, '</header>', '<footer')));
    await run('INSERT OR REPLACE INTO pages (slug, title, body) VALUES (:slug, :title, :body)', { slug, title, body });
  }
  console.log('pages ✓');

  const ids = new Set();
  for (let p = 1; p < 30; p++) {
    const found = [...(await get('blog/' + p)).matchAll(/blog-detail\/(\d+)/g)].map(m => m[1]).filter(id => !ids.has(id));
    if (!found.length) break;
    found.forEach(id => ids.add(id));
  }
  for (const id of ids) {
    const html = await get('blog-detail/' + id);
    const main = between(html, '</header>', '<footer');
    const title = clean((main.match(/<h4[^>]*>([\s\S]*?)<\/h4>/) || [])[1] || '').replace(/<[^>]+>/g, '');
    const img = main.match(/https:\/\/www\.maridadymotors\.com\/admin-assets\/images\/blog\/[^"']+/);
    const date = main.match(/\d{1,2} (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\w* \d{4}/);
    await run('INSERT OR REPLACE INTO posts (id, title, image, body, created_at) VALUES (:id, :title, :image, :body, :date)', {
      id: +id, title, image: img ? await image(img[0]) : null, body: cut(clean(main).replace(/^[\s\S]*?<\/h4>/, '')),
      date: new Date(date ? date[0] + ' UTC' : Date.now()).toISOString().slice(0, 10),
    });
  }
  console.log(`${ids.size} blog posts ✓`);

  // Import-To-Sell investment vehicles (Importers Club) -> cars with category 'its'
  const its = [...new Set([...(await get('sitemap.xml')).matchAll(/importers-club\/detail\/(\d+)/g)].map(m => m[1]))];
  const makes = await all('SELECT id, name FROM makes');
  // Each car's photo is the card image just before its link on the Importers Club page
  const club = await get('importers-club'), cover = {};
  for (const m of club.matchAll(/importers-club\/detail\/(\d+)/g)) {
    cover[m[1]] ||= (club.slice(Math.max(0, m.index - 3000), m.index).match(/https:\/\/www\.maridadymotors\.com\/admin-assets\/images\/car_images\/[a-f0-9]+\.jpe?g/g) || []).pop();
  }
  for (const id of its) {
    const html = await get('importers-club/detail/' + id);
    const main = between(html, '</header>', '<footer');
    const text = main.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    const val = k => (text.match(new RegExp(k + ' : (?:Ksh )?([^:]+?) (?=[A-Z][a-zA-Z ]+ :|Click|-->)')) || [])[1]?.trim();
    const name = val('Vehicle Name') || '';
    const flat = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');
    const make = makes.find(m => flat(name).startsWith(flat(m.name)));
    const model = make && (await one('SELECT id FROM models WHERE make_id = :m AND lower(name) = lower(:n)', { m: make.id, n: val('Car Model') || '' }));
    const photos = [await image(cover[id])];
    const terms = ['Import Price', 'Selling Price', 'Full Contract Profit', 'ROI Per Cycle', 'Annual ROI', 'Import Sale Cycle', 'Minimum Cycles', 'Minimum Tenure']
      .map(k => val(k) && `${k}: ${val(k)}`).filter(Boolean).join('\n');
    await run('DELETE FROM cars WHERE stock_id = :s', { s: 'ITS-' + id });
    await run(`INSERT INTO cars (stock_id, title, make_id, model_id, year, price, category, status, description, photos)
         VALUES (:sid, :title, :make, :model, :year, :price, 'its', 'available', :desc, :photos)`, {
      sid: 'ITS-' + id, title: name, make: make?.id ?? null, model: model?.id ?? null, year: parseInt(val('Year Of Manufacture')) || null,
      price: Number((val('Selling Price') || '').replace(/\D/g, '')) || null, desc: 'Import To Sell investment opportunity.\n' + terms,
      photos: JSON.stringify(photos.filter(Boolean)),
    });
  }
  console.log(`${its.length} Import-To-Sell vehicles ✓`);
})();
