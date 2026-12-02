const express = require('express');
const path = require('path');
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const db = require('./lib/db');
const { upload, save, saveAll } = require('./lib/storage');
const sec = require('./lib/security');
const { all, one, run } = db;

// All secrets come from environment variables set on the host – never from the code.
const ADMIN_SETUP = db.ready.then(async () => {
  const { ADMIN_EMAIL: e, ADMIN_PASSWORD: p } = process.env;
  if (e && p && !(await one('SELECT 1 FROM users WHERE email = :e', { e: e.toLowerCase() }))) {
    await run("INSERT INTO users (name, email, password, role) VALUES ('Admin', :e, :p, 'admin')", { e: e.toLowerCase(), p: bcrypt.hashSync(p, 12) });
  }
});

// ---------- Email (SMTP_URL, e.g. smtps://user:pass@mail.host) ----------
const mailer = process.env.SMTP_URL && nodemailer.createTransport(process.env.SMTP_URL);
const send = (to, subject, text) => mailer?.sendMail({ from: process.env.MAIL_FROM || process.env.NOTIFY_EMAIL, to, subject, text }).catch(console.error);
const notify = (subject, data) => send(process.env.NOTIFY_EMAIL, subject, Object.entries(data).map(([k, v]) => `${k}: ${v}`).join('\n'));

// ---------- App ----------
const app = express();
app.disable('x-powered-by');
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));
app.set('trust proxy', 1);
app.use(sec.headers);
app.use(express.static(path.join(__dirname, 'public'), { maxAge: '7d' }));
app.use(express.urlencoded({ extended: true, limit: '200kb' }));
app.use(sec.sameOrigin);
const h = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next); // async errors -> error page
app.use(h(async (req, res, next) => {
  await ADMIN_SETUP;
  await db.loadLookups();
  req.user = sec.readUser(req);
  Object.assign(res.locals, {
    user: req.user, label: db.label, path: req.path,
    money: n => 'KSh ' + Number(n || 0).toLocaleString('en-KE'),
    photo: c => JSON.parse(c.photos || '[]')[0] || '/assets/img/MaridadyLogo.png',
  });
  next();
}));
const msg = (res, title, text, status = 200) => res.status(status).render('message', { title, text });
const num = v => (v === undefined || v === '' ? '' : Number(String(v).replace(/,/g, '')));

// Pages that need a login re-check the user in the database (deleted users / changed passwords are locked out)
const auth = role => h(async (req, res, next) => {
  const u = req.user && (await one('SELECT * FROM users WHERE id = :id', { id: req.user.id }));
  if (!u || sec.passVersion(u.password) !== req.user.pv || (role && u.role !== role)) {
    sec.logOut(req, res);
    return res.redirect('/?login=1&next=' + encodeURIComponent(req.originalUrl));
  }
  req.dbUser = u;
  next();
});

// ---------- Filter data (same endpoints the old site used) ----------
app.all('/website/HomeController/:fn', h(async (req, res) => {
  const fn = req.params.fn.replace(/^get_/, '');
  if (fn === 'make') {
    const makes = await all('SELECT id, name, logo, popular FROM makes ORDER BY name');
    return res.json({ is_success: true, popular: makes.filter(m => m.popular), alphabetical: makes });
  }
  if (fn === 'model') return res.json({ is_success: true, data: await all('SELECT id, name FROM models WHERE make_id = :m ORDER BY name', { m: Number(req.body.value || req.query.value) || 0 }) });
  res.json({ is_success: true, data: db.lookup(fn) });
}));

// ---------- Cars ----------
const CAR_SQL = `SELECT c.*, mk.name AS make, md.name AS model FROM cars c LEFT JOIN makes mk ON mk.id = c.make_id LEFT JOIN models md ON md.id = c.model_id`;

async function findCars(f, page = 1, per = 12) {
  const where = ["c.status = 'available'"], p = {};
  const add = (cond, key, val) => { if (val !== undefined && val !== '' && !Number.isNaN(val)) { where.push(cond); p[key] = val; } };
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
    Object.assign(p, { kw: String(f.stock_id), kwl: `%${f.stock_id}%` });
  }
  const order = { 'price-asc': 'c.price', 'price-desc': 'c.price DESC' }[f.sort] || 'c.featured DESC, c.id DESC';
  const sql = `${CAR_SQL} WHERE ${where.join(' AND ')}`;
  const total = (await one(`SELECT COUNT(*) n FROM (${sql})`, p)).n;
  const cars = await all(`${sql} ORDER BY ${order} LIMIT ${per} OFFSET ${(page - 1) * per}`, p);
  return { cars, total, pages: Math.max(1, Math.ceil(total / per)) };
}

app.get('/', h(async (req, res) => {
  const live = "status = 'available' AND category != 'its'";
  const count = async col => Object.fromEntries((await all(`SELECT ${col} k, COUNT(*) n FROM cars WHERE ${live} GROUP BY ${col}`)).map(r => [String(r.k), r.n]));
  const [byMake, byBody] = [await count('make_id'), await count('body_id')];
  const rank = (a, b) => b.n - a.n || (b.popular || 0) - (a.popular || 0) || a.name.localeCompare(b.name); // most stock first
  res.render('home', {
    featured: await all(`${CAR_SQL} WHERE c.${live.replace(' AND ', ' AND c.')} ORDER BY c.featured DESC, c.id DESC LIMIT 8`),
    posts: await all('SELECT * FROM posts ORDER BY created_at DESC LIMIT 3'),
    makes: (await all('SELECT id, name, slug, logo, popular FROM makes')).map(m => ({ ...m, n: byMake[m.id] || 0 })).sort(rank).slice(0, 12),
    bodies: db.lookup('body_type').map(b => ({ ...b, n: byBody[b.id] || 0 })).sort(rank).slice(0, 8),
  });
}));

app.get(['/car-listing', '/car-listing/:page', '/car-listing/:page/:make'], h(async (req, res) => {
  const f = { ...req.query };
  const make = req.params.make ? await one('SELECT id, name FROM makes WHERE slug = :s', { s: req.params.make })
    : f.make && (await one('SELECT id, name FROM makes WHERE id = :id', { id: Number(f.make) || 0 }));
  if (make) f.make = make.id;
  const body = f.body_type && db.label('body_type', f.body_type);
  const page = Math.max(1, parseInt(req.params.page) || 1);
  const qs = new URLSearchParams(req.query).toString();
  res.render('listing', { ...(await findCars(f, page)), page, f, qs, title: make ? `${make.name} Cars for Sale` : body ? `${body} for Sale` : 'Cars for Sale in Kenya', base: req.params.make ? `/${req.params.make}` : '' });
}));

app.get('/car-detail/:id', h(async (req, res) => {
  const car = await one(`${CAR_SQL} WHERE c.id = :id AND c.status != 'pending'`, { id: Number(req.params.id) || 0 });
  if (!car) return msg(res, 'Car not found', 'This car may have been sold.', 404);
  const similar = await all(`${CAR_SQL} WHERE c.status = 'available' AND c.category != 'its' AND c.id != :id AND (c.make_id = :mk OR c.body_id = :b) LIMIT 4`, { id: car.id, mk: car.make_id, b: car.body_id });
  res.render('car', { car, photos: JSON.parse(car.photos || '[]'), similar, title: `${car.year || ''} ${car.model ? `${car.make} ${car.model}` : car.title || car.make || ''}` });
}));

app.get('/importers-club/detail/:id', h(async (req, res) => {
  const car = await one('SELECT id FROM cars WHERE stock_id = :s', { s: 'ITS-' + req.params.id });
  res.redirect(301, car ? `/car-detail/${car.id}` : '/importers-club');
}));

// ---------- Sell a car: sellers list at their own price; admin approves before it goes live ----------
const carFields = (b, u) => ({
  title: b.title || '', make: Number(b.make_id) || null, model: Number(b.model_id) || null, year: num(b.year) || null, price: num(b.price) || null,
  mileage: num(b.mileage) || null, engine: num(b.engine) || null, tr: b.transmission || '', color: b.color || '', fuel: b.fuel_type || '',
  body: b.body_type || '', cond: b.condition || 'locally_used', desc: (b.description || '').slice(0, 5000), name: b.name || u.name || '', phone: b.phone || u.phone || '',
});
const sellForm = async (res, car = {}) => res.render('sell', { title: car.id ? 'Edit Your Car' : 'Sell Your Car', car, makes: await all('SELECT id, name FROM makes ORDER BY name') });
app.get('/sell-car', auth(), h(async (req, res) => sellForm(res)));
app.post('/sell-car', sec.limit(20, 60), auth(), upload.array('photos', 20), h(async (req, res) => {
  if (!(num(req.body.price) > 0)) return msg(res, 'Price needed', 'Please enter the price you want for your car.', 400);
  const photos = JSON.stringify(await saveAll(req.files));
  await run(`INSERT INTO cars (title, make_id, model_id, year, price, mileage, engine, transmission, color_id, fuel_id, body_id, condition, category, status, description, photos, seller_name, seller_phone, user_id)
       VALUES (:title, :make, :model, :year, :price, :mileage, :engine, :tr, :color, :fuel, :body, :cond, '5', 'pending', :desc, :photos, :name, :phone, :uid)`,
  { ...carFields(req.body, req.dbUser), photos, uid: req.dbUser.id });
  notify('New car submitted for sale', req.body);
  msg(res, 'Thank you!', 'Your car has been submitted. Our team will review it and it will appear on the site once approved. Track it under My Account.');
}));

// Sellers manage their own listings
const ownCar = async req => one('SELECT * FROM cars WHERE id = :id AND user_id = :u', { id: Number(req.params.id) || 0, u: req.dbUser.id });
app.get('/account/cars/:id', auth(), h(async (req, res, next) => { const car = await ownCar(req); car ? sellForm(res, car) : next(); }));
app.post('/account/cars/:id', auth(), upload.array('photos', 20), h(async (req, res, next) => {
  const car = await ownCar(req); if (!car) return next();
  const keep = [].concat(req.body.keep || []).filter(p => JSON.parse(car.photos || '[]').includes(p));
  await run(`UPDATE cars SET title = :title, make_id = :make, model_id = :model, year = :year, price = :price, mileage = :mileage, engine = :engine, transmission = :tr,
       color_id = :color, fuel_id = :fuel, body_id = :body, description = :desc, seller_name = :name, seller_phone = :phone, photos = :photos, status = 'pending' WHERE id = :id`,
  { ...carFields(req.body, req.dbUser), photos: JSON.stringify([...keep, ...(await saveAll(req.files))]), id: car.id });
  res.redirect('/account');
}));
app.post('/account/cars/:id/:action(sold|delete)', auth(), h(async (req, res, next) => {
  const car = await ownCar(req); if (!car) return next();
  await run(req.params.action === 'sold' ? "UPDATE cars SET status = 'sold' WHERE id = :id" : 'DELETE FROM cars WHERE id = :id', { id: car.id });
  res.redirect('/account');
}));

// ---------- Forms that become leads ----------
const LEADS = {
  '/import-car': 'Import quote', '/car-carrier-booking': 'Car carrier booking', '/giveus-referral': 'Referral',
  '/finance-loan': 'Finance application', '/comment-complaints': 'Comment / complaint', '/car-review': 'Review',
  '/car-enquiry': 'Car enquiry', '/details-signup': 'Contact details',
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
const formLimit = sec.limit(30, 15);
Object.entries(LEADS).forEach(([url, type]) => app.post(url, formLimit, upload.any(), h(async (req, res) => {
  const data = Object.fromEntries(Object.entries(req.body).map(([k, v]) => [k, String(v).slice(0, 3000)]));
  for (const f of req.files || []) data[f.fieldname] = await save(f);
  await run('INSERT INTO leads (type, data) VALUES (:type, :data)', { type, data: JSON.stringify(data) });
  notify(`New ${type}`, data);
  msg(res, 'Thank you!', 'We have received your request and will get back to you shortly.');
})));

// ---------- Accounts ----------
const authLimit = sec.limit(10, 15);
const safeNext = n => (typeof n === 'string' && /^\/(?!\/)/.test(n) ? n : null);
app.get('/register', (req, res) => res.render('register', { title: 'Register' }));
app.post(['/signup', '/private-seller-signup'], authLimit, upload.none(), h(async (req, res) => {
  const b = req.body, email = String(b.email || b.private_seller_email || '').trim().toLowerCase(), pass = String(b.password || b.private_seller_password || '');
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return msg(res, 'Registration failed', 'Please enter a valid email address.', 400);
  if (pass.length < 8) return msg(res, 'Registration failed', 'Your password must be at least 8 characters.', 400);
  if (b.confirm_password !== undefined && b.confirm_password !== pass) return msg(res, 'Registration failed', 'Passwords do not match.', 400);
  if (await one('SELECT 1 FROM users WHERE email = :email', { email })) return msg(res, 'Registration failed', 'An account with this email already exists. Please log in.', 400);
  const role = { 2: 'seller', 3: 'dealer' }[b.role] || (req.path === '/private-seller-signup' ? 'seller' : 'buyer'); // never 'admin'
  const u = { name: String(b.name || '').slice(0, 100), phone: String(b.phone || '').slice(0, 30), role, password: bcrypt.hashSync(pass, 12) };
  u.id = (await run('INSERT INTO users (name, email, phone, password, role) VALUES (:name, :email, :phone, :password, :role)', { ...u, email })).lastInsertRowid;
  sec.logIn(req, res, u);
  res.redirect(safeNext(b.redirect_to) || '/account');
}));
app.post('/login', authLimit, upload.none(), h(async (req, res) => {
  const u = await one('SELECT * FROM users WHERE email = :e', { e: String(req.body.login_email || '').trim().toLowerCase() });
  if (!u || !bcrypt.compareSync(String(req.body.login_password || ''), u.password)) return msg(res, 'Login failed', 'Wrong email or password.', 401);
  sec.logIn(req, res, u);
  res.redirect(safeNext(req.body.redirect_to) || (u.role === 'admin' ? '/admin' : '/account'));
}));
app.get('/logout', (req, res) => { sec.logOut(req, res); res.redirect('/'); });
app.get('/account', auth(), h(async (req, res) => res.render('account', { title: 'My Account', cars: await all(`${CAR_SQL} WHERE c.user_id = :id ORDER BY c.id DESC`, { id: req.dbUser.id }) })));
app.post('/account/password', authLimit, auth(), h(async (req, res) => {
  const { current = '', password = '' } = req.body;
  if (!bcrypt.compareSync(current, req.dbUser.password)) return msg(res, 'Not changed', 'Your current password is wrong.', 400);
  if (password.length < 8) return msg(res, 'Not changed', 'The new password must be at least 8 characters.', 400);
  const hash = bcrypt.hashSync(password, 12);
  await run('UPDATE users SET password = :h WHERE id = :id', { h: hash, id: req.dbUser.id });
  sec.logIn(req, res, { ...req.dbUser, password: hash }); // other devices are signed out
  msg(res, 'Password changed', 'Your password has been updated.');
}));

// Password reset by email link (needs SMTP_URL); single-use token, valid 1 hour, stored hashed
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
app.post(['/forgot-password', '/seller-forgot-password'], authLimit, upload.none(), h(async (req, res) => {
  const email = String(req.body.forgot_email || req.body.seller_forgot_email || req.body.email || '').trim().toLowerCase();
  const u = await one('SELECT id, email FROM users WHERE email = :email', { email });
  if (u && mailer) {
    const token = crypto.randomBytes(32).toString('hex');
    await run('INSERT INTO reset_tokens (token_hash, user_id, expires) VALUES (:t, :u, :e)', { t: sha(token), u: u.id, e: Date.now() + 36e5 });
    send(u.email, 'Reset your Maridady Motors password', `Reset your password (valid for 1 hour):\n${req.protocol}://${req.get('host')}/reset-password/${token}\n\nIf you did not ask for this, ignore this email.`);
  } else if (u) {
    await run('INSERT INTO leads (type, data) VALUES (:t, :d)', { t: 'Password reset request', d: JSON.stringify({ email }) });
  }
  msg(res, 'Check your email', 'If an account exists for that email, you will receive a link to reset your password.'); // same answer either way
}));
const resetToken = async t => one('SELECT * FROM reset_tokens WHERE token_hash = :t AND expires > :now', { t: sha(String(t)), now: Date.now() });
app.get('/reset-password/:token', h(async (req, res) => (await resetToken(req.params.token)) ? res.render('reset', { title: 'Choose A New Password', token: req.params.token }) : msg(res, 'Link expired', 'This reset link is invalid or has expired.', 400)));
app.post('/reset-password/:token', authLimit, h(async (req, res) => {
  const t = await resetToken(req.params.token);
  if (!t) return msg(res, 'Link expired', 'This reset link is invalid or has expired.', 400);
  if (String(req.body.password || '').length < 8) return msg(res, 'Not changed', 'The new password must be at least 8 characters.', 400);
  await run('UPDATE users SET password = :h WHERE id = :id', { h: bcrypt.hashSync(req.body.password, 12), id: t.user_id });
  await run('DELETE FROM reset_tokens WHERE user_id = :id', { id: t.user_id });
  msg(res, 'Password changed', 'Your password has been reset. You can now log in.');
}));

// ---------- Blog & content pages ----------
app.get(['/blog', '/blog/:page'], h(async (req, res) => {
  const page = Math.max(1, parseInt(req.params.page) || 1);
  const total = (await one('SELECT COUNT(*) n FROM posts')).n;
  res.render('blog', { title: 'Blog', page, pages: Math.max(1, Math.ceil(total / 9)), posts: await all(`SELECT * FROM posts ORDER BY created_at DESC LIMIT 9 OFFSET ${(page - 1) * 9}`) });
}));
app.get('/blog-detail/:id', h(async (req, res) => {
  const post = await one('SELECT * FROM posts WHERE id = :id', { id: Number(req.params.id) || 0 });
  post ? res.render('post', { post, title: post.title }) : msg(res, 'Not found', 'This article does not exist.', 404);
}));

// ---------- Admin ----------
require('./admin')(app, { all, one, run, db, auth, h });

app.get('/:slug', h(async (req, res, next) => {
  const p = await one('SELECT * FROM pages WHERE slug = :s', { s: req.params.slug });
  if (!p) return next();
  res.render('page', { p, title: p.title, forms: FORMS[p.slug] || (p.slug === 'import_to_lease' ? FORMS['smart-cab'] : []),
    cars: p.slug === 'importers-club' ? (await findCars({ category_name: 'its' }, 1, 50)).cars : [] });
}));
app.use((req, res) => msg(res, 'Page not found', "Sorry, the page you're looking for doesn't exist.", 404));
app.use((err, req, res, next) => { console.error(err); msg(res, 'Something went wrong', 'Please try again in a moment.', 500); }); // no stack traces to visitors

if (require.main === module) app.listen(process.env.PORT || 3000, () => console.log(`Maridady Motors on http://localhost:${process.env.PORT || 3000}`));
module.exports = app;
