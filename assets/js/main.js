// Filter data comes live from the existing Maridady backend.
const API = 'https://www.maridadymotors.com/website/HomeController/';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];

// Header: mobile menu + tap-to-open dropdowns
const header = $('.header');
$('.burger').addEventListener('click', e => {
  e.currentTarget.setAttribute('aria-expanded', header.classList.toggle('menu-open'));
});
$$('.drop > button').forEach(b => b.addEventListener('click', () => {
  const d = b.parentElement, wasOpen = d.classList.contains('open');
  $$('.drop.open').forEach(x => x.classList.remove('open'));
  d.classList.toggle('open', !wasOpen);
}));
document.addEventListener('click', e => {
  if (!e.target.closest('.drop')) $$('.drop.open').forEach(x => x.classList.remove('open'));
});

// Login / complaints dialogs
$$('[data-open]').forEach(b => b.addEventListener('click', () => $('#' + b.dataset.open).showModal()));
$$('dialog').forEach(d => {
  $('.close', d).addEventListener('click', () => d.close());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
});

// Search form
const form = $('#search');
const adv = $('.advanced', form);
$('#toggle-adv').addEventListener('click', e => {
  adv.hidden = !adv.hidden;
  form.advance.value = adv.hidden ? 0 : 1;
  e.target.textContent = adv.hidden ? '+ Advanced search' : '− Basic search';
});

// "Locally Used" tab also filters condition, as on the original site
form.addEventListener('change', e => {
  if (e.target.name === 'category_name' && form.condition.querySelector('[value="locally_used"]')) {
    form.condition.value = e.target.value === 'locally' ? 'locally_used' : '';
  }
});

const opt = (value, text) => new Option(text, value);
const pairs = list => list.map((v, i) => [i ? list[i - 1] : '0', v]);

// How each endpoint's rows become <option>s
const builders = {
  get_make: r => [...r.popular.map(m => opt(m.id, m.name)), opt('', '──────'), ...r.alphabetical.map(m => opt(m.id, m.name))],
  get_years: r => r.data.slice(1).map(({ year }) => opt(`${year}-${+year + 2}`, `${year} – ${+year + 2}`)),
  get_price_range: r => pairs(r.data).map(([a, b]) => opt(`${a}-${b}`, `KSh ${a} – ${b}`)),
  get_mileage: r => r.data.map(m => opt(`${m.mileage_from}-${m.mileage_to}`, `${m.mileage_from} – ${m.mileage_to} km`)),
  get_engine: r => pairs(r.data.map(e => e.engine_from)).map(([a, b]) => opt(`${a}-${b}`, `${a} – ${b} cc`)),
  get_condition_type: r => r.data.map(c => opt(c.name, c.label.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()))),
};
const byName = r => r.data.map(x => opt(x.id, x.name));

$$('select[data-src]', form).forEach(async sel => {
  try {
    const res = await (await fetch(API + sel.dataset.src)).json();
    if (res.is_success) sel.append(...(builders[sel.dataset.src] || byName)(res));
  } catch { /* backend unreachable (e.g. local preview) – selects stay empty */ }
});

// Range selects fill the hidden from/to fields the backend expects
const rangeFields = { year: ['year_from', 'year_to'], price: ['min_price', 'max_price'], mileage: ['mileage_from', 'mileage_to'], engine: ['engine_from', 'engine_to'] };
$$('select[data-range]', form).forEach(sel => sel.addEventListener('change', () => {
  const [min = '', max = ''] = sel.value.split('-');
  const [a, b] = rangeFields[sel.dataset.range];
  form[a].value = min; form[b].value = max;
}));

// Make -> Model
form.make.addEventListener('change', async () => {
  const model = form.model;
  model.replaceChildren(opt('', 'Model'));
  model.disabled = !form.make.value;
  if (!form.make.value) return;
  try {
    const res = await (await fetch(API + 'get_model', { method: 'POST', body: new URLSearchParams({ value: form.make.value }) })).json();
    model.append(...(res.data || []).map(m => opt(m.id, m.name)));
  } catch { /* leave model empty */ }
});

$('#year').textContent = new Date().getFullYear();
