// Tuyển dụng: vị trí đang tuyển và ứng viên (chỉ quản trị)
const express = require('express');
const db = require('../utils/db');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, text, number, oneOf, findById } = require('../utils/validate');
const { logActivity } = require('../utils/activity');

const router = express.Router();
router.use(requireAdmin);

const STAGES = ['new', 'screening', 'interview', 'offer', 'hired', 'rejected'];
const STAGE_LABELS = { new: 'Mới ứng tuyển', screening: 'Sàng lọc', interview: 'Phỏng vấn', offer: 'Đề nghị', hired: 'Nhận việc', rejected: 'Loại' };
const nameOf = (item) => item.title || `${item.name} (${STAGE_LABELS[item.stage]})`;

function readJob(body = {}) {
  const departmentId = Number(body.departmentId);
  if (!db.read('departments').some((d) => d.id === departmentId)) throw new HttpError(400, 'Phòng ban không hợp lệ');
  return {
    title: text(body.title, 'tên vị trí', { max: 100 }),
    departmentId,
    quantity: number(body.quantity, 'Số lượng', { min: 1, max: 999 }),
    status: oneOf(body.status, ['open', 'closed'], 'Trạng thái')
  };
}

function readCandidate(body = {}) {
  const jobId = Number(body.jobId);
  if (!db.read('jobs').some((j) => j.id === jobId)) throw new HttpError(400, 'Vị trí không hợp lệ');
  return {
    name: text(body.name, 'tên ứng viên', { max: 100 }),
    email: text(body.email, 'email', { required: false, max: 120 }),
    phone: text(body.phone, 'số điện thoại', { required: false, max: 20 }),
    jobId,
    stage: oneOf(body.stage, STAGES, 'Giai đoạn'),
    note: text(body.note, 'ghi chú', { required: false, max: 300 })
  };
}

router.get('/', (req, res) => {
  const departments = db.read('departments');
  const jobs = db.read('jobs').map((j) => ({ ...j, departmentName: departments.find((d) => d.id === j.departmentId)?.name || '' }));
  res.json({ jobs, candidates: db.read('candidates') });
});

// Tạo bộ 3 API thêm / sửa / xoá cho một bảng
function crud(path, table, read, label, beforeDelete) {
  router.post(path, (req, res) => {
    const list = db.read(table);
    const item = { id: db.nextId(list), ...read(req.body), createdAt: new Date().toISOString() };
    list.push(item);
    db.write(table, list);
    logActivity(req.user, 'recruitment', `Thêm ${label}: ${nameOf(item)}`);
    res.status(201).json(item);
  });
  router.put(`${path}/:id`, (req, res) => {
    const list = db.read(table);
    const item = findById(list, req.params.id, label);
    Object.assign(item, read(req.body));
    db.write(table, list);
    logActivity(req.user, 'recruitment', `Cập nhật ${label}: ${nameOf(item)}`);
    res.json(item);
  });
  router.delete(`${path}/:id`, (req, res) => {
    const list = db.read(table);
    const item = findById(list, req.params.id, label);
    beforeDelete?.(item);
    db.write(table, list.filter((x) => x.id !== item.id));
    logActivity(req.user, 'recruitment', `Xoá ${label}: ${nameOf(item)}`);
    res.json({ message: `Đã xoá ${label}` });
  });
}

crud('/jobs', 'jobs', readJob, 'vị trí', (job) => {
  if (db.read('candidates').some((c) => c.jobId === job.id)) throw new HttpError(409, 'Vị trí còn ứng viên, hãy đổi trạng thái sang "Đã đóng"');
});
crud('/candidates', 'candidates', readCandidate, 'ứng viên');

module.exports = router;
