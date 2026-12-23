// Chốt sổ theo ngày giờ Việt Nam (docs/02, chốt sổ cuối ngày): phiếu 23:30 thuộc đúng ngày đó,
// phiếu 00:30 sáng hôm sau thuộc ngày sau — dù theo giờ UTC hai phiếu cùng một ngày.
// Gọi đúng hai bước màn chốt sổ dùng: khóa ngày dkey(t) và đầu ngày giờ máy rồi daySum(đầu ngày).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';
import { seedShop, seedSale, X } from './seed.mjs';

const VN = 7 * 3600e3;
const LATE = Date.UTC(2026, 11, 18, 23, 30) - VN;  // 23:30 ngày 18/12 giờ VN (= 16:30 UTC 18/12)
const EARLY = Date.UTC(2026, 11, 19, 0, 30) - VN;  // 00:30 ngày 19/12 giờ VN (= 17:30 UTC 18/12)

test('phiếu 23:30 và 00:30 nằm ở hai ngày chốt sổ khác nhau', async () => {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } });
  let app;
  try {
    await seedShop(s);
    await seedSale(s, { partner: X, price: 50000, at: LATE });
    await seedSale(s, { partner: X, price: 70000, at: EARLY });
    app = await openApp(s.url);
    const r = await app.page.evaluate(([late, early]) => {
      const k = window.__kamy;
      const start = t => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }; // như closeDay
      const one = t => { const S = k.daySum(start(t)); return { key: k.dkey(start(t)), nOut: S.nOut, out: S.out }; };
      return { late: one(late), early: one(early) };
    }, [LATE, EARLY]);
    assert.deepEqual(r.late, { key: '20261218', nOut: 1, out: 50000 });
    assert.deepEqual(r.early, { key: '20261219', nOut: 1, out: 70000 });
    assert.deepEqual(app.errors, []);
  } finally { await app?.close(); await s.stop(); }
});
