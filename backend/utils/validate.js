// Kiểm tra dữ liệu người dùng gửi lên
const { isValidDate } = require('./dates');

class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code; // mã để giao diện nhận biết, ví dụ MUST_CHANGE_PASSWORD
  }
}

function text(value, label, { required = true, max = 200 } = {}) {
  const result = typeof value === 'string' ? value.trim() : '';
  if (!result && required) throw new HttpError(400, `Vui lòng nhập ${label}`);
  if (result.length > max) throw new HttpError(400, `${label} tối đa ${max} ký tự`);
  return result;
}

function number(value, label, { min = 0, max = 1e12 } = {}) {
  const n = Number(value);
  if (value === '' || value === null || value === undefined || !Number.isFinite(n) || n < min || n > max) {
    throw new HttpError(400, `${label} không hợp lệ`);
  }
  return n;
}

function oneOf(value, list, label) {
  if (!list.includes(value)) throw new HttpError(400, `${label} không hợp lệ`);
  return value;
}

function date(value, label) {
  if (!isValidDate(value)) throw new HttpError(400, `${label} không hợp lệ`);
  return value;
}

// Tìm bản ghi theo id, không có thì báo 404
function findById(list, id, label) {
  const item = list.find((x) => x.id === Number(id));
  if (!item) throw new HttpError(404, `Không tìm thấy ${label}`);
  return item;
}

module.exports = { HttpError, text, number, oneOf, date, findById };
