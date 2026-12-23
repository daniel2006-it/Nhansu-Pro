// Nhân viên > Chấm công của tôi
import { api } from '/shared/js/api.js';
import { html, render, onAction, toast, badge, table, longDate, today, thisMonth } from '/shared/js/ui.js';

export default async function attendancePage(root) {
  render(root, html`
    <header class="page-head">
      <div><h1>Chấm công của tôi</h1><p class="muted">${longDate(today())}</p></div>
      <div class="toolbar" data-buttons></div>
    </header>
    <section class="card">
      <div class="card-head"><h2>Bảng công</h2><input type="month" name="month" aria-label="Chọn tháng" value="${thisMonth()}" max="${thisMonth()}"></div>
      <div data-list></div>
    </section>`);
  const input = root.querySelector('[name=month]');

  const load = async () => {
    const data = await api(`/attendance/me?month=${input.value || thisMonth()}`);
    const record = data.today;
    render(root.querySelector('[data-buttons]'), !record
      ? html`<button class="button primary large" data-action="checkIn">Chấm công vào</button>`
      : !record.checkOut
        ? html`<span class="muted">Đã vào lúc ${record.checkIn}</span><button class="button primary large" data-action="checkOut">Chấm công ra</button>`
        : html`<span class="badge green">Hôm nay: ${record.checkIn} – ${record.checkOut}</span>`);
    render(root.querySelector('[data-list]'), table(['Ngày', 'Giờ vào', 'Giờ ra', 'Trạng thái'], data.rows.map((r) => html`
      <tr><td>${longDate(r.date)}</td><td>${r.checkIn || '—'}</td><td>${r.checkOut || '—'}</td><td>${badge(r.status)}</td></tr>`), 'Chưa có dữ liệu trong tháng này'));
  };
  const check = async (path, message) => {
    await api(path, { method: 'POST' });
    toast(message);
    await load();
  };
  input.addEventListener('change', () => load().catch((e) => toast(e.message, true)));
  onAction(root, {
    checkIn: () => check('/attendance/check-in', 'Đã chấm công vào'),
    checkOut: () => check('/attendance/check-out', 'Đã chấm công ra')
  });
  await load();
}
