// Cài đặt chung của công ty
const express = require('express');
const db = require('../utils/db');
const { getSettings } = require('../utils/hr');
const { isValidTime } = require('../utils/dates');
const { requireAdmin } = require('../middleware/auth');
const { HttpError, text, number } = require('../utils/validate');
const { logActivity } = require('../utils/activity');

const router = express.Router();

router.get('/', (req, res) => res.json(getSettings()));

router.put('/', requireAdmin, (req, res) => {
  const body = req.body || {};
  if (!isValidTime(body.workStart) || !isValidTime(body.lateAfter)) throw new HttpError(400, 'Giờ không hợp lệ');
  if (body.lateAfter < body.workStart) throw new HttpError(400, 'Mốc đi muộn phải sau giờ vào ca');
  const settings = {
    companyName: text(body.companyName, 'tên công ty', { max: 100 }),
    workStart: body.workStart,
    lateAfter: body.lateAfter,
    annualLeaveDays: number(body.annualLeaveDays, 'Số ngày phép', { max: 60 }),
    insuranceRate: number(body.insuranceRate, 'Tỷ lệ bảo hiểm', { max: 50 })
  };
  db.write('settings', settings);
  logActivity(req.user, 'settings', 'Cập nhật thiết lập công ty và chấm công');
  res.json(settings);
});

module.exports = router;
