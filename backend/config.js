// Cấu hình chung của ứng dụng
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');

// Khoá ký JWT: tự sinh ngẫu nhiên ở lần chạy đầu, lưu trong backend/data/jwt-secret.txt
function loadSecret() {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const file = path.join(DATA_DIR, 'jwt-secret.txt');
  if (!fs.existsSync(file)) fs.writeFileSync(file, crypto.randomBytes(48).toString('hex'));
  return fs.readFileSync(file, 'utf8').trim();
}

module.exports = {
  PORT: Number(process.env.PORT) || 3000,
  HOST: process.env.HOST || '127.0.0.1', // chỉ cho máy này truy cập
  DATA_DIR,
  JWT_SECRET: loadSecret(),
  TOKEN_TTL: '8h',
  TOKEN_TTL_REMEMBER: '7d',
  BCRYPT_ROUNDS: 10,
  DEFAULT_PASSWORD: '123456' // mật khẩu cấp cho nhân viên mới
};
