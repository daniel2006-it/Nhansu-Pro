// Tạo dữ liệu mẫu. Chạy tự động ở lần đầu; "npm run seed" để làm lại từ đầu
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const db = require('./db');
const config = require('../config');
const { toDate, toTime, isWeekend, addDays, workingDays, previousMonth, toMonth } = require('./dates');
const { DEFAULT_SETTINGS, buildPayrollItems, calculatePay, isOnLeave } = require('./hr');

const DEPARTMENTS = ['Kỹ thuật', 'Kinh doanh', 'Vận hành', 'Marketing', 'Nhân sự', 'Kế toán'];

// [họ tên, phòng ban, chức danh, ngày vào (hoặc số ngày trước đây), lương, phụ cấp, giới tính]
const PEOPLE = [
  ['Nguyễn Minh Anh', 1, 'Lập trình viên Frontend', '2024-03-11', 18000000, 1730000, 'Nữ'],
  ['Trần Quốc Bảo', 2, 'Trưởng nhóm', '2022-06-06', 24000000, 3500000, 'Nam'],
  ['Lê Thu Hà', 5, 'Chuyên viên tuyển dụng', '2023-01-09', 16000000, 1200000, 'Nữ'],
  ['Phạm Đức Long', 3, 'Điều phối viên', 40, 12000000, 900000, 'Nam'],
  ['Võ Ngọc Mai', 4, 'Nhà thiết kế', '2023-09-04', 17000000, 1200000, 'Nữ'],
  ['Đặng Hoàng Nam', 6, 'Kế toán viên', '2021-04-05', 15500000, 900000, 'Nam'],
  ['Bùi Khánh Linh', 1, 'Kiểm thử phần mềm', 55, 11000000, 730000, 'Nữ'],
  ['Hồ Gia Huy', 1, 'Lập trình viên Backend', '2023-07-03', 20000000, 1730000, 'Nam'],
  ['Ngô Thanh Tâm', 1, 'Lập trình viên Backend', '2022-02-14', 22000000, 1730000, 'Nữ'],
  ['Dương Văn Khải', 1, 'Kỹ sư DevOps', '2022-10-03', 25000000, 2000000, 'Nam'],
  ['Lý Mỹ Duyên', 1, 'Phân tích nghiệp vụ', '2023-03-20', 19000000, 1500000, 'Nữ'],
  ['Trịnh Công Phúc', 1, 'Trưởng phòng Kỹ thuật', '2020-08-17', 35000000, 4000000, 'Nam'],
  ['Phan Thị Yến', 1, 'Lập trình viên Mobile', '2024-05-06', 19000000, 1500000, 'Nữ'],
  ['Đỗ Quang Vinh', 2, 'Nhân viên kinh doanh', '2023-11-13', 12000000, 1500000, 'Nam'],
  ['Mai Hồng Nhung', 2, 'Nhân viên kinh doanh', '2024-01-08', 12000000, 1500000, 'Nữ'],
  ['Vũ Anh Tuấn', 2, 'Trưởng phòng Kinh doanh', '2021-01-11', 32000000, 4000000, 'Nam'],
  ['Huỳnh Bảo Trân', 2, 'Chăm sóc khách hàng', '2024-07-01', 11000000, 900000, 'Nữ'],
  ['Cao Minh Đức', 3, 'Trưởng phòng Vận hành', '2021-05-10', 28000000, 3000000, 'Nam'],
  ['Tạ Thuỳ Dương', 3, 'Nhân viên hành chính', '2022-12-05', 11000000, 900000, 'Nữ'],
  ['Lâm Tuấn Kiệt', 3, 'Nhân viên kho vận', '2023-06-12', 10500000, 900000, 'Nam'],
  ['Đinh Phương Thảo', 4, 'Chuyên viên nội dung', '2023-04-03', 14000000, 900000, 'Nữ'],
  ['Hoàng Nhật Minh', 4, 'Trưởng phòng Marketing', '2021-09-06', 30000000, 3000000, 'Nam'],
  ['Nguyễn Hải Yến', 5, 'Trưởng phòng Nhân sự', '2020-11-02', 28000000, 3000000, 'Nữ'],
  ['Trương Gia Bảo', 6, 'Kế toán trưởng', '2020-04-06', 30000000, 3000000, 'Nam']
];

// Bộ sinh số giả ngẫu nhiên cố định để dữ liệu mẫu ổn định
function createRandom(seedValue) {
  let state = seedValue;
  return () => {
    state = (state * 1103515245 + 12345) % 2147483648;
    return state / 2147483648;
  };
}

const clock = (minutes) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
const emailOf = (name) => {
  const plain = name.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().split(' ');
  return `${plain.slice(1).join('')}.${plain[0]}@abc.example`;
};

const HISTORY_MONTHS = 6; // số tháng dữ liệu cũ để biểu đồ có gì mà xem

// Tháng cách tháng này n tháng, dạng YYYY-MM
function monthsAgo(n) {
  let month = toMonth();
  for (let i = 0; i < n; i++) month = previousMonth(month);
  return month;
}

// Ngày làm việc thứ n kể từ hôm nay
function workdayAfter(n) {
  let day = toDate();
  let count = 0;
  while (count < n) {
    day = addDays(day, 1);
    if (!isWeekend(day)) count++;
  }
  return day;
}

async function seed({ reset = false } = {}) {
  if (!reset && db.exists('users')) return false;

  const random = createRandom(2026);
  const today = toDate();
  const now = new Date().toISOString();

  db.write('settings', DEFAULT_SETTINGS);
  db.write('departments', DEPARTMENTS.map((name, i) => ({ id: i + 1, name })));

  const employees = PEOPLE.map(([fullName, departmentId, position, joined, baseSalary, allowance, gender], i) => ({
    id: i + 1,
    code: `NV${String(i + 1).padStart(3, '0')}`,
    fullName,
    email: emailOf(fullName),
    phone: `0900000${String(i + 1).padStart(3, '0')}`,
    gender,
    birthDate: `${1988 + Math.floor(random() * 14)}-${String(1 + Math.floor(random() * 12)).padStart(2, '0')}-${String(1 + Math.floor(random() * 28)).padStart(2, '0')}`,
    address: 'TP. Hồ Chí Minh',
    departmentId,
    position,
    joinDate: typeof joined === 'number' ? addDays(today, -joined) : joined,
    status: typeof joined === 'number' ? 'probation' : 'working',
    baseSalary,
    allowance
  }));
  db.write('employees', employees);

  // Tài khoản: mật khẩu được băm bằng bcrypt, không lưu dạng chữ thường
  const account = async (id, username, password, role, employeeId, fullName) => ({
    id,
    username,
    passwordHash: await bcrypt.hash(password, config.BCRYPT_ROUNDS),
    role,
    employeeId,
    fullName,
    active: true,
    sessionKey: crypto.randomBytes(12).toString('hex'),
    mustChangePassword: password === config.DEFAULT_PASSWORD // nhân viên phải đổi ở lần đầu
  });
  const users = [await account(1, 'admin', 'admin123', 'admin', null, 'Quản trị viên')];
  for (const e of employees) {
    users.push(await account(users.length + 1, e.code, config.DEFAULT_PASSWORD, 'employee', e.id, e.fullName));
  }
  db.write('users', users);

  // Đơn nghỉ: 1 đơn đã duyệt cho hôm nay, 5 đơn chờ duyệt
  const leave = (employeeId, type, from, to, reason, status) => ({
    employeeId, type, from, to,
    days: workingDays(from, to).length,
    reason, status,
    createdAt: now,
    decidedBy: status === 'pending' ? null : 'admin',
    decidedAt: status === 'pending' ? null : now
  });
  const todayOrNext = isWeekend(today) ? workdayAfter(1) : today;
  const lastMonthDays = workingDays(`${previousMonth()}-10`, `${previousMonth()}-18`);
  // Vài đơn đã duyệt ở các tháng trước
  const past = (employeeId, type, ago, count, reason) => {
    const days = workingDays(`${monthsAgo(ago)}-08`, `${monthsAgo(ago)}-19`);
    return leave(employeeId, type, days[0], days[count - 1], reason, 'approved');
  };
  const leaves = [
    leave(1, 'annual', lastMonthDays[0], lastMonthDays[1], 'Về quê', 'approved'),
    leave(3, 'annual', todayOrNext, todayOrNext, 'Việc gia đình', 'approved'),
    leave(5, 'annual', workdayAfter(2), workdayAfter(3), 'Nghỉ ngơi', 'pending'),
    leave(2, 'remote', workdayAfter(4), workdayAfter(4), 'Gặp khách hàng ở xa văn phòng', 'pending'),
    leave(6, 'personal', workdayAfter(1), workdayAfter(1), 'Làm giấy tờ cá nhân', 'pending'),
    leave(4, 'unpaid', workdayAfter(5), workdayAfter(6), 'Việc gia đình', 'pending'),
    leave(7, 'annual', workdayAfter(10), workdayAfter(12), 'Du lịch', 'pending'),
    past(8, 'sick', 2, 2, 'Bị cảm sốt'),
    past(11, 'annual', 3, 3, 'Về quê'),
    past(15, 'personal', 3, 1, 'Việc gia đình'),
    past(17, 'sick', 4, 1, 'Khám sức khoẻ'),
    past(20, 'unpaid', 5, 2, 'Việc riêng dài ngày'),
    past(22, 'remote', 1, 2, 'Làm việc tại nhà')
  ].map((l, i) => ({ id: i + 1, ...l }));
  db.write('leaves', leaves);

  // Chấm công: từ đầu của 6 tháng trước đến hôm nay
  const attendance = [];
  const timeNow = toTime();
  for (const day of workingDays(`${monthsAgo(HISTORY_MONTHS)}-01`, today)) {
    for (const e of employees) {
      const absent = random() < 0.03;
      const late = random() < 0.08;
      const checkIn = clock(late ? 8 * 60 + 16 + Math.floor(random() * 30) : 7 * 60 + 40 + Math.floor(random() * 35));
      const checkOut = clock(17 * 60 + Math.floor(random() * 60));
      if (day < e.joinDate || isOnLeave(leaves, e.id, day)) continue;
      if (day === today) {
        // Chừa NV001 để bạn tự bấm thử chấm công
        if (e.id === 1 || absent || checkIn > timeNow) continue;
        attendance.push({ id: attendance.length + 1, employeeId: e.id, date: day, checkIn, checkOut: null });
      } else if (!absent) {
        attendance.push({ id: attendance.length + 1, employeeId: e.id, date: day, checkIn, checkOut });
      }
    }
  }
  db.write('attendance', attendance);

  // Bảng lương: các tháng cũ đã chi trả; tháng trước còn là bản nháp để thử nút "Chốt và chi trả"
  const payrolls = [];
  for (let ago = HISTORY_MONTHS; ago >= 1; ago--) {
    const month = monthsAgo(ago);
    const [year, number] = month.split('-').map(Number);
    const paid = ago > 1;
    const items = buildPayrollItems(month).map((item) =>
      calculatePay({ ...item, bonus: random() < 0.2 ? 500000 * (1 + Math.floor(random() * 4)) : 0 }));
    payrolls.push({
      id: payrolls.length + 1, month, status: paid ? 'paid' : 'draft', createdAt: now,
      paidAt: paid ? new Date(year, number, 5, 9).toISOString() : null, // chi ngày 5 tháng sau
      items
    });
  }
  db.write('payrolls', payrolls);
  db.write('activity', []); // nhật ký bắt đầu trống

  const jobs = [
    ['Lập trình viên Backend', 1], ['Lập trình viên Frontend', 1], ['Kiểm thử phần mềm', 1],
    ['Kỹ sư DevOps', 1], ['Nhân viên kinh doanh', 2], ['Chăm sóc khách hàng doanh nghiệp', 2]
  ].map(([title, departmentId], i) => ({ id: i + 1, title, departmentId, quantity: 1, status: 'open' }));
  db.write('jobs', jobs);

  db.write('candidates', [
    ['Ngô Thanh Tùng', 1, 'new'], ['Dương Mỹ Linh', 5, 'new'], ['Lý Gia Khang', 3, 'new'],
    ['Trịnh Bảo Ngọc', 2, 'screening'], ['Phan Nhật Quang', 4, 'screening'],
    ['Đỗ Hải Âu', 6, 'interview'], ['Mai Tuấn Phong', 1, 'interview'],
    ['Vũ Phương Chi', 5, 'offer'], ['Huỳnh Anh Khoa', 2, 'hired']
  ].map(([name, jobId, stage], i) => ({ id: i + 1, name, jobId, stage, email: emailOf(name), phone: `0911000${String(i + 1).padStart(3, '0')}`, note: '', createdAt: now })));

  const period = `Quý ${Math.ceil(Number(toMonth().slice(5)) / 3)}/${toMonth().slice(0, 4)}`;
  db.write('reviews', [
    [1, 4, 'Hoàn thành tốt công việc, chủ động hỗ trợ đồng nghiệp.'],
    [2, 5, 'Vượt chỉ tiêu, dẫn dắt nhóm hiệu quả.'],
    [4, 3, 'Đang làm quen công việc, cần cải thiện đúng giờ.'],
    [5, 4, 'Thiết kế chất lượng, giao đúng hạn.']
  ].map(([employeeId, score, comment], i) => ({ id: i + 1, employeeId, period, score, comment, reviewer: 'Quản trị viên', createdAt: now })));

  return true;
}

module.exports = seed;

if (require.main === module) {
  seed({ reset: process.argv.includes('--reset') })
    .then((created) => console.log(created ? 'Đã tạo lại dữ liệu mẫu.' : 'Dữ liệu đã có, không thay đổi. Dùng "npm run seed" để tạo lại.'))
    .catch((error) => {
      console.error(error);
      process.exit(1);
    });
}
