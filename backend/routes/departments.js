// Quản lý phòng ban
const express = require('express');
const db = require('../utils/db');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, text, findById } = require('../utils/validate');
const { logActivity } = require('../utils/activity');

const router = express.Router();

function readName(body, departments, currentId) {
  const name = text(body?.name, 'tên phòng ban', { max: 80 });
  if (departments.some((d) => d.id !== currentId && d.name.toLowerCase() === name.toLowerCase())) {
    throw new HttpError(409, 'Phòng ban này đã tồn tại');
  }
  return name;
}

router.get('/', (req, res) => {
  const employees = db.read('employees').filter((e) => e.status !== 'resigned');
  res.json(db.read('departments').map((d) => ({ ...d, count: employees.filter((e) => e.departmentId === d.id).length })));
});

router.post('/', requireAdmin, (req, res) => {
  const departments = db.read('departments');
  const department = { id: db.nextId(departments), name: readName(req.body, departments) };
  departments.push(department);
  db.write('departments', departments);
  logActivity(req.user, 'department', `Thêm phòng ban "${department.name}"`);
  res.status(201).json(department);
});

router.put('/:id', requireAdmin, (req, res) => {
  const departments = db.read('departments');
  const department = findById(departments, req.params.id, 'phòng ban');
  const oldName = department.name;
  department.name = readName(req.body, departments, department.id);
  db.write('departments', departments);
  if (oldName !== department.name) logActivity(req.user, 'department', `Đổi tên phòng ban "${oldName}" thành "${department.name}"`);
  res.json(department);
});

router.delete('/:id', requireAdmin, (req, res) => {
  const departments = db.read('departments');
  const department = findById(departments, req.params.id, 'phòng ban');
  const inUse = db.read('employees').some((e) => e.departmentId === department.id) || db.read('jobs').some((j) => j.departmentId === department.id);
  if (inUse) throw new HttpError(409, 'Phòng ban còn nhân viên hoặc vị trí tuyển dụng, không thể xoá');
  db.write('departments', departments.filter((d) => d.id !== department.id));
  logActivity(req.user, 'department', `Xoá phòng ban "${department.name}"`);
  res.json({ message: 'Đã xoá phòng ban' });
});

module.exports = router;
