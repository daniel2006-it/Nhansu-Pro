// Nhân viên > Tổng quan
import { api } from '/shared/js/api.js';
import { html, render, onAction, toast, badge, table, kpi, money, formatDate, formatMonth, longDate, LEAVE_TYPES } from '/shared/js/ui.js';

export default async function dashboard(root, ctx) {
  // Khung con mới cho mỗi lần vẽ lại để không gắn trùng sự kiện
  const draw = async () => {
    const data = await api('/dashboard');
    const view = document.createElement('div');
    view.className = 'page';
    drawView(view, data, ctx, draw);
    root.replaceChildren(view);
  };
  await draw();
}

function drawView(view, data, ctx, draw) {
  const hour = new Date().getHours();
  const greeting = hour < 11 ? 'Chào buổi sáng' : hour < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  const { record, balance, slip } = data;
  const status = !record ? 'Bạn chưa chấm công hôm nay' : record.checkOut ? `Đã ra lúc ${record.checkOut}` : `Đã vào lúc ${record.checkIn}`;
  render(view, html`
    <header class="page-head">
      <div><h1>${greeting}, ${ctx.user.fullName}</h1><p class="muted">${longDate(data.today)} · ${data.companyName}</p></div>
      <div class="toolbar">
        ${!record ? html`<button class="button primary large" data-action="checkIn">Chấm công vào</button>`
          : !record.checkOut ? html`<button class="button primary large" data-action="checkOut">Chấm công ra</button>` : ''}
        <a class="button" href="#/leaves">Xin nghỉ phép</a>
      </div>
    </header>
    <section class="kpis">
      ${kpi('Chấm công hôm nay', record ? record.checkIn : '—', status)}
      ${kpi('Phép năm còn lại', `${balance.remaining}/${balance.total}`, `${balance.pending} ngày đang chờ duyệt`)}
      ${kpi('Lương gần nhất', slip ? money(slip.net) : '—', slip ? `Tháng ${formatMonth(slip.month)}` : 'Chưa có phiếu lương')}
      ${kpi('Đồng nghiệp nghỉ hôm nay', data.awayToday.length, data.awayToday.slice(0, 3).join(', ') || 'Mọi người đều đi làm')}
    </section>
    <section class="card">
      <div class="card-head"><h2>Đơn gần đây của tôi</h2><a href="#/leaves">Xem tất cả</a></div>
      ${table(['Loại', 'Từ ngày', 'Đến ngày', 'Số ngày', 'Trạng thái'], data.myLeaves.map((l) => html`
        <tr><td>${LEAVE_TYPES[l.type]}</td><td>${formatDate(l.from)}</td><td>${formatDate(l.to)}</td><td>${l.days}</td><td>${badge(l.status)}</td></tr>`), 'Bạn chưa có đơn nào')}
    </section>`);

  const check = async (path, message) => {
    await api(path, { method: 'POST' });
    toast(message);
    await draw();
  };
  onAction(view, {
    checkIn: () => check('/attendance/check-in', 'Đã chấm công vào'),
    checkOut: () => check('/attendance/check-out', 'Đã chấm công ra')
  });
}
