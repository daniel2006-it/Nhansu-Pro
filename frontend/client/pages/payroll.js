// Nhân viên > Phiếu lương của tôi
import { api } from '/shared/js/api.js';
import { html, render, onAction, details, money, formatDate, formatMonth } from '/shared/js/ui.js';
import { showPayslip } from '/shared/js/payslip.js';

export default async function payrollPage(root) {
  const [slips, { companyName }] = await Promise.all([api('/payroll/me'), api('/settings')]);
  render(root, html`
    <header class="page-head"><div><h1>Phiếu lương của tôi</h1><p class="muted">Chỉ hiển thị các tháng đã chi trả</p></div></header>
    ${slips.length ? slips.map((s, index) => html`
      <section class="card">
        <div class="card-head"><h2>Tháng ${formatMonth(s.month)}</h2><strong class="kpi-value">${money(s.net)}</strong></div>
        ${details([['Lương cơ bản', money(s.baseSalary)], ['Ngày công', `${s.paidDays}/${s.standardDays}`], ['Lương theo công', money(s.earned)], ['Phụ cấp', money(s.allowance)],
          ['Thưởng', money(s.bonus)], ['Bảo hiểm', `− ${money(s.insurance)}`], ['Khấu trừ khác', `− ${money(s.deduction)}`], ['Ngày chi trả', formatDate(s.paidAt)]])}
        <div class="dialog-actions"><button class="button outline" data-action="payslip" data-id="${index}">Xem và in phiếu lương</button></div>
      </section>`) : html`<section class="card empty">Chưa có phiếu lương nào.</section>`}`);

  onAction(root, {
    payslip: (index) => showPayslip(slips[index], { companyName, month: slips[index].month, status: 'paid', paidAt: slips[index].paidAt })
  });
}
