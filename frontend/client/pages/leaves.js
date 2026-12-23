// Nhân viên > Đơn nghỉ của tôi: xin nghỉ, theo dõi, huỷ đơn đang chờ
import { api } from '/shared/js/api.js';
import { html, render, onAction, toast, badge, table, kpi, formatDate, today, formDialog, confirmDialog, options, LEAVE_TYPES } from '/shared/js/ui.js';

export default async function leavesPage(root) {
  let filter = 'all';
  let leaves = [];

  render(root, html`
    <header class="page-head">
      <div><h1>Đơn nghỉ của tôi</h1><p class="muted">Số ngày được tính từ thứ Hai đến thứ Sáu</p></div>
      <button class="button primary" data-action="add">+ Tạo đơn</button>
    </header>
    <section class="kpis" data-balance></section>
    <div class="tabs">
      ${[['all', 'Tất cả'], ['pending', 'Chờ duyệt'], ['approved', 'Đã duyệt'], ['rejected', 'Từ chối']].map(([key, label]) => html`
        <button class="button small" data-action="filter" data-key="${key}">${label}</button>`)}
    </div>
    <section class="card" data-list></section>`);

  const draw = () => {
    root.querySelectorAll('[data-key]').forEach((b) => b.classList.toggle('active', b.dataset.key === filter));
    const list = leaves.filter((l) => filter === 'all' || l.status === filter);
    render(root.querySelector('[data-list]'), table(['Loại', 'Thời gian', 'Số ngày', 'Lý do', 'Trạng thái', ['', 'right']], list.map((l) => html`
      <tr>
        <td>${LEAVE_TYPES[l.type]}</td>
        <td class="nowrap">${formatDate(l.from)}${l.to !== l.from ? ` – ${formatDate(l.to)}` : ''}</td>
        <td>${l.days}</td><td>${l.reason}</td><td>${badge(l.status)}</td>
        <td><div class="actions">
          ${l.status === 'pending' ? html`<button class="button small" data-action="remove" data-id="${l.id}">Huỷ đơn</button>` : ''}
        </div></td>
      </tr>`), 'Không có đơn nào'));
  };

  const load = async () => {
    const [list, b] = await Promise.all([api('/leaves'), api('/leaves/balance')]);
    leaves = list;
    render(root.querySelector('[data-balance]'), [['Phép năm được hưởng', b.total], ['Đã dùng', b.used], ['Đang chờ duyệt', b.pending], ['Còn lại', b.remaining]]
      .map(([label, value]) => kpi(label, value)));
    draw();
  };

  onAction(root, {
    filter: (id, button) => { filter = button.dataset.key; draw(); },
    add: () => {
      formDialog({
        title: 'Tạo đơn nghỉ',
        submitText: 'Gửi đơn',
        fields: [
          { name: 'type', label: 'Loại nghỉ', type: 'select', options: options(LEAVE_TYPES), full: true },
          { name: 'from', label: 'Từ ngày', type: 'date', value: today() },
          { name: 'to', label: 'Đến ngày', type: 'date', value: today() },
          { name: 'reason', label: 'Lý do', type: 'textarea', full: true }
        ],
        onSubmit: async (values) => {
          await api('/leaves', { method: 'POST', body: values });
          toast('Đã gửi đơn');
          await load();
        }
      });
    },
    remove: async (id) => {
      if (!(await confirmDialog('Bạn chắc chắn muốn huỷ đơn này?'))) return;
      await api(`/leaves/${id}`, { method: 'DELETE' });
      toast('Đã huỷ đơn');
      await load();
    }
  });
  await load();
}
