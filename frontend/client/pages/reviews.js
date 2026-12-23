// Nhân viên > Kết quả đánh giá của tôi (chỉ xem)
import { api } from '/shared/js/api.js';
import { html, render, table, stars } from '/shared/js/ui.js';

export default async function reviewsPage(root) {
  const reviews = await api('/reviews');
  render(root, html`
    <header class="page-head"><div><h1>Đánh giá</h1><p class="muted">Kết quả đánh giá của bạn</p></div></header>
    <section class="card">
      ${table(['Kỳ', 'Điểm', 'Nhận xét', 'Người đánh giá'], reviews.map((r) => html`
        <tr><td class="nowrap">${r.period}</td><td>${stars(r.score)}</td><td>${r.comment}</td><td>${r.reviewer}</td></tr>`), 'Chưa có đánh giá nào')}
    </section>`);
}
