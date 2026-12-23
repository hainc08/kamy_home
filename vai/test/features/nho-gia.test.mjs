// Nhớ giá theo khách (docs/01-SPEC-CHUC-NANG.md mục 4.3; docs/04-KIEM-THU.md mục D):
// chọn khách và mã vải thì giá tự điền là giá của lần bán (hoặc sửa phiếu) GẦN NHẤT của đúng mã đó cho đúng khách đó.
import { pickFab } from '../helpers/chon-ma.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';
import { seedShop, seedSale, CN, X, Y, A } from './seed.mjs';

const T = Date.UTC(2026, 11, 10, 3); // 10/12/2026 10:00 giờ VN
const H = 3600e3;

// Giá lastSale(A, 'Đen') khi đang bán cho khách pid, xem ở nơi branch.
async function lastPrice(s, pid, branch = '') {
  const app = await openApp(s.url, { branch });
  try {
    return await app.page.evaluate(([pid, A]) => { window.__kamy.BP = pid; return window.__kamy.lastSale(A, 'Đen')?.price ?? null; }, [pid, A]);
  } finally { await app.close(); }
}

async function shop(sales) {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } });
  await seedShop(s);
  for (const x of sales) await seedSale(s, x);
  return s;
}

test('lấy giá lần bán mới nhất, không phải dòng đầu danh sách', async () => {
  // phiếu mới hơn (55.000) được ghi TRƯỚC phiếu cũ (50.000)
  const s = await shop([{ partner: X, price: 55000, at: T + 2 * H }, { partner: X, price: 50000, at: T + H }]);
  try { assert.equal(await lastPrice(s, X), 55000); } finally { await s.stop(); }
});

test('phiếu sửa lại là lần mới nhất', async () => {
  const s = await shop([{ partner: X, price: 50000, at: T + H }, { partner: X, price: 55000, at: T + 2 * H }, { partner: X, price: 53000, at: T + 3 * H }]);
  try { assert.equal(await lastPrice(s, X), 53000); } finally { await s.stop(); }
});

test('khách khác không có giá', async () => {
  const s = await shop([{ partner: X, price: 55000, at: T + H }]);
  try { assert.equal(await lastPrice(s, Y), null); } finally { await s.stop(); }
});

test('phiếu thanh lý không tính', async () => {
  const s = await shop([{ partner: X, price: 53000, at: T + H }, { partner: X, price: 40000, at: T + 2 * H, liq: true }]);
  try { assert.equal(await lastPrice(s, X), 53000); } finally { await s.stop(); }
});

test('chi nhánh chỉ dùng phiếu của chi nhánh', async () => {
  const s = await shop([{ partner: X, price: 53000, at: T + H }, { partner: X, price: 60000, at: T + 2 * H, br: CN }]);
  try {
    assert.equal(await lastPrice(s, X, ''), 53000);
    assert.equal(await lastPrice(s, X, CN), 60000);
  } finally { await s.stop(); }
});

test('ô giá tự điền khi chọn khách và mã', async () => {
  const s = await shop([{ partner: X, price: 50000, at: T + H }, { partner: X, price: 53000, at: T + 2 * H }]);
  const app = await openApp(s.url);
  try {
    const p = app.page;
    await p.evaluate(() => window.__kamy.go('ban'));
    await p.selectOption('#bpart', X);
    const ln = p.locator('#blines .ln').first();
    await pickFab(ln, A);
    await ln.locator('select[data-k="color"]').selectOption('Đen');
    await assert.doesNotReject(p.waitForFunction(() => document.querySelector('#blines input[data-k="price"]')?.value === '53000', null, { timeout: 3000 }));
    assert.deepEqual(app.errors, []);
  } finally { await app.close(); await s.stop(); }
});
