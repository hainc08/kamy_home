// App dùng tốt trên điện thoại, tablet, máy tính (CR-006): không cắt số, không tràn, nút đủ to, hộp nổi không bị đầu trang che.
// Dữ liệu khó: bộ mẫu với tiền gấp 1000 lần (hàng tỷ) và tên vải, tên khách rất dài.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { startServer } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';
import { FIXTURE_DIR } from '../fixtures/shop-basic/index.mjs';

const TIEN = new Set(['price', 'cost', 'total', 'amount', 'net', 'sal', 'ob', 'to', 'vnd', 'pay', 'paid', 'ship']);
const nhan = (v, k) => Array.isArray(v) ? v.map((x) => nhan(x, k))
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([a, b]) => [a, nhan(b, a)]))
  : TIEN.has(k) && v && !isNaN(v) ? (typeof v === 'string' ? String(v * 1000) : v * 1000) : v;
const CO = [[360, 800], [390, 844], [768, 1024], [1024, 768], [1366, 768], [1920, 1080]];
const HOP = [...CO, [390, 450], [844, 390]];

let seed, s, app, p;
before(async () => {
  seed = fs.mkdtempSync(path.join(os.tmpdir(), 'kamy-man-'));
  for (const f of fs.readdirSync(FIXTURE_DIR).filter((x) => x.endsWith('.json'))) {
    const d = nhan(JSON.parse(fs.readFileSync(path.join(FIXTURE_DIR, f), 'utf8')));
    if (f === 'fabrics.json') { const a = Object.values(d); a[0].name = 'Kaki thun co giãn bốn chiều cao cấp xuất khẩu loại dày'; a[0].code = 'KAKITHUN-2026-A01'; }
    if (f === 'partners.json') Object.values(d)[0].name = 'Công ty TNHH May mặc Thời trang Phương Nam Sài Gòn';
    fs.writeFileSync(path.join(seed, f), JSON.stringify(d));
  }
  s = await startServer({ seedDir: seed, env: { KAMY_AUTH: 'none' } });
  app = await openApp(s.url, { viewport: { width: 390, height: 844 }, clock: Date.UTC(2026, 11, 19, 2) });
  p = app.page;
});
after(async () => { await app?.close(); await s?.stop(); if (seed) fs.rmSync(seed, { recursive: true, force: true }); });

// Chờ app vẽ xong và hiệu ứng trượt của hộp nổi chạy hết (bỏ qua hiệu ứng lặp mãi).
const yen = () => p.evaluate(async () => {
  await new Promise((r) => setTimeout(() => requestAnimationFrame(() => requestAnimationFrame(r)), 120));
  await Promise.all(document.getAnimations().filter((a) => a.effect.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {})));
});
const dong = async () => { await p.evaluate(() => { document.querySelectorAll('.ov.on').forEach((o) => o.id === 'ov' ? document.querySelector('#shhome').click() : o.classList.remove('on')); }); await yen(); };
const man = async (v) => { await p.evaluate((v) => window.__kamy.go(v), v); await yen(); };
const bam = async (q) => { assert.ok(await p.evaluate((q) => { const e = document.querySelector(q); e?.click(); return !!e; }, q), 'không thấy ' + q); await yen(); };
const MAN = ['kho', 'nhap', 'ban', 'khach', 'don', 'baocao'];
// Các hộp nổi tiêu biểu: phiếu bán, phiếu nhập, số dư kỳ trước, lương nhân viên, chi phí cố định.
const phieu = (type) => async () => { await p.evaluate((t) => { const k = window.__kamy; k.slipView(Object.values(k.MV).find((m) => m.type === t).id); }, type); await yen(); };
const HOPNOI = {
  'phiếu bán': phieu('out'), 'phiếu nhập': phieu('in'),
  'số dư kỳ trước': async () => { await p.evaluate(() => window.__kamy.obView()); await yen(); },
  'lương': async () => { await man('khach'); await bam('#kcostb'); await bam('#esal'); await p.evaluate(() => { const i = document.querySelector('[data-stk=sal]'); i.value = '6000000000'; i.dispatchEvent(new Event('input', { bubbles: true })); }); await yen(); },
  'chi tiết công nợ': async () => { await man('baocao'); await bam('#rdebt>div'); await bam('#sh [data-at=""]'); await bam('.dlr'); },
  'sổ công nợ': async () => { await man('baocao'); await bam('#rdebt>div'); await bam('#sh [data-at=""]'); },
  'chọn nơi': async () => { await man('baocao'); await bam('#rclose'); },
  'thu khác': async () => { await man('kho'); await bam('#nav [data-v="thuchi"]'); await bam('#tcb [data-tc=inc]'); },
  'ghi nhiều khoản': async () => { await man('kho'); await bam('#nav [data-v="thuchi"]'); await bam('#tcb [data-tc=many]'); },
  'chọn người trả tiền': async () => { await man('kho'); await bam('#nav [data-v="thuchi"]'); await bam('#tcb [data-tc=out]'); },
  'chi phí cố định': async () => { await man('khach'); await bam('#kcostb'); await bam('#efix'); },
};

// Lỗi bố cục của khung đang mở. cham: có soát cỡ nút không (điện thoại, tablet).
function soat(cham) {
  const W = document.documentElement.clientWidth, H = innerHeight, L = [], ov = [...document.querySelectorAll('.ov.on')].pop();
  const roots = ov ? [ov] : [...document.querySelectorAll('header,#brbar,#nav,section.on')];
  const ten = (e) => e.tagName.toLowerCase() + (e.id ? '#' + e.id : '') + [...e.classList].map((c) => '.' + c).join('') + ' "' + (e.innerText || e.value || '').trim().replace(/\s+/g, ' ').slice(0, 30) + '"';
  if (document.documentElement.scrollWidth > W) L.push('trang cuộn ngang');
  for (const root of roots) for (const e of root.querySelectorAll('*')) {
    if (!e.getClientRects().length || e.closest('svg')) continue;
    const r = e.getBoundingClientRect(), st = getComputedStyle(e);
    if (r.width && (r.right > W + 1 || r.left < -1)) L.push('tràn màn ' + ten(e));
    if (e.matches('.tag,.shx,.stc') && e.scrollWidth > e.clientWidth + 1) L.push('tràn khung ' + ten(e));
    if (e.matches('.kp b,.rcd b,.dbf b,.stt,.stn b,.dln b,.tag .cd,h1') && e.scrollWidth > e.clientWidth + 1) L.push('cắt chữ ' + ten(e));
    if (e.matches('.kp b,.dbf b')) { const c = e.parentElement.getBoundingClientRect(); if (r.left < c.left - 1 || r.right > c.right + 1) L.push('số tràn ô ' + ten(e)); }
    if (e.matches('#pkp>div')) { const t = document.createRange(); t.selectNodeContents(e.querySelector('b')); if (t.getBoundingClientRect().right > r.right - 20) L.push('mũi tên đè số ' + ten(e)); }
    if (e.matches('.tp') && r.height > 30) L.push('nhãn phình ' + ten(e));
    if (!cham || !e.matches('button,input:not([type=file]),select,textarea,summary,a[href]')) continue;
    const h = /checkbox|radio/.test(e.type || '') ? (e.closest('label') || e).getBoundingClientRect() : r;
    if (h.height < 43.5 || (e.tagName === 'BUTTON' && h.width < 43.5)) L.push(`nhỏ ${Math.round(h.width)}x${Math.round(h.height)} ` + ten(e));
    if (e.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea') && parseFloat(st.fontSize) < 16) L.push('chữ ô nhập nhỏ ' + ten(e));
  }
  if (ov?.id === 'ov') {
    const b = ov.querySelector('.shw').getBoundingClientRect(), hd = document.querySelector('header').getBoundingClientRect().bottom;
    if (b.top < hd - 1) L.push(`đầu trang che ${Math.round(hd - b.top)}px thanh Quay lại`);
    if (b.bottom > H + 1) L.push(`hộp dài quá đáy ${Math.round(b.bottom - H)}px`);
    if (ov.querySelector('.shx').clientHeight < 180) L.push('phần nội dung hộp quá thấp');
  }
  return [...new Set(L)];
}

for (const [width, height] of CO) test(`các màn ở ${width}x${height}: không tràn, không cắt số, nút đủ to`, async () => {
  await p.setViewportSize({ width, height }); await dong();
  const bad = {};
  for (const v of MAN) { await man(v); const L = await p.evaluate(soat, width <= 1024); if (L.length) bad[v] = L.slice(0, 12); }
  await man('kho'); await bam('#nav [data-v="thuchi"]');
  const T = await p.evaluate(soat, width <= 1024); if (T.length) bad['thu chi'] = T.slice(0, 12);
  await man('khach'); await bam('#kkind [data-k=supplier]');
  const N = await p.evaluate(soat, width <= 1024); if (N.length) bad['nhà cung cấp'] = N.slice(0, 12);
  await bam('#kkind [data-k=customer]');
  assert.deepEqual(bad, {});
});

for (const [width, height] of HOP) test(`hộp nổi ở ${width}x${height}: thanh Quay lại không bị che, nội dung không tràn`, async () => {
  await p.setViewportSize({ width, height });
  const bad = {};
  for (const [ten, mo] of Object.entries(HOPNOI)) { await dong(); await mo(); const L = await p.evaluate(soat, width <= 1024); if (L.length) bad[ten] = L.slice(0, 12); }
  await dong();
  assert.deepEqual(bad, {});
});

test('nhãn loại phiếu đầu kỳ có nền để đọc được chữ trắng', async () => {
  const c = await p.evaluate(() => { const e = document.createElement('span'); e.className = 'tp open'; document.body.append(e); const x = getComputedStyle(e).backgroundColor; e.remove(); return x; });
  assert.notEqual(c, 'rgba(0, 0, 0, 0)');
});

test('thông báo rộng theo chữ, không bị bó còn nửa màn hình', async () => {
  await p.setViewportSize({ width: 390, height: 844 });
  const w = await p.evaluate(() => { const t = document.querySelector('#toast'); t.textContent = 'Chọn mẫu vải và màu trước khi bấm lưu phiếu bán này nhé, còn thiếu màu'; t.style.display = 'block'; const r = t.getBoundingClientRect(); t.style.display = 'none'; return r.width; });
  assert.ok(w > 300, `rộng ${w}px`);
});

test('tên khoản chi cố định chiếm riêng một dòng trên điện thoại', async () => {
  await p.setViewportSize({ width: 390, height: 844 }); await dong(); await HOPNOI['chi phí cố định']();
  const w = await p.evaluate(() => document.querySelector('.fxr [data-k=name]').getBoundingClientRect().width);
  await dong(); assert.ok(w > 240, `rộng ${w}px`);
});

test('loại chi phí đang chọn có nền màu, đọc được chữ trắng', async () => {
  await dong(); await man('khach'); await bam('#kcostb'); await bam('#esal');
  const c = await p.evaluate(() => getComputedStyle(document.querySelector('.ov.on .chips .chip.on')).backgroundColor);
  await dong(); assert.notEqual(c, 'rgba(0, 0, 0, 0)');
});

test('dòng Nợ đầu kỳ trong Nhập cả bảng bằng Excel không bị ép thành cột một chữ', async () => {
  await p.setViewportSize({ width: 390, height: 844 }); await dong(); await HOPNOI['số dư kỳ trước']();
  const h = await p.evaluate(() => [...document.querySelectorAll('#sh div.obr')].find((e) => e.innerText.includes('Nợ đầu kỳ')).getBoundingClientRect().height);
  await dong(); assert.ok(h < 160, `cao ${h}px`);
});

test('trang đăng nhập: ô nhập và nút cao từ 44px', async () => {
  const s2 = await startServer();
  try {
    const q = await p.context().browser().newPage({ viewport: { width: 360, height: 800 } });
    await q.goto(s2.url + '/'); await q.waitForSelector('input[name=username]');
    const h = await q.$$eval('form input,form button', (L) => L.map((e) => Math.round(e.getBoundingClientRect().height)));
    await q.close();
    assert.equal(h.length, 3); assert.ok(h.every((x) => x >= 44), h.join(','));
  } finally { await s2.stop(); }
});

test('không có lỗi console', () => assert.deepEqual(app.errors, []));
