const API = '/website/HomeController/';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const root = document.documentElement;
root.classList.add('js');

// Light / dark toggle, remembered per visitor
$('.theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  try { localStorage.setItem('theme', root.dataset.theme); } catch {}
});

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
  if (e.target.closest('.nav a, .nav [data-open]')) header.classList.remove('menu-open');
});

// Dialogs
$$('[data-open]').forEach(b => b.addEventListener('click', () => $('#' + b.dataset.open).showModal()));
$$('dialog').forEach(d => {
  $('.close', d).addEventListener('click', () => d.close());
  d.addEventListener('click', e => { if (e.target === d) d.close(); });
});

// Scroll progress bar + reveal on scroll
const bar = $('.progress');
addEventListener('scroll', () => {
  bar.style.transform = `scaleX(${scrollY / (root.scrollHeight - innerHeight || 1)})`;
}, { passive: true });
const io = new IntersectionObserver(entries => entries.forEach(e => {
  if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
}), { rootMargin: '0px 0px -60px' });
$$('.reveal').forEach(el => io.observe(el));

// ---- Live select options ----
const opt = (value, text) => new Option(text, value);
const pairs = list => list.map((v, i) => [i ? list[i - 1] : '0', v]);
const cache = {};
const load = src => (cache[src] ||= fetch(API + src).then(r => r.json()));

function options(sel, res) {
  const src = sel.dataset.src, range = sel.dataset.range;
  if (src === 'get_make') return [...res.popular.map(m => opt(m.id, m.name)), opt('', '──────'), ...res.alphabetical.map(m => opt(m.id, m.name))];
  if (src === 'get_years') return range
    ? res.data.slice(1).map(({ year }) => opt(`${year}-${+year + 2}`, `${year} – ${+year + 2}`))
    : res.data.map(({ year }) => opt(year, year));
  if (src === 'get_price_range') return pairs(res.data).map(([a, b]) => opt(`${a}-${b}`, `KSh ${a} – ${b}`));
  if (src === 'get_mileage') return res.data.map(m => opt(`${m.mileage_from}-${m.mileage_to}`, `${m.mileage_from} – ${m.mileage_to} km`));
  if (src === 'get_engine') return pairs(res.data.map(e => e.engine_from)).map(([a, b]) => opt(`${a}-${b}`, `${a} – ${b} cc`));
  if (src === 'get_condition_type') return res.data.map(c => opt(c.name, c.label.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())));
  return res.data.map(x => opt(sel.dataset.value === 'name' ? x.name : x.id, x.name));
}

$$('select[data-src]').forEach(async sel => {
  try {
    const res = await load(sel.dataset.src);
    if (res.is_success) sel.append(...options(sel, res));
    if (sel.dataset.selected) { sel.value = sel.dataset.selected; sel.dispatchEvent(new Event('change', { bubbles: true })); }
  } catch { /* backend unreachable (e.g. local preview) – select stays empty */ }
});

// Make -> Model for every form
$$('select[data-models]').forEach(make => make.addEventListener('change', async () => {
  const model = make.form[make.dataset.models];
  model.replaceChildren(opt('', 'Model'));
  model.disabled = !make.value;
  if (!make.value) return;
  try {
    const res = await (await fetch(API + 'get_model', { method: 'POST', body: new URLSearchParams({ value: make.value }) })).json();
    model.append(...(res.data || []).map(m => opt(m.id, m.name)));
    if (model.dataset.selected) model.value = model.dataset.selected;
  } catch { /* leave model empty */ }
}));

// ---- Search form ----
const form = $('#search');
if (form) {
const adv = $('.advanced', form);
$('#toggle-adv').addEventListener('click', e => {
  adv.hidden = !adv.hidden;
  form.advance.value = adv.hidden ? 0 : 1;
  e.target.textContent = adv.hidden ? '+ Advanced search' : '− Basic search';
});
form.addEventListener('change', e => {
  // "Locally Used" tab also filters condition, as on the original site
  if (e.target.name === 'category_name' && form.condition.querySelector('[value="locally_used"]')) {
    form.condition.value = e.target.value === 'locally' ? 'locally_used' : '';
  }
});
}
// Range selects (any search form) fill the hidden from/to fields the backend expects
document.addEventListener('change', e => {
  const fields = { year: ['year_from', 'year_to'], price: ['min_price', 'max_price'], mileage: ['mileage_from', 'mileage_to'], engine: ['engine_from', 'engine_to'] }[e.target.dataset?.range];
  if (!fields) return;
  const [min = '', max = ''] = e.target.value.split('-');
  e.target.form[fields[0]].value = min; e.target.form[fields[1]].value = max;
});

// ---- Import form towns ----
$('#towns').append(...'Baragoi,Bungoma,Busia,Butere,Dadaab,Diani Beach,Eldoret,Emali,Embu,Garissa,Gede,Hola,Homa Bay,Isiolo,Kitui,Kibwezi,Kajiado,Kakamega,Kakuma,Kapenguria,Kericho,Keroka,Kiambu,Kilifi,Kisii,Kisumu,Kitale,Lamu,Langata,Litein,Lodwar,Lokichoggio,Londiani,Loyangalani,Machakos,Makindu,Malindi,Mandera,Maralal,Marsabit,Meru,Mombasa,Moyale,Mumias,Muranga,Mutomo,Nairobi,Naivasha,Nakuru,Namanga,Nanyuki,Naro Moru,Narok,Nyahururu,Nyeri,Ruiru,Shimoni,Takaungu,Thika,Vihiga,Voi,Wajir,Watamu,Webuye,Wote,Wundanyi'.split(',').map(t => opt(t, t)));

// ---- Loan calculator ----
const loan = $('#loan');
if (loan) {
const ksh = n => 'KSh ' + Math.round(n).toLocaleString('en-KE');
function calc() {
  const p = Math.max(0, loan.price.value - loan.deposit.value), r = loan.rate.value / 1200, n = +loan.months.value;
  const monthly = p && (r ? p * r / (1 - (1 + r) ** -n) : p / n);
  $('#monthly').textContent = ksh(monthly);
  $('#loan-summary').textContent = `Borrowing ${ksh(p)} over ${n} months at ${loan.rate.value}% p.a.`;
  return p;
}
loan.addEventListener('input', calc);
calc();
// Carry the calculator figures into the finance application
$$('[data-open="finance"]').forEach(b => b.addEventListener('click', () => {
  const f = $('#finance form');
  f.loan_amount.value ||= calc();
  f.deposit_amount.value ||= loan.deposit.value;
  if (f.sacco_month.querySelector(`[value="${loan.months.value}"]`)) f.sacco_month.value ||= loan.months.value;
}));
}

$('#year').textContent = new Date().getFullYear();
const qp = new URLSearchParams(location.search);
if (qp.get('login')) { $('#login form').redirect_to.value = qp.get('next') || ''; $('#login').showModal(); }
