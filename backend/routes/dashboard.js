// Số liệu cho trang Tổng quan
const express = require('express');
const db = require('../utils/db');
const { getSettings, listEmployees, isOnLeave, leaveBalance } = require('../utils/hr');
const { toDate, toMonth } = require('../utils/dates');
const { attendanceByDay, leaveByType, payrollByMonth } = require('../utils/charts');

const router = express.Router();

router.get('/', (req, res) => {
  const settings = getSettings();
  const today = toDate();
  const allAttendance = db.read('attendance');
  const attendance = allAttendance.filter((a) => a.date === today);
  const leaves = db.read('leaves');
  const everyone = listEmployees();
  const employees = everyone.filter((e) => e.status !== 'resigned');

  if (req.user.role !== 'admin') {
    const id = req.user.employeeId;
    const slip = db.read('payrolls')
      .filter((p) => p.status === 'paid')
      .sort((a, b) => b.month.localeCompare(a.month))
      .flatMap((p) => p.items.filter((i) => i.employeeId === id).map((i) => ({ month: p.month, net: i.net })))[0] || null;
    return res.json({
      role: 'employee',
      companyName: settings.companyName,
      today,
      record: attendance.find((a) => a.employeeId === id) || null,
      balance: leaveBalance(id),
      myLeaves: leaves.filter((l) => l.employeeId === id).sort((a, b) => b.from.localeCompare(a.from)).slice(0, 5),
      slip,
      awayToday: employees.filter((e) => isOnLeave(leaves, e.id, today)).map((e) => e.fullName)
    });
  }

  const pending = leaves.filter((l) => l.status === 'pending').sort((a, b) => a.from.localeCompare(b.from));
  res.json({
    role: 'admin',
    companyName: settings.companyName,
    today,
    stats: {
      total: employees.length,
      newThisMonth: employees.filter((e) => e.joinDate.startsWith(toMonth())).length,
      present: attendance.filter((a) => employees.some((e) => e.id === a.employeeId)).length,
      late: attendance.filter((a) => a.checkIn > settings.lateAfter).length,
      onLeave: employees.filter((e) => isOnLeave(leaves, e.id, today)).length,
      pendingLeaves: pending.length,
      openPositions: db.read('jobs').filter((j) => j.status === 'open').reduce((s, j) => s + j.quantity, 0)
    },
    departments: db.read('departments')
      .map((d) => ({ name: d.name, count: employees.filter((e) => e.departmentId === d.id).length }))
      .sort((a, b) => b.count - a.count),
    pending: pending.slice(0, 5).map((l) => ({ ...l, fullName: everyone.find((e) => e.id === l.employeeId)?.fullName || '' })),
    recent: employees.slice(0, 5),
    charts: {
      attendance: attendanceByDay(employees, allAttendance, leaves, settings),
      leaves: leaveByType(leaves),
      payroll: payrollByMonth(db.read('payrolls'))
    }
  });
});

module.exports = router;
