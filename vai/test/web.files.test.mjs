// Mã app trong web/js: mỗi file khu giữ dấu khu /* ===== … ===== */ của index.html cũ ở dòng đầu.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const DIR = new URL('../web/js/', import.meta.url);
const files = fs.readdirSync(DIR).filter(f => f.endsWith('.js')).sort();
const HEAD = /^\/\* =+ .+ =+ \*\/$/;
const lines = f => fs.readFileSync(new URL(f, DIR), 'utf8').split('\n');

test('mỗi file khu (20–88) mở đầu bằng dấu khu của file cũ', () => {
  const bad = files.filter(f => /^[2-9]\d-/.test(f) && !HEAD.test(lines(f)[0]));
  assert.deepEqual(bad, []);
});

test('file công thức chỉ có một dấu khu của chính nó', () => {
  const heads = lines('10-cong-thuc.js').filter(l => HEAD.test(l));
  assert.equal(heads.length, 1, heads.join('\n'));
  assert.match(heads[0], /CÔNG THỨC NGHIỆP VỤ/);
});
