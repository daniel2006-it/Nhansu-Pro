// Khung đổi mật khẩu, dùng ở trang Cài đặt của cả quản trị và nhân viên
import { api, getToken, setToken } from './api.js';
import { html, toast, inputField, bindForm } from './ui.js';

export const passwordCard = () => html`
  <section class="card">
    <div class="card-head"><h2>Đổi mật khẩu</h2></div>
    <form id="password" method="post">
      <div class="form-grid">
        ${inputField('currentPassword', 'Mật khẩu hiện tại', 'password', '', { autocomplete: 'current-password' })}
        ${inputField('newPassword', 'Mật khẩu mới (từ 8 ký tự)', 'password', '', { autocomplete: 'new-password' })}
        ${inputField('confirmPassword', 'Nhập lại mật khẩu mới', 'password', '', { autocomplete: 'new-password' })}
      </div>
      <div class="dialog-actions"><button class="button primary" type="submit">Đổi mật khẩu</button></div>
    </form>
  </section>`;

// onDone: việc làm thêm sau khi đổi thành công (ví dụ chuyển trang)
export function bindPasswordForm(root, onDone) {
  bindForm(root.querySelector('#password'), async (values, form) => {
    if (values.newPassword !== values.confirmPassword) throw new Error('Hai lần nhập mật khẩu mới không khớp');
    const remember = localStorage.getItem('hr_token') === getToken();
    const result = await api('/auth/change-password', { method: 'POST', body: values });
    setToken(result.token, remember);
    form.reset();
    toast(result.message);
    onDone?.();
  });
}
