// Nhân viên > Cài đặt: hồ sơ của tôi, đổi mật khẩu
import { api } from '/shared/js/api.js';
import { html, render, details, money, formatDate } from '/shared/js/ui.js';
import { passwordCard, bindPasswordForm } from '/shared/js/password.js';

export default async function settingsPage(root) {
  const me = await api('/employees/me');
  render(root, html`
    <header class="page-head"><div><h1>Cài đặt</h1><p class="muted">Hồ sơ và tài khoản của bạn</p></div></header>
    <section class="card">
      <div class="card-head"><h2>Hồ sơ của tôi</h2></div>
      ${details([['Mã nhân viên', me.code], ['Họ tên', me.fullName], ['Phòng ban', me.departmentName], ['Chức danh', me.position], ['Email', me.email],
        ['Số điện thoại', me.phone || '—'], ['Ngày vào làm', formatDate(me.joinDate)], ['Lương cơ bản', money(me.baseSalary)]])}
    </section>
    ${passwordCard()}`);
  bindPasswordForm(root);
}
