// Chụp giao diện: mỗi màn là danh sách phần tử hiển thị theo thứ tự trong trang,
// mỗi dòng [đường dẫn, x, y, rộng, cao, màu chữ, màu nền, cỡ chữ, độ đậm, display].
import { openApp } from '../helpers/app.mjs';

export const VIEWS = ['kho', 'nhap', 'ban', 'khach', 'don', 'nhanvien', 'baocao'];

/**
 * @param {string} url
 * @param {{ viewport: {width:number,height:number}, clock: number }} opts
 * @returns {Promise<{ views: Record<string, Array<Array<string|number>>>, errors: string[] }>}
 */
export async function captureUi(url, { viewport, clock }) {
  const app = await openApp(url, { viewport, clock, blockFonts: true });
  try {
    const views = {};
    for (const v of VIEWS) {
      await app.page.evaluate((v) => window.__kamy.go(v), v);
      await app.page.waitForSelector(`#v-${v}.on`);
      await app.page.evaluate(() => new Promise(r => { window.scrollTo(0, 0); requestAnimationFrame(() => requestAnimationFrame(r)); }));
      await app.page.waitForTimeout(150); // render() của app chạy sau 80 ms (soon)
      views[v] = await app.page.evaluate(v => {
        const roots = [document.querySelector('header'), document.querySelector('#nav'), document.querySelector('#v-' + v)].filter(Boolean);
        const name = e => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].map(c => '.' + c).join('');
        const pathOf = e => { const p = []; for (let x = e; x && x !== document.body; x = x.parentElement) p.unshift(name(x)); return p.join('>'); };
        const rows = [];
        for (const root of roots) for (const e of [root, ...root.querySelectorAll('*')]) {
          const cs = getComputedStyle(e);
          if (!e.getClientRects().length || cs.visibility === 'hidden') continue;
          const r = e.getBoundingClientRect();
          rows.push([pathOf(e), Math.round(r.x), Math.round(r.y + scrollY), Math.round(r.width), Math.round(r.height),
            cs.color, cs.backgroundColor, cs.fontSize, cs.fontWeight, cs.display]);
        }
        return rows;
      }, v);
    }
    return { views, errors: app.errors };
  } finally { await app.close(); }
}
