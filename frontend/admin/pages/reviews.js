// Quản trị > Đánh giá nhân viên
import { api } from '/shared/js/api.js';
import { html, render, onAction, toast, table, stars, formDialog, confirmDialog, thisMonth } from '/shared/js/ui.js';

export default async function reviewsPage(root) {
  let reviews = [];
  render(root, html`
    <header class="page-head">
      <div><h1>Đánh giá</h1><p class="muted">Chấm điểm và nhận xét nhân viên theo kỳ</p></div>
      <button class="button primary" data-action="add">+ Thêm đánh giá</button>
    </header>
    <section class="card" data-list></section>`);

  const load = async () => {
    reviews = await api('/reviews');
    render(root.querySelector('[data-list]'), table(['Nhân viên', 'Kỳ', 'Điểm', 'Nhận xét', 'Người đánh giá', ['', 'right']], reviews.map((r) => html`
      <tr><td><strong>${r.fullName}</strong><div class="muted small">${r.code} · ${r.departmentName}</div></td>
        <td class="nowrap">${r.period}</td><td>${stars(r.score)}</td><td>${r.comment}</td><td>${r.reviewer}</td>
        <td><div class="actions">
          <button class="button small outline" data-action="edit" data-id="${r.id}">Sửa</button>
          <button class="button small danger" data-action="remove" data-id="${r.id}">Xoá</button>
        </div></td></tr>`), 'Chưa có đánh giá nào'));
  };

  const form = async (review) => {
    const employees = (await api('/employees')).filter((e) => e.status !== 'resigned' || e.id === review?.employeeId);
    const month = thisMonth();
    formDialog({
      title: review ? 'Sửa đánh giá' : 'Thêm đánh giá',
      fields: [
        { name: 'employeeId', label: 'Nhân viên', type: 'select', full: true, value: review?.employeeId, options: employees.map((e) => ({ value: e.id, label: `${e.code} - ${e.fullName}` })) },
        { name: 'period', label: 'Kỳ đánh giá', value: review?.period || `Quý ${Math.ceil(Number(month.slice(5)) / 3)}/${month.slice(0, 4)}` },
        { name: 'score', label: 'Điểm', type: 'select', value: review?.score || 4, options: [5, 4, 3, 2, 1].map((n) => ({ value: n, label: `${n} sao` })) },
        { name: 'comment', label: 'Nhận xét', type: 'textarea', value: review?.comment, full: true }
      ],
      onSubmit: async (values) => {
        await api(review ? `/reviews/${review.id}` : '/reviews', { method: review ? 'PUT' : 'POST', body: values });
        toast('Đã lưu đánh giá');
        await load();
      }
    });
  };

  onAction(root, {
    add: () => form(),
    edit: (id) => form(reviews.find((r) => r.id === id)),
    remove: async (id) => {
      if (!(await confirmDialog('Xoá đánh giá này?', 'Xoá'))) return;
      await api(`/reviews/${id}`, { method: 'DELETE' });
      toast('Đã xoá');
      await load();
    }
  });
  await load();
}
