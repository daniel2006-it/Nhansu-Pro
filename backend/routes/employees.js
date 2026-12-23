// Quản lý hồ sơ nhân viên (thêm, xem, sửa, xoá)
const crypto = require('crypto');
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../utils/db');
const config = require('../config');
const { listEmployees } = require('../utils/hr');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, text, number, oneOf, date, findById } = require('../utils/validate');
const { logActivity } = require('../utils/activity');

const router = express.Router();
const newSessionKey = () => crypto.randomBytes(12).toString('hex');

// Tên các trường, dùng để ghi nhật ký "đã sửa gì"
const FIELD_LABELS = {
  fullName: 'họ tên', email: 'email', phone: 'số điện thoại', gender: 'giới tính', birthDate: 'ngày sinh', address: 'địa chỉ',
  departmentId: 'phòng ban', position: 'chức danh', joinDate: 'ngày vào làm', status: 'trạng thái', baseSalary: 'lương cơ bản', allowance: 'phụ cấp'
};

function readForm(body, employees, currentId) {
  const departmentId = Number(body.departmentId);
  if (!db.read('departments').some((d) => d.id === departmentId)) throw new HttpError(400, 'Phòng ban không hợp lệ');

  const email = text(body.email, 'email', { max: 120 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Email không đúng định dạng');
  if (employees.some((e) => e.id !== currentId && e.email.toLowerCase() === email)) throw new HttpError(409, 'Email này đã được dùng');

  return {
    fullName: text(body.fullName, 'họ tên', { max: 100 }),
    email,
    phone: text(body.phone, 'số điện thoại', { required: false, max: 20 }),
    gender: oneOf(body.gender, ['Nam', 'Nữ', 'Khác'], 'Giới tính'),
    birthDate: body.birthDate ? date(body.birthDate, 'Ngày sinh') : '',
    address: text(body.address, 'địa chỉ', { required: false }),
    departmentId,
    position: text(body.position, 'chức danh', { max: 100 }),
    joinDate: date(body.joinDate, 'Ngày vào làm'),
    status: oneOf(body.status, ['working', 'probation', 'resigned'], 'Trạng thái'),
    baseSalary: number(body.baseSalary, 'Lương cơ bản'),
    allowance: number(body.allowance, 'Phụ cấp')
  };
}

// Hồ sơ của chính người đang đăng nhập
router.get('/me', (req, res) => {
  const me = listEmployees().find((e) => e.id === req.user.employeeId);
  if (!me) throw new HttpError(404, 'Tài khoản này không gắn với hồ sơ nhân viên');
  res.json(me);
});

router.get('/', requireAdmin, (req, res) => res.json(listEmployees()));

router.post('/', requireAdmin, async (req, res) => {
  const body = req.body || {};
  readForm(body, db.read('employees')); // báo lỗi sớm trước khi băm mật khẩu
  const passwordHash = await bcrypt.hash(config.DEFAULT_PASSWORD, config.BCRYPT_ROUNDS);

  const employees = db.read('employees');
  const data = readForm(body, employees);
  const users = db.read('users');
  const usedNumbers = [...employees.map((e) => e.code), ...users.map((u) => u.username), ...db.read('payrolls').flatMap((p) => p.items.map((i) => i.code))]
    .map((code) => Number(/^NV(\d+)$/.exec(code)?.[1] || 0));
  const code = `NV${String(Math.max(0, ...usedNumbers) + 1).padStart(3, '0')}`;
  // id không dùng lại id cũ để lịch sử lương không lẫn người
  const oldIds = db.read('payrolls').flatMap((p) => p.items.map((i) => i.employeeId));
  const id = Math.max(db.nextId(employees), ...oldIds.map((x) => x + 1));

  const employee = { id, code, ...data };
  employees.push(employee);
  db.write('employees', employees);
  users.push({
    id: db.nextId(users), username: code, passwordHash, role: 'employee', employeeId: id,
    fullName: data.fullName, active: data.status !== 'resigned', sessionKey: newSessionKey(),
    mustChangePassword: true
  });
  db.write('users', users);
  logActivity(req.user, 'employee', `Thêm nhân viên ${code} - ${data.fullName}`);
  res.status(201).json({ ...employee, username: code, defaultPassword: config.DEFAULT_PASSWORD });
});

router.put('/:id', requireAdmin, (req, res) => {
  const employees = db.read('employees');
  const employee = findById(employees, req.params.id, 'nhân viên');
  const data = readForm(req.body || {}, employees, employee.id);
  const changed = Object.keys(FIELD_LABELS).filter((key) => String(employee[key] ?? '') !== String(data[key])).map((key) => FIELD_LABELS[key]);
  Object.assign(employee, data);
  db.write('employees', employees);
  if (changed.length) logActivity(req.user, 'employee', `Sửa hồ sơ ${employee.code} - ${employee.fullName}: ${changed.join(', ')}`);

  const users = db.read('users');
  const user = users.find((u) => u.employeeId === employee.id);
  if (user) {
    user.fullName = employee.fullName;
    user.active = employee.status !== 'resigned'; // nghỉ việc thì khoá đăng nhập
    db.write('users', users);
  }
  res.json(employee);
});

router.delete('/:id', requireAdmin, (req, res) => {
  const employees = db.read('employees');
  const employee = findById(employees, req.params.id, 'nhân viên');
  db.write('employees', employees.filter((e) => e.id !== employee.id));
  // Xoá dữ liệu liên quan; bảng lương cũ được giữ lại làm chứng từ
  for (const table of ['users', 'attendance', 'leaves', 'reviews']) {
    db.write(table, db.read(table).filter((row) => row.employeeId !== employee.id));
  }
  logActivity(req.user, 'employee', `Xoá nhân viên ${employee.code} - ${employee.fullName}`);
  res.json({ message: 'Đã xoá nhân viên' });
});

router.post('/:id/reset-password', requireAdmin, async (req, res) => {
  const passwordHash = await bcrypt.hash(config.DEFAULT_PASSWORD, config.BCRYPT_ROUNDS);
  const users = db.read('users');
  const user = users.find((u) => u.employeeId === Number(req.params.id));
  if (!user) throw new HttpError(404, 'Không tìm thấy tài khoản');
  user.passwordHash = passwordHash;
  user.sessionKey = newSessionKey();
  user.mustChangePassword = true;
  db.write('users', users);
  logActivity(req.user, 'employee', `Đặt lại mật khẩu tài khoản ${user.username} - ${user.fullName}`);
  res.json({ message: `Mật khẩu của ${user.username} đã đặt lại thành ${config.DEFAULT_PASSWORD}` });
});

module.exports = router;
