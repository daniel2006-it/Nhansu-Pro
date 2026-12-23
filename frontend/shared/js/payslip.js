// Phiếu lương: xem trước trong hộp thoại, in hoặc lưu PDF bằng hộp thoại in của trình duyệt
import { html, render, money, formatDate, formatMonth, infoDialog } from './ui.js';

const sheet = (slip, { companyName, month, status, paidAt }) => {
  const line = (label, value, className = '') => html`<tr class="${className}"><td>${label}</td><td class="right nowrap">${value}</td></tr>`;
  return html`
    <div class="payslip">
      <div class="payslip-head">
        <strong>${companyName}</strong>
        <h3>PHIẾU LƯƠNG THÁNG ${formatMonth(month)}</h3>
        ${status === 'draft' ? html`<div class="payslip-draft">BẢN TẠM TÍNH – CHƯA CHI TRẢ</div>` : ''}
      </div>
      <dl class="payslip-info">
        <div><dt>Họ và tên</dt><dd>${slip.fullName}</dd></div>
        <div><dt>Mã nhân viên</dt><dd>${slip.code}</dd></div>
        <div><dt>Phòng ban</dt><dd>${slip.department}</dd></div>
        <div><dt>Ngày công</dt><dd>${slip.paidDays}/${slip.standardDays}</dd></div>
      </dl>
      <table class="payslip-table">
        <tbody>
          ${line('Lương cơ bản', money(slip.baseSalary), 'muted')}
          ${line('Lương theo ngày công', money(slip.earned))}
          ${line('Phụ cấp', money(slip.allowance))}
          ${line('Thưởng', money(slip.bonus))}
          ${line(`Bảo hiểm (${slip.insuranceRate.toLocaleString('vi-VN')}% lương cơ bản)`, `− ${money(slip.insurance)}`)}
          ${line('Khấu trừ khác', `− ${money(slip.deduction)}`)}
          ${line('THỰC NHẬN', money(slip.net), 'payslip-total')}
        </tbody>
      </table>
      <p class="small">${paidAt ? `Ngày chi trả: ${formatDate(paidAt)}` : 'Chưa chi trả'}</p>
      <div class="payslip-sign">
        <div><strong>Người lập phiếu</strong><span>(Ký, ghi rõ họ tên)</span></div>
        <div><strong>Người nhận</strong><span>(Ký, ghi rõ họ tên)</span></div>
      </div>
    </div>`;
};

// Chỉ in riêng phiếu lương, ẩn phần còn lại của trang (xem @media print trong style.css)
function printSheet(content, fileName) {
  document.querySelector('.print-area')?.remove();
  const area = document.createElement('div');
  area.className = 'print-area';
  render(area, content);
  document.body.append(area);
  const title = document.title;
  document.title = fileName; // trình duyệt lấy tiêu đề làm tên file PDF gợi ý
  document.body.classList.add('printing');
  window.addEventListener('afterprint', () => {
    document.body.classList.remove('printing');
    document.title = title;
    area.remove();
  }, { once: true });
  window.print();
}

export function showPayslip(slip, info) {
  const content = sheet(slip, info);
  const dialog = infoDialog('Phiếu lương', html`
    ${content}
    <p class="muted small">Muốn lưu thành file: trong hộp thoại in, chọn máy in "Save as PDF" hoặc "Microsoft Print to PDF".</p>`,
    html`<button type="button" class="button primary" data-print>In / Lưu PDF</button>`);
  dialog.querySelector('[data-print]').addEventListener('click', () => printSheet(content, `Phieu-luong-${slip.code}-${info.month}`));
}
