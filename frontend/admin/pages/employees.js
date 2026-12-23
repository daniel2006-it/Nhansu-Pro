// Trang Nhân viên (quản trị)
import { api } from '/shared/js/api.js';
import { html, render, onAction, toast, badge, table, money, formatDate, today, formDialog, infoDialog, confirmDialog, downloadCsv, paginate, pager, sortHeader } from '/shared/js/ui.js';

const STATUS = [{ value: 'working', label: 'Đang làm' }, { value: 'probation', label: 'Thử việc' }, { value: 'resigned', label: 'Đã nghỉ việc' }];

// So sánh đúng thứ tự tiếng Việt; "Họ tên" sắp theo TÊN (từ cuối) rồi mới đến họ
const collator = new Intl.Collator('vi', { numeric: true });
const givenName = (e) => e.fullName.trim().split(/\s+/).pop();
const STATUS_ORDER = ['working', 'probation', 'leave', 'resigned'];
const SORTERS = {
  code: (a, b) => collator.compare(a.code, b.code),
  fullName: (a, b) => collator.compare(givenName(a), givenName(b)) || collator.compare(a.fullName, b.fullName),
  departmentName: (a, b) => collator.compare(a.departmentName, b.departmentName),
  position: (a, b) => collator.compare(a.position, b.position),
  joinDate: (a, b) => a.joinDate.localeCompare(b.joinDate),
  status: (a, b) => STATUS_ORDER.indexOf(a.displayStatus) - STATUS_ORDER.indexOf(b.displayStatus)
};

// Dùng chung cho trang này và trang Tổng quan
export async function openEmployeeForm(employee, onSaved) {
  const departments = await api('/departments');
  const e = employee || { gender: 'Nam', status: 'probation', joinDate: today(), baseSalary: 10000000, allowance: 0, departmentId: departments[0]?.id };
  formDialog({
    title: employee ? `Sửa hồ sơ ${employee.code}` : 'Thêm nhân viên',
    fields: [
      { name: 'fullName', label: 'Họ và tên', value: e.fullName },
      { name: 'email', label: 'Email', type: 'email', value: e.email },
      { name: 'phone', label: 'Số điện thoại', value: e.phone, required: false },
      { name: 'gender', label: 'Giới tính', type: 'select', value: e.gender, options: ['Nam', 'Nữ', 'Khác'].map((g) => ({ value: g, label: g })) },
      { name: 'birthDate', label: 'Ngày sinh', type: 'date', value: e.birthDate, required: false },
      { name: 'address', label: 'Địa chỉ', value: e.address, required: false },
      { name: 'departmentId', label: 'Phòng ban', type: 'select', value: e.departmentId, options: departments.map((d) => ({ value: d.id, label: d.name })) },
      { name: 'position', label: 'Chức danh', value: e.position },
      { name: 'joinDate', label: 'Ngày vào làm', type: 'date', value: e.joinDate },
      { name: 'status', label: 'Trạng thái', type: 'select', value: e.status, options: STATUS },
      { name: 'baseSalary', label: 'Lương cơ bản (₫)', type: 'number', min: 0, value: e.baseSalary },
      { name: 'allowance', label: 'Phụ cấp (₫)', type: 'number', min: 0, value: e.allowance }
    ],
    onSubmit: async (values) => {
      const result = await api(employee ? `/employees/${employee.id}` : '/employees', { method: employee ? 'PUT' : 'POST', body: values });
      toast(employee ? 'Đã lưu hồ sơ' : `Đã thêm. Tài khoản: ${result.username} / mật khẩu: ${result.defaultPassword}`);
      await onSaved();
    }
  });
}

// Chèn dấu cách để Excel hiểu là chữ, không cắt mất số 0 đầu
const phoneText = (phone) => String(phone || '').replace(/^(0\d{3})(\d{3})(\d*)$/, '$1 $2 $3').trim();

function showProfile(e) {
  const rows = [
    ['Mã nhân viên', e.code], ['Phòng ban', e.departmentName], ['Chức danh', e.position], ['Ngày vào làm', formatDate(e.joinDate)],
    ['Email', e.email], ['Số điện thoại', e.phone || '—'], ['Giới tính', e.gender], ['Ngày sinh', formatDate(e.birthDate)],
    ['Địa chỉ', e.address || '—'], ['Lương cơ bản', money(e.baseSalary)], ['Phụ cấp', money(e.allowance)]
  ];
  const dialog = infoDialog(e.fullName, html`
    <dl class="details">${rows.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>
    <div class="dialog-actions"><button type="button" class="button" data-reset>Đặt lại mật khẩu</button></div>`);
  dialog.querySelector('[data-reset]').addEventListener('click', async () => {
    if (!(await confirmDialog(`Đặt lại mật khẩu của ${e.fullName} về mặc định?`))) return;
    try {
      toast((await api(`/employees/${e.id}/reset-password`, { method: 'POST' })).message);
      dialog.close();
    } catch (error) {
      toast(error.message, true);
    }
  });
}

export default async function employeesPage(root, { params, refreshBadge }) {
  let [employees, departments] = await Promise.all([api('/employees'), api('/departments')]);

  render(root, html`
    <header class="page-head">
      <div><h1>Nhân viên</h1><p class="muted" data-count></p></div>
      <div class="toolbar">
        <button class="button" data-action="export">Xuất Excel (CSV)</button>
        <button class="button primary" data-action="add">+ Thêm nhân viên</button>
      </div>
    </header>
    <section class="card">
      <div class="toolbar">
        <input class="search" name="q" aria-label="Tìm nhân viên" placeholder="Tìm tên, mã, email…" value="${params.get('q') || ''}">
        <select name="department" aria-label="Lọc phòng ban">
          <option value="">Tất cả phòng ban</option>
          ${departments.map((d) => html`<option value="${d.id}">${d.name}</option>`)}
        </select>
        <select name="status" aria-label="Lọc trạng thái">
          <option value="">Tất cả trạng thái</option>
          ${STATUS.map((s) => html`<option value="${s.value}">${s.label}</option>`)}
        </select>
      </div>
      <div data-list></div>
    </section>`);

  const q = root.querySelector('[name=q]');
  const department = root.querySelector('[name=department]');
  const status = root.querySelector('[name=status]');
  // Bỏ dấu tiếng Việt để tìm "nguyen" vẫn ra "Nguyễn"
  const plain = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();
  const filtered = () => employees.filter((e) =>
    plain(`${e.fullName} ${e.code} ${e.email}`).includes(plain(q.value.trim())) &&
    (!department.value || e.departmentId === Number(department.value)) &&
    (!status.value || e.status === status.value));

  const sort = { key: 'code', dir: 1 };
  let page = 1;
  let pageSize = 10;
  // Cùng giá trị thì xếp theo mã để thứ tự luôn ổn định
  const sorted = () => filtered().sort((a, b) => sort.dir * SORTERS[sort.key](a, b) || SORTERS.code(a, b));

  const draw = () => {
    const list = sorted();
    const info = paginate(list, page, pageSize);
    page = info.page;
    root.querySelector('[data-count]').textContent = `Hiển thị ${list.length} / ${employees.length} hồ sơ`;
    const columns = [['code', 'Mã NV'], ['fullName', 'Họ tên'], ['departmentName', 'Phòng ban'], ['position', 'Chức danh'], ['joinDate', 'Ngày vào'], ['status', 'Trạng thái']];
    const headers = [...columns.map(([key, label]) => sortHeader(key, label, sort)), ['Thao tác', 'right']];
    render(root.querySelector('[data-list]'), html`${table(headers, info.rows.map((e) => html`
      <tr>
        <td class="muted">${e.code}</td>
        <td><strong>${e.fullName}</strong><div class="muted small">${e.email}</div></td>
        <td>${e.departmentName}</td><td>${e.position}</td><td>${formatDate(e.joinDate)}</td><td>${badge(e.displayStatus)}</td>
        <td><div class="actions">
          <button class="button small" data-action="view" data-id="${e.id}">Xem</button>
          <button class="button small outline" data-action="edit" data-id="${e.id}">Sửa</button>
          <button class="button small danger" data-action="remove" data-id="${e.id}">Xoá</button>
        </div></td>
      </tr>`), 'Không tìm thấy nhân viên phù hợp')}${pager(info, pageSize)}`);
  };
  const reload = async () => {
    employees = await api('/employees');
    draw();
  };
  // Đổi điều kiện lọc thì quay về trang 1
  [q, department, status].forEach((el) => el.addEventListener('input', () => { page = 1; draw(); }));
  root.querySelector('[data-list]').addEventListener('change', (event) => {
    if (event.target.name !== 'pageSize') return;
    pageSize = Number(event.target.value);
    page = 1;
    draw();
  });
  const find = (id) => employees.find((e) => e.id === id);

  onAction(root, {
    sort: (id, button) => {
      const { key } = button.dataset;
      sort.dir = sort.key === key ? -sort.dir : 1;
      sort.key = key;
      page = 1;
      draw();
      root.querySelector(`[data-action=sort][data-key=${key}]`).focus(); // giữ vị trí bàn phím
    },
    page: (target) => { page = target; draw(); },
    add: () => openEmployeeForm(null, reload),
    view: (id) => { showProfile(find(id)); },
    edit: (id) => openEmployeeForm(find(id), reload),
    remove: async (id) => {
      const e = find(id);
      if (!(await confirmDialog(`Xoá ${e.fullName}? Tài khoản, chấm công, đơn nghỉ và đánh giá của người này sẽ bị xoá. Nếu họ chỉ nghỉ việc, hãy chọn "Sửa" và đổi trạng thái.`, 'Xoá'))) return;
      await api(`/employees/${id}`, { method: 'DELETE' });
      toast('Đã xoá nhân viên');
      await refreshBadge();
      await reload();
    },
    export: () => downloadCsv('nhan-vien.csv', [
      ['Mã NV', 'Họ tên', 'Email', 'Số điện thoại', 'Phòng ban', 'Chức danh', 'Ngày vào', 'Lương cơ bản', 'Phụ cấp'],
      ...sorted().map((e) => [e.code, e.fullName, e.email, phoneText(e.phone), e.departmentName, e.position, formatDate(e.joinDate), e.baseSalary, e.allowance])
    ])
  });
  draw();
}
