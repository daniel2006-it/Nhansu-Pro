// Đơn nghỉ phép và duyệt đơn
const express = require('express');
const db = require('../utils/db');
const { LEAVE_TYPES, leaveBalance, listEmployees } = require('../utils/hr');
const { workingDays } = require('../utils/dates');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, text, oneOf, date, findById } = require('../utils/validate');
const { logActivity, employeeLabel, vnRange } = require('../utils/activity');

const router = express.Router();
const LEAVE_LABELS = { annual: 'Phép năm', sick: 'Nghỉ ốm', personal: 'Việc riêng', unpaid: 'Không lương', remote: 'Làm từ xa' };

router.get('/', (req, res) => {
  const employees = listEmployees();
  let leaves = db.read('leaves');
  if (req.user.role !== 'admin') leaves = leaves.filter((l) => l.employeeId === req.user.employeeId);
  res.json(
    leaves
      .map((l) => {
        const e = employees.find((x) => x.id === l.employeeId);
        return { ...l, fullName: e?.fullName || '(đã xoá)', code: e?.code || '', departmentName: e?.departmentName || '' };
      })
      .sort((a, b) => (a.status === 'pending' ? 0 : 1) - (b.status === 'pending' ? 0 : 1) || b.from.localeCompare(a.from))
  );
});

router.get('/balance', (req, res) => res.json(leaveBalance(req.user.employeeId)));

router.post('/', (req, res) => {
  const body = req.body || {};
  // Nhân viên chỉ tạo đơn cho mình; quản trị được tạo hộ
  const employeeId = req.user.role === 'admin' ? Number(body.employeeId) : req.user.employeeId;
  if (!db.read('employees').some((e) => e.id === employeeId)) throw new HttpError(400, 'Nhân viên không hợp lệ');

  const type = oneOf(body.type, LEAVE_TYPES, 'Loại nghỉ');
  const from = date(body.from, 'Ngày bắt đầu');
  const to = date(body.to, 'Ngày kết thúc');
  if (to < from) throw new HttpError(400, 'Ngày kết thúc phải sau ngày bắt đầu');
  if (from.slice(0, 4) !== to.slice(0, 4)) throw new HttpError(400, 'Đơn nghỉ không được kéo sang năm sau, hãy tách thành 2 đơn');
  const days = workingDays(from, to).length;
  if (!days) throw new HttpError(400, 'Khoảng thời gian này chỉ gồm thứ 7, chủ nhật');

  const leaves = db.read('leaves');
  if (leaves.some((l) => l.employeeId === employeeId && l.status !== 'rejected' && l.from <= to && from <= l.to)) {
    throw new HttpError(409, 'Đã có đơn khác trùng thời gian này');
  }
  if (type === 'annual') {
    const balance = leaveBalance(employeeId, from.slice(0, 4));
    const available = balance.remaining - balance.pending;
    if (days > available) throw new HttpError(400, `Không đủ ngày phép năm (còn có thể xin ${Math.max(0, available)} ngày)`);
  }

  const leave = {
    id: db.nextId(leaves), employeeId, type, from, to, days,
    reason: text(body.reason, 'lý do', { max: 300 }),
    status: 'pending', createdAt: new Date().toISOString(), decidedBy: null, decidedAt: null
  };
  leaves.push(leave);
  db.write('leaves', leaves);
  const what = `${LEAVE_LABELS[type]}, ${vnRange(from, to)}`;
  logActivity(req.user, 'leave', req.user.role === 'admin' ? `Tạo đơn nghỉ cho ${employeeLabel(employeeId)} (${what})` : `Gửi đơn nghỉ (${what})`);
  res.status(201).json(leave);
});

router.put('/:id/decision', requireAdmin, (req, res) => {
  const status = oneOf(req.body?.status, ['approved', 'rejected'], 'Quyết định');
  const leaves = db.read('leaves');
  const leave = findById(leaves, req.params.id, 'đơn');
  if (leave.status !== 'pending') throw new HttpError(409, 'Đơn này đã được xử lý');
  Object.assign(leave, { status, decidedBy: req.user.username, decidedAt: new Date().toISOString() });
  db.write('leaves', leaves);
  logActivity(req.user, 'leave', `${status === 'approved' ? 'Duyệt' : 'Từ chối'} đơn nghỉ của ${employeeLabel(leave.employeeId)} (${vnRange(leave.from, leave.to)})`);
  res.json(leave);
});

router.delete('/:id', (req, res) => {
  const leaves = db.read('leaves');
  const leave = findById(leaves, req.params.id, 'đơn');
  if (req.user.role !== 'admin') {
    if (leave.employeeId !== req.user.employeeId) throw new HttpError(403, 'Bạn không có quyền xoá đơn này');
    if (leave.status !== 'pending') throw new HttpError(409, 'Chỉ huỷ được đơn đang chờ duyệt');
  }
  db.write('leaves', leaves.filter((l) => l.id !== leave.id));
  logActivity(req.user, 'leave', req.user.role === 'admin'
    ? `Xoá đơn nghỉ của ${employeeLabel(leave.employeeId)} (${vnRange(leave.from, leave.to)})`
    : `Huỷ đơn nghỉ (${vnRange(leave.from, leave.to)})`);
  res.json({ message: 'Đã huỷ đơn' });
});

module.exports = router;
