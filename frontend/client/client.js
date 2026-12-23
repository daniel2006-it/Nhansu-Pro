// KHU VỰC NHÂN VIÊN: khai báo menu và các trang
import { startApp } from '/shared/js/shell.js';
import dashboard from './pages/dashboard.js';
import attendance from './pages/attendance.js';
import leaves from './pages/leaves.js';
import payroll from './pages/payroll.js';
import reviews from './pages/reviews.js';
import settings from './pages/settings.js';

startApp({
  role: 'employee',
  roleLabel: (user) => `Nhân viên · ${user.username}`,
  pages: {
    dashboard: { label: 'Tổng quan', page: dashboard },
    attendance: { label: 'Chấm công', page: attendance },
    leaves: { label: 'Nghỉ phép', page: leaves },
    payroll: { label: 'Bảng lương', page: payroll },
    reviews: { label: 'Đánh giá', page: reviews },
    settings: { label: 'Cài đặt', page: settings }
  }
});
