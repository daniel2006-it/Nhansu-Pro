// Khung dùng chung: menu bên trái và chuyển trang theo địa chỉ #/ten-trang
import { api, getToken, clearToken, homeOf } from './api.js';
import { icon } from './icons.js';
import { html, raw, render, toast } from './ui.js';

// role: vai trò được vào khu vực này; pages: danh sách trang; countPending: đếm đơn chờ duyệt (nếu có)
export function startApp({ role, pages, roleLabel, countPending }) {
  const content = document.getElementById('content');
  let user;
  let pendingCount = 0;

  const currentRoute = () => {
    const [name, query] = location.hash.replace(/^#\//, '').split('?');
    return { name: name || 'dashboard', params: new URLSearchParams(query) };
  };

  const drawMenu = () => {
    const { name } = currentRoute();
    render(document.getElementById('menu'), Object.entries(pages).map(([key, p]) => html`
      <a class="menu-item ${key === name ? 'active' : ''}" href="#/${key}" ${key === name ? raw('aria-current="page"') : ''}>
        ${raw(icon(key))}<span>${p.label}</span>
        ${key === 'leaves' && pendingCount > 0 ? html`<span class="menu-badge">${pendingCount}</span>` : ''}
      </a>`));
  };

  const refreshBadge = async () => {
    if (countPending) pendingCount = await countPending();
    drawMenu();
  };

  const showPage = async () => {
    const { name, params } = currentRoute();
    if (!Object.hasOwn(pages, name)) {
      location.hash = '#/dashboard';
      return;
    }
    drawMenu();
    document.querySelectorAll('dialog').forEach((d) => d.close());
    // Mỗi lần chuyển trang dùng một khung mới để trang cũ không ghi đè
    const container = document.createElement('div');
    container.className = 'page';
    container.textContent = 'Đang tải…';
    content.replaceChildren(container);
    try {
      await pages[name].page(container, { user, params, refreshBadge });
    } catch (error) {
      container.textContent = error.message;
      toast(error.message, true);
    }
  };

  const start = async () => {
    if (!getToken()) return location.replace('/login.html');
    user = await api('/auth/me');
    if (user.mustChangePassword) return location.replace('/change-password.html');
    // Vào nhầm khu vực thì chuyển về đúng khu vực của vai trò (máy chủ vẫn kiểm tra quyền ở mọi API)
    if (user.role !== role) return location.replace(homeOf(user.role));
    document.getElementById('user-name').textContent = user.fullName;
    document.getElementById('user-role').textContent = roleLabel(user);
    const logout = document.getElementById('logout');
    render(logout, html`${raw(icon('logout'))}<span>Đăng xuất</span>`);
    logout.addEventListener('click', () => {
      clearToken();
      location.replace('/login.html');
    });
    window.addEventListener('hashchange', showPage);
    await refreshBadge();
    await showPage();
  };

  start().catch((error) => { content.textContent = error.message; });
}
