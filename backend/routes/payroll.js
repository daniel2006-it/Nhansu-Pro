// Bảng lương
const express = require('express');
const db = require('../utils/db');
const { calculatePay, buildPayrollItems } = require('../utils/hr');
const { isValidMonth, toMonth } = require('../utils/dates');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, number } = require('../utils/validate');
const { logActivity, vnDate } = require('../utils/activity');

const router = express.Router();

function readMonth(value) {
  if (!isValidMonth(value)) throw new HttpError(400, 'Tháng không hợp lệ');
  if (value > toMonth()) throw new HttpError(400, 'Chưa thể tính lương cho tháng tương lai');
  return value;
}

function findDraft(payrolls, month) {
  const payroll = payrolls.find((p) => p.month === month);
  if (!payroll) throw new HttpError(404, 'Tháng này chưa tính lương');
  if (payroll.status === 'paid') throw new HttpError(409, 'Bảng lương đã chi trả, không thể sửa');
  return payroll;
}

// Phiếu lương của tôi: chỉ thấy những tháng đã chi trả, chỉ thấy của mình
router.get('/me', (req, res) => {
  const slips = db.read('payrolls')
    .filter((p) => p.status === 'paid')
    .flatMap((p) => p.items.filter((i) => i.employeeId === req.user.employeeId).map((i) => ({ ...i, month: p.month, paidAt: p.paidAt })))
    .sort((a, b) => b.month.localeCompare(a.month));
  res.json(slips);
});

router.get('/', requireAdmin, (req, res) => {
  const month = readMonth(req.query.month);
  res.json({ month, payroll: db.read('payrolls').find((p) => p.month === month) || null });
});

router.post('/generate', requireAdmin, (req, res) => {
  const month = readMonth(req.body?.month);
  const payrolls = db.read('payrolls');
  let payroll = payrolls.find((p) => p.month === month);
  if (payroll?.status === 'paid') throw new HttpError(409, 'Tháng này đã chi trả, không tính lại');
  if (!payroll) {
    payroll = { id: db.nextId(payrolls), month, status: 'draft', createdAt: new Date().toISOString(), paidAt: null, items: [] };
    payrolls.push(payroll);
  }
  payroll.items = buildPayrollItems(month, payroll.items); // giữ lại thưởng/khấu trừ đã nhập
  db.write('payrolls', payrolls);
  logActivity(req.user, 'payroll', `Tính lương tháng ${vnDate(month)} (${payroll.items.length} nhân viên)`);
  res.json(payroll);
});

router.put('/:month/items/:employeeId', requireAdmin, (req, res) => {
  const payrolls = db.read('payrolls');
  const payroll = findDraft(payrolls, req.params.month);
  const index = payroll.items.findIndex((i) => i.employeeId === Number(req.params.employeeId));
  if (index < 0) throw new HttpError(404, 'Không tìm thấy nhân viên trong bảng lương');
  const item = payroll.items[index];
  payroll.items[index] = calculatePay({
    ...item,
    paidDays: number(req.body?.paidDays, 'Ngày công', { max: item.standardDays }),
    bonus: number(req.body?.bonus, 'Thưởng'),
    deduction: number(req.body?.deduction, 'Khấu trừ')
  });
  db.write('payrolls', payrolls);
  const { code, fullName, paidDays, bonus, deduction } = payroll.items[index];
  const vnd = (n) => `${n.toLocaleString('vi-VN')} ₫`;
  logActivity(req.user, 'payroll', `Điều chỉnh lương tháng ${vnDate(payroll.month)} của ${code} - ${fullName}: ngày công ${paidDays}, thưởng ${vnd(bonus)}, khấu trừ ${vnd(deduction)}`);
  res.json(payroll.items[index]);
});

router.post('/:month/pay', requireAdmin, (req, res) => {
  const payrolls = db.read('payrolls');
  const payroll = findDraft(payrolls, req.params.month);
  if (payroll.month >= toMonth()) throw new HttpError(409, 'Chỉ chốt lương khi tháng đã kết thúc');
  payroll.status = 'paid';
  payroll.paidAt = new Date().toISOString();
  db.write('payrolls', payrolls);
  logActivity(req.user, 'payroll', `Chốt chi trả lương tháng ${vnDate(payroll.month)}`);
  res.json(payroll);
});

module.exports = router;
