// Chụp số liệu nghiệp vụ của app (qua móc window.__kamy) để làm golden master.
// Kế hoạch 2 gọi lại hàm này với bản đã tách để so với ảnh chụp của app cũ.
import { openApp } from '../helpers/app.mjs';
import { snapshotNumbers } from './so-lieu.mjs';
export { snapshotNumbers };

/**
 * @param {string} url
 * @param {{ branch: string }} opts  '' = cửa hàng chính, hoặc id chi nhánh
 * @returns {Promise<object>} Snapshot: stock, partners, fund, cap, realCap, pnl, day, salary, errors
 */
export async function captureNumbers(url, { branch }) {
  const app = await openApp(url, { branch });
  try {
    const snap = await app.page.evaluate(`(${snapshotNumbers})(window.__kamy)`);
    return { ...snap, errors: app.errors };
  } finally { await app.close(); }
}
