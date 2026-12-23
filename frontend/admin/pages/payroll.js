// Quản trị > Bảng lương: tính, điều chỉnh, chốt chi trả, xuất CSV
import { api } from '/shared/js/api.js';
import { html, render, onAction, toast, badge, table, money, formatDate, formatMonth, thisMonth, pad, formDialog, confirmDialog, downloadCsv } from '/shared/js/ui.js';
import { showPayslip } from '/shared/js/payslip.js';

function lastMonth() {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() - 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export default async function payrollPage(root) {
  render(root, html`
    <header class="page-head">
      <div><h1>Bảng lương</h1><p class="muted">Thực nhận = lương theo ngày công + phụ cấp + thưởng − bảo hiểm − khấu trừ</p></div>
      <div class="toolbar">
        <input type="month" name="month" aria-label="Chọn tháng" value="${lastMonth()}" max="${thisMonth()}">
        <span class="toolbar" data-buttons></span>
      </div>
    </header>
    <section class="kpis" data-summary></section>
    <section class="card" data-list></section>`);
  const input = root.querySelector('[name=month]');
  const { companyName } = await api('/settings');
  let payroll = null;

  const load = async () => {
    const month = input.value || lastMonth();
    payroll = (await api(`/payroll?month=${month}`)).payroll;
    const draft = payroll?.status === 'draft';
    render(root.querySelector('[data-buttons]'), html`
      ${!payroll || draft ? html`<button class="button ${payroll ? '' : 'primary'}" data-action="generate">${payroll ? 'Tính lại' : 'Tính lương'}</button>` : ''}
      ${draft && month < thisMonth() ? html`<button class="button primary" data-action="pay">Chốt và chi trả</button>` : ''}
      ${payroll ? html`<button class="button" data-action="export">Xuất Excel (CSV)</button>` : ''}`);

    const items = payroll?.items || [];
    const sum = (key) => items.reduce((s, i) => s + i[key], 0);
    render(root.querySelector('[data-summary]'), payroll ? html`
      <div class="card kpi"><div class="muted">Tổng thực nhận</div><div class="kpi-value">${money(sum('net'))}</div></div>
      <div class="card kpi"><div class="muted">Bảo hiểm và khấu trừ</div><div class="kpi-value">${money(sum('insurance') + sum('deduction'))}</div></div>
      <div class="card kpi"><div class="muted">Số nhân viên</div><div class="kpi-value">${items.length}</div></div>
      <div class="card kpi"><div class="muted">Trạng thái</div><div class="kpi-value">${badge(payroll.status)}</div>
        <div class="muted small">${payroll.paidAt ? `Chi ngày ${formatDate(payroll.paidAt)}` : month === thisMonth() ? 'Tạm tính, tháng chưa kết thúc' : ''}</div></div>` : '');

    render(root.querySelector('[data-list]'), table(
      ['Nhân viên', ['Lương cơ bản', 'right'], ['Ngày công', 'right'], ['Phụ cấp', 'right'], ['Thưởng', 'right'], ['Bảo hiểm', 'right'], ['Khấu trừ', 'right'], ['Thực nhận', 'right'], ''],
      items.map((i) => html`
        <tr>
          <td><strong>${i.fullName}</strong><div class="muted small">${i.code} · ${i.department}</div></td>
          <td class="right nowrap">${money(i.baseSalary)}</td><td class="right">${i.paidDays}/${i.standardDays}</td>
          <td class="right nowrap">${money(i.allowance)}</td><td class="right nowrap">${money(i.bonus)}</td>
          <td class="right nowrap">${money(i.insurance)}</td><td class="right nowrap">${money(i.deduction)}</td>
          <td class="right nowrap"><strong>${money(i.net)}</strong></td>
          <td><div class="actions">
            <button class="button small outline" data-action="payslip" data-id="${i.employeeId}">Phiếu</button>
            ${draft ? html`<button class="button small" data-action="edit" data-id="${i.employeeId}">Sửa</button>` : ''}
          </div></td>
        </tr>`),
      `Chưa tính lương tháng ${formatMonth(month)}. Bấm "Tính lương".`));
  };
  input.addEventListener('change', () => load().catch((e) => toast(e.message, true)));

  onAction(root, {
    generate: async () => {
      await api('/payroll/generate', { method: 'POST', body: { month: input.value } });
      toast('Đã tính lương từ dữ liệu chấm công');
      await load();
    },
    pay: async () => {
      const { month } = payroll;
      if (!(await confirmDialog(`Chốt lương tháng ${formatMonth(month)}? Sau khi chốt sẽ không sửa được và nhân viên sẽ thấy phiếu lương.`, 'Chốt lương'))) return;
      await api(`/payroll/${month}/pay`, { method: 'POST' });
      toast('Đã chốt bảng lương');
      await load();
    },
    payslip: (id) => showPayslip(payroll.items.find((i) => i.employeeId === id), {
      companyName, month: payroll.month, status: payroll.status, paidAt: payroll.paidAt
    }),
    edit: (id) => {
      const item = payroll.items.find((i) => i.employeeId === id);
      const { month } = payroll;
      formDialog({
        title: `Điều chỉnh lương: ${item.fullName}`,
        fields: [
          { name: 'paidDays', label: `Ngày công (tối đa ${item.standardDays})`, type: 'number', min: 0, max: item.standardDays, step: '0.5', value: item.paidDays },
          { name: 'bonus', label: 'Thưởng (₫)', type: 'number', min: 0, value: item.bonus },
          { name: 'deduction', label: 'Khấu trừ khác (₫)', type: 'number', min: 0, value: item.deduction }
        ],
        onSubmit: async (values) => {
          await api(`/payroll/${month}/items/${id}`, { method: 'PUT', body: values });
          toast('Đã cập nhật');
          await load();
        }
      });
    },
    export: () => downloadCsv(`bang-luong-${payroll.month}.csv`, [
      ['Mã NV', 'Họ tên', 'Phòng ban', 'Lương cơ bản', 'Ngày công', 'Ngày chuẩn', 'Phụ cấp', 'Thưởng', 'Bảo hiểm', 'Khấu trừ', 'Thực nhận'],
      ...payroll.items.map((i) => [i.code, i.fullName, i.department, i.baseSalary, i.paidDays, i.standardDays, i.allowance, i.bonus, i.insurance, i.deduction, i.net])
    ])
  });
  await load();
}
