// Mở app Kamy vải trong Chromium cho test, chèn móc window.__kamy.
// Mã app (/app.js, server ghép từ web/js/*.js) là một khối { … } nên hàm nghiệp vụ không gọi được từ ngoài.
// Khi tải trang, test chặn yêu cầu /app.js và chèn móc vào cuối khối đó (không sửa mã nguồn).
import { chromium } from 'playwright';
import { injectHook } from './moc.mjs';

export { HOOK_NAMES } from './moc.mjs';

// Lỗi tải tài nguyên ngoài (máy không có mạng) không phải lỗi của app.
const EXTERNAL = /cdnjs|fonts\.googleapis|fonts\.gstatic|cdn\.jsdelivr|unpkg/;

/**
 * @param {string} url  địa chỉ server (không có / ở cuối)
 * @param {{ branch?: string, viewport?: {width:number,height:number}, clock?: number, blockFonts?: boolean }} [opts]
 *   clock: giữ đồng hồ trình duyệt cố định ở mốc này (ms); blockFonts: chặn font Google (mặc định) để chữ luôn như nhau và mạng ngoài chậm không làm trang kẹt lúc mở
 * @returns {Promise<{ page: import('playwright').Page, errors: string[], close: () => Promise<void> }>}
 */
export async function openApp(url, { branch = '', viewport = { width: 1280, height: 860 }, clock, blockFonts = true, cookie } = {}) {
  const browser = await chromium.launch();
  const context = await browser.newContext({ timezoneId: 'Asia/Ho_Chi_Minh', locale: 'vi-VN', viewport });
  // cookie: chuỗi 'kamy_sid=…' (từ api() của test/helpers/server.mjs) để mở app bằng phiên của một người đã đăng nhập.
  if (cookie) { const [name, value] = cookie.split('='); await context.addCookies([{ name, value, url }]); }
  const page = await context.newPage();
  if (clock != null) await page.clock.setFixedTime(clock);
  if (blockFonts) await page.route(/fonts\.googleapis|fonts\.gstatic/, r => r.abort());
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !EXTERNAL.test(m.text() + ' ' + (m.location()?.url || ''))) errors.push(m.text()); });
  page.on('requestfailed', r => { if (!EXTERNAL.test(r.url())) errors.push('requestfailed ' + r.url()); });
  // App đọc chi nhánh đang xem từ localStorage.kv_br.
  await context.addInitScript(b => { try { localStorage.setItem('kv_br', b); } catch {} }, branch);
  await page.route(u => { const x = new URL(u); return x.origin === url && x.pathname === '/app.js'; }, async route => {
    const res = await route.fetch();
    route.fulfill({ response: res, body: injectHook(await res.text()) });
  });
  const close = () => browser.close();
  try {
    await page.goto(url + '/');
    await page.waitForFunction(() => window.__kamy && window.__kamy.loaded === true, null, { timeout: 15_000 });
    await page.waitForTimeout(500); // scope() chạy sau khi nạp
  } catch (e) { await close(); throw e; }
  return { page, errors, close };
}
