// Nhật ký hoạt động: ghi lại ai làm gì, lúc nào (không bao giờ ghi mật khẩu)
const db = require('./db');

const MAX_ENTRIES = 2000; // giữ các dòng mới nhất để file không phình mãi

function logActivity(user, type, detail) {
  const logs = db.read('activity');
  logs.push({
    id: db.nextId(logs),
    at: new Date().toISOString(),
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    type,
    detail
  });
  db.write('activity', logs.slice(-MAX_ENTRIES));
}

// "NV001 - Nguyễn Minh Anh" để ghi vào nhật ký
function employeeLabel(id) {
  const employee = db.read('employees').find((e) => e.id === id);
  return employee ? `${employee.code} - ${employee.fullName}` : `nhân viên số ${id}`;
}

const vnDate = (s) => s.split('-').reverse().join('/'); // 2026-12-07 -> 07/12/2026; 2026-12 -> 12/2026
const vnRange = (from, to) => (from === to ? vnDate(from) : `${vnDate(from)} – ${vnDate(to)}`);

module.exports = { logActivity, employeeLabel, vnDate, vnRange };
