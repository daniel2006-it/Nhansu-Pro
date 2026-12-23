// Đăng nhập, thông tin tài khoản, đổi mật khẩu
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../utils/db');
const config = require('../config');
const { HttpError } = require('../utils/validate');
const { signToken, requireAuth } = require('../middleware/auth');
const { loginLimiter, loginFailed, loginSucceeded } = require('../middleware/security');
const { logActivity } = require('../utils/activity');

const router = express.Router();

// Chỉ trả về thông tin an toàn, không bao giờ trả passwordHash
function publicUser(user) {
  const employee = db.read('employees').find((e) => e.id === user.employeeId);
  return {
    id: user.id, username: user.username, role: user.role, employeeId: user.employeeId,
    fullName: employee?.fullName || user.fullName,
    mustChangePassword: Boolean(user.mustChangePassword)
  };
}

// Đọc lại danh sách rồi mới ghi, để không đè lên thay đổi xảy ra trong lúc đang băm mật khẩu
function updateUser(id, changes) {
  const users = db.read('users');
  const user = users.find((u) => u.id === id);
  if (!user) throw new HttpError(401, 'Tài khoản không còn tồn tại');
  Object.assign(user, changes);
  db.write('users', users);
  return user;
}

router.post('/login', loginLimiter, async (req, res) => {
  const { username, password, remember } = req.body || {};
  if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
    throw new HttpError(400, 'Vui lòng nhập tài khoản và mật khẩu');
  }
  const name = username.trim().toLowerCase();
  const users = db.read('users');
  const byEmail = db.read('employees').find((e) => e.email.toLowerCase() === name);
  const user = users.find((u) => u.username.toLowerCase() === name) || (byEmail && users.find((u) => u.employeeId === byEmail.id));

  const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!valid || !user.active) {
    const locked = loginFailed(req);
    // Chỉ ghi khi tài khoản có thật, để không lưu nhầm thứ người dùng gõ vào ô tài khoản
    if (user) logActivity(user, 'login', locked ? 'Đăng nhập sai nhiều lần, bị tạm khoá 10 phút' : 'Đăng nhập thất bại');
    throw new HttpError(401, 'Tài khoản hoặc mật khẩu không đúng');
  }
  loginSucceeded(req);
  // Đang dùng mật khẩu mặc định thì đánh dấu để bắt buộc đổi
  const account = updateUser(user.id, { mustChangePassword: password === config.DEFAULT_PASSWORD });
  logActivity(account, 'login', 'Đăng nhập');
  res.json({ token: signToken(account, Boolean(remember)), user: publicUser(account) });
});

router.get('/me', requireAuth, (req, res) => res.json(publicUser(req.user)));

router.post('/change-password', requireAuth, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string') throw new HttpError(400, 'Thiếu mật khẩu');
  if (newPassword.length < 8 || Buffer.byteLength(newPassword) > 72) throw new HttpError(400, 'Mật khẩu mới cần từ 8 đến 72 ký tự');
  if (!(await bcrypt.compare(currentPassword, req.user.passwordHash))) throw new HttpError(400, 'Mật khẩu hiện tại không đúng');
  if (newPassword === currentPassword) throw new HttpError(400, 'Mật khẩu mới phải khác mật khẩu hiện tại');

  const passwordHash = await bcrypt.hash(newPassword, config.BCRYPT_ROUNDS);
  const user = updateUser(req.user.id, {
    passwordHash,
    mustChangePassword: false,
    sessionKey: crypto.randomBytes(12).toString('hex') // đăng xuất các phiên cũ
  });
  logActivity(user, 'login', 'Đổi mật khẩu');
  res.json({ token: signToken(user, false), message: 'Đã đổi mật khẩu' });
});

module.exports = router;
