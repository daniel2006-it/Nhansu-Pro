// "Cơ sở dữ liệu" dạng file JSON: mỗi bảng là một file trong thư mục backend/data/
const fs = require('fs');
const path = require('path');
const { DATA_DIR } = require('../config');

const filePath = (name) => path.join(DATA_DIR, `${name}.json`);
const exists = (name) => fs.existsSync(filePath(name));

function read(name, fallback = []) {
  if (!exists(name)) return fallback;
  const text = fs.readFileSync(filePath(name), 'utf8').replace(/^﻿/, '');
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new Error(`File backend/data/${name}.json sai định dạng JSON: ${error.message}`);
  }
}

// Ghi ra file tạm rồi đổi tên, tránh hỏng dữ liệu khi đang ghi thì bị tắt
function write(name, data) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const target = filePath(name);
  const temp = `${target}.tmp`;
  const text = JSON.stringify(data, null, 2);
  fs.writeFileSync(temp, text, 'utf8');
  try {
    fs.renameSync(temp, target);
  } catch {
    // Windows đôi khi khoá file (phần mềm diệt virus...), khi đó ghi trực tiếp
    fs.writeFileSync(target, text, 'utf8');
    fs.rmSync(temp, { force: true });
  }
}

const nextId = (list) => list.reduce((max, item) => Math.max(max, item.id), 0) + 1;

module.exports = { read, write, exists, nextId };
