// Quản trị > Tổng quan
import { api } from '/shared/js/api.js';
import { html, render, onAction, toast, badge, table, kpi, formatDate, longDate, LEAVE_TYPES } from '/shared/js/ui.js';
import { openEmployeeForm } from './employees.js';
import { attendanceChart, payrollChart, leaveChart } from '/shared/js/charts.js';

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
  const { stats } = data;
  const max = Math.max(1, ...data.departments.map((d) => d.count));
  render(view, html`
    <header class="page-head">
      <div><h1>Tổng quan nhân sự</h1><p class="muted">${longDate(data.today)} · ${data.companyName}</p></div>
      <form class="toolbar" role="search">
        <input class="search" name="q" aria-label="Tìm nhân viên" placeholder="Tìm tên, mã nhân viên…">
        <button type="button" class="button primary" data-action="add">+ Thêm nhân viên</button>
      </form>
    </header>
    <section class="kpis">
      ${kpi('Tổng nhân viên', stats.total, `${stats.newThisMonth} người mới trong tháng`)}
      ${kpi('Có mặt hôm nay', stats.present, `Trong đó ${stats.late} người đi muộn`)}
      ${kpi('Nghỉ phép hôm nay', stats.onLeave, `${stats.pendingLeaves} đơn đang chờ duyệt`)}
      ${kpi('Vị trí đang tuyển', stats.openPositions, 'Xem ở mục Tuyển dụng')}
    </section>
    <div class="columns">
      <section class="card col-wide">
        <div class="card-head"><h2>Chuyên cần 10 ngày làm việc gần nhất</h2><a href="#/attendance">Chấm công</a></div>
        ${attendanceChart(data.charts.attendance)}
      </section>
      <section class="card col-narrow">
        <div class="card-head"><h2>Đơn chờ duyệt (${stats.pendingLeaves})</h2><a href="#/leaves">Xem tất cả</a></div>
        ${data.pending.length ? data.pending.map((l) => html`
          <div class="list-row">
            <div><strong>${l.fullName}</strong><div class="muted small">${LEAVE_TYPES[l.type]} · ${formatDate(l.from)}${l.to !== l.from ? ` – ${formatDate(l.to)}` : ''}</div></div>
            <div class="actions">
              <button class="button small outline" data-action="approve" data-id="${l.id}">Duyệt</button>
              <button class="button small danger" data-action="reject" data-id="${l.id}">Từ chối</button>
            </div>
          </div>`) : html`<p class="muted">Không có đơn nào đang chờ.</p>`}
      </section>
    </div>
    <div class="columns">
      <section class="card col-wide">
        <div class="card-head"><h2>Quỹ lương theo tháng</h2><a href="#/payroll">Bảng lương</a></div>
        ${payrollChart(data.charts.payroll)}
      </section>
      <section class="card col-narrow">
        <div class="card-head"><h2>Nghỉ phép theo loại</h2><a href="#/leaves">Nghỉ phép</a></div>
        ${leaveChart(data.charts.leaves)}
      </section>
    </div>
    <section class="card">
      <div class="card-head"><h2>Nhân sự theo phòng ban</h2></div>
      <div class="bars">${data.departments.map((d) => html`
        <div class="bar-row"><span>${d.name}</span><progress class="bar" max="${max}" value="${d.count}" aria-label="${d.name}"></progress><strong class="right">${d.count}</strong></div>`)}
      </div>
    </section>
    <section class="card">
      <div class="card-head"><h2>Danh sách nhân viên</h2><a href="#/employees">Xem tất cả ${stats.total}</a></div>
      ${table(['Mã NV', 'Họ tên', 'Phòng ban', 'Chức danh', 'Trạng thái'], data.recent.map((e) => html`
        <tr><td class="muted">${e.code}</td><td><strong>${e.fullName}</strong></td><td>${e.departmentName}</td><td>${e.position}</td><td>${badge(e.displayStatus)}</td></tr>`))}
    </section>`);

  view.querySelector('form').addEventListener('submit', (event) => {
    event.preventDefault();
    location.hash = `#/employees?q=${encodeURIComponent(event.target.elements.q.value)}`;
  });
  const decide = async (id, status) => {
    await api(`/leaves/${id}/decision`, { method: 'PUT', body: { status } });
    toast(status === 'approved' ? 'Đã duyệt đơn' : 'Đã từ chối đơn');
    await ctx.refreshBadge();
    await draw();
  };
  onAction(view, {
    add: () => openEmployeeForm(null, draw),
    approve: (id) => decide(id, 'approved'),
    reject: (id) => decide(id, 'rejected')
  });
}
