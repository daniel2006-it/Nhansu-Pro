// Quản trị > Chấm công toàn công ty
import { api } from '/shared/js/api.js';
import { html, render, onAction, toast, badge, table, kpi, formatDate, longDate, today, formDialog } from '/shared/js/ui.js';

export default async function attendancePage(root) {
  render(root, html`
    <header class="page-head">
      <div><h1>Chấm công</h1><p class="muted" data-subtitle></p></div>
      <input type="date" name="date" aria-label="Chọn ngày" value="${today()}" max="${today()}">
    </header>
    <section class="kpis" data-summary></section>
    <section class="card" data-list></section>`);
  const input = root.querySelector('[name=date]');
  let data;

  const load = async () => {
    data = await api(`/attendance?date=${input.value || today()}`);
    root.querySelector('[data-subtitle]').textContent = `${longDate(data.date)} · Tính đi muộn sau ${data.lateAfter}`;
    const count = (...keys) => data.rows.filter((r) => keys.includes(r.status)).length;
    render(root.querySelector('[data-summary]'), [['Đúng giờ', count('ontime')], ['Đi muộn', count('late')], ['Nghỉ phép', count('leave')], ['Vắng / chưa chấm', count('absent', 'none')]]
      .map(([label, value]) => kpi(label, value)));
    render(root.querySelector('[data-list]'), table(['Mã NV', 'Họ tên', 'Phòng ban', 'Giờ vào', 'Giờ ra', 'Trạng thái', ['', 'right']], data.rows.map((r) => html`
      <tr><td class="muted">${r.code}</td><td><strong>${r.fullName}</strong></td><td>${r.departmentName}</td>
        <td>${r.checkIn || '—'}</td><td>${r.checkOut || '—'}</td><td>${badge(r.status)}</td>
        <td class="right"><button class="button small" data-action="edit" data-id="${r.employeeId}">Sửa</button></td></tr>`)));
  };
  input.addEventListener('change', () => load().catch((e) => toast(e.message, true)));
  onAction(root, {
    edit: (id) => {
      const row = data.rows.find((r) => r.employeeId === id);
      const date = data.date;
      formDialog({
        title: `${row.fullName} · ${formatDate(date)}`,
        fields: [
          { name: 'checkIn', label: 'Giờ vào (để trống = xoá công)', type: 'time', value: row.checkIn, required: false },
          { name: 'checkOut', label: 'Giờ ra', type: 'time', value: row.checkOut, required: false }
        ],
        onSubmit: async (values) => {
          await api('/attendance', { method: 'PUT', body: { ...values, employeeId: id, date } });
          toast('Đã cập nhật');
          await load();
        }
      });
    }
  });
  await load();
}
