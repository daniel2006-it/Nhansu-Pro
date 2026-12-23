// Quản trị > Nghỉ phép: xem, tạo hộ, duyệt, từ chối, xoá
import { api } from '/shared/js/api.js';
import { html, render, onAction, toast, badge, table, formatDate, today, formDialog, confirmDialog, options, LEAVE_TYPES } from '/shared/js/ui.js';

export default async function leavesPage(root, { refreshBadge }) {
  let filter = 'all';
  let leaves = [];

  render(root, html`
    <header class="page-head">
      <div><h1>Nghỉ phép</h1><p class="muted">Số ngày được tính từ thứ Hai đến thứ Sáu</p></div>
      <button class="button primary" data-action="add">+ Tạo đơn</button>
    </header>
    <div class="tabs">
      ${[['all', 'Tất cả'], ['pending', 'Chờ duyệt'], ['approved', 'Đã duyệt'], ['rejected', 'Từ chối']].map(([key, label]) => html`
        <button class="button small" data-action="filter" data-key="${key}">${label}</button>`)}
    </div>
    <section class="card" data-list></section>`);

  const draw = () => {
    root.querySelectorAll('[data-key]').forEach((b) => b.classList.toggle('active', b.dataset.key === filter));
    const list = leaves.filter((l) => filter === 'all' || l.status === filter);
    render(root.querySelector('[data-list]'), table(['Nhân viên', 'Loại', 'Thời gian', 'Số ngày', 'Lý do', 'Trạng thái', ['', 'right']], list.map((l) => html`
      <tr>
        <td><strong>${l.fullName}</strong><div class="muted small">${l.code} · ${l.departmentName}</div></td>
        <td>${LEAVE_TYPES[l.type]}</td>
        <td class="nowrap">${formatDate(l.from)}${l.to !== l.from ? ` – ${formatDate(l.to)}` : ''}</td>
        <td>${l.days}</td><td>${l.reason}</td><td>${badge(l.status)}</td>
        <td><div class="actions">
          ${l.status === 'pending' ? html`
            <button class="button small outline" data-action="approve" data-id="${l.id}">Duyệt</button>
            <button class="button small danger" data-action="reject" data-id="${l.id}">Từ chối</button>` : ''}
          <button class="button small" data-action="remove" data-id="${l.id}">Xoá</button>
        </div></td>
      </tr>`), 'Không có đơn nào'));
  };

  const load = async () => {
    leaves = await api('/leaves');
    draw();
  };
  const changed = async (message) => {
    toast(message);
    await refreshBadge();
    await load();
  };
  const decide = async (id, status, message) => {
    await api(`/leaves/${id}/decision`, { method: 'PUT', body: { status } });
    await changed(message);
  };

  onAction(root, {
    filter: (id, button) => { filter = button.dataset.key; draw(); },
    add: async () => {
      const employees = (await api('/employees')).filter((e) => e.status !== 'resigned');
      formDialog({
        title: 'Tạo đơn nghỉ',
        submitText: 'Gửi đơn',
        fields: [
          { name: 'employeeId', label: 'Nhân viên', type: 'select', full: true, options: employees.map((e) => ({ value: e.id, label: `${e.code} - ${e.fullName}` })) },
          { name: 'type', label: 'Loại nghỉ', type: 'select', options: options(LEAVE_TYPES), full: true },
          { name: 'from', label: 'Từ ngày', type: 'date', value: today() },
          { name: 'to', label: 'Đến ngày', type: 'date', value: today() },
          { name: 'reason', label: 'Lý do', type: 'textarea', full: true }
        ],
        onSubmit: async (values) => {
          await api('/leaves', { method: 'POST', body: values });
          await changed('Đã gửi đơn');
        }
      });
    },
    approve: (id) => decide(id, 'approved', 'Đã duyệt đơn'),
    reject: (id) => decide(id, 'rejected', 'Đã từ chối đơn'),
    remove: async (id) => {
      if (!(await confirmDialog('Bạn chắc chắn muốn xoá đơn này?'))) return;
      await api(`/leaves/${id}`, { method: 'DELETE' });
      await changed('Đã xoá đơn');
    }
  });
  await load();
}
