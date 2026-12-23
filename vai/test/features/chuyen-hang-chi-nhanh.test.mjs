// CR-002: chuyển hàng giữa cửa hàng chính và chi nhánh, nơi nhận duyệt, nơi gửi chốt (spec 4.1, 4.3, 4.11).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, admin, taoTk } from '../helpers/server.mjs';
import { openApp } from '../helpers/app.mjs';

const T0 = Date.UTC(2026, 11, 1, 3);
const CN = 'b1';

async function seed(s, cookie) {
  const put = async (c, id, data) => assert.equal((await api(s.url, '/api/set', { body: { c, id, data }, cookie })).status, 200, c + '/' + id);
  await put('settings', 'branches', { list: [{ id: CN, name: 'Chi nhánh Thử', addr: '' }], at: T0 });
  await put('fabrics', 'f1', { code: 'K01', name: 'Kate', unit: 'm', colors: ['Đen'] });
  await put('rolls', 'r1', { fab: 'f1', color: 'Đen', lot: 'L1', n: 1, len: 50, left: 50, cost: 40000, unit: 'm', at: 1 });
  await put('rolls', 'r2', { fab: 'f1', color: 'Đen', lot: 'L1', n: 2, len: 30, left: 30, cost: 40000, unit: 'm', at: 1 });
  await put('partners', 'vc1', { kind: 'service', role: 'ship', name: 'Xe Chính', at: 1 });
  return put;
}

/** Thao tác trên một trang app đã mở. */
function ui(p) {
  const closed = () => p.waitForFunction(() => !document.querySelector('#ov').classList.contains('on'));
  return {
    closed,
    stock: (br) => p.evaluate(br => Object.values(window.__kamy.RAW.RL).filter(r => (r.br || '') === br).reduce((a, r) => a + r.left, 0), br),
    left: (id) => p.evaluate(id => window.__kamy.RAW.RL[id].left, id),
    tr: (i = 0) => p.evaluate(i => window.__kamy.RAW.MV.filter(m => m.type === 'tr').sort((a, b) => a.at - b.at)[i], i),
    go: async (br, view) => {
      await p.evaluate(b => window.__kamy.brSet(b), br);
      await p.waitForFunction(b => window.__kamy.BR === b, br);
      await p.evaluate((v) => window.__kamy.go(v), view);
      await p.waitForSelector(`#v-${view}.on`);
    },
    /** Lập phiếu chuyển các cây `sel` từ nơi đang xem; `before` chỉnh thêm trước khi lưu. */
    send: async (sel, before = async () => {}) => {
      await p.click('#bmode [data-bm="tr"]');
      await p.evaluate(sel => { window.__kamy.SL = [{ fab: 'f1', color: 'Đen', mode: 'roll', qty: '', roll: '', sel, price: '' }]; window.__kamy.renderBan(); }, sel);
      await before();
      await p.click('#bsave');
      await p.waitForSelector('#sh [data-sv]');
      const txt = await p.innerText('#sh');
      await p.click('#sh [data-sv]');
      await p.waitForFunction(() => /chờ .+ duyệt/.test(document.querySelector('#sh .okb')?.innerText || ''));
      await p.click('#sh [data-x]'); await closed();
      return txt;
    },
  };
}

async function shop(fn, br = '') {
  const s = await startServer({ env: { KAMY_AUTH: 'none' } });
  try {
    await seed(s);
    const app = await openApp(s.url, { branch: br, viewport: { width: 430, height: 900 } });
    try { await fn(app.page, ui(app.page)); assert.deepEqual(app.errors, []); } finally { await app.close(); }
  } finally { await s.stop(); }
}

test('trang chủ có mục chi nhánh, xem được tồn từng nơi', () => shop(async (p) => {
  await p.click('#hbr');
  await p.waitForFunction(() => document.querySelector('#ov').classList.contains('on'));
  const t = await p.innerText('#sh');
  assert.match(t, /Cửa hàng chính[\s\S]*Tồn: 80 m · 2 cây/);
  assert.match(t, /Chi nhánh Thử[\s\S]*Chưa có hàng/);
}));

test('chuyển hàng: nhận thiếu, trả cây lỗi, chốt xong tồn hai nơi mới đổi; vận chuyển ghi nợ ở nơi gửi', () => shop(async (p, u) => {
  await u.go('', 'ban');
  const txt = await u.send(['r1', 'r2'], async () => {
    assert.equal(await p.textContent('label[for="bpart"]'), 'Nơi nhận hàng');
    await p.selectOption('#bx [data-trp]', 'vc1');
    await p.fill('#bx [data-trs]', '150k');
    await p.click('#bx [data-trm="debt"]');
  });
  assert.match(txt, /Xe Chính · ghi nợ/);
  let m = await u.tr();
  assert.deepEqual([m.st, m.shipTo, m.shipPaid, m.total], ['wait', 'vc1', 0, 0]);
  assert.deepEqual([await u.stock(''), await u.stock(CN)], [0, 0], 'đã rời kho gửi, chưa vào kho nhận');
  const ship = await p.evaluate(() => window.__kamy.RAW.EX.filter(x => x.cat === 'ship'));
  assert.deepEqual(ship.map(x => [x.amount, x.partner]), [[150000, 'vc1']]);
  assert.equal(await p.evaluate(() => window.__kamy.RAW.PY.length), 0, 'ghi nợ thì không có khoản trả');

  await u.go(CN, 'kho');
  assert.match(await p.innerText('#trn-kho .red'), /Có 1 đơn chuyển hàng mới cần duyệt[\s\S]*từ Cửa hàng chính/);
  await p.click('#trn-kho .red');
  await p.fill('#sh [data-rq="0|0"]', '45');
  await p.click('#sh [data-bad="0|1"]');
  await p.waitForSelector('#sh [data-bad="0|1"].on');
  assert.equal(await p.inputValue('#sh [data-rq="0|0"]'), '45', 'giữ số đã gõ khi vẽ lại');
  assert.equal(await p.locator('#sh [data-rvp], #sh [data-rvs]').count(), 0, 'nơi nhận không có chi phí vận chuyển');
  await p.fill('#rv-note', 'Cây 2 bị ố');
  await p.click('#sh [data-ok]'); await u.closed();
  m = await u.tr();
  assert.deepEqual([m.st, m.lines[0].cuts[0].rq, m.lines[0].cuts[1].bad, m.recvNote, m.br || ''], ['recv', 45, 1, 'Cây 2 bị ố', '']);
  assert.equal(await u.stock(CN), 0, 'chưa chốt thì chưa vào kho');
  await p.waitForSelector('#trn-kho .red', { state: 'detached' });

  await u.go('', 'kho');
  assert.equal(await p.isVisible('#trn-kho .hot'), true, 'khung cam ở trang chủ');
  await u.go('', 'ban');
  await p.click('#trn-ban .hot');
  await p.waitForSelector('#sh [data-fin]');
  assert.match(await p.innerText('#sh'), /Vào kho Chi nhánh Thử\s*45 m[\s\S]*Về lại kho Cửa hàng chính\s*35 m/);
  await p.click('#sh [data-fin]'); await u.closed();
  m = await u.tr();
  assert.deepEqual([m.st, m.lines[0].qty, m.lines[0].cuts[0].sq], ['done', 45, 50]);
  assert.deepEqual([await u.left('r1'), await u.left('r2'), await u.stock(CN)], [5, 30, 45]);
  await p.waitForSelector('#trn-ban .hot', { state: 'detached' });
}));

test('chi nhánh hủy đơn: nơi gửi xác nhận thì toàn bộ hàng về lại', () => shop(async (p, u) => {
  await u.go('', 'ban');
  await u.send(['r2']);
  assert.equal(await u.stock(''), 50);
  await u.go(CN, 'kho');
  await p.click('#trn-kho .red');
  await p.click('#sh [data-rej]');
  await p.fill('#gt-w', 'Không đặt hàng này'); await p.click('#sh2 [data-y]'); await u.closed();
  assert.equal((await u.tr()).st, 'rej');
  await u.go('', 'kho');
  await p.click('#trn-kho .hot');
  await p.click('#sh [data-fin]'); await u.closed();
  assert.equal((await u.tr()).st, 'cx');
  assert.deepEqual([await u.stock(''), await u.stock(CN)], [80, 0]);
  await u.go('', 'don');
  await p.waitForFunction(() => /đã hủy/.test(document.querySelector('#v-don').innerText));
}));

test('chi nhánh trả hàng lỗi về cửa hàng chính', () => shop(async (p, u) => {
  await p.evaluate(b => window.__kamy.db.doc('rolls/rb').set({ fab: 'f1', color: 'Đen', lot: 'L1', n: 3, len: 20, left: 20, cost: 40000, unit: 'm', at: 1, br: b }), CN);
  await p.waitForFunction(() => window.__kamy.RAW.RL.rb);
  await u.go(CN, 'ban');
  const txt = await u.send(['rb'], () => p.selectOption('#trw', 'loi'));
  assert.match(txt, /Lý do trả: Hàng lỗi/);
  assert.deepEqual([(await u.tr()).why, await u.stock(CN)], ['loi', 0]);
  await u.go('', 'kho');
  await p.click('#trn-kho .red');
  assert.match(await p.innerText('#sh'), /Lý do trả: Hàng lỗi/);
  await p.click('#sh [data-ok]'); await u.closed();
  await u.go(CN, 'kho');
  await p.click('#trn-kho .hot');
  await p.click('#sh [data-fin]'); await u.closed();
  assert.equal((await u.tr()).st, 'done');
  assert.deepEqual([await u.stock(''), await u.stock(CN)], [100, 0]);
}));

test('nhân viên bán hàng và thủ kho làm được cả luồng, người chỉ xem không thấy nút duyệt', async () => {
  const s = await startServer();
  const apps = [];
  const open = async (cookie, branch) => { const a = await openApp(s.url, { cookie, branch }); apps.push(a); return a.page; };
  try {
    const chu = await admin(s);
    await seed(s, chu);
    const moi = { ban: ['b_out', 'p_view', 'd_view'], kho: ['n_in', 'd_view'], xem: ['d_view'] };
    const login = async (k) => (await taoTk(s, chu, { username: k, rights: moi[k] })).cookie;
    const ban = await open(await login('ban'), ''), kho = await open(await login('kho'), CN), xem = await open(await login('xem'), '');
    const ub = ui(ban), uk = ui(kho);
    await ban.evaluate(() => window.__kamy.go('ban'));
    await ub.send(['r1']);
    await kho.click('#nav [data-v="kho"]');
    await kho.click('#trn-kho .red');
    await kho.click('#sh [data-ok]'); await uk.closed();
    await ban.click('#nav [data-v="kho"]');
    await ban.click('#trn-kho .hot');
    await xem.waitForFunction(() => window.__kamy.RAW.MV.some(m => m.st === 'recv'));
    assert.equal(await xem.locator('#trn-kho .hot').count(), 0, 'người chỉ xem');
    await ban.click('#sh [data-fin]'); await ub.closed();
    assert.deepEqual([(await ub.tr()).st, await ub.stock(CN)], ['done', 50]);
    for (const a of apps) assert.deepEqual(a.errors, []);
  } finally { for (const a of apps) await a.close(); await s.stop(); }
});
