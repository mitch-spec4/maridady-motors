// Generic back office: each resource lists its table and edits it with a form built from `fields`.
// Field spec: [column, type] – types: text (default), number, textarea, checkbox, file, files, make, model,
// lookup:<kind>, select:<a=Label,b,...>
const RES = {
  cars: {
    title: 'Cars', table: 'cars', cols: ['id', 'stock_id', 'title', 'price', 'status', 'featured'],
    fields: [['stock_id'], ['title'], ['make_id', 'make'], ['model_id', 'model'], ['year', 'number'], ['price', 'number'], ['mileage', 'number'],
      ['engine', 'number'], ['transmission', 'select:Automatic,Manual'], ['color_id', 'lookup:colors'], ['fuel_id', 'lookup:fuel_type'], ['drive_id', 'lookup:drive_type'],
      ['body_id', 'lookup:body_type'], ['condition', 'lookup:condition_type'], ['category', 'select:5=Cars In Kenya,7=Cars To Import,6=Cars On Ship,its=Import To Sell (investment)'],
      ['status', 'select:available,pending,reserved,sold'], ['featured', 'checkbox'], ['description', 'textarea'], ['seller_name'], ['seller_phone'], ['photos', 'files']],
  },
  makes: { title: 'Makes', table: 'makes', cols: ['id', 'name', 'slug', 'popular'], fields: [['name'], ['slug'], ['logo', 'file'], ['popular', 'checkbox']] },
  models: { title: 'Models', table: 'models', cols: ['id', 'make_id', 'name'], fields: [['make_id', 'make'], ['name']] },
  posts: { title: 'Blog', table: 'posts', cols: ['id', 'title', 'created_at'], fields: [['title'], ['image', 'file'], ['body', 'textarea'], ['created_at']] },
  pages: { title: 'Pages', table: 'pages', key: 'slug', cols: ['slug', 'title'], fields: [['slug'], ['title'], ['body', 'textarea']] },
  lookups: { title: 'Filter lists', table: 'lookups', key: 'kind', cols: ['kind'], fields: [['kind'], ['json', 'textarea']] },
  users: { title: 'Users', table: 'users', cols: ['id', 'name', 'email', 'phone', 'role'], fields: [['name'], ['email'], ['phone'], ['role', 'select:buyer,seller,dealer,admin']] },
  leads: { title: 'Leads', table: 'leads', cols: ['id', 'type', 'status', 'created_at'], fields: [['type'], ['status', 'select:new,contacted,closed'], ['data', 'textarea']] },
};

module.exports = (app, { all, one, run, lookup, upload, auth }) => {
  const admin = auth('admin');
  const ok = name => /^[a-z_]+$/.test(name);
  app.use('/admin', admin, (req, res, next) => { res.locals.RES = RES; res.locals.lookup = lookup; next(); });

  app.get('/admin', (req, res) => res.render('admin/dashboard', {
    title: 'Admin',
    counts: Object.fromEntries(Object.keys(RES).map(r => [r, one(`SELECT COUNT(*) n FROM ${RES[r].table}`).n])),
    pending: one("SELECT COUNT(*) n FROM cars WHERE status = 'pending'").n,
    leads: all("SELECT * FROM leads WHERE status = 'new' ORDER BY id DESC LIMIT 20"),
  }));

  app.get('/admin/:r', (req, res, next) => {
    const R = RES[req.params.r]; if (!R) return next();
    const where = req.query.status ? 'WHERE status = :s' : req.query.type ? 'WHERE type = :s' : '';
    const rows = all(`SELECT * FROM ${R.table} ${where} ORDER BY rowid DESC LIMIT 500`, where ? { s: req.query.status || req.query.type } : {});
    res.render('admin/list', { title: R.title, r: req.params.r, R, rows, key: R.key || 'id' });
  });

  app.get('/admin/:r/:id', (req, res, next) => {
    const R = RES[req.params.r]; if (!R) return next();
    const row = req.params.id === 'new' ? {} : one(`SELECT * FROM ${R.table} WHERE ${R.key || 'id'} = :id`, { id: req.params.id });
    if (!row) return next();
    res.render('admin/form', {
      title: R.title, r: req.params.r, R, row, isNew: req.params.id === 'new',
      makes: all('SELECT id, name FROM makes ORDER BY name'),
      models: row.make_id ? all('SELECT id, name FROM models WHERE make_id = :m ORDER BY name', { m: row.make_id }) : [],
    });
  });

  app.post('/admin/:r/:id', upload.any(), (req, res, next) => {
    const R = RES[req.params.r]; if (!R) return next();
    const key = R.key || 'id', data = {};
    for (const [col, type = 'text'] of R.fields) {
      if (!ok(col)) continue;
      const files = (req.files || []).filter(f => f.fieldname === col).map(f => '/uploads/' + f.filename);
      if (type === 'checkbox') data[col] = req.body[col] ? 1 : 0;
      else if (type === 'file') { if (files[0]) data[col] = files[0]; }
      else if (type === 'files') {
        const keep = [].concat(req.body[col] || []);
        data[col] = JSON.stringify([...keep, ...files]);
      } else if (col in req.body) data[col] = req.body[col] === '' ? null : req.body[col];
    }
    if (req.params.id === 'new') {
      const cols = Object.keys(data);
      run(`INSERT INTO ${R.table} (${cols.join(',')}) VALUES (${cols.map(c => ':' + c).join(',')})`, data);
    } else {
      run(`UPDATE ${R.table} SET ${Object.keys(data).map(c => `${c} = :${c}`).join(', ')} WHERE ${key} = :__id`, { ...data, __id: req.params.id });
    }
    res.redirect(`/admin/${req.params.r}`);
  });

  app.post('/admin/:r/:id/delete', (req, res, next) => {
    const R = RES[req.params.r]; if (!R) return next();
    run(`DELETE FROM ${R.table} WHERE ${R.key || 'id'} = :id`, { id: req.params.id });
    res.redirect(`/admin/${req.params.r}`);
  });
};
