// Đánh giá nhân viên
const express = require('express');
const db = require('../utils/db');
const { listEmployees } = require('../utils/hr');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, text, number, findById } = require('../utils/validate');
const { logActivity, employeeLabel } = require('../utils/activity');

const router = express.Router();

function readForm(body = {}) {
  const employeeId = Number(body.employeeId);
  if (!db.read('employees').some((e) => e.id === employeeId)) throw new HttpError(400, 'Nhân viên không hợp lệ');
  return {
    employeeId,
    period: text(body.period, 'kỳ đánh giá', { max: 50 }),
    score: Math.round(number(body.score, 'Điểm', { min: 1, max: 5 })),
    comment: text(body.comment, 'nhận xét', { max: 500 })
  };
}

router.get('/', (req, res) => {
  const employees = listEmployees();
  let reviews = db.read('reviews');
  if (req.user.role !== 'admin') reviews = reviews.filter((r) => r.employeeId === req.user.employeeId);
  res.json(reviews.map((r) => {
    const e = employees.find((x) => x.id === r.employeeId);
    return { ...r, fullName: e?.fullName || '(đã xoá)', code: e?.code || '', departmentName: e?.departmentName || '' };
  }).reverse());
});

router.post('/', requireAdmin, (req, res) => {
  const reviews = db.read('reviews');
  const review = { id: db.nextId(reviews), ...readForm(req.body), reviewer: req.user.fullName, createdAt: new Date().toISOString() };
  reviews.push(review);
  db.write('reviews', reviews);
  logActivity(req.user, 'review', `Thêm đánh giá ${review.period} cho ${employeeLabel(review.employeeId)}: ${review.score}/5`);
  res.status(201).json(review);
});

router.put('/:id', requireAdmin, (req, res) => {
  const reviews = db.read('reviews');
  const review = findById(reviews, req.params.id, 'đánh giá');
  Object.assign(review, readForm(req.body));
  db.write('reviews', reviews);
  logActivity(req.user, 'review', `Sửa đánh giá ${review.period} của ${employeeLabel(review.employeeId)}: ${review.score}/5`);
  res.json(review);
});

router.delete('/:id', requireAdmin, (req, res) => {
  const reviews = db.read('reviews');
  const review = findById(reviews, req.params.id, 'đánh giá');
  db.write('reviews', reviews.filter((r) => r.id !== review.id));
  logActivity(req.user, 'review', `Xoá đánh giá ${review.period} của ${employeeLabel(review.employeeId)}`);
  res.json({ message: 'Đã xoá đánh giá' });
});

module.exports = router;
