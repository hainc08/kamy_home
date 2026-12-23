// Giờ Việt Nam phải có ngay khi nạp core.mjs, trước cả loadCore(): Date tạo sớm trong test cũng tính theo giờ VN.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../helpers/core.mjs';

test('nạp core.mjs là đã ở giờ Việt Nam', () => {
  assert.equal(process.env.TZ, 'Asia/Ho_Chi_Minh');
  assert.equal(new Date(Date.UTC(2026, 11, 17, 17)).getDate(), 18);
});
