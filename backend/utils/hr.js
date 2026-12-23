// Nghiệp vụ dùng chung: trạng thái nhân viên, ngày phép, tính lương
const db = require('./db');
const { toDate, workingDays, monthRange, isWeekend } = require('./dates');

const DEFAULT_SETTINGS = { companyName: 'Công ty ABC', workStart: '08:00', lateAfter: '08:15', annualLeaveDays: 12, insuranceRate: 10.5 };
const LEAVE_TYPES = ['annual', 'sick', 'personal', 'unpaid', 'remote'];
const PAID_LEAVE_TYPES = ['annual', 'remote']; // được tính là ngày công

const getSettings = () => ({ ...DEFAULT_SETTINGS, ...db.read('settings', {}) });

// Đơn nghỉ đã duyệt bao trùm ngày này (làm từ xa không tính là nghỉ)
function isOnLeave(leaves, employeeId, day) {
  return leaves.some((l) => l.employeeId === employeeId && l.status === 'approved' && l.type !== 'remote' && l.from <= day && day <= l.to);
}

function dayStatus(record, onLeave, day, settings) {
  if (record) return record.checkIn > settings.lateAfter ? 'late' : 'ontime';
  if (onLeave) return 'leave';
  if (isWeekend(day)) return 'weekend';
  return day < toDate() ? 'absent' : 'none';
}

// Danh sách nhân viên kèm tên phòng ban và trạng thái hôm nay
function listEmployees() {
  const departments = db.read('departments');
  const leaves = db.read('leaves');
  const today = toDate();
  return db.read('employees').map((e) => ({
    ...e,
    departmentName: departments.find((d) => d.id === e.departmentId)?.name || '',
    displayStatus: e.status !== 'resigned' && isOnLeave(leaves, e.id, today) ? 'leave' : e.status
  }));
}

function leaveBalance(employeeId, year = toDate().slice(0, 4)) {
  const total = getSettings().annualLeaveDays;
  const mine = db.read('leaves').filter((l) => l.employeeId === employeeId && l.type === 'annual' && l.from.startsWith(year));
  const sum = (status) => mine.filter((l) => l.status === status).reduce((s, l) => s + l.days, 0);
  const used = sum('approved');
  const pending = sum('pending');
  return { total, used, pending, remaining: total - used };
}

// Thực nhận = lương theo công + phụ cấp + thưởng - bảo hiểm - khấu trừ khác
function calculatePay(item) {
  const ratio = item.standardDays ? Math.min(item.paidDays, item.standardDays) / item.standardDays : 0;
  const worked = item.paidDays > 0;
  const earned = Math.round(item.baseSalary * ratio);
  const allowance = worked ? item.allowanceRate : 0;
  const insurance = worked ? Math.round((item.baseSalary * item.insuranceRate) / 100) : 0;
  const net = Math.max(0, earned + allowance + item.bonus - insurance - item.deduction);
  return { ...item, earned, allowance, insurance, net };
}

// Lập bảng lương một tháng từ dữ liệu chấm công và đơn nghỉ
function buildPayrollItems(month, oldItems = []) {
  const settings = getSettings();
  const { first, last } = monthRange(month);
  const days = workingDays(first, last);
  const attendance = db.read('attendance');
  const leaves = db.read('leaves').filter((l) => l.status === 'approved' && PAID_LEAVE_TYPES.includes(l.type));
  const today = toDate();

  return listEmployees()
    .filter((e) => e.status !== 'resigned' && e.joinDate <= last)
    .map((e) => {
      const paidDays = days.filter((day) =>
        day >= e.joinDate && day <= today &&
        (attendance.some((a) => a.employeeId === e.id && a.date === day) ||
          leaves.some((l) => l.employeeId === e.id && l.from <= day && day <= l.to))
      ).length;
      const old = oldItems.find((i) => i.employeeId === e.id);
      return calculatePay({
        employeeId: e.id,
        code: e.code,
        fullName: e.fullName,
        department: e.departmentName,
        baseSalary: e.baseSalary,
        allowanceRate: e.allowance,
        insuranceRate: settings.insuranceRate,
        standardDays: days.length,
        paidDays,
        bonus: old?.bonus || 0,
        deduction: old?.deduction || 0
      });
    });
}

module.exports = { DEFAULT_SETTINGS, LEAVE_TYPES, getSettings, isOnLeave, dayStatus, listEmployees, leaveBalance, calculatePay, buildPayrollItems };
