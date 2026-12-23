// Trang Tuyển dụng (quản trị)
import { api } from '/shared/js/api.js';
import { html, raw, render, onAction, toast, badge, table, formDialog, confirmDialog, options } from '/shared/js/ui.js';

const STAGES = { new: 'Mới ứng tuyển', screening: 'Sàng lọc', interview: 'Phỏng vấn', offer: 'Đề nghị', hired: 'Nhận việc', rejected: 'Loại' };

export default async function recruitmentPage(root) {
  let jobs = [];
  let candidates = [];
  render(root, html`
    <header class="page-head">
      <div><h1>Tuyển dụng</h1><p class="muted" data-subtitle></p></div>
      <div class="toolbar">
        <button class="button" data-action="addJob">+ Thêm vị trí</button>
        <button class="button primary" data-action="addCandidate">+ Thêm ứng viên</button>
      </div>
    </header>
    <section class="card"><div class="card-head"><h2>Vị trí tuyển dụng</h2></div><div data-jobs></div></section>
    <div class="kanban" data-board></div>`);

  const draw = () => {
    root.querySelector('[data-subtitle]').textContent = `${jobs.filter((j) => j.status === 'open').length} vị trí đang mở · ${candidates.length} ứng viên`;
    render(root.querySelector('[data-jobs]'), table(['Vị trí', 'Phòng ban', 'Số lượng', 'Ứng viên', 'Trạng thái', ['', 'right']], jobs.map((j) => html`
      <tr><td><strong>${j.title}</strong></td><td>${j.departmentName}</td><td>${j.quantity}</td>
        <td>${candidates.filter((c) => c.jobId === j.id).length}</td><td>${badge(j.status)}</td>
        <td><div class="actions">
          <button class="button small outline" data-action="editJob" data-id="${j.id}">Sửa</button>
          <button class="button small danger" data-action="removeJob" data-id="${j.id}">Xoá</button>
        </div></td></tr>`), 'Chưa có vị trí nào'));

    render(root.querySelector('[data-board]'), Object.entries(STAGES).map(([stage, label]) => {
      const list = candidates.filter((c) => c.stage === stage);
      return html`
        <section class="kanban-col">
          <div class="kanban-title"><span>${label}</span><span>${list.length}</span></div>
          ${list.map((c) => html`
            <article class="candidate">
              <div><strong>${c.name}</strong><div class="muted small">${jobs.find((j) => j.id === c.jobId)?.title}</div>
                ${c.note ? html`<div class="small">${c.note}</div>` : ''}</div>
              <select data-stage="${c.id}" aria-label="Giai đoạn của ${c.name}">
                ${Object.entries(STAGES).map(([value, text]) => html`<option value="${value}" ${value === c.stage ? raw('selected') : ''}>${text}</option>`)}
              </select>
              <div class="actions">
                <button class="button small" data-action="editCandidate" data-id="${c.id}">Sửa</button>
                <button class="button small danger" data-action="removeCandidate" data-id="${c.id}">Xoá</button>
              </div>
            </article>`)}
        </section>`;
    }));
  };

  const load = async () => {
    ({ jobs, candidates } = await api('/recruitment'));
    draw();
  };
  const save = async (kind, id, body) => {
    await api(`/recruitment/${kind}${id ? `/${id}` : ''}`, { method: id ? 'PUT' : 'POST', body });
    toast('Đã lưu');
    await load();
  };

  const jobForm = async (job) => {
    const departments = await api('/departments');
    formDialog({
      title: job ? 'Sửa vị trí' : 'Thêm vị trí tuyển dụng',
      fields: [
        { name: 'title', label: 'Tên vị trí', value: job?.title, full: true },
        { name: 'departmentId', label: 'Phòng ban', type: 'select', value: job?.departmentId, options: departments.map((d) => ({ value: d.id, label: d.name })) },
        { name: 'quantity', label: 'Số lượng', type: 'number', min: 1, value: job?.quantity || 1 },
        { name: 'status', label: 'Trạng thái', type: 'select', value: job?.status || 'open', options: [{ value: 'open', label: 'Đang tuyển' }, { value: 'closed', label: 'Đã đóng' }] }
      ],
      onSubmit: (values) => save('jobs', job?.id, values)
    });
  };

  const candidateForm = (c) => {
    if (!jobs.length) return toast('Hãy thêm vị trí tuyển dụng trước', true);
    formDialog({
      title: c ? 'Sửa ứng viên' : 'Thêm ứng viên',
      fields: [
        { name: 'name', label: 'Họ tên', value: c?.name },
        { name: 'jobId', label: 'Vị trí ứng tuyển', type: 'select', value: c?.jobId, options: jobs.map((j) => ({ value: j.id, label: j.title })) },
        { name: 'email', label: 'Email', type: 'email', value: c?.email, required: false },
        { name: 'phone', label: 'Số điện thoại', value: c?.phone, required: false },
        { name: 'stage', label: 'Giai đoạn', type: 'select', value: c?.stage || 'new', options: options(STAGES) },
        { name: 'note', label: 'Ghi chú', type: 'textarea', value: c?.note, required: false, full: true }
      ],
      onSubmit: (values) => save('candidates', c?.id, values)
    });
  };

  const remove = async (kind, id, name) => {
    if (!(await confirmDialog(`Xoá "${name}"?`, 'Xoá'))) return;
    await api(`/recruitment/${kind}/${id}`, { method: 'DELETE' });
    toast('Đã xoá');
    await load();
  };

  root.addEventListener('change', async (event) => {
    const id = Number(event.target.dataset.stage);
    if (!id) return;
    const c = candidates.find((x) => x.id === id);
    try {
      await save('candidates', id, { ...c, stage: event.target.value });
    } catch (error) {
      toast(error.message, true);
      draw();
    }
  });
  onAction(root, {
    addJob: () => jobForm(),
    editJob: (id) => jobForm(jobs.find((j) => j.id === id)),
    removeJob: (id) => remove('jobs', id, jobs.find((j) => j.id === id).title),
    addCandidate: () => { candidateForm(); },
    editCandidate: (id) => { candidateForm(candidates.find((c) => c.id === id)); },
    removeCandidate: (id) => remove('candidates', id, candidates.find((c) => c.id === id).name)
  });
  await load();
}
