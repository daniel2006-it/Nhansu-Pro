// Quản trị > Cài đặt: thông tin công ty, phòng ban, đổi mật khẩu
import { api } from '/shared/js/api.js';
import { html, render, onAction, toast, table, inputField, bindForm, formDialog, confirmDialog } from '/shared/js/ui.js';
import { passwordCard, bindPasswordForm } from '/shared/js/password.js';

export default async function settingsPage(root) {
  const settings = await api('/settings');

  render(root, html`
    <header class="page-head"><div><h1>Cài đặt</h1><p class="muted">Thiết lập chung và tài khoản</p></div></header>
    <section class="card">
      <div class="card-head"><h2>Công ty và chấm công</h2></div>
      <form id="company">
        <div class="form-grid">
          ${inputField('companyName', 'Tên công ty', 'text', settings.companyName)}
          ${inputField('workStart', 'Giờ vào ca', 'time', settings.workStart)}
          ${inputField('lateAfter', 'Tính đi muộn sau', 'time', settings.lateAfter)}
          ${inputField('annualLeaveDays', 'Ngày phép năm', 'number', settings.annualLeaveDays)}
          ${inputField('insuranceRate', 'Tỷ lệ bảo hiểm nhân viên đóng (%)', 'number', settings.insuranceRate, { step: '0.1' })}
        </div>
        <div class="dialog-actions"><button class="button primary" type="submit">Lưu thiết lập</button></div>
      </form>
    </section>
    <section class="card">
      <div class="card-head"><h2>Phòng ban</h2><button class="button" data-action="addDepartment">+ Thêm phòng ban</button></div>
      <div data-departments></div>
    </section>
    ${passwordCard()}`);

  bindForm(root.querySelector('#company'), async (values) => {
    await api('/settings', { method: 'PUT', body: values });
    toast('Đã lưu thiết lập');
  });
  bindPasswordForm(root);

  let departments = [];
  const load = async () => {
    departments = await api('/departments');
    render(root.querySelector('[data-departments]'), table(['Tên phòng ban', 'Số nhân viên', ['', 'right']], departments.map((d) => html`
      <tr><td><strong>${d.name}</strong></td><td>${d.count}</td><td><div class="actions">
        <button class="button small outline" data-action="editDepartment" data-id="${d.id}">Đổi tên</button>
        <button class="button small danger" data-action="removeDepartment" data-id="${d.id}">Xoá</button>
      </div></td></tr>`)));
  };
  const departmentForm = (d) => formDialog({
    title: d ? 'Đổi tên phòng ban' : 'Thêm phòng ban',
    fields: [{ name: 'name', label: 'Tên phòng ban', value: d?.name, full: true }],
    onSubmit: async (values) => {
      await api(d ? `/departments/${d.id}` : '/departments', { method: d ? 'PUT' : 'POST', body: values });
      toast('Đã lưu');
      await load();
    }
  });
  onAction(root, {
    addDepartment: () => { departmentForm(); },
    editDepartment: (id) => { departmentForm(departments.find((d) => d.id === id)); },
    removeDepartment: async (id) => {
      if (!(await confirmDialog('Xoá phòng ban này?', 'Xoá'))) return;
      await api(`/departments/${id}`, { method: 'DELETE' });
      toast('Đã xoá');
      await load();
    }
  });
  await load();
}
