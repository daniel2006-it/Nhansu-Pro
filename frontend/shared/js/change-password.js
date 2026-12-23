// Trang bắt buộc đổi mật khẩu ở lần đăng nhập đầu
import { api, getToken, clearToken, homeOf, startPage } from './api.js';
import { bindPasswordForm } from './password.js';

function logout() {
  clearToken();
  location.replace('/login.html');
}

document.getElementById('logout').addEventListener('click', logout);

if (!getToken()) logout();
else {
  api('/auth/me').then((user) => {
    // Đã đổi rồi thì không cần ở lại trang này
    if (!user.mustChangePassword) return location.replace(homeOf(user.role));
    document.getElementById('greeting').textContent = `Chào ${user.fullName}. Bạn đang dùng mật khẩu mặc định, hãy đặt mật khẩu mới để tiếp tục.`;
    bindPasswordForm(document, () => location.replace(startPage({ ...user, mustChangePassword: false })));
  }).catch((error) => { document.getElementById('greeting').textContent = error.message; });
}
