// Xem nhật ký hoạt động (chỉ quản trị). Không có API sửa hay xoá nhật ký.
const express = require('express');
const db = require('../utils/db');
const { requireAdmin } = require('../middleware/auth');

const router = express.Router();

router.get('/', requireAdmin, (req, res) => res.json(db.read('activity').reverse()));

module.exports = router;
