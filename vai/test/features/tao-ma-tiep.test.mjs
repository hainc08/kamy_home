// Tạo mã liên tục khi nhập vải (docs/01-SPEC-CHUC-NANG.md mục 4.2; docs/04-KIEM-THU.md mục C):
// lưu phiếu nhập có mã mới thì hỏi "tạo mã mới tiếp"; Có = giữ thông tin, trống mã và ảnh; Không = về Kho vải.
// Các ca nối tiếp nhau trên cùng một trang app (chạy tuần tự trong describe).
import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const NCC = 'nccTest', KH = 'khachTest';
let s, app, p;

const sheetText = () => p.evaluate(() => document.querySelector('#ov')?.classList.contains('on') ? document.querySelector('#sh').innerText : '');
const hasAsk = async () => (await sheetText()).includes('Bạn có muốn tạo mã mới tiếp không?');

const sheetClosed = () => p.waitForFunction(() => !document.querySelector('#ov')?.classList.contains('on'));

async function closeSheet() {
  if (await p.evaluate(() => document.querySelector('#ov')?.classList.contains('on'))) { await p.click('#shbk'); await sheetClosed(); }
}

/** Mở màn Nhập (chế độ mode) và chờ màn hiện. */
async function goNhap(mode = 'in') {
  await p.evaluate(() => window.__kamy.go('nhap')); await p.waitForSelector('#v-nhap.on');
  if (mode === 'ret') { await p.click('#nmode [data-m="ret"]'); await p.waitForFunction(() => document.querySelector('#ntitle').textContent === 'Khách trả lại vải'); }
}

/** Điền khối 0 của form Nhập: mã, tên (nếu có), 1 màu 1 cây, giá. */
async function fillBlock({ code, name, color = 'Đen', len = '50', price = '45000' }) {
  await p.fill('#bc-0', code); await p.locator('#bc-0').press('Tab');
  // chờ app vẽ lại khối theo mã vừa gõ (gõ tiếp khi đang vẽ lại làm app báo lỗi innerHTML)
  await p.waitForFunction(code => {
    const old = Object.values(window.__kamy.F).some(f => f.code === code);
    return document.querySelector('#nblocks').innerText.includes(old ? (document.querySelector('#nblocks .fbdup') ? 'đã có' : 'Mã có sẵn') : 'Mã mới');
  }, code);
  if (await p.locator('#nblocks [data-bok="0"]').count()) await p.click('#nblocks [data-bok="0"]'); // nhập thêm vào mã đã có (CR-009)
  if (name) await p.fill('#bn-0', name);
  await p.click('[data-bu="0|m"]');
  if (await p.locator('[data-bcur="0|vnd"]').count()) await p.click('[data-bcur="0|vnd"]');
  await p.fill('[data-fc="0|0"]', color); await p.fill('[data-fp="0|0"]', len); await p.locator('[data-fp="0|0"]').press('Tab');
  await p.waitForFunction(len => document.querySelector('#nblocks').innerText.includes('tổng ' + len + ' m'), len);
  await p.fill('#bp-0', price);
  await p.waitForFunction(v => document.querySelector('#bp-0').value === v, price);
}

/** Bấm Lưu rồi xác nhận ở hộp xem lại. */
async function save() {
  await p.click('#nsave'); await p.waitForSelector('#sh [data-sv]');
  await p.click('#sh [data-sv]');
  // chờ hộp kết quả: hỏi tạo mã tiếp, hoặc phiếu đã lưu
  await p.waitForFunction(() => /Đã tạo mã|Đã nhập \d+ cây|Đã lưu phiếu khách trả/.test(document.querySelector('#sh').innerText));
}

// Số cây vải giữ dạng danh sách (ô nhập số m luôn trống sau Tab), nên đọc dòng tổng của khối.
const block = () => p.evaluate(() => ({
  code: document.querySelector('#bc-0').value, focused: document.activeElement?.id,
  name: document.querySelector('#bn-0')?.value, color: document.querySelector('[data-fc="0|0"]')?.value,
  len: /1 cây · tổng 50 m/.test(document.querySelector('#nblocks').innerText) ? '50' : '', price: document.querySelector('#bp-0')?.value,
  ncc: document.querySelector('#npart').value, nhapOn: document.querySelector('#v-nhap').classList.contains('on'),
}));

describe('tạo mã tiếp khi nhập vải', () => {
  before(async () => {
    s = await startServer({ env: { KAMY_AUTH: 'none' } });
    const at = Date.UTC(2026, 11, 1, 3);
    for (const [id, data] of [[NCC, { kind: 'supplier', name: 'Xưởng Test', phone: '0900000201', addr: '', note: '', at }], [KH, { kind: 'customer', name: 'Khách Test', phone: '0900000202', addr: '', note: '', at }]]) {
      const r = await api(s.url, '/api/set', { body: { c: 'partners', id, data } });
      assert.equal(r.status, 200);
    }
    app = await openApp(s.url); p = app.page; p.setDefaultTimeout(5000);
  });
  after(async () => { await app?.close(); await s?.stop(); });

  test('mã mới thì hỏi tạo mã tiếp', async () => {
    await goNhap();
    await p.selectOption('#npart', NCC);
    await fillBlock({ code: 'T01', name: 'Vải test' });
    await save();
    const t = await sheetText();
    assert.match(t, /Đã tạo mã T01/);
    assert.match(t, /Bạn có muốn tạo mã mới tiếp không\?/);
  });

  test('chọn Có: giữ thông tin, trống mã và ảnh', async () => {
    await p.getByRole('button', { name: /^Có/ }).click(); await sheetClosed();
    await p.waitForFunction(() => document.activeElement?.id === 'bc-0').catch(() => {}); // app focus sau 60 ms
    const b = await block();
    assert.equal(b.nhapOn, true);
    assert.equal(b.code, '');
    assert.equal(b.focused, 'bc-0');
    assert.deepEqual([b.name, b.color, b.len, b.price, b.ncc], ['Vải test', 'Đen', '50', '45000', NCC]);
    assert.equal(await p.evaluate(() => document.querySelectorAll('#nblocks img').length), 0);
  });

  test('lưu mã thứ hai thành phiếu riêng', async () => {
    await p.fill('#bc-0', 'T02'); await p.locator('#bc-0').press('Tab'); await p.waitForFunction(() => document.querySelector('#nblocks').innerText.includes('Mã mới'));
    await save();
    assert.match(await sheetText(), /Đã tạo mã T02/);
    await p.getByRole('button', { name: /^Không/ }).click(); await sheetClosed();
    const ins = await p.evaluate(() => window.__kamy.MV.filter(m => m.type === 'in').map(m => [...new Set(m.lines.map(l => window.__kamy.F[l.fab]?.code))]));
    assert.equal(ins.length, 2);
    assert.deepEqual(ins.map(c => c.length), [1, 1]);
    assert.deepEqual(ins.flat().sort(), ['T01', 'T02']);
  });

  test('chọn Không: về Kho vải', async () => {
    await goNhap();
    await p.selectOption('#npart', NCC);
    await fillBlock({ code: 'T03', name: 'Vải test 3' });
    await save();
    assert.equal(await hasAsk(), true);
    await p.getByRole('button', { name: /^Không/ }).click(); await sheetClosed();
    assert.equal(await p.evaluate(() => document.querySelector('#v-kho').classList.contains('on')), true);
  });

  test('chỉ nhập mã có sẵn: không hỏi', async () => {
    await goNhap();
    await p.selectOption('#npart', NCC);
    await fillBlock({ code: 'T01', len: '40' });
    await save();
    assert.equal(await hasAsk(), false);
    assert.match(await sheetText(), /Đã nhập 1 cây vải vào kho/);
    await closeSheet();
  });

  test('khách trả lại: không hỏi', async () => {
    await goNhap('ret');
    await p.selectOption('#npart', KH);
    await fillBlock({ code: 'T01', len: '5', price: '65000' });
    await save();
    assert.equal(await hasAsk(), false);
    assert.match(await sheetText(), /Đã lưu phiếu khách trả/);
    await closeSheet();
    assert.deepEqual(app.errors, []);
  });
});
