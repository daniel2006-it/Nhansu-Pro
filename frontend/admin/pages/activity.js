// Quản trị > Nhật ký hoạt động: ai đã làm gì, lúc nào
import { api } from '/shared/js/api.js';
import { html, render, onAction, toast, table, formatDateTime, paginate, pager } from '/shared/js/ui.js';

const TYPES = {
  login: 'Đăng nhập, mật khẩu', employee: 'Nhân viên', department: 'Phòng ban', attendance: 'Chấm công',
  leave: 'Nghỉ phép', payroll: 'Bảng lương', recruitment: 'Tuyển dụng', review: 'Đánh giá', settings: 'Cài đặt'
};

export default async function activityPage(root) {
  let logs = await api('/activity');
  let page = 1;
  let pageSize = 20;

  render(root, html`
    <header class="page-head">
      <div><h1>Nhật ký hoạt động</h1><p class="muted">Ghi tự động ở máy chủ, không sửa hay xoá được trên website</p></div>
      <button class="button" data-action="reload">Làm mới</button>
    </header>
    <section class="card">
      <div class="toolbar">
        <input class="search" name="q" aria-label="Tìm trong nhật ký" placeholder="Tìm người hoặc nội dung…">
        <select name="type" aria-label="Lọc theo mục">
          <option value="">Tất cả các mục</option>
          ${Object.entries(TYPES).map(([value, label]) => html`<option value="${value}">${label}</option>`)}
        </select>
      </div>
      <div data-list></div>
    </section>`);

  const q = root.querySelector('[name=q]');
  const type = root.querySelector('[name=type]');
  const list = root.querySelector('[data-list]');

  const draw = () => {
    const words = q.value.trim().toLocaleLowerCase('vi');
    const matched = logs.filter((l) =>
      (!type.value || l.type === type.value) &&
      `${l.fullName} ${l.username} ${l.detail}`.toLocaleLowerCase('vi').includes(words));
    const info = paginate(matched, page, pageSize);
    page = info.page;
    render(list, html`${table(['Thời gian', 'Người thực hiện', 'Mục', 'Nội dung'], info.rows.map((l) => html`
      <tr>
        <td class="nowrap">${formatDateTime(l.at)}</td>
        <td><strong>${l.fullName}</strong><div class="muted small">${l.username}</div></td>
        <td class="nowrap">${TYPES[l.type] || l.type}</td>
        <td>${l.detail}</td>
      </tr>`), 'Chưa có hoạt động nào phù hợp')}${pager(info, pageSize)}`);
  };

  [q, type].forEach((el) => el.addEventListener('input', () => { page = 1; draw(); }));
  list.addEventListener('change', (event) => {
    if (event.target.name !== 'pageSize') return;
    pageSize = Number(event.target.value);
    page = 1;
    draw();
  });
  onAction(root, {
    page: (target) => { page = target; draw(); },
    reload: async () => {
      logs = await api('/activity');
      draw();
      toast('Đã làm mới nhật ký');
    }
  });
  draw();
}
