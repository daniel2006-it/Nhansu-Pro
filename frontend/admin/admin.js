// KHU VỰC QUẢN TRỊ / NHÂN SỰ: khai báo menu và các trang
import { api } from '/shared/js/api.js';
import { startApp } from '/shared/js/shell.js';
import dashboard from './pages/dashboard.js';
import employees from './pages/employees.js';
import attendance from './pages/attendance.js';
import leaves from './pages/leaves.js';
import payroll from './pages/payroll.js';
import recruitment from './pages/recruitment.js';
import reviews from './pages/reviews.js';
import activity from './pages/activity.js';
import settings from './pages/settings.js';

startApp({
  role: 'admin',
  roleLabel: () => 'Quản trị / Nhân sự',
  // Số đơn chờ duyệt hiển thị cạnh mục Nghỉ phép
  countPending: async () => (await api('/leaves')).filter((l) => l.status === 'pending').length,
  pages: {
    dashboard: { label: 'Tổng quan', page: dashboard },
    employees: { label: 'Nhân viên', page: employees },
    attendance: { label: 'Chấm công', page: attendance },
    leaves: { label: 'Nghỉ phép', page: leaves },
    payroll: { label: 'Bảng lương', page: payroll },
    recruitment: { label: 'Tuyển dụng', page: recruitment },
    reviews: { label: 'Đánh giá', page: reviews },
    activity: { label: 'Nhật ký', page: activity },
    settings: { label: 'Cài đặt', page: settings }
  }
});
