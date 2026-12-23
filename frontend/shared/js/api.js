// Gọi API và quản lý token JWT phía trình duyệt
const KEY = 'hr_token';

// Mỗi vai trò có một khu vực giao diện riêng
export const homeOf = (role) => (role === 'admin' ? '/admin/' : '/client/');
// Trang đầu tiên sau khi đăng nhập: còn mật khẩu mặc định thì phải đổi trước
export const startPage = (user) => (user.mustChangePassword ? '/change-password.html' : homeOf(user.role));

export const getToken = () => sessionStorage.getItem(KEY) || localStorage.getItem(KEY);

export function clearToken() {
  sessionStorage.removeItem(KEY);
  localStorage.removeItem(KEY);
}

// "Ghi nhớ đăng nhập" lưu lâu dài, ngược lại chỉ lưu đến khi đóng tab
export function setToken(token, remember) {
  clearToken();
  (remember ? localStorage : sessionStorage).setItem(KEY, token);
}

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`/api${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new Error('Không kết nối được máy chủ. Hãy kiểm tra server còn đang chạy.');
  }
  const data = await response.json().catch(() => ({}));
  if (response.status === 401 && path !== '/auth/login') {
    clearToken();
    location.replace('/login.html');
  }
  if (data.code === 'MUST_CHANGE_PASSWORD') location.replace('/change-password.html');
  if (!response.ok) throw new Error(data.message || `Lỗi ${response.status}`);
  return data;
}
