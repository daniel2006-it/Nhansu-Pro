// Số liệu cho 3 biểu đồ ở trang Tổng quan của quản trị
const { LEAVE_TYPES, dayStatus, isOnLeave } = require('./hr');
const { toDate, toMonth, addDays, isWeekend, previousMonth } = require('./dates');

// Các ngày làm việc gần nhất, tính cả hôm nay nếu hôm nay là ngày làm việc
function recentWorkdays(count) {
  const days = [];
  for (let day = toDate(); days.length < count; day = addDays(day, -1)) {
    if (!isWeekend(day)) days.unshift(day);
  }
  return days;
}

// Mỗi ngày: bao nhiêu người đúng giờ, đi muộn, nghỉ phép, vắng
function attendanceByDay(employees, attendance, leaves, settings, count = 10) {
  const records = new Map(attendance.map((a) => [`${a.employeeId}|${a.date}`, a]));
  return recentWorkdays(count).map((date) => {
    const row = { date, ontime: 0, late: 0, leave: 0, absent: 0 };
    for (const e of employees) {
      if (e.joinDate > date) continue;
      const status = dayStatus(records.get(`${e.id}|${date}`), isOnLeave(leaves, e.id, date), date, settings);
      if (status !== 'none' && status !== 'weekend') row[status]++; // "none": hôm nay chưa chấm công
    }
    return row;
  });
}

// Số ngày nghỉ theo loại, tính các đơn từ 12 tháng trước đến nay (kể cả đơn sắp tới)
function leaveByType(leaves) {
  const today = toDate();
  const since = `${Number(today.slice(0, 4)) - 1}${today.slice(4)}`;
  return LEAVE_TYPES.map((type) => {
    const mine = leaves.filter((l) => l.type === type && l.to >= since);
    const sum = (status) => mine.filter((l) => l.status === status).reduce((total, l) => total + l.days, 0);
    return { type, approved: sum('approved'), pending: sum('pending') };
  });
}

// Tổng thực nhận của 6 tháng gần nhất (có tháng này nếu đã tính tạm)
function payrollByMonth(payrolls, count = 6) {
  let month = payrolls.some((p) => p.month === toMonth()) ? toMonth() : previousMonth();
  const months = [];
  while (months.length < count) {
    months.unshift(month);
    month = previousMonth(month);
  }
  return months.map((m) => {
    const payroll = payrolls.find((p) => p.month === m);
    return {
      month: m,
      total: payroll ? payroll.items.reduce((total, item) => total + item.net, 0) : null,
      status: payroll?.status || null
    };
  });
}

module.exports = { attendanceByDay, leaveByType, payrollByMonth };
