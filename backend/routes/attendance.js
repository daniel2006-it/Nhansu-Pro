// Chấm công
const express = require('express');
const db = require('../utils/db');
const { getSettings, isOnLeave, dayStatus, listEmployees } = require('../utils/hr');
const { toDate, toTime, toMonth, isValidDate, isValidMonth, isValidTime, monthRange, workingDays } = require('../utils/dates');
const { requireAdmin } = require('../middleware/auth');
const { HttpError } = require('../utils/validate');
const { logActivity, employeeLabel, vnDate } = require('../utils/activity');

const router = express.Router();

function requireEmployee(req) {
  if (!req.user.employeeId) throw new HttpError(400, 'Tài khoản quản trị không chấm công');
  return req.user.employeeId;
}

// Bảng công của toàn công ty trong một ngày
router.get('/', requireAdmin, (req, res) => {
  const day = isValidDate(req.query.date) ? req.query.date : toDate();
  const settings = getSettings();
  const attendance = db.read('attendance').filter((a) => a.date === day);
  const leaves = db.read('leaves');
  const rows = listEmployees()
    .filter((e) => e.status !== 'resigned' && e.joinDate <= day)
    .map((e) => {
      const record = attendance.find((a) => a.employeeId === e.id);
      return {
        employeeId: e.id, code: e.code, fullName: e.fullName, departmentName: e.departmentName,
        checkIn: record?.checkIn || '', checkOut: record?.checkOut || '',
        status: dayStatus(record, isOnLeave(leaves, e.id, day), day, settings)
      };
    });
  res.json({ date: day, lateAfter: settings.lateAfter, rows });
});

// Bảng công cá nhân theo tháng
router.get('/me', (req, res) => {
  const employeeId = requireEmployee(req);
  const month = isValidMonth(req.query.month) ? req.query.month : toMonth();
  const settings = getSettings();
  const employee = db.read('employees').find((e) => e.id === employeeId);
  const attendance = db.read('attendance').filter((a) => a.employeeId === employeeId);
  const leaves = db.read('leaves');
  const today = toDate();
  const { first, last } = monthRange(month);
  const days = new Set(workingDays(first, last));
  attendance.filter((a) => a.date.startsWith(month)).forEach((a) => days.add(a.date));

  const rows = [...days]
    .filter((day) => day <= today && day >= employee.joinDate)
    .sort()
    .reverse()
    .map((day) => {
      const record = attendance.find((a) => a.date === day);
      return { date: day, checkIn: record?.checkIn || '', checkOut: record?.checkOut || '', status: dayStatus(record, isOnLeave(leaves, employeeId, day), day, settings) };
    });
  res.json({ month, rows, today: attendance.find((a) => a.date === today) || null, lateAfter: settings.lateAfter });
});

router.post('/check-in', (req, res) => {
  const employeeId = requireEmployee(req);
  const attendance = db.read('attendance');
  const today = toDate();
  if (attendance.some((a) => a.employeeId === employeeId && a.date === today)) throw new HttpError(409, 'Hôm nay bạn đã chấm công vào');
  const record = { id: db.nextId(attendance), employeeId, date: today, checkIn: toTime(), checkOut: null };
  attendance.push(record);
  db.write('attendance', attendance);
  logActivity(req.user, 'attendance', `Chấm công vào lúc ${record.checkIn}`);
  res.status(201).json(record);
});

router.post('/check-out', (req, res) => {
  const employeeId = requireEmployee(req);
  const attendance = db.read('attendance');
  const record = attendance.find((a) => a.employeeId === employeeId && a.date === toDate());
  if (!record) throw new HttpError(409, 'Bạn chưa chấm công vào');
  if (record.checkOut) throw new HttpError(409, 'Hôm nay bạn đã chấm công ra');
  record.checkOut = toTime();
  db.write('attendance', attendance);
  logActivity(req.user, 'attendance', `Chấm công ra lúc ${record.checkOut}`);
  res.json(record);
});

// Quản trị sửa công; để trống giờ vào nghĩa là xoá bản ghi
router.put('/', requireAdmin, (req, res) => {
  const { employeeId, date, checkIn = '', checkOut = '' } = req.body || {};
  const id = Number(employeeId);
  if (!db.read('employees').some((e) => e.id === id)) throw new HttpError(404, 'Không tìm thấy nhân viên');
  if (!isValidDate(date) || date > toDate()) throw new HttpError(400, 'Ngày không hợp lệ');
  if (checkIn && !isValidTime(checkIn)) throw new HttpError(400, 'Giờ vào không hợp lệ');
  if (checkIn && checkOut && (!isValidTime(checkOut) || checkOut <= checkIn)) throw new HttpError(400, 'Giờ ra phải sau giờ vào');

  let attendance = db.read('attendance');
  const record = attendance.find((a) => a.employeeId === id && a.date === date);
  if (!checkIn && checkOut && !record) throw new HttpError(400, 'Vui lòng nhập giờ vào');
  if (!checkIn) attendance = attendance.filter((a) => a !== record);
  else if (record) Object.assign(record, { checkIn, checkOut: checkOut || null });
  else attendance.push({ id: db.nextId(attendance), employeeId: id, date, checkIn, checkOut: checkOut || null });
  db.write('attendance', attendance);
  if (checkIn) logActivity(req.user, 'attendance', `Sửa công ngày ${vnDate(date)} của ${employeeLabel(id)}: vào ${checkIn}, ra ${checkOut || '—'}`);
  else if (record) logActivity(req.user, 'attendance', `Xoá công ngày ${vnDate(date)} của ${employeeLabel(id)}`);
  res.json({ message: 'Đã cập nhật chấm công' });
});

module.exports = router;
