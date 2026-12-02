// Generic back office: each resource lists its table and edits it with a form built from `fields`.
// Field spec: [column, type] – types: text (default), number, textarea, checkbox, file, files, make, model,
// lookup:<kind>, select:<a=Label,b,...>
const RES = {
  cars: {
    title: 'Cars', table: 'cars', cols: ['id', 'stock_id', 'title', 'price', 'status', 'featured'],
    fields: [['stock_id'], ['title'], ['make_id', 'make'], ['model_id', 'model'], ['year', 'number'], ['price', 'number'], ['mileage', 'number'],
      ['engine', 'number'], ['transmission', 'select:Automatic,Manual'], ['color_id', 'lookup:colors'], ['fuel_id', 'lookup:fuel_type'], ['drive_id', 'lookup:drive_type'],
      ['body_id', 'lookup:body_type'], ['condition', 'lookup:condition_type'], ['category', 'select:5=Cars In Kenya,7=Cars To Import,6=Cars On Ship,its=Import To Sell (investment)'],
      ['status', 'select:available,pending,reserved,sold,rejected'], ['featured', 'checkbox'], ['description', 'textarea'], ['seller_name'], ['seller_phone'], ['photos', 'files']],
  },
  makes: { title: 'Makes', table: 'makes', cols: ['id', 'name', 'slug', 'popular'], fields: [['name'], ['slug'], ['logo', 'file'], ['popular', 'checkbox']] },
  models: { title: 'Models', table: 'models', cols: ['id', 'make_id', 'name'], fields: [['make_id', 'make'], ['name']] },
  posts: { title: 'Blog', table: 'posts', cols: ['id', 'title', 'created_at'], fields: [['title'], ['image', 'file'], ['body', 'textarea'], ['created_at']] },
  pages: { title: 'Pages', table: 'pages', key: 'slug', cols: ['slug', 'title'], fields: [['slug'], ['title'], ['body', 'textarea']] },
  lookups: { title: 'Filter lists', table: 'lookups', key: 'kind', cols: ['kind'], fields: [['kind'], ['json', 'textarea']] },
  users: { title: 'Users', table: 'users', cols: ['id', 'name', 'email', 'phone', 'role'], fields: [['name'], ['email'], ['phone'], ['role', 'select:buyer,seller,dealer,admin']] },
  leads: { title: 'Leads', table: 'leads', cols: ['id', 'type', 'status', 'created_at'], fields: [['type'], ['status', 'select:new,contacted,closed'], ['data', 'textarea']] },
};

module.exports = (app, { all, one, run, db, auth, h }) => {
  const { upload, saveAll } = require('./lib/storage');
  const admin = auth('admin');
  const ok = name => /^[a-z_]+$/.test(name);
  const key = R => R.key || 'id';
  app.use('/admin', admin, (req, res, next) => { res.locals.RES = RES; res.locals.lookup = db.lookup; next(); });

  app.get('/admin', h(async (req, res) => {
    const counts = {};
    for (const r of Object.keys(RES)) counts[r] = (await one(`SELECT COUNT(*) n FROM ${RES[r].table}`)).n;
    res.render('admin/dashboard', {
      title: 'Admin', counts,
      pending: await all("SELECT c.id, c.title, c.price, c.seller_name, c.seller_phone, mk.name make FROM cars c LEFT JOIN makes mk ON mk.id = c.make_id WHERE c.status = 'pending' ORDER BY c.id DESC"),
      leads: await all("SELECT * FROM leads WHERE status = 'new' ORDER BY id DESC LIMIT 20"),
    });
  }));

  // One-click approve / reject for cars sellers submitted
  app.post('/admin/cars/:id/:action(approve|reject)', h(async (req, res) => {
    await run('UPDATE cars SET status = :s WHERE id = :id', { s: req.params.action === 'approve' ? 'available' : 'rejected', id: Number(req.params.id) });
    res.redirect('/admin');
  }));

  app.get('/admin/:r', h(async (req, res, next) => {
    const R = RES[req.params.r]; if (!R) return next();
    const f = req.query.status ? 'status' : req.query.type ? 'type' : null;
    const rows = await all(`SELECT * FROM ${R.table} ${f ? `WHERE ${f} = :s` : ''} ORDER BY rowid DESC LIMIT 500`, f ? { s: req.query[f] } : {});
    res.render('admin/list', { title: R.title, r: req.params.r, R, rows, key: key(R) });
  }));

  app.get('/admin/:r/:id', h(async (req, res, next) => {
    const R = RES[req.params.r]; if (!R) return next();
    const row = req.params.id === 'new' ? {} : await one(`SELECT * FROM ${R.table} WHERE ${key(R)} = :id`, { id: req.params.id });
    if (!row) return next();
    res.render('admin/form', {
      title: R.title, r: req.params.r, R, row, isNew: req.params.id === 'new',
      makes: await all('SELECT id, name FROM makes ORDER BY name'),
      models: row.make_id ? await all('SELECT id, name FROM models WHERE make_id = :m ORDER BY name', { m: row.make_id }) : [],
    });
  }));

  app.post('/admin/:r/:id', upload.any(), h(async (req, res, next) => {
    const R = RES[req.params.r]; if (!R) return next();
    const data = {};
    for (const [col, type = 'text'] of R.fields) {
      if (!ok(col)) continue;
      const files = await saveAll((req.files || []).filter(f => f.fieldname === col));
      if (type === 'checkbox') data[col] = req.body[col] ? 1 : 0;
      else if (type === 'file') { if (files[0]) data[col] = files[0]; }
      else if (type === 'files') data[col] = JSON.stringify([...[].concat(req.body[col] || []), ...files]);
      else if (col in req.body) data[col] = req.body[col] === '' ? null : req.body[col];
    }
    if (req.params.r === 'users') delete data.password;
    if (req.params.id === 'new') {
      const cols = Object.keys(data);
      await run(`INSERT INTO ${R.table} (${cols.join(',')}) VALUES (${cols.map(c => ':' + c).join(',')})`, data);
    } else {
      await run(`UPDATE ${R.table} SET ${Object.keys(data).map(c => `${c} = :${c}`).join(', ')} WHERE ${key(R)} = :__id`, { ...data, __id: req.params.id });
    }
    if (req.params.r === 'lookups') db.refreshLookups();
    res.redirect(`/admin/${req.params.r}`);
  }));

  app.post('/admin/:r/:id/delete', h(async (req, res, next) => {
    const R = RES[req.params.r]; if (!R) return next();
    await run(`DELETE FROM ${R.table} WHERE ${key(R)} = :id`, { id: req.params.id });
    res.redirect(`/admin/${req.params.r}`);
  }));
};
