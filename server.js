const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');
const multer = require('multer');
const session = require('cookie-session');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');

// ---------- Database ----------
// On Vercel the disk is read-only except /tmp: copy the database built at deploy time there.
// Data and uploads on Vercel are temporary – use it for previews; production needs a persistent host.
const SEED_DB = path.join(__dirname, 'data/maridady.db');
const DB_PATH = process.env.DB_PATH || (process.env.VERCEL ? '/tmp/maridady.db' : SEED_DB);
const UPLOADS = process.env.VERCEL ? '/tmp/uploads' : 'public/uploads';
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });
fs.mkdirSync(UPLOADS, { recursive: true });
if (DB_PATH !== SEED_DB && !fs.existsSync(DB_PATH) && fs.existsSync(SEED_DB)) fs.copyFileSync(SEED_DB, DB_PATH);
const db = new DatabaseSync(DB_PATH);
db.exec(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8'));
const all = (sql, p = {}) => db.prepare(sql).all(p);
const one = (sql, p = {}) => db.prepare(sql).get(p);
const run = (sql, p = {}) => db.prepare(sql).run(p);
const lookup = kind => JSON.parse(one('SELECT json FROM lookups WHERE kind = :kind', { kind })?.json || '[]');
const label = (kind, id) => lookup(kind).find(x => String(x.id ?? x.name) === String(id))?.name ?? '';

// First admin comes from env (credentials supplied by the owners)
if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD && !one('SELECT 1 FROM users WHERE email = :e', { e: process.env.ADMIN_EMAIL })) {
  run("INSERT INTO users (name, email, password, role) VALUES ('Admin', :e, :p, 'admin')", { e: process.env.ADMIN_EMAIL, p: bcrypt.hashSync(process.env.ADMIN_PASSWORD, 10) });
}

// ---------- Email notifications (optional, SMTP_URL e.g. smtps://user:pass@mail.host) ----------
const mailer = process.env.SMTP_URL && nodemailer.createTransport(process.env.SMTP_URL);
function notify(subject, data) {
  if (!mailer) return;
  const text = Object.entries(data).map(([k, v]) => `${k}: ${v}`).join('\n');
  mailer.sendMail({ from: process.env.MAIL_FROM || process.env.NOTIFY_EMAIL, to: process.env.NOTIFY_EMAIL, subject, text }).catch(console.error);
}

// ---------- App ----------
const app = express();
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 1);
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '7d' }));
app.use('/uploads', express.static(UPLOADS));
app.use(express.urlencoded({ extended: true }));
app.use(session({ secret: process.env.SESSION_SECRET || 'change-me', maxAge: 30 * 864e5, sameSite: 'lax', httpOnly: true }));
app.use((req, res, next) => {
  res.locals.user = req.session.user || null;
  res.locals.label = label;
  res.locals.money = n => 'KSh ' + Number(n || 0).toLocaleString('en-KE');
  res.locals.photo = c => JSON.parse(c.photos || '[]')[0] || '/assets/img/MaridadyLogo.png';
  next();
});
const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOADS,
    filename: (req, f, cb) => cb(null, crypto.randomUUID() + path.extname(f.originalname).toLowerCase()),
  }),
  limits: { fileSize: 8e6, files: 20 },
  fileFilter: (req, f, cb) => cb(null, /^image\//.test(f.mimetype)),
});
const msg = (res, title, text) => res.render('message', { title, text });
const auth = role => (req, res, next) => (req.session.user && (!role || req.session.user.role === role) ? next() : res.redirect('/?login=1'));

// ---------- Filter data (same endpoints the old site used) ----------
app.all('/website/HomeController/:fn', (req, res) => {
  const fn = req.params.fn.replace(/^get_/, '');
  if (fn === 'make') {
    const makes = all('SELECT id, name, logo, popular FROM makes ORDER BY name');
    return res.json({ is_success: true, popular: makes.filter(m => m.popular), alphabetical: makes });
  }
  if (fn === 'model') return res.json({ is_success: true, data: all('SELECT id, name FROM models WHERE make_id = :m ORDER BY name', { m: req.body.value || req.query.value || 0 }) });
  res.json({ is_success: true, data: lookup(fn) });
});

// ---------- Cars ----------
const CAR_SQL = `SELECT c.*, mk.name AS make, md.name AS model FROM cars c LEFT JOIN makes mk ON mk.id = c.make_id LEFT JOIN models md ON md.id = c.model_id`;
const num = v => (v === undefined || v === '' ? '' : Number(String(v).replace(/,/g, '')));

function findCars(f, page = 1, per = 12) {
  const where = ["c.status = 'available'"], p = {};
  const add = (cond, key, val) => { if (val !== undefined && val !== '') { where.push(cond); p[key] = val; } };
  const cat = f.type === 'import-cars' ? '7' : f.category_name;
  if (cat === 'locally') add('c.condition = :lc', 'lc', 'locally_used'); else add('c.category = :cat', 'cat', cat);
  if (cat !== 'its') where.push("c.category != 'its'"); // investment vehicles only show on the Importers Club page
  add('c.make_id = :make', 'make', f.make);
  add('c.model_id = :model', 'model', f.model);
  add('c.year >= :yf', 'yf', num(f.year_from));
  add('c.year <= :yt', 'yt', num(f.year_to));
  add('c.price >= :pmin', 'pmin', num(f.min_price));
  add('c.price <= :pmax', 'pmax', num(f.max_price));
  add('c.mileage >= :mf', 'mf', num(f.mileage_from));
  add('c.mileage <= :mt', 'mt', num(f.mileage_to));
  add('c.engine >= :ef', 'ef', num(f.engine_from));
  add('c.engine <= :et', 'et', num(f.engine_to));
  add('c.color_id = :color', 'color', f.color);
  add('c.fuel_id = :fuel', 'fuel', f.fuel_type);
  add('c.drive_id = :drive', 'drive', f.drive_type);
  add('c.body_id = :body', 'body', f.body_type);
  add('c.condition = :cond', 'cond', f.condition);
  if (f.stock_id) {
    where.push('(c.stock_id = :kw OR c.title LIKE :kwl OR mk.name LIKE :kwl OR md.name LIKE :kwl)');
    Object.assign(p, { kw: f.stock_id, kwl: `%${f.stock_id}%` });
  }
  const order = { 'price-asc': 'c.price', 'price-desc': 'c.price DESC' }[f.sort] || 'c.featured DESC, c.id DESC';
  const sql = `${CAR_SQL} WHERE ${where.join(' AND ')}`;
  const total = one(`SELECT COUNT(*) n FROM (${sql})`, p).n;
  const cars = all(`${sql} ORDER BY ${order} LIMIT ${per} OFFSET ${(page - 1) * per}`, p);
  return { cars, total, pages: Math.max(1, Math.ceil(total / per)) };
}

app.get('/', (req, res) => res.render('home', {
  featured: all(`${CAR_SQL} WHERE c.status = 'available' AND c.category != 'its' ORDER BY c.featured DESC, c.id DESC LIMIT 8`),
  posts: all('SELECT * FROM posts ORDER BY created_at DESC LIMIT 3'),
}));

app.get(['/car-listing', '/car-listing/:page', '/car-listing/:page/:make'], (req, res) => {
  const f = { ...req.query };
  const make = req.params.make && one('SELECT id, name FROM makes WHERE slug = :s', { s: req.params.make });
  if (make) f.make = make.id;
  const page = Math.max(1, parseInt(req.params.page) || 1);
  const qs = new URLSearchParams(req.query).toString();
  res.render('listing', { ...findCars(f, page), page, f, qs, title: make ? `${make.name} Cars for Sale` : 'Cars for Sale in Kenya', base: req.params.make ? `/${req.params.make}` : '' });
});

app.get('/car-detail/:id', (req, res) => {
  const car = one(`${CAR_SQL} WHERE c.id = :id AND c.status != 'pending'`, { id: req.params.id });
  if (!car) return res.status(404).render('message', { title: 'Car not found', text: 'This car may have been sold.' });
  const similar = all(`${CAR_SQL} WHERE c.status = 'available' AND c.id != :id AND (c.make_id = :mk OR c.body_id = :b) LIMIT 4`, { id: car.id, mk: car.make_id, b: car.body_id });
  res.render('car', { car, photos: JSON.parse(car.photos || '[]'), similar, title: `${car.year || ''} ${car.make || ''} ${car.model || car.title || ''}` });
});

// Sell a car: guests and logged-in sellers; listing waits for admin approval
app.get('/sell-car', (req, res) => res.render('sell', { title: 'Sell Your Car', makes: all('SELECT id, name FROM makes ORDER BY name') }));
app.post('/sell-car', upload.array('photos', 20), (req, res) => {
  const b = req.body;
  run(`INSERT INTO cars (title, make_id, model_id, year, price, mileage, engine, transmission, color_id, fuel_id, body_id, condition, category, status, description, photos, seller_name, seller_phone, user_id)
       VALUES (:title, :make, :model, :year, :price, :mileage, :engine, :tr, :color, :fuel, :body, :cond, '5', 'pending', :desc, :photos, :name, :phone, :uid)`, {
    title: b.title || '', make: b.make_id || null, model: b.model_id || null, year: num(b.year) || null, price: num(b.price) || null,
    mileage: num(b.mileage) || null, engine: num(b.engine) || null, tr: b.transmission || '', color: b.color || '', fuel: b.fuel_type || '',
    body: b.body_type || '', cond: b.condition || 'locally_used', desc: b.description || '', photos: JSON.stringify((req.files || []).map(f => '/uploads/' + f.filename)),
    name: b.name || req.session.user?.name || '', phone: b.phone || req.session.user?.phone || '', uid: req.session.user?.id || null,
  });
  notify('New car submitted for sale', b);
  msg(res, 'Thank you!', 'Your car has been submitted. Our team will review it and contact you shortly.');
});

// Old Importers Club vehicle links
app.get('/importers-club/detail/:id', (req, res) => {
  const car = one('SELECT id FROM cars WHERE stock_id = :s', { s: 'ITS-' + req.params.id });
  res.redirect(301, car ? `/car-detail/${car.id}` : '/importers-club');
});

// ---------- Forms that become leads ----------
const LEADS = {
  '/import-car': 'Import quote', '/car-carrier-booking': 'Car carrier booking', '/giveus-referral': 'Referral',
  '/finance-loan': 'Finance application', '/comment-complaints': 'Comment / complaint', '/car-review': 'Review',
  '/car-enquiry': 'Car enquiry', '/details-signup': 'Contact details', '/forgot-password': 'Password reset request',
  '/seller-forgot-password': 'Password reset request',
};
// Forms shown on content pages: [title, url, lead type, fields]; field = 'name' | 'name:Label:type'
const T = 'tel', E = 'email', D = 'date', F = 'file';
const FORMS = {
  sacco: [['Join Maridady SACCO', '/join-sacco', 'SACCO application', ['sacco_name:Full Name', `sacco_phone:Mobile:${T}`, `sacco_email:Email:${E}`, 'sacco_id_passport:ID / Passport No.', 'country_of_residence:Country of Residence',
    'account_type:Account Type:Car Savings,Fixed Deposit', 'saving_amount:Monthly Saving (KSh):number', 'start_saving_via:Save Via:M-Pesa,Bank,Standing Order', `mpesa_number:M-Pesa Number:${T}`,
    'kin_name:Next of Kin Name', `kin_phone:Next of Kin Mobile:${T}`, 'kin_relationship:Relationship', `copy_of_id_doc:Copy of ID:${F}`]]],
  'importers-club': [['Importers Club Enquiry', '/importers-club-inquiry', 'Importers Club enquiry', ['inquiry_info_name:Name', `inquiry_info_phone:Mobile:${T}`, `inquiry_info_email:Email:${E}`, 'inquiry_info_message:Message:textarea']],
    ['Book An Appointment', '/importers-book-appointment', 'Appointment', ['appointment_name:Name', `appointment_phone:Mobile:${T}`, `appointment_email:Email:${E}`, `appointment_date:Date:${D}`, 'appointment_start_time:Time:time', 'appointment_type:Meeting:Physical,Online', 'venue:Venue']]],
  'add-alert': [['Get Car Alerts', '/add-alert', 'Car alert', ['email:Email:email', `phone:Mobile:${T}`, 'make:Make', 'model:Model', 'body_type:Body Type', 'min_price:Min Price (KSh):number', 'max_price:Max Price (KSh):number', 'location:Location']]],
  'smart-cab': [['Smart Cab Enquiry', '/smart-cab-send-inquiry', 'Smart Cab enquiry', ['inquiery_name:Name', `inquiery_phone:Mobile:${T}`, `inquiery_email:Email:${E}`, 'payment_cycle:Payment Cycle:Monthly,Quarterly,Annually', 'inquiery_question:Question:textarea']]],
  'driving-school': [['Book Driving Training', '/book-training', 'Driving training booking', ['name:Name', `phone:Mobile:${T}`, `email:Email:${E}`, 'city:City', 'topic_name:Class:Class B (Light Vehicle),Class A (Motorcycle),Class C (PSV),Refresher', `date:Preferred Start Date:${D}`]]],
  'get-financing': [['Get A Bank Finance Quote', '/bank-finanace-quote', 'Bank finance quote', ['finance_name:Name', `finance_phone:Mobile:${T}`, `finance_email:Email:${E}`, 'finance_make:Make', 'finance_model:Model', 'vehicle_year:Year:number', 'engine_size:Engine Size']],
    ['Book A Finance Appointment', '/financing-appointment', 'Appointment', ['appointment_name:Name', `appointment_phone:Mobile:${T}`, `appointment_date:Date:${D}`, 'appointment_start_time:Time:time', 'appointment_type:Meeting:Physical,Online']]],
};
Object.values(FORMS).flat().forEach(([, url, type]) => (LEADS[url] = type));
Object.entries(LEADS).forEach(([url, type]) => app.post(url, upload.any(), (req, res) => {
  (req.files || []).forEach(f => (req.body[f.fieldname] = '/uploads/' + f.filename));
  run('INSERT INTO leads (type, data) VALUES (:type, :data)', { type, data: JSON.stringify(req.body) });
  notify(`New ${type}`, req.body);
  msg(res, 'Thank you!', type.startsWith('Password') ? 'We have received your request. Our team will contact you to reset your password.' : 'We have received your request and will get back to you shortly.');
}));

// ---------- Accounts ----------
app.get('/register', (req, res) => res.render('register', { title: 'Register' }));
app.post(['/signup', '/private-seller-signup'], upload.none(), (req, res) => {
  const b = req.body, email = (b.email || b.private_seller_email || '').trim().toLowerCase(), pass = b.password || b.private_seller_password;
  if (!email || !pass || pass.length < 6) return msg(res, 'Registration failed', 'Please enter an email and a password of at least 6 characters.');
  if (b.confirm_password !== undefined && b.confirm_password !== pass) return msg(res, 'Registration failed', 'Passwords do not match.');
  if (one('SELECT 1 FROM users WHERE email = :email', { email })) return msg(res, 'Registration failed', 'An account with this email already exists.');
  const role = { 2: 'seller', 3: 'dealer' }[b.role] || (req.path === '/private-seller-signup' ? 'seller' : 'buyer');
  const { lastInsertRowid: id } = run('INSERT INTO users (name, email, phone, password, role) VALUES (:n, :email, :p, :h, :role)', { n: b.name || b.ref_name || '', email, p: b.phone || b.ref_phone || '', h: bcrypt.hashSync(pass, 10), role });
  req.session.user = { id: Number(id), name: b.name || '', phone: b.phone || '', role };
  res.redirect('/account');
});
app.post('/login', upload.none(), (req, res) => {
  const u = one('SELECT * FROM users WHERE email = :e', { e: (req.body.login_email || '').trim().toLowerCase() });
  if (!u || !bcrypt.compareSync(req.body.login_password || '', u.password)) return msg(res, 'Login failed', 'Wrong email or password.');
  req.session.user = { id: u.id, name: u.name, phone: u.phone, role: u.role };
  res.redirect(u.role === 'admin' ? '/admin' : '/account');
});
app.get('/logout', (req, res) => { req.session = null; res.redirect('/'); });
app.get('/account', auth(), (req, res) => res.render('account', { title: 'My Account', cars: all(`${CAR_SQL} WHERE c.user_id = :id ORDER BY c.id DESC`, { id: req.session.user.id }) }));

// ---------- Blog & content pages ----------
app.get(['/blog', '/blog/:page'], (req, res) => {
  const page = Math.max(1, parseInt(req.params.page) || 1);
  const total = one('SELECT COUNT(*) n FROM posts').n;
  res.render('blog', { title: 'Blog', page, pages: Math.max(1, Math.ceil(total / 9)), posts: all(`SELECT * FROM posts ORDER BY created_at DESC LIMIT 9 OFFSET ${(page - 1) * 9}`) });
});
app.get('/blog-detail/:id', (req, res) => {
  const post = one('SELECT * FROM posts WHERE id = :id', { id: req.params.id });
  if (!post) return res.status(404).render('message', { title: 'Not found', text: 'This article does not exist.' });
  res.render('post', { post, title: post.title });
});

// ---------- Admin ----------
require('./admin')(app, { all, one, run, lookup, upload, auth });

// Content pages (about-us, sacco, smart-cab ...) – edited in admin
app.get('/:slug', (req, res, next) => {
  const p = one('SELECT * FROM pages WHERE slug = :s', { s: req.params.slug });
  p ? res.render('page', { p, title: p.title, forms: FORMS[p.slug] || FORMS[p.slug === 'import_to_lease' ? 'smart-cab' : ''] || [],
    cars: p.slug === 'importers-club' ? findCars({ category_name: 'its' }, 1, 50).cars : [] }) : next();
});
app.use((req, res) => res.status(404).render('message', { title: 'Page not found', text: "Sorry, the page you're looking for doesn't exist." }));

if (require.main === module) app.listen(process.env.PORT || 3000, () => console.log(`Maridady Motors on http://localhost:${process.env.PORT || 3000}`));
module.exports = app;
