// CR-022: sửa phiếu giữ ngày gốc, cách trả về mặc định, trả NCC theo giá vải và ghi cước, chốt sổ tự cộng, khôi phục sao lưu chỉ khi đã xóa hết.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const PIN = '2468', now = new Date(), CU = new Date(now.getFullYear(), now.getMonth() - 1, 13, 10, 15, 30).getTime();
async function shop(seed, fn, tk = { username: 'chu', role: 'owner' }) {
  const s = await startServer({}), ad = await admin(s); let a;
  const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { cookie: ad, body: { c, id, data } })).status, 200, c + '/' + id);
  try {
    await put('settings', 'shop', { name: 'Shop thử', liqh: crypto.createHash('sha256').update('kv:' + PIN).digest('hex') });
    await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'], price: 60000, cost: 43500 });
    for (const [id, kind, name] of [['kh', 'customer', 'Khách Thử'], ['ncc', 'supplier', 'Xưởng Thử'], ['xe', 'service', 'Xe Thử']]) await put('partners', id, { kind, name, at: 1 });
    await seed(put);
    a = await openApp(s.url, { cookie: tk ? (await taoTk(s, ad, tk)).cookie : ad });
    a.page.setDefaultTimeout(6000); await fn(a.page); assert.deepEqual(a.errors, []);
  } finally { await a?.close(); await s.stop(); }
}
const cay = (o = {}) => ({ fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 50, cost: 43500, unit: 'm', at: CU, src: 'n1', ...o });
const sua = async (p, id) => { await p.evaluate(i => window.__kamy.slipView(i), id); await p.click('#sh [data-edit]'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); };

const BAN = async put => {
  await put('rolls', 'r1', cay({ left: 40, src: '' }));
  await put('moves', 'm1', { type: 'out', no: 'B-cu', partner: 'kh', sub: 600000, disc: 0, total: 600000, cost: 435000, at: CU, by: 'A', note: '', lines: [{ fab: 'f1', color: 'Đen', qty: 10, price: 60000, amt: 600000, cost: 435000, whole: 0, cuts: [{ roll: 'r1', qty: 10, cost: 43500 }] }] });
  await put('payments', 'y1', { partner: 'kh', dir: 'in', amount: 200000, method: 'cash', move: 'm1', at: CU, note: '' });
  await put('expenses', 'e1', { cat: 'ship', amount: 50000, method: 'cash', partner: 'xe', move: 'm1', at: CU, note: '' });
};
test('sửa phiếu bán tháng trước: phiếu, tiền, phí ở nguyên ngày cũ, số phiếu không trùng phiếu đã hủy', () => shop(BAN, async p => {
  let truoc; for (const lan of [1, 2]) {
    await sua(p, lan === 1 ? 'm1' : await p.evaluate(() => window.__kamy.MV.find(m => m.type === 'out').id));
    await p.waitForSelector('#bedit:not([hidden])'); assert.match(await p.innerText('#bedit'), /giữ ngày 13\/\d\d[\s\S]*Thu tiền/); 
    // app vẽ lại màn Bán ngay sau khi mở phiếu: máy gõ trúng lúc đó thì chữ rơi vào ô cũ, nên gõ tới khi phiếu nhận giá
    const gia = lan === 1 ? '70000' : '80000'; for (let i = 0; i < 20 && await p.evaluate(() => String(window.__kamy.SL[0].price)) !== gia; i++) await p.fill('#blines [data-k="price"]', gia);
    await p.click('#bsave'); await p.click('#sh [data-sv]'); await p.click('#ov2.on [data-y]'); await p.waitForSelector('#sh .okb');
    const r = await p.evaluate(cu => { const k = window.__kamy, m = k.MV.find(m => m.type === 'out'), d = new Date(); return { at: [m, ...k.PY, ...k.EX].map(x => x.at - cu), no: m.no, ed: Math.abs(Date.now() - m.edAt) < 60000, cu: k.pnl(cu - 1, cu + 1).sales, nay: k.pnl(new Date(d.getFullYear(), d.getMonth(), 1).getTime(), Infinity).sales, trung: k.VO.some(v => v.no === m.no) }; }, CU);
    assert.deepEqual([r.at, r.ed, r.cu, r.nay, r.trung], [[0, 0, 0], true, lan === 1 ? 700000 : 800000, 0, false]); assert.notEqual(r.no, truoc); truoc = r.no;
  }
  assert.match(truoc, /^B\d{6}-101530-2$/);
}));

const NHAP = async put => {
  await put('rolls', 'r1', cay()); await put('rolls', 'r2', cay({ n: 2 }));
  await put('moves', 'n1', { type: 'in', no: 'N1', partner: 'ncc', total: 4350000, shipTo: 'xe', ship: 350000, note: '', at: CU, by: 'A', buy: [{ code: 'K01', cur: 'vnd', cny: 0, rate: 0, vnd: 4000000, kg: 0, kgp: 0, ship: 350000, k: 1 }], lines: [{ fab: 'f1', color: 'Đen', lot: 'L1', lens: [50, 50], qty: 100, price: 43500, cost: 43500, rolls: ['r1', 'r2'] }] });
};
test('sửa phiếu nhập không đổi ngày: giữ đúng giờ gốc; đổi ngày thì theo ngày mới', () => shop(NHAP, async p => {
  await sua(p, 'n1'); await p.waitForSelector('#nedit:not([hidden])'); await p.click('#nsave'); await p.click('#sh [data-sv]'); await p.click('#ov2.on [data-y]'); await p.waitForSelector('#sh .okb');
  const m = await p.evaluate(() => { const m = window.__kamy.MV.find(m => m.type === 'in'); return [m.id, m.at]; }); assert.equal(m[1], CU);
  await sua(p, m[0]); await p.waitForSelector('#nedit:not([hidden])'); const d = new Date(CU + 864e5), s = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(x => String(x).padStart(2, '0')).join('-');
  await p.fill('#ndate', s); await p.dispatchEvent('#ndate', 'change'); await p.click('#nsave'); await p.click('#sh [data-sv]'); await p.click('#ov2.on [data-y]'); await p.waitForSelector('#sh .okb');
  assert.equal(await p.evaluate(() => window.__kamy.MV.find(m => m.type === 'in').at), new Date(s + 'T12:00:00').getTime());
}));

test('phiếu nhập trả chuyển khoản xong, phiếu sau về tiền mặt, chưa trả', () => shop(NHAP, async p => {
  await sua(p, 'n1'); await p.waitForSelector('#nedit:not([hidden])');
  await p.click('#nmeth [data-m="transfer"]'); await p.fill('#npay', '1tr'); await p.click('#nsmeth [data-m="transfer"]'); await p.fill('#nspay', '100k');
  await p.click('#nsave'); await p.click('#sh [data-sv]'); await p.click('#ov2.on [data-y]'); await p.waitForSelector('#sh .okb'); await p.click('#sh [data-x]');
  await p.waitForFunction(() => document.querySelector('#npay').value === '');
  await p.fill('#nblocks [data-ship="0"]', '50k'); await p.selectOption('#nship', 'xe'); await p.waitForSelector('#nspayw:not([hidden])');
  assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('#nmeth .on,#nsmeth .on')].map(x => x.dataset.m)), ['cash', 'cash']);
  assert.equal(await p.inputValue('#nspay'), '');
}));

const no = p => p.evaluate(() => { const k = window.__kamy; return [k.balance('ncc'), k.balance('xe'), k.stockOf('f1').q, k.fundBal().cash, k.pnl(0, Infinity).loss, k.EX.length]; });
const tra = async p => { await p.evaluate(() => window.__kamy.rsForm('ncc')); await p.check('#sh [data-r] [data-on]'); };
test('trả NCC: chỉ trừ tiền vải, cước nhập giữ cho bên chở; cước lần trả ghi nợ, hủy phiếu thì hết', () => shop(NHAP, async p => {
  await tra(p); assert.match(await p.innerText('#rs-s'), /2\.000\.000/);
  await p.fill('#sh [data-rss]', '80k'); await p.click('#sh [data-sv]'); await p.waitForSelector('#rs-miss:not([hidden])'); assert.match(await p.innerText('#rs-miss'), /vận chuyển/); assert.equal((await no(p))[2], 100);
  await p.selectOption('#sh [data-rsp]', 'xe'); assert.equal(await p.inputValue('#sh [data-rss]'), '80k'); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb');
  assert.deepEqual(await no(p), [2000000, 430000, 50, 0, 175000, 1]);
  await p.click('#sh [data-cancel]'); await p.fill('#gt-w', 'Nhập sai'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.waitForFunction(() => window.__kamy.stockOf('f1').q === 100);
  assert.deepEqual(await no(p), [4000000, 350000, 100, 0, 0, 0]);
}));
test('trả NCC: thủ kho cũng ghi được cước, trả ngay tiền mặt', () => shop(NHAP, async p => {
  await tra(p); await p.selectOption('#sh [data-rsp]', 'xe'); await p.fill('#sh [data-rss]', '80k'); await p.click('#sh [data-rsm="cash"]'); await p.click('#sh [data-sv]'); await p.waitForSelector('#sh .okb');
  assert.deepEqual(await no(p), [2000000, 350000, 50, -80000, 175000, 1]);
}, { username: 'kho', role: 'stock' }));

test('số lượng trên 1.000: mở kiểm kho lưu nguyên thì số không đổi', () => shop(async put => put('rolls', 'r1', cay({ len: 1250, left: 1250, src: '' })), async p => {
  await p.evaluate(() => window.__kamy.rollAdj('r1')); assert.equal(await p.inputValue('#ra-v'), '1250');
}));

test('chốt sổ: tiền đầu ngày gồm lần chốt trước và những ngày quên chốt', () => {
  const d = n => new Date(now.getFullYear(), now.getMonth(), now.getDate() + n, 9).getTime(), key = t => { const x = new Date(t); return x.getFullYear() + String(x.getMonth() + 1).padStart(2, '0') + String(x.getDate()).padStart(2, '0'); };
  return shop(async put => {
    await put('closings', key(d(-2)), { date: key(d(-2)), opening: 0, expected: 2e6, counted: 2e6, diff: 0, at: d(-2) + 36e5 * 9, by: 'A', sum: { out: 0 } });
    await put('payments', 'y1', { partner: 'kh', dir: 'in', amount: 500000, method: 'cash', at: d(-1), note: '' }); await put('payments', 'y2', { partner: 'kh', dir: 'in', amount: 30000, method: 'cash', at: d(0) - 36e5 * 8, note: '' });
  }, async p => {
    await p.click('#nav [data-v="baocao"]'); await p.click('#rclose'); await p.waitForSelector('#cd-o');
    assert.equal(await p.inputValue('#cd-o'), '2.500.000'); assert.match(await p.innerText('#sh'), /2\.000\.000 đ đếm lần chốt[\s\S]*500\.000 đ/); assert.match(await p.innerText('#cd-r'), /2\.530\.000/);
    // chốt lại ngày cũ mà số đếm không đổi: giữ giờ chốt, tiền thu sau giờ đó vẫn được cộng
    await p.click('#sh [data-day]'); await p.waitForFunction(() => document.querySelector('#cd-c')?.value === '2.000.000'); await p.fill('#cd-n', 'ghi chú'); await p.click('#sh [data-sv]'); await p.waitForFunction(() => /Đã chốt sổ/.test(document.querySelector('#toast').innerText));
    const luc = () => p.evaluate(async i => (await window.__kamy.bkData()).closings[i].at, key(d(-2))); assert.equal(await luc(), d(-2) + 36e5 * 9);
    await p.fill('#cd-c', '2.100.000'); await p.click('#sh [data-sv]'); await p.waitForFunction(() => document.querySelector('#cd-c')?.value === '2.100.000' && window.__kamy); await p.waitForTimeout(500); assert.ok(await luc() > Date.now() - 60000);
  });
});

test('báo cáo: tiền khách trả trước có dòng riêng ở vốn thực tế', () => shop(async put => put('payments', 'c', { partner: 'kh', dir: 'in', amount: 9e6, method: 'cash', hold: 'h1', at: CU }), async p => {
  await p.click('#nav [data-v="baocao"]'); await p.waitForFunction(() => /khách trả trước[\s\S]*−9\.000\.000/.test(document.querySelector('#rvt').textContent));
  assert.equal(await p.evaluate(() => window.__kamy.realCap().net), 0);
}));

const XL = `window.XLSX={read:()=>({Sheets:{partners:1}}),utils:{sheet_to_json:()=>[['id','data'],['moi','{"kind":"customer","name":"Khách Trong File","at":1}']]}}`;
const khoiPhuc = p => p.route(/xlsx\.full\.min\.js/, r => r.fulfill({ contentType: 'text/javascript', body: XL })).then(() => p.evaluate(() => { window.__kamy.bkRestore({ name: 'a.xlsx', arrayBuffer: async () => new ArrayBuffer(1) }); }));
test('khôi phục sao lưu: còn dữ liệu thì chặn, đã xóa hết thì được', () => shop(async () => {}, async p => {
  await khoiPhuc(p); await p.waitForSelector('#sh h2'); assert.match(await p.innerText('#sh'), /Xóa toàn bộ dữ liệu[\s\S]*4 dòng|4 dòng[\s\S]*Xóa toàn bộ dữ liệu/);
  assert.equal(await p.evaluate(() => Object.keys(window.__kamy.PA).includes('moi')), false);
  await p.click('#sh [data-wp]'); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.fill('#wp-t', 'XOA HET'); await p.click('#sh [data-go]');
  await p.waitForFunction(() => /Đã xóa sạch/.test(document.querySelector('#toast').innerText), null, { timeout: 20000 });
  await khoiPhuc(p); await p.fill('#gt-p', PIN); await p.click('#sh2 [data-y]'); await p.waitForFunction(() => window.__kamy.PA.moi?.name === 'Khách Trong File');
}, null));
