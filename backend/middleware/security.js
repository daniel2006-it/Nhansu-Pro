// Tiêu đề bảo mật và chống dò mật khẩu
const { HttpError } = require('../utils/validate');

function securityHeaders(req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'no-referrer');
  res.setHeader('Content-Security-Policy', "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'self'");
  if (req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
  next();
}

// Sai mật khẩu 5 lần thì tạm khoá 10 phút (theo địa chỉ IP + tên tài khoản)
const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILS = 5;
const failures = new Map();
const keyOf = (req) => `${req.ip}|${String(req.body?.username || '').trim().toLowerCase()}`;

function loginLimiter(req, res, next) {
  const record = failures.get(keyOf(req));
  if (record && Date.now() - record.first > WINDOW_MS) failures.delete(keyOf(req));
  else if (record && record.count >= MAX_FAILS) {
    return next(new HttpError(429, 'Bạn nhập sai quá nhiều lần. Vui lòng thử lại sau 10 phút.'));
  }
  next();
}

function loginFailed(req) {
  const record = failures.get(keyOf(req)) || { count: 0, first: Date.now() };
  record.count++;
  failures.set(keyOf(req), record);
  return record.count >= MAX_FAILS; // true: vừa bị tạm khoá
}

const loginSucceeded = (req) => failures.delete(keyOf(req));

module.exports = { securityHeaders, loginLimiter, loginFailed, loginSucceeded };
