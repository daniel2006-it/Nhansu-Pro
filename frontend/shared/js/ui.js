// Hàm dùng chung cho giao diện

// ---- Chống XSS: mọi giá trị chèn vào html`` đều được mã hoá ----
class SafeHtml {
  constructor(value) { this.value = value; }
}
const escapeHtml = (v) => String(v).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const toHtml = (v) => {
  if (v instanceof SafeHtml) return v.value;
  if (Array.isArray(v)) return v.map(toHtml).join('');
  return v === null || v === undefined || v === false ? '' : escapeHtml(v);
};
export const raw = (value) => new SafeHtml(value); // chỉ dùng cho chuỗi do chính mã nguồn tạo ra
export const html = (strings, ...values) => new SafeHtml(strings.reduce((out, s, i) => out + s + (i < values.length ? toHtml(values[i]) : ''), ''));
export function render(element, content) { element.innerHTML = toHtml(content); }

// ---- Định dạng ----
export const money = (n) => `${Number(n || 0).toLocaleString('vi-VN')}\u00a0₫`;
const toDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
// Nhận ngày YYYY-MM-DD, hoặc mốc thời gian đầy đủ (có chữ T) thì đổi sang ngày theo giờ máy
export const formatDate = (s) => (s ? (s.includes('T') ? toDay(new Date(s)) : s).split('-').reverse().join('/') : '—');
export const formatMonth = (s) => s.split('-').reverse().join('/');
export const formatDateTime = (s) => {
  const d = new Date(s);
  return `${formatDate(toDay(d))} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const pad = (n) => String(n).padStart(2, '0');
export const today = () => toDay();
export const thisMonth = () => today().slice(0, 7);
export function longDate(s) {
  const [y, m, d] = s.split('-').map(Number);
  const weekday = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'][new Date(y, m - 1, d).getDay()];
  return `${weekday}, ${formatDate(s)}`;
}

// ---- Nhãn trạng thái ----
export const LEAVE_TYPES = { annual: 'Phép năm', sick: 'Nghỉ ốm', personal: 'Việc riêng', unpaid: 'Không lương', remote: 'Làm từ xa' };
const BADGES = {
  working: ['Đang làm', 'green'], probation: ['Thử việc', 'blue'], resigned: ['Đã nghỉ việc', ''], leave: ['Nghỉ phép', 'orange'],
  pending: ['Chờ duyệt', 'orange'], approved: ['Đã duyệt', 'green'], rejected: ['Từ chối', 'red'],
  ontime: ['Đúng giờ', 'green'], late: ['Đi muộn', 'orange'], absent: ['Vắng', 'red'], none: ['Chưa chấm', ''], weekend: ['Ngày nghỉ', ''],
  draft: ['Bản nháp', 'orange'], paid: ['Đã chi trả', 'green'], open: ['Đang tuyển', 'green'], closed: ['Đã đóng', '']
};
export const badge = (key) => html`<span class="badge ${BADGES[key]?.[1]}">${BADGES[key]?.[0] || key}</span>`;
export const options = (map) => Object.entries(map).map(([value, label]) => ({ value, label }));

export const table = (headers, rows, emptyText = 'Chưa có dữ liệu') => html`
  <div class="table-wrap"><table>
    <thead><tr>${headers.map((h) => (Array.isArray(h) ? html`<th class="${h[1]}">${h[0]}</th>` : html`<th>${h}</th>`))}</tr></thead>
    <tbody>${rows.length ? rows : html`<tr><td class="empty" colspan="${headers.length}">${emptyText}</td></tr>`}</tbody>
  </table></div>`;

// ---- Thành phần dùng ở nhiều trang ----
export const kpi = (label, value, note) => html`
  <div class="card kpi"><div class="muted">${label}</div><div class="kpi-value">${value}</div>${note === undefined ? '' : html`<div class="muted small">${note}</div>`}</div>`;
export const stars = (score) => html`<span class="stars" role="img" aria-label="${score} trên 5 sao">${'★'.repeat(score)}${'☆'.repeat(5 - score)}</span>`;
export const details = (rows) => html`<dl class="details">${rows.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>`;

// Ô nhập nằm ngay trên trang (không phải trong hộp thoại)
export const inputField = (name, label, type, value = '', extra = {}) => html`
  <label class="field">${label}<input name="${name}" type="${type}" value="${value}" required
    ${extra.step ? html`step="${extra.step}"` : ''} ${extra.autocomplete ? html`autocomplete="${extra.autocomplete}"` : ''}></label>`;

export function bindForm(form, handler) {
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      await handler(Object.fromEntries(new FormData(form)), form);
    } catch (error) {
      toast(error.message, true);
    }
  });
}

// ---- Phân trang và sắp xếp (làm ở trình duyệt) ----
export function paginate(list, page, pageSize) {
  const pages = Math.max(1, Math.ceil(list.length / pageSize));
  const current = Math.min(Math.max(1, page), pages);
  const start = (current - 1) * pageSize;
  return {
    rows: list.slice(start, start + pageSize), page: current, pages, total: list.length,
    from: list.length ? start + 1 : 0, to: Math.min(start + pageSize, list.length)
  };
}

// Thanh chuyển trang: nút dùng data-action="page", ô chọn số dòng có name="pageSize"
export const pager = (info, pageSize) => {
  const button = (label, target, name) => html`<button type="button" class="button small" data-action="page" data-id="${target}"
    aria-label="${name}" ${target < 1 || target > info.pages || target === info.page ? raw('disabled') : ''}>${label}</button>`;
  return html`
    <div class="pager">
      <label class="pager-size">Số dòng
        <select name="pageSize">${[10, 20, 50].map((n) => html`<option value="${n}" ${n === pageSize ? raw('selected') : ''}>${n}</option>`)}</select>
      </label>
      <span class="muted">${info.from}–${info.to} trong ${info.total}</span>
      <nav class="pager-buttons" aria-label="Phân trang">
        ${button('«', 1, 'Trang đầu')}${button('‹ Trước', info.page - 1, 'Trang trước')}
        <span class="pager-now">Trang ${info.page}/${info.pages}</span>
        ${button('Sau ›', info.page + 1, 'Trang sau')}${button('»', info.pages, 'Trang cuối')}
      </nav>
    </div>`;
};

// Tiêu đề cột bấm được để sắp xếp. sort = { key, dir: 1 tăng | -1 giảm }
export const sortHeader = (key, label, sort) => {
  const active = sort.key === key;
  const state = !active ? '' : sort.dir > 0 ? ', đang tăng dần' : ', đang giảm dần';
  return html`<button type="button" class="sort ${active ? 'active' : ''}" data-action="sort" data-key="${key}" aria-label="Sắp xếp theo ${label}${state}">
    ${label} <span aria-hidden="true">${!active ? '↕' : sort.dir > 0 ? '▲' : '▼'}</span></button>`;
};

// ---- Thông báo ----
let toastTimer;
export function toast(message, isError = false) {
  const box = document.getElementById('toast');
  box.textContent = message;
  box.className = `toast show${isError ? ' error' : ''}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.className = 'toast'; }, 4000);
}

// ---- Bắt sự kiện bấm nút theo thuộc tính data-action ----
export function onAction(root, handlers) {
  root.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action]');
    if (!button || !root.contains(button) || !handlers[button.dataset.action]) return;
    button.disabled = true;
    try {
      await handlers[button.dataset.action](Number(button.dataset.id), button);
    } catch (error) {
      toast(error.message, true);
    } finally {
      button.disabled = false;
    }
  });
}

// ---- Hộp thoại ----
function openDialog(content) {
  const dialog = document.createElement('dialog');
  render(dialog, content);
  document.body.append(dialog);
  dialog.addEventListener('close', () => dialog.remove());
  dialog.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) dialog.close(); });
  dialog.showModal();
  return dialog;
}

function fieldHtml(f) {
  const value = f.value ?? '';
  const required = f.required === false ? '' : 'required';
  let input;
  if (f.type === 'select') {
    input = html`<select name="${f.name}" ${raw(required)}>${f.options.map((o) => html`<option value="${o.value}" ${String(o.value) === String(value) ? raw('selected') : ''}>${o.label}</option>`)}</select>`;
  } else if (f.type === 'textarea') {
    input = html`<textarea name="${f.name}" maxlength="500" ${raw(required)}>${value}</textarea>`;
  } else {
    input = html`<input name="${f.name}" type="${f.type || 'text'}" value="${value}" ${raw(required)}
      ${f.min !== undefined ? html`min="${f.min}"` : ''} ${f.max !== undefined ? html`max="${f.max}"` : ''} ${f.step ? html`step="${f.step}"` : ''}>`;
  }
  return html`<label class="field ${f.full ? 'full' : ''}">${f.label}${input}</label>`;
}

export function formDialog({ title, fields, submitText = 'Lưu', onSubmit }) {
  const dialog = openDialog(html`
    <form>
      <h2>${title}</h2>
      <div class="form-grid">${fields.map(fieldHtml)}</div>
      <div class="form-message" role="alert"></div>
      <div class="dialog-actions">
        <button type="button" class="button" data-close>Huỷ</button>
        <button type="submit" class="button primary">${submitText}</button>
      </div>
    </form>`);
  const form = dialog.querySelector('form');
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const submit = form.querySelector('[type=submit]');
    submit.disabled = true;
    try {
      await onSubmit(Object.fromEntries(new FormData(form)));
      dialog.close();
    } catch (error) {
      form.querySelector('.form-message').textContent = error.message;
      submit.disabled = false;
    }
  });
}

// actions: nút bổ sung nằm cùng hàng với nút Đóng
export function infoDialog(title, content, actions = '') {
  return openDialog(html`<h2>${title}</h2>${content}<div class="dialog-actions"><button type="button" class="button" data-close>Đóng</button>${actions}</div>`);
}

export function confirmDialog(message, okText = 'Đồng ý') {
  return new Promise((resolve) => {
    const dialog = openDialog(html`<h2>Xác nhận</h2><p>${message}</p>
      <div class="dialog-actions">
        <button type="button" class="button" data-close>Huỷ</button>
        <button type="button" class="button primary" data-ok>${okText}</button>
      </div>`);
    let answer = false;
    dialog.querySelector('[data-ok]').addEventListener('click', () => { answer = true; dialog.close(); });
    dialog.addEventListener('close', () => resolve(answer));
  });
}

// ---- Xuất CSV mở được bằng Excel ----
export function downloadCsv(filename, rows) {
  const cell = (v) => {
    let s = String(v ?? '');
    if (/^[=+\-@]/.test(s)) s = `'${s}`; // chặn công thức độc hại trong Excel
    return `"${s.replace(/"/g, '""')}"`;
  };
  const text = '﻿' + rows.map((r) => r.map(cell).join(',')).join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/csv;charset=utf-8' }));
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
