// Biểu đồ tự vẽ bằng HTML + CSS, không dùng thư viện ngoài
import { html, table, money, formatDate, formatMonth, LEAVE_TYPES } from './ui.js';

const ATTENDANCE = [['ontime', 'Đúng giờ'], ['late', 'Đi muộn'], ['leave', 'Nghỉ phép'], ['absent', 'Vắng']];

const legend = (items) => html`<div class="legend">${items.map(([key, label]) => html`<span><i class="swatch ${key}"></i>${label}</span>`)}</div>`;

// Cho người đọc xem lại đúng con số (và dùng được khi không phân biệt được màu)
const dataTable = (headers, rows) => html`<details class="chart-data"><summary>Xem số liệu dạng bảng</summary>${table(headers, rows)}</details>`;

// Cột chồng: chuyên cần từng ngày
export function attendanceChart(days) {
  const max = Math.max(1, ...days.map((d) => ATTENDANCE.reduce((sum, [key]) => sum + d[key], 0)));
  return html`
    ${legend(ATTENDANCE)}
    <div class="chart">
      ${days.map((d) => {
        const total = ATTENDANCE.reduce((sum, [key]) => sum + d[key], 0);
        const summary = ATTENDANCE.map(([key, label]) => `${label} ${d[key]}`).join(', ');
        return html`
          <div class="chart-col" tabindex="0" aria-label="Ngày ${formatDate(d.date)}: ${summary}">
            <div class="chart-plot">
              <span class="chart-value">${d.ontime + d.late}</span>
              <div class="chart-stack" style="height: ${(total / max) * 100}%">
                ${ATTENDANCE.map(([key]) => (d[key] ? html`<span class="${key}" style="flex-grow: ${d[key]}"></span>` : ''))}
              </div>
            </div>
            <span class="chart-label">${formatDate(d.date).slice(0, 5)}</span>
            <div class="chart-tip" aria-hidden="true"><strong>${formatDate(d.date)}</strong>${ATTENDANCE.map(([key, label]) => html`<span><i class="swatch ${key}"></i>${label}: ${d[key]}</span>`)}</div>
          </div>`;
      })}
    </div>
    <p class="muted small">Số trên mỗi cột là số người có đi làm (đúng giờ + đi muộn).</p>
    ${dataTable(['Ngày', ...ATTENDANCE.map(([, label]) => [label, 'right'])], days.map((d) => html`
      <tr><td>${formatDate(d.date)}</td>${ATTENDANCE.map(([key]) => html`<td class="right">${d[key]}</td>`)}</tr>`))}`;
}

// 338512000 -> "338,5 tr"; 1200000000 -> "1,2 tỷ"
const shortMoney = (n) => {
  const [value, unit] = n >= 1e9 ? [n / 1e9, 'tỷ'] : [n / 1e6, 'tr'];
  return `${value.toLocaleString('vi-VN', { maximumFractionDigits: 1 })} ${unit}`;
};

// Cột đơn: quỹ lương theo tháng
export function payrollChart(months) {
  const max = Math.max(1, ...months.map((m) => m.total || 0));
  const note = (m) => (m.status === 'draft' ? 'tạm tính' : m.status ? '' : 'chưa tính');
  return html`
    <div class="chart">
      ${months.map((m) => {
        const label = m.total === null ? 'chưa tính' : `${money(m.total)}${m.status === 'draft' ? ' (tạm tính)' : ''}`;
        return html`
          <div class="chart-col" tabindex="0" aria-label="Tháng ${formatMonth(m.month)}: ${label}">
            <div class="chart-plot">
              <span class="chart-value">${m.total === null ? '—' : shortMoney(m.total)}</span>
              <div class="chart-bar ${m.status === 'draft' ? 'draft' : ''}" style="height: ${((m.total || 0) / max) * 100}%"></div>
            </div>
            <span class="chart-label">T${Number(m.month.slice(5))}/${m.month.slice(2, 4)}<small>${note(m)}</small></span>
            <div class="chart-tip" aria-hidden="true"><strong>Tháng ${formatMonth(m.month)}</strong><span>${label}</span></div>
          </div>`;
      })}
    </div>
    <p class="muted small">Tổng thực nhận của toàn công ty.${months.some((m) => m.status === 'draft') ? ' Cột sọc là bảng lương chưa chốt.' : ''}</p>`;
}

// Thanh ngang: số ngày nghỉ theo loại, tách đã duyệt / chờ duyệt
export function leaveChart(types) {
  const max = Math.max(1, ...types.map((t) => t.approved + t.pending));
  return html`
    ${legend([['approved', 'Đã duyệt'], ['pending', 'Chờ duyệt']])}
    <div class="hbars">
      ${types.map((t) => html`
        <div class="hbar-row" title="${LEAVE_TYPES[t.type]}: ${t.approved} ngày đã duyệt, ${t.pending} ngày chờ duyệt">
          <span>${LEAVE_TYPES[t.type]}</span>
          <div class="hbar-track">
            ${t.approved ? html`<span class="approved" style="width: ${(t.approved / max) * 100}%"></span>` : ''}
            ${t.pending ? html`<span class="pending" style="width: ${(t.pending / max) * 100}%"></span>` : ''}
          </div>
          <span class="hbar-value"><strong>${t.approved}</strong>${t.pending ? html` <span class="muted">+${t.pending}</span>` : ''}</span>
        </div>`)}
    </div>
    <p class="muted small">Đơn vị: ngày làm việc, tính từ 12 tháng trước đến nay.</p>`;
}
