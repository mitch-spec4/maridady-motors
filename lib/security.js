// Auth tokens (JWT, HS256), security headers, same-origin POST check and rate limiting.
const crypto = require('crypto');

const SECRET = process.env.SESSION_SECRET;
if (!SECRET && (process.env.VERCEL || process.env.NODE_ENV === 'production')) {
  throw new Error('SESSION_SECRET must be set in production'); // never run with a guessable key
}
const KEY = SECRET || crypto.randomBytes(32).toString('hex'); // dev only: new key each restart
const COOKIE = 'mm_auth';
const b64 = s => Buffer.from(s).toString('base64url');

function sign(payload, days = 7) {
  const body = b64(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + days * 86400 }));
  const head = b64('{"alg":"HS256","typ":"JWT"}');
  const sig = crypto.createHmac('sha256', KEY).update(`${head}.${body}`).digest('base64url');
  return `${head}.${body}.${sig}`;
}
function verify(token) {
  const [head, body, sig] = String(token || '').split('.');
  if (!sig) return null;
  const good = crypto.createHmac('sha256', KEY).update(`${head}.${body}`).digest();
  const given = Buffer.from(sig, 'base64url');
  if (given.length !== good.length || !crypto.timingSafeEqual(given, good)) return null;
  const data = JSON.parse(Buffer.from(body, 'base64url').toString());
  return data.exp > Date.now() / 1000 ? data : null;
}
// Changes when the password changes, so old tokens stop working after a reset
const passVersion = hash => crypto.createHash('sha256').update(hash).digest('hex').slice(0, 12);

const cookieOpts = req => ({ httpOnly: true, sameSite: 'lax', secure: req.secure, path: '/', maxAge: 7 * 864e5 });
function readUser(req) {
  const m = (req.headers.cookie || '').match(new RegExp(`(?:^|; )${COOKIE}=([^;]+)`));
  return m ? verify(m[1]) : null;
}
const logIn = (req, res, u) => res.cookie(COOKIE, sign({ id: u.id, name: u.name, phone: u.phone, role: u.role, pv: passVersion(u.password) }), cookieOpts(req));
const logOut = (req, res) => res.clearCookie(COOKIE, { path: '/' });

function headers(req, res, next) {
  res.set({
    'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self'; frame-ancestors 'none'; form-action 'self'; base-uri 'self'; object-src 'none'",
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains',
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  });
  next();
}

// Block form posts coming from other websites (CSRF)
function sameOrigin(req, res, next) {
  if (req.method !== 'POST') return next();
  const from = req.headers.origin || req.headers.referer;
  if (from) {
    try { if (new URL(from).host === req.headers.host) return next(); } catch {}
    return res.status(403).send('Forbidden');
  }
  next();
}

// Simple per-IP limiter (per server instance)
function limit(max, minutes) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now(), key = req.ip, h = hits.get(key) || { n: 0, reset: now + minutes * 6e4 };
    if (now > h.reset) Object.assign(h, { n: 0, reset: now + minutes * 6e4 });
    hits.set(key, h);
    if (++h.n > max) return res.status(429).render('message', { title: 'Too many attempts', text: 'Please wait a few minutes and try again.' });
    next();
  };
}

module.exports = { sign, verify, passVersion, readUser, logIn, logOut, headers, sameOrigin, limit };
