// CR-019: các bước của đơn bàn giao (server/giao.mjs, hàm thuần). Bảng bước: docs/01 mục 4.13, docs/02 mục 14.1.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeDeliv, stepDeliv, closeDeliv, freeCrew, slipNo } from '../../server/giao.mjs';

const NOW = Date.UTC(2026, 11, 21, 3, 4, 5); // 10:04:05 giờ VN
const CHU = { uid: 'chu', name: 'Chủ', owner: true }, BAN = { uid: 'ban', name: 'Bán' }, G1 = { uid: 'g1', name: 'Giao Một', worker: true }, G2 = { uid: 'g2', name: 'Giao Hai', worker: true };
const rolls = () => ({
  c1: { fab: 'f1', color: 'Đen', n: 1, len: 50, left: 50, cost: 40000 },
  c2: { fab: 'f1', color: 'Đen', n: 2, len: 30, left: 30, cost: 45000 },
  k0: { fab: 'f1', color: 'Đen', n: 0, len: 100, left: 100, cost: 30000, bulk: 1, lot: 'Tồn kỳ trước' },
  x1: { fab: 'f1', color: 'Đen', n: 9, len: 20, left: 20, cost: 1, br: 'b1' },
});
const ctx = (o = {}) => ({ id: 'd1', now: NOW, moveId: 'm1', taken: () => false, rolls: rolls(), crew: { g1: 'Giao Một', g2: 'Giao Hai' },
  fabrics: { f1: { code: 'K01' } }, partners: { kh: { kind: 'customer', name: 'Khách' }, khcn: { kind: 'customer', name: 'Khách CN', br: 'b1' }, xe: { kind: 'service', name: 'Xe' } }, places: { '': 'Cửa hàng chính', b1: 'Chi nhánh Một' }, ...o });
const LINES = [{ fab: 'f1', color: 'Đen', whole: 1, cuts: [{ roll: 'c1', qty: 50, whole: 1 }] }, { fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'c2', qty: 10 }] }];
const bao = (o = {}, w = CHU, c = ctx()) => makeDeliv({ partner: 'kh', lines: LINES, who: '@shop', ...o }, undefined, w, c);
const don = (st = 'wait', o = {}) => ({ ...bao({ who: 'g1', shipTo: 'xe', ship: 80000 }).deliv, st, ...(st === 'sent' ? { real: [{ ...LINES[0], whole: 0, cuts: [{ roll: 'c1', qty: 48 }] }] } : {}), ...o });
const ok = r => { assert.equal(r.error, undefined); return r; };

test('báo hàng: server đặt số đơn, người lập, trạng thái, lịch sử; bỏ mọi trường lạ, nhất là giá', () => {
  const { deliv: d } = ok(bao({ lines: [{ ...LINES[1], price: 70000, amt: 1, cost: 2, cuts: [{ roll: 'c2', qty: 10, cost: 45000 }] }], by: 'Giả', st: 'done', hist: [{ act: 'x' }], total: 5, move: 'm', phone: ' 09 ', addr: 'Số 1', note: 'gọi trước' }, BAN));
  assert.deepEqual(d, { no: 'BG261221-100405', partner: 'kh', lines: [{ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'c2', qty: 10 }] }], shipTo: '', ship: 0, phone: '09', addr: 'Số 1', note: 'gọi trước', who: '', whoName: '', shop: 1, st: 'wait', hist: [{ at: NOW, by: 'Bán', act: 'new', txt: '' }], at: NOW, by: 'Bán', byId: 'ban' });
});

test('báo hàng: sai nơi nhận, sai hàng, sai cước thì không nhận', () => {
  for (const [o, e] of [[{ partner: '' }, 'giao-to'], [{ partner: 'la' }, 'giao-to'], [{ partner: 'khcn' }, 'giao-to'], [{ partner: 'xe' }, 'giao-to'], [{ partner: undefined, dest: 'la' }, 'giao-to'], [{ partner: undefined, dest: '' }, 'giao-to'],
    [{ lines: [] }, 'invalid-argument'], [{ lines: 'x' }, 'invalid-argument'], [{ lines: [{ ...LINES[1], cuts: [{ roll: 'c2', qty: 0 }] }] }, 'invalid-argument'], [{ lines: [{ ...LINES[1], cuts: [{ roll: 'c2', qty: -3 }] }] }, 'invalid-argument'], [{ lines: [{ ...LINES[1], cuts: [{ roll: 'c2', qty: '5' }] }] }, 'invalid-argument'],
    [{ lines: [{ ...LINES[1], fab: 'la' }] }, 'invalid-argument'], [{ lines: [{ ...LINES[1], cuts: [{ roll: 'x1', qty: 5 }] }] }, 'giao-stock'], [{ lines: [{ ...LINES[1], cuts: [{ roll: 'c2', qty: 31 }] }] }, 'giao-stock'], [{ lines: [LINES[1], { ...LINES[1], cuts: [{ roll: 'c2', qty: 25 }] }] }, 'giao-stock'],
    [{ ship: 50000 }, 'giao-ship'], [{ ship: 50000, shipTo: 'kh' }, 'giao-ship'], [{ ship: -1, shipTo: 'xe' }, 'giao-ship'], [{ who: 'la' }, 'giao-who']]) assert.equal(bao(o).error, e, JSON.stringify(o));
  assert.equal(ok(bao({ partner: undefined, dest: 'b1' })).deliv.dest, 'b1');
  assert.equal('partner' in bao({ partner: undefined, dest: 'b1' }).deliv, false);
  assert.equal(ok(makeDeliv({ br: 'b1', dest: '', who: 'g1', lines: [{ ...LINES[1], cuts: [{ roll: 'x1', qty: 5 }] }] }, undefined, CHU, ctx())).deliv.br, 'b1', 'chi nhánh trả hàng về cửa hàng chính');
});

test('ai lập đơn cũng phải chọn người giao; sau đó chỉ chủ shop đổi được', () => {
  assert.equal(bao({ who: 'g1' }, BAN).deliv.whoName, 'Giao Một');
  for (const w of [CHU, BAN]) assert.equal(bao({ who: '' }, w).error, 'giao-chon');
  assert.equal(ok(bao({ who: '' }, CHU, ctx({ crew: {} }))).deliv.who, '', 'chưa có tài khoản giao thì không hỏi');
  const d = don();
  assert.deepEqual([d.who, d.whoName], ['g1', 'Giao Một']);
  const s = ok(makeDeliv({ ...d, who: '', note: 'mới', by: 'Giả', at: 1 }, d, BAN, ctx({ now: NOW + 5 }))).deliv;
  assert.deepEqual([s.who, s.whoName, s.note, s.by, s.at, s.no], ['g1', 'Giao Một', 'mới', 'Chủ', NOW, d.no]);
  assert.deepEqual(s.hist.map(h => h.act), ['new', 'edit']);
  assert.equal(makeDeliv({ ...d, who: 'g2' }, d, CHU, ctx()).deliv.whoName, 'Giao Hai');
  for (const st of ['sent', 'ask', 'done', 'cancel']) assert.equal(makeDeliv(d, don(st), CHU, ctx()).error, 'conflict', st);
  assert.equal(makeDeliv({ ...d, br: 'b1' }, d, CHU, ctx()).error, 'giao-to', 'không chuyển đơn sang nơi khác');
});

test('mọi bước: đúng người, đúng trạng thái', () => {
  const real = [[48], [0]], why = 'Khách hẹn lại', all = ['wait', 'sent', 'ask', 'done', 'cancel'];
  const T = { assign: [CHU, ['wait'], { to: 'g2' }], sent: [G1, ['wait'], { real }], ask: [G1, ['wait'], { why }], keep: [CHU, ['ask'], {}], back: [CHU, ['sent'], { why }], cancel: [CHU, ['wait', 'ask', 'sent'], { why }] };
  for (const [act, [w, from, args]] of Object.entries(T)) {
    for (const st of all) assert.equal(stepDeliv(don(st), act, args, w, ctx()).error, from.includes(st) ? undefined : 'conflict', act + ' từ ' + st);
    for (const kh of [CHU, BAN, G1, G2]) if (kh !== w) assert.equal(stepDeliv(don(from[0], { byId: 'khac' }), act, args, kh, ctx()).error, 'permission-denied', act + ' bởi ' + kh.name);
  }
  assert.equal(stepDeliv(don(), 'la', {}, CHU, ctx()).error, 'invalid-argument');
  assert.equal(stepDeliv(undefined, 'sent', { real }, G1, ctx()).error, 'conflict');
});

test('người lập đơn hủy được đơn của mình khi còn chờ giao, sau đó thì không', () => {
  assert.equal(ok(stepDeliv(don('wait', { byId: 'ban' }), 'cancel', { why: 'nhầm' }, BAN, ctx())).deliv.st, 'cancel');
  for (const st of ['ask', 'sent']) assert.equal(stepDeliv(don(st, { byId: 'ban' }), 'cancel', { why: 'nhầm' }, BAN, ctx()).error, 'permission-denied', st);
});

test('xin hủy, trả lại, hủy đều phải có lý do; lý do nằm ở đơn và lịch sử', () => {
  for (const [act, st, w] of [['ask', 'wait', G1], ['back', 'sent', CHU], ['cancel', 'wait', CHU]]) {
    for (const why of [undefined, '', '  ', 5]) assert.equal(stepDeliv(don(st), act, { why }, w, ctx()).error, 'giao-why', act);
    const { deliv } = ok(stepDeliv(don(st), act, { why: ' Khách hẹn lại ' }, w, ctx()));
    assert.equal(deliv.why, 'Khách hẹn lại');
    assert.deepEqual(deliv.hist.at(-1), { at: NOW, by: w.name, act, txt: 'Khách hẹn lại' });
  }
  assert.equal('why' in ok(stepDeliv(don('ask', { why: 'x' }), 'keep', {}, CHU, ctx())).deliv, false);
});

test('giao người khác: bỏ trống là chưa giao cho ai; tài khoản lạ thì không', () => {
  assert.deepEqual((({ who, whoName, st }) => [who, whoName, st])(stepDeliv(don(), 'assign', { to: '' }, CHU, ctx()).deliv), ['', '', 'wait']);
  assert.equal(stepDeliv(don(), 'assign', { to: 'la' }, CHU, ctx()).error, 'giao-who');
});

test('hoàn thành đơn đi khách: trừ kho theo số thật, chưa sinh phiếu hay cước', () => {
  const r = ok(stepDeliv(don(), 'sent', { real: [[50], [8.5]] }, G1, ctx()));
  assert.deepEqual([r.rolls.c1.left, r.rolls.c2.left], [0, 21.5]);
  assert.deepEqual([r.move, r.expense, r.deliv.st], [undefined, undefined, 'sent']);
  assert.deepEqual(r.deliv.real, [LINES[0], { ...LINES[1], cuts: [{ roll: 'c2', qty: 8.5 }] }]);
  assert.deepEqual(r.deliv.lines, LINES, 'số báo giữ nguyên để so');
  // cây nguyên giao thiếu: thành cắt, cây còn phần dư
  const s = ok(stepDeliv(don(), 'sent', { real: [[48], [0]] }, G1, ctx()));
  assert.equal(s.rolls.c1.left, 2); assert.equal(s.rolls.c2, undefined);
  assert.deepEqual(s.deliv.real, [{ fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'c1', qty: 48 }] }]);
});

test('hoàn thành: quá số còn của cây thì báo cây nào, không trừ gì; không giao gì thì phải xin hủy', () => {
  const r = stepDeliv(don(), 'sent', { real: [[50], [30.5]] }, G1, ctx());
  assert.equal(r.error, 'giao-stock'); assert.deepEqual(r.lack, [{ i: 1, j: 0, left: 30 }]); assert.equal(r.rolls, undefined);
  const ban = ctx(); delete ban.rolls.c2; ban.rolls.c1.left = 0; // đã bị bán thẳng trước khi giao
  assert.deepEqual(stepDeliv(don(), 'sent', { real: [[50], [10]] }, G1, ban).lack, [{ i: 0, j: 0, left: 0 }, { i: 1, j: 0, left: 0 }]);
  assert.equal(stepDeliv(don(), 'sent', { real: [[0], [0]] }, G1, ctx()).error, 'giao-zero');
  for (const real of [undefined, [], [[50]], [[50], [1, 2]], [[50], ['8']], [[50], [-1]], [[50], [NaN]], 'x']) assert.equal(stepDeliv(don(), 'sent', { real }, G1, ctx()).error, 'invalid-argument', JSON.stringify(real));
  const hai = don('wait', { lines: [LINES[1], LINES[1]] }); // cùng một cây ở hai dòng: cộng lại mới so
  assert.equal(stepDeliv(hai, 'sent', { real: [[20], [20]] }, G1, ctx()).error, 'giao-stock');
});

test('hoàn thành đơn đi chi nhánh: trừ kho, sinh phiếu chuyển chờ duyệt và cước ghi nợ, đơn xong luôn', () => {
  const lines = [...LINES, { fab: 'f1', color: 'Đen', whole: 1, cuts: [{ roll: 'k0', qty: 7, bulk: 1 }] }];
  const d = { ...don(), dest: 'b1', lines, note: 'xe chiều' }; delete d.partner;
  const r = ok(stepDeliv(d, 'sent', { real: [[50], [10], [7]] }, G1, ctx()));
  assert.deepEqual(r.move, { type: 'tr', no: 'CK261221-100405', partner: '', br: '', to: 'b1', lines: [
    { fab: 'f1', color: 'Đen', qty: 50, price: 0, amt: 0, cost: 2000000, whole: 1, cuts: [{ roll: 'c1', qty: 50, cost: 40000, whole: 1 }] },
    { fab: 'f1', color: 'Đen', qty: 10, price: 0, amt: 0, cost: 450000, whole: 0, cuts: [{ roll: 'c2', qty: 10, cost: 45000 }] },
    { fab: 'f1', color: 'Đen', qty: 7, price: 0, amt: 0, cost: 210000, whole: 1, cuts: [{ roll: 'k0', qty: 7, cost: 30000, bulk: 1 }] },
  ], sub: 0, disc: 0, total: 0, cost: 2660000, ship: 80000, shipM: 'debt', shipTo: 'xe', shipPaid: 0, st: 'wait', note: 'xe chiều', at: NOW, by: 'Giao Một', deliv: 'd1' });
  assert.deepEqual(r.expense, { cat: 'ship', amount: 80000, method: 'cash', note: 'Chi phí chuyển hàng sang Chi nhánh Một phiếu CK261221-100405', partner: 'xe', move: 'm1', at: NOW, by: 'Giao Một' });
  assert.deepEqual([r.deliv.st, r.deliv.move], ['done', 'm1']);
  assert.equal(ok(stepDeliv({ ...d, ship: 0, shipTo: '' }, 'sent', { real: [[50], [10], [7]] }, G1, ctx())).expense, undefined);
});

test('trả lại người giao, hủy sau khi giao: trả đủ số đã trừ, kể cả cây vừa kiểm lại', () => {
  for (const [act, st] of [['back', 'wait'], ['cancel', 'cancel']]) {
    const c = ctx(); c.rolls.c1.left = 2;
    const r = ok(stepDeliv(don('sent'), act, { why: 'x' }, CHU, c));
    assert.equal(r.rolls.c1.left, 50); assert.equal(r.deliv.st, st); assert.equal('real' in r.deliv, act === 'cancel');
  }
  assert.equal(stepDeliv(don(), 'cancel', { why: 'x' }, CHU, ctx()).rolls, undefined, 'chưa giao thì kho không đổi');
});

/* ---- chốt bằng gói phiếu bán, phiếu chuyển ---- */
const phieu = (o = {}) => ({ type: 'out', partner: 'kh', deliv: 'd1', lines: [{ fab: 'f1', color: 'Đen', qty: 47, cuts: [{ roll: 'c1', qty: 47 }] }], ...o });
const chot = (d, { m = phieu(), left = { c1: 3 }, w = CHU, r } = {}) => closeDeliv(d, 'm1', m, w, ctx({ rolls: r || rolls(), after: id => (id in left ? { ...rolls()[id], left: left[id] } : (r || rolls())[id]) }));

test('chốt: chỉ chủ shop, chỉ từ chờ giao hoặc chờ xác nhận, phiếu phải đúng khách và đúng kho', () => {
  const r = ok(chot(don()));
  assert.deepEqual([r.deliv.st, r.deliv.move, r.deliv.hist.at(-1).act], ['done', 'm1', 'done']);
  assert.equal(chot(don(), { w: BAN }).error, 'permission-denied');
  assert.equal(chot(don(), { w: G1 }).error, 'permission-denied');
  for (const st of ['ask', 'done', 'cancel']) assert.equal(chot(don(st)).error, 'conflict', st);
  for (const m of [null, phieu({ deliv: 'd2' }), phieu({ partner: 'khcn' }), phieu({ type: 'tr', to: 'b1' }), phieu({ br: 'b1' })]) assert.equal(chot(don(), { m }).error, m ? 'giao-to' : 'conflict');
  assert.equal(chot(don(), { left: { c1: 4 } }).error, 'conflict', 'kho trừ không khớp phiếu');
  const d = { ...don(), dest: 'b1' }; delete d.partner;
  assert.equal(ok(chot(d, { m: phieu({ type: 'tr', partner: '', to: 'b1' }) })).deliv.st, 'done');
});

test('chốt đơn đã giao: tồn cuối = tồn trước đơn − số chốt, không trừ hai lần; cây bỏ khỏi phiếu được trả lại', () => {
  const r = rolls(); r.c1.left = 2; // đã trừ 48 lúc người giao hoàn thành
  assert.equal(ok(chot(don('sent'), { r })).deliv.st, 'done');
  assert.equal(chot(don('sent'), { r, left: {} }).error, 'conflict', 'giữ nguyên kho là sai');
  const m = phieu({ lines: [{ fab: 'f1', color: 'Đen', qty: 5, cuts: [{ roll: 'c2', qty: 5 }] }] });
  assert.equal(chot(don('sent'), { r, m, left: { c2: 25 } }).error, 'conflict', 'quên trả cây c1');
  assert.equal(ok(chot(don('sent'), { r, m, left: { c1: 50, c2: 25 } })).deliv.st, 'done');
  const doLai = phieu({ lines: [{ fab: 'f1', color: 'Đen', qty: 49, cuts: [{ roll: 'c1', qty: 49, book: 50, whole: 1 }] }] });
  assert.equal(ok(chot(don('sent'), { r, m: doLai, left: { c1: 0 } })).deliv.st, 'done', 'đo lại cây nguyên: trừ hết cây');
});

test('đơn vừa được sửa sau lúc người giao mở: không nhận số mét, kẻo ghi nhầm cây', () => {
  const real = [[48], [0]];
  assert.equal(stepDeliv(don(), 'sent', { real, from: 1 }, G1, ctx()).error, undefined);
  assert.equal(stepDeliv(don('wait', { hist: [{}, {}] }), 'sent', { real, from: 1 }, G1, ctx()).error, 'conflict');
});

test('trả lại đơn mà người giao đã ngừng dùng: đơn chờ giao, chưa giao cho ai', () => {
  const { deliv } = ok(stepDeliv(don('sent'), 'back', { why: 'x' }, CHU, ctx({ crew: { g2: 'Giao Hai' } })));
  assert.deepEqual([deliv.st, deliv.who, deliv.whoName], ['wait', '', '']);
});

test('khóa người giao: đơn chưa giao về chưa giao cho ai, đơn khác giữ nguyên', () => {
  const D = { a: don(), b: don('ask'), c: don('sent'), d: don('done'), e: don('wait', { who: 'g2' }) };
  const L = freeCrew(D, 'g1', 'Chủ', NOW);
  assert.deepEqual(L.map(x => [x.id, x.deliv.who, x.deliv.whoName, x.deliv.st]), [['a', '', '', 'wait'], ['b', '', '', 'ask']]);
  assert.match(L[0].deliv.hist.at(-1).txt, /Giao Một/);
});

test('số đơn theo giờ Việt Nam, trùng thì thêm đuôi', () => {
  assert.equal(slipNo('BG', NOW, () => false), 'BG261221-100405');
  assert.equal(slipNo('BG', NOW, no => ['BG261221-100405', 'BG261221-100405-2'].includes(no)), 'BG261221-100405-3');
});
