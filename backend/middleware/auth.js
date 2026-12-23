// Xác thực bằng JSON Web Token và phân quyền
const jwt = require('jsonwebtoken');
const db = require('../utils/db');
const config = require('../config');
const { HttpError } = require('../utils/validate');

function signToken(user, remember) {
  return jwt.sign({ uid: user.id, sk: user.sessionKey }, config.JWT_SECRET, {
    algorithm: 'HS256',
    expiresIn: remember ? config.TOKEN_TTL_REMEMBER : config.TOKEN_TTL
  });
}

function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  if (!token) return next(new HttpError(401, 'Bạn chưa đăng nhập'));

  let payload;
  try {
    payload = jwt.verify(token, config.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return next(new HttpError(401, 'Phiên đăng nhập đã hết hạn, vui lòng đăng nhập lại'));
  }

  // Đọc lại tài khoản: khoá tài khoản hay đổi mật khẩu có hiệu lực ngay
  const user = db.read('users').find((u) => u.id === payload.uid);
  if (!user || !user.active || user.sessionKey !== payload.sk) {
    return next(new HttpError(401, 'Phiên đăng nhập không còn hợp lệ'));
  }
  req.user = user;
  next();
}

// Còn dùng mật khẩu mặc định thì chưa được dùng chức năng nào, chỉ được đổi mật khẩu
function requirePasswordChanged(req, res, next) {
  if (req.user.mustChangePassword) {
    return next(new HttpError(403, 'Bạn cần đổi mật khẩu trước khi sử dụng', 'MUST_CHANGE_PASSWORD'));
  }
  next();
}

function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') return next(new HttpError(403, 'Bạn không có quyền thực hiện thao tác này'));
  next();
}

module.exports = { signToken, requireAuth, requireAdmin, requirePasswordChanged };
