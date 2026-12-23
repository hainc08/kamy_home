// Bố cục khung trang (CR-003): đầu trang và menu phủ hết bề ngang, không màn nào rộng hơn màn hình.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';
import { FIXTURE_DIR } from '../fixtures/shop-basic/index.mjs';

test('đầu trang, menu phủ hết bề ngang; không màn nào tràn ngang', async () => {
  const s = await startServer({ seedDir: FIXTURE_DIR, env: { KAMY_AUTH: 'none' } });
  const app = await openApp(s.url);
  try {
    const p = app.page;
    await p.waitForFunction(() => document.body.classList.contains('dl')); // tải file được: lúc từng gây lệch
    const bad = [];
    for (const [width, height] of [[375, 760], [768, 900], [1366, 860]]) {
      await p.setViewportSize({ width, height });
      for (const v of await p.$$eval('#nav [data-v]', (x) => x.map((e) => e.dataset.v))) {
        await p.evaluate((v) => window.__kamy.go(v), v);
        const m = await p.evaluate(() => {
          const r = (q) => { const b = document.querySelector(q).getBoundingClientRect(); return [Math.round(b.left), Math.round(b.right)]; };
          const main = r('main');
          return { w: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth, header: r('header'), nav: r('#nav'), lech: Math.abs(main[0] + main[1] - document.documentElement.clientWidth) };
        });
        const full = ([l, r]) => l === 0 && r === m.w;
        if (m.scroll > m.w || !full(m.header) || !full(m.nav) || m.lech > 1) bad.push({ width, v, ...m });
      }
    }
    assert.deepEqual(bad, []);
    assert.deepEqual(app.errors, []);
  } finally { await app.close(); await s.stop(); }
});
