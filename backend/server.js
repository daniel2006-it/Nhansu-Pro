// Điểm khởi động máy chủ
const path = require('path');
const express = require('express');
const config = require('./config');
const seed = require('./utils/seed');
const { securityHeaders } = require('./middleware/security');
const { requireAuth, requirePasswordChanged } = require('./middleware/auth');

const app = express();
app.disable('x-powered-by');
app.use(securityHeaders);
app.use(express.json({ limit: '100kb' }));

// API công khai (đăng nhập)
app.use('/api/auth', require('./routes/auth'));

// Mọi API phía dưới đều phải có JWT hợp lệ và đã đổi mật khẩu mặc định
app.use('/api', requireAuth, requirePasswordChanged);
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/employees', require('./routes/employees'));
app.use('/api/departments', require('./routes/departments'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/leaves', require('./routes/leaves'));
app.use('/api/payroll', require('./routes/payroll'));
app.use('/api/recruitment', require('./routes/recruitment'));
app.use('/api/reviews', require('./routes/reviews'));
app.use('/api/settings', require('./routes/settings'));
app.use('/api/activity', require('./routes/activity'));
app.use('/api', (req, res) => res.status(404).json({ message: 'Không tìm thấy API' }));

// Giao diện trong thư mục frontend/ (HTML, CSS, JavaScript)
app.use(express.static(path.join(__dirname, '..', 'frontend')));
app.use((req, res) => res.status(404).send('Không tìm thấy trang'));

// Xử lý lỗi tập trung
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  let message = err.message;
  if (err.type === 'entity.parse.failed') message = 'Dữ liệu gửi lên không hợp lệ';
  if (status >= 500) message = 'Lỗi máy chủ, xem cửa sổ Terminal để biết chi tiết';
  res.status(status).json({ message, code: status < 500 ? err.code : undefined });
});

seed()
  .then((created) => {
    if (created) console.log('Đã tạo dữ liệu mẫu trong thư mục backend/data/');
    const server = app.listen(config.PORT, config.HOST);
    server.on('listening', () => {
      console.log(`Website đang chạy tại http://localhost:${config.PORT}`);
      console.log('Nhấn Ctrl + C để dừng.');
    });
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') console.error(`Cổng ${config.PORT} đang được dùng. Hãy tắt chương trình đang chạy hoặc đổi biến PORT.`);
      else console.error(error);
      process.exit(1);
    });
  })
  .catch((error) => {
    console.error('Không khởi động được:', error.message);
    process.exit(1);
  });
