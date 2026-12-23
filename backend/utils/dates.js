// Xử lý ngày giờ theo giờ của máy chạy server
const pad = (n) => String(n).padStart(2, '0');
const toDate = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toTime = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const toMonth = (d = new Date()) => toDate(d).slice(0, 7);

function parseDate(text) {
  const [year, month, day] = text.split('-').map(Number);
  return new Date(year, month - 1, day);
}

const isValidDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && toDate(parseDate(s)) === s;
const isValidMonth = (s) => typeof s === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
const isValidTime = (s) => typeof s === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
const isWeekend = (s) => [0, 6].includes(parseDate(s).getDay());

function addDays(text, amount) {
  const d = parseDate(text);
  d.setDate(d.getDate() + amount);
  return toDate(d);
}

// Các ngày làm việc (thứ 2 - thứ 6) trong khoảng [from, to]
function workingDays(from, to) {
  const days = [];
  for (let day = from; day <= to; day = addDays(day, 1)) {
    if (!isWeekend(day)) days.push(day);
  }
  return days;
}

function monthRange(month) {
  const [year, m] = month.split('-').map(Number);
  return { first: `${month}-01`, last: `${month}-${pad(new Date(year, m, 0).getDate())}` };
}

function previousMonth(month = toMonth()) {
  const [year, m] = month.split('-').map(Number);
  return toMonth(new Date(year, m - 2, 1));
}

module.exports = { toDate, toTime, toMonth, isValidDate, isValidMonth, isValidTime, isWeekend, addDays, workingDays, monthRange, previousMonth };
