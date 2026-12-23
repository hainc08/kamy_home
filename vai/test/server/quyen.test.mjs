// Quyền ghi của nhân viên kiểm ở server (server/quyen.mjs). Vai trò như ROLES trong web/js/00-nen.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rightsOf, canWriteDoc, needsPin, slipLack, dupName, RIGHT_KEYS } from '../../server/quyen.mjs';

const ROLE = {
  viewer: [],
  sales: ['b_out', 'p_view', 'd_view'],
  stock: ['k_edit', 'n_in', 'n_ret', 'd_view'],
  cashier: ['b_out', 'b_price', 'p_view', 'p_edit', 'p_pay', 'd_view', 'r_view', 'k_cost', 'e_edit'],
};
const nv = (list, uid = 'u1') => ({ uid, owner: false, member: true, rights: Object.fromEntries(RIGHT_KEYS.map(k => [k, list.includes(k)])) });
const AD = { uid: 'ad', owner: true, admin: true, member: true, rights: {} };
const CHU = { uid: 'chu', owner: true, admin: false, member: true, rights: Object.fromEntries(RIGHT_KEYS.map(k => [k, true])) };
const LA = { uid: 'la', owner: false, member: false, rights: {} };
const set = (w, c, id, data, prev) => canWriteDoc(w, c, id, data, prev, false);
const del = (w, c, id, prev) => canWriteDoc(w, c, id, undefined, prev, true);

test('chủ ghi mọi bảng, người lạ không ghi gì', () => {
  for (const c of ['fabrics', 'moves', 'settings', 'bang-la']) {
    assert.equal(set(CHU, c, 'x', { type: 'in' }), true, c);
    assert.equal(set(LA, c, 'x', { type: 'in' }), false, c);
  }
  assert.equal(set(LA, 'members', 'la', {}), false);
  assert.equal(set(LA, 'logs', 'l1', {}), false);
});

test('tài khoản và quyền chỉ server ghi: không ai ghi thẳng staff, invites', () => {
  for (const w of [AD, CHU, nv(RIGHT_KEYS)]) for (const c of ['staff', 'invites']) {
    assert.equal(set(w, c, 'u1', { rights: {} }), false, c);
    assert.equal(del(w, c, 'u1', {}), false, c);
  }
});

test('chủ shop: không đụng PIN, không sửa hay xóa nhật ký; admin thì được', () => {
  assert.equal(set(CHU, 'settings', 'shop', { name: 'A' }, { name: 'B', liqh: 'x' }), true);
  for (const liqh of ['x', 'y']) assert.equal(set(CHU, 'settings', 'shop', { name: 'A', liqh }, { name: 'B', liqh: 'x' }), false);
  assert.equal(del(CHU, 'settings', 'shop', { liqh: 'x' }), false);
  assert.equal(set(AD, 'settings', 'shop', { liqh: 'y' }, { liqh: 'x' }), true);
  assert.equal(set(CHU, 'logs', 'l1', {}), true);
  assert.equal(set(CHU, 'logs', 'l1', {}, { act: 'del' }), false);
  assert.equal(del(CHU, 'logs', 'l1', {}), false);
  assert.equal(del(AD, 'logs', 'l1', {}), true);
});

test('rightsOf: theo vai; nhân viên lấy quyền từ staff, chưa có thì không có quyền', () => {
  const db = { staff: { u1: { rights: { b_out: true } } }, invites: { 'a@x.vn': { rights: { n_in: true } } } };
  const a = rightsOf(db, { uid: 'u1', role: 'sales', email: 'a@x.vn' });
  assert.deepEqual([a.member, a.owner, a.admin, a.rights.b_out, a.rights.n_in], [true, false, false, true, false]);
  assert.equal(rightsOf(db, { uid: 'u2', role: 'sales', email: 'a@x.vn' }).rights.n_in, false, 'lời mời cũ không còn tác dụng');
  const c = role => (({ owner, admin }) => [owner, admin])(rightsOf(db, { uid: 'c', role }));
  assert.deepEqual([c('owner'), c('admin')], [[true, false], [true, true]]);
  assert.equal(rightsOf(db, null).member, false);
  assert.equal(rightsOf(db, { uid: 'u1', role: 'vai-la' }).member, false);
  assert.equal(rightsOf(db, { uid: 'u1', role: 'cutter' }).member, false, 'nhân viên cắt cũng không có quyền nào');
  for (const w of [{ member: true, admin: true, owner: true, rights: {} }, { member: true, owner: true, rights: {} }]) assert.equal(canWriteDoc(w, 'cutjobs', 'x', {}, undefined, false, {}), false);
  const g = rightsOf(db, { uid: 'u1', role: 'shipper' });
  assert.deepEqual([g.member, g.rights.b_out], [false, false], 'nhân viên giao không có quyền nào (CR-019)');
});

test('bán hàng ghi được một phiếu bán', () => {
  const w = nv(ROLE.sales);
  assert.equal(set(w, 'moves', 'm1', { type: 'out' }), true);
  assert.equal(set(w, 'moves', 't1', { type: 'tr', st: 'wait' }), true);
  for (const c of ['rolls', 'payments', 'expenses', 'holds', 'partners', 'logs']) assert.equal(set(w, c, 'x', { a: 1 }), true, c);
});

test('bán hàng không nhập hàng, không đụng quỹ, cài đặt, không xóa phiếu hay khách', () => {
  const w = nv(ROLE.sales);
  assert.equal(set(w, 'moves', 'm1', { type: 'in' }), false);
  assert.equal(set(w, 'funds', 'f1', { kind: 'add' }), false);
  assert.equal(set(w, 'settings', 'shop', { name: 'x' }), false);
  assert.equal(del(w, 'moves', 'm1', { type: 'out' }), false);
  assert.equal(del(w, 'partners', 'k1', {}), false);
  assert.equal(set(w, 'fabrics', 'f1', {}), false);
});

test('thủ kho nhập, trả, kiểm kho, sửa mẫu; không bán, không xóa khoản tiền', () => {
  const w = nv(ROLE.stock);
  for (const type of ['in', 'ret', 'adj', 'open', 'rs']) assert.equal(set(w, 'moves', 'm', { type }), true, type);
  assert.equal(set(w, 'fabrics', 'f1', {}), true);
  assert.equal(del(w, 'fabrics', 'f1', {}), true);
  assert.equal(del(w, 'moves', 'o1', { type: 'open', lines: [{ bulk: 1, qty: 1 }] }), true);
  assert.equal(set(w, 'moves', 'm', { type: 'out' }), false);
  assert.equal(del(w, 'payments', 'p1', {}), false);
  assert.equal(del(w, 'moves', 'm1', { type: 'in' }), false);
});

test('chỉ xem: không ghi bảng nghiệp vụ, vẫn ghi nhật ký và lần vào app của mình', () => {
  const w = nv(ROLE.viewer);
  for (const c of ['fabrics', 'rolls', 'moves', 'partners', 'payments', 'expenses', 'holds', 'funds', 'closings']) assert.equal(set(w, c, 'x', { type: 'out' }), false, c);
  assert.equal(set(w, 'logs', 'l1', {}), true);
  assert.equal(set(w, 'members', 'u1', {}), true);
  assert.equal(set(w, 'members', 'u2', {}), false);
  assert.equal(set(w, 'staff', 'u1', {}), false);
  assert.equal(set(w, 'invites', 'a@x.vn', {}), false);
});

test('đổi nợ đầu kỳ cần quyền thu chi (p_pay)', () => {
  assert.equal(set(nv(ROLE.sales), 'partners', 'k1', { name: 'A', ob: 500000 }, { name: 'A', ob: 0 }), false);
  assert.equal(set(nv(ROLE.cashier), 'partners', 'k1', { name: 'A', ob: 500000 }, { name: 'A', ob: 0 }), true);
  assert.equal(set(nv(ROLE.sales), 'partners', 'k2', { name: 'Khách mới' }), true);
  assert.equal(set(nv(['p_edit']), 'partners', 'k3', { name: 'B', ob: 0 }, { name: 'C' }), true, 'thiếu ob coi là 0');
  assert.equal(set(nv(ROLE.sales), 'partners', 'k3', { name: 'C', ob: 0 }, { name: 'C' }), true, 'không đổi gì: thiếu ob coi là 0');
});

test('chỉ đổi ảnh chứng từ của phiếu', () => {
  const prev = { type: 'in', total: 100, imgs: [] };
  assert.equal(set(nv(ROLE.sales), 'moves', 'm1', { ...prev, imgs: ['a'] }, prev), true);
  assert.equal(set(nv(ROLE.sales), 'moves', 'm1', { ...prev, total: 200, imgs: ['a'] }, prev), false);
  assert.equal(set(nv(ROLE.viewer), 'moves', 'm1', { ...prev, imgs: ['a'] }, prev), false);
});

test('thông tin cửa hàng, chi phí cố định, chi nhánh', () => {
  assert.equal(set(nv(['a_shop']), 'settings', 'shop', { name: 'Shop' }, { name: 'Cũ', liqh: 'h1' }), true);
  assert.equal(set(nv(['a_shop']), 'settings', 'shop', { name: 'Shop', liqh: 'h2' }, { name: 'Cũ', liqh: 'h1' }), false);
  assert.equal(set(nv(['a_shop']), 'settings', 'shop', { name: 'Shop', liqh: 'h1' }, { name: 'Cũ', liqh: 'h1' }), false, 'gửi đúng mã băm cũng từ chối: không dò được PIN');
  assert.equal(set(nv(['e_edit']), 'settings', 'costs', { items: [] }), true);
  assert.equal(set(nv(ROLE.cashier.concat('a_shop')), 'settings', 'branches', { list: [] }), false);
});

test('phiếu loại lạ chỉ chủ ghi', () => {
  assert.equal(set(nv(RIGHT_KEYS), 'moves', 'm1', { type: 'xyz' }), false);
  assert.equal(set(nv(RIGHT_KEYS), 'moves', 'm1', {}), false);
});

test('tạo khách mới kèm nợ đầu kỳ cũng cần p_pay', () => {
  assert.equal(set(nv(ROLE.sales), 'partners', 'k9', { name: 'Mới', ob: 300000 }), false);
  assert.equal(set(nv(ROLE.sales), 'partners', 'k9', { name: 'Mới', obCny: 10 }), false);
  assert.equal(set(nv(ROLE.cashier), 'partners', 'k9', { name: 'Mới', ob: 300000 }), true);
});

// ---------- lệnh ghi cần PIN (chỉ xét với nhân viên) ----------
const pinSet = (c, data, prev) => needsPin(c, data, prev, false);
const pinDel = (c, prev) => needsPin(c, undefined, prev, true);

test('PIN: xóa mẫu vải', () => {
  assert.equal(pinDel('fabrics', { code: 'A' }), true);
  assert.equal(pinSet('fabrics', { code: 'A', name: 'mới' }, { code: 'A' }), false);
});

test('PIN: phiếu thanh lý, bán thường thì không', () => {
  assert.equal(pinSet('moves', { type: 'out', liq: 1 }), true);
  assert.equal(pinSet('moves', { type: 'out' }), false);
  assert.equal(pinSet('moves', { type: 'out', liq: 1, imgs: ['a'] }, { type: 'out', liq: 1 }), false, 'thêm ảnh cho phiếu thanh lý đã có');
});

test('PIN: tồn đầu kỳ qua sửa số lượng (qa), kiểm kho thường thì không', () => {
  assert.equal(pinSet('moves', { type: 'open', qa: 1 }), true);
  assert.equal(pinSet('moves', { type: 'adj', qa: 1, ob: 1 }), true);
  assert.equal(pinSet('moves', { type: 'adj', qa: 1 }), false);
  assert.equal(pinSet('moves', { type: 'open' }), false, 'nhập tồn kỳ trước theo cây');
});

test('PIN: hủy phiếu (xóa moves), trừ dòng tồn kỳ trước', () => {
  assert.equal(pinDel('moves', { type: 'out' }), true);
  assert.equal(pinDel('moves', { type: 'open', qa: 1, lines: [{ bulk: 1, qty: 1 }] }), false, 'sửa tồn kỳ trước hàng loạt xóa phiếu khi hết dòng');
  assert.equal(pinDel('moves', { type: 'open', lines: [{ qty: 1, rolls: ['r1'] }] }), true, 'phiếu tồn đầu kỳ theo cây');
});

test('PIN: xóa cây vải, trừ dòng tồn kỳ trước chưa bán (giao diện đưa về 0 không hỏi mật mã)', () => {
  assert.equal(pinDel('rolls', { fab: 'f' }), true);
  assert.equal(pinDel('rolls', { fab: 'f', open: 1, bulk: 1, len: 9, left: 9 }), false);
  assert.equal(pinDel('rolls', { fab: 'f', open: 1, bulk: 1, len: 9, left: 5 }), true, 'đã bán một phần');
  assert.equal(pinDel('rolls', { fab: 'f', open: 1, len: 9, left: 9 }), true, 'cây tồn đầu kỳ: xóa theo phiếu, có hỏi mật mã');
});

test('PIN: xóa ở mọi bảng khác đều cần', () => {
  for (const c of ['holds', 'closings', 'settings', 'members', 'bang-la']) assert.equal(pinDel(c, { at: 1 }), true, c);
});

test('PIN: khách, nợ đầu kỳ', () => {
  assert.equal(pinDel('partners', { name: 'A' }), true);
  assert.equal(pinSet('partners', { name: 'A', ob: 500 }, { name: 'A' }), false, 'nợ đầu kỳ lần đầu');
  assert.equal(pinSet('partners', { name: 'A', ob: 500 }, { name: 'A', ob: 0 }), false, 'ob 0 coi như chưa có');
  assert.equal(pinSet('partners', { name: 'A', ob: 500 }, { name: 'A', ob: 300 }), true, 'đổi nợ đầu kỳ đã có');
  assert.equal(pinSet('partners', { name: 'B', ob: 300 }, { name: 'A', ob: 300 }), false, 'đổi tên');
});

test('PIN: khoản tiền', () => {
  const p = { partner: 'k', dir: 'in', amount: 100, method: 'cash', hold: 'h1' };
  assert.equal(pinDel('payments', p), true);
  assert.equal(pinSet('payments', { ...p, amount: 200 }, p), true);
  assert.equal(pinSet('payments', { ...p, method: 'transfer' }, p), true);
  assert.equal(pinSet('payments', { ...p, move: 'm1' }, p), false, 'gán khoản cọc vào phiếu');
  assert.equal(pinSet('payments', p), false, 'khoản mới');
});

test('PIN: chi phí', () => {
  const e = { amount: 100, cat: 'ship' };
  assert.equal(pinDel('expenses', e), true);
  assert.equal(pinSet('expenses', { ...e, amount: 50 }, e), true);
  assert.equal(pinSet('expenses', { ...e, note: 'x' }, e), false);
  assert.equal(pinSet('expenses', e), false);
});

test('PIN: hủy giữ hàng', () => {
  assert.equal(pinSet('holds', { status: 'cancel' }, { status: 'open' }), true);
  assert.equal(pinSet('holds', { status: 'done', move: 'm' }, { status: 'open' }), false, 'khách lấy hàng');
  assert.equal(pinSet('holds', { status: 'cancel', note: 'x' }, { status: 'cancel' }), false);
});

test('PIN: xóa ảnh chứng từ', () => {
  for (const c of ['moves', 'payments', 'expenses']) {
    assert.equal(pinSet(c, { type: 'out', imgs: ['a'] }, { type: 'out', imgs: ['a', 'b'] }), true, c);
    assert.equal(pinSet(c, { type: 'out', imgs: ['a', 'b'] }, { type: 'out', imgs: ['a'] }), false, c);
  }
});

test('PIN: xóa dòng quỹ', () => {
  assert.equal(pinDel('funds', { kind: 'add' }), true);
  assert.equal(pinSet('funds', { kind: 'add' }), false);
  assert.equal(pinSet('funds', { kind: 'add', amount: 9 }, { kind: 'add', amount: 5 }), true, 'sửa khoản quỹ đã ghi');
  assert.equal(pinSet('funds', { kind: 'add', note: 'a' }, { kind: 'add' }), false);
});

// ---------- review cuối nhánh: ghi đè bản ghi đã có ----------
test('không ghi đè phiếu đã có thay cho hủy/sửa phiếu (cần d_cancel + quyền loại cũ và mới)', () => {
  const nhap = { type: 'in', partner: 'n', total: 1000, lines: [{ q: 1 }] };
  const ban = { type: 'out', partner: 'k', total: 500, lines: [{ q: 1 }] };
  assert.equal(set(nv(ROLE.sales), 'moves', 'm1', { type: 'out', total: 0, lines: [] }, nhap), false, 'bán hàng biến phiếu nhập thành phiếu rỗng');
  assert.equal(set(nv(ROLE.sales), 'moves', 'm2', { ...ban, total: 100 }, ban), false, 'bán hàng hạ tiền phiếu bán cũ');
  assert.equal(set(nv(ROLE.stock), 'moves', 'm2', { ...ban, type: 'in' }, ban), false, 'thủ kho biến phiếu bán thành phiếu nhập');
  assert.equal(set(nv([...ROLE.sales, 'd_cancel']), 'moves', 'm2', { ...ban, total: 100 }, ban), true, 'có quyền hủy phiếu (kèm PIN)');
  assert.equal(set(nv([...ROLE.sales, 'd_cancel']), 'moves', 'm1', { ...nhap, type: 'out' }, nhap), false, 'thiếu quyền của loại cũ (in)');
  assert.equal(needsPin('moves', { ...ban, total: 100 }, ban, false), true, 'sửa phiếu tại chỗ cần PIN');
});

test('sửa tồn kỳ trước tại chỗ: chỉ dòng không chia cây, chưa bán, không cần d_cancel hay PIN', () => {
  const g = (roll, qty) => ({ fab: 'f', color: 'Đen', lot: 'Tồn kỳ trước', lens: [qty], qty, price: 10, cost: 10, rolls: [roll], bulk: 1 });
  const cay = { fab: 'f', color: 'Đỏ', lens: [5, 5], qty: 10, price: 10, cost: 10, rolls: ['c1', 'c2'] };
  const dk = { type: 'open', qa: 1, total: 400, lines: [g('b1', 10), g('b2', 20), cay] };
  const rolls = { b1: { left: 10, len: 10 }, b2: { left: 20, len: 20 }, c1: { left: 5, len: 5 }, c2: { left: 5, len: 5 } };
  const w = nv(ROLE.stock);
  const ok = (moi, rl = rolls) => canWriteDoc(w, 'moves', 'o1', moi, dk, false, rl) && !needsPin('moves', moi, dk, false, rl);
  assert.equal(ok({ ...dk, total: 300, lines: [dk.lines[1], cay] }), true, 'bỏ một dòng');
  assert.equal(ok({ ...dk, total: 450, lines: [{ ...g('b1', 15) }, dk.lines[1], cay] }), true, 'sửa số một dòng');
  assert.equal(ok({ ...dk, total: 300, lines: [dk.lines[1], { ...cay, lot: 'Tồn gộp' }] }), false, 'đổi dòng khác');
  assert.equal(ok({ ...dk, total: 300, lines: [dk.lines[0], dk.lines[1]] }), false, 'bỏ dòng có chia cây');
  assert.equal(ok({ ...dk, total: 1, lines: [dk.lines[1], cay] }), false, 'tổng tiền không khớp dòng');
  assert.equal(ok({ ...dk, total: 300, lines: [dk.lines[1], cay] }, { ...rolls, b1: { left: 4, len: 10 } }), false, 'đã bán bớt');
  assert.equal(ok({ ...dk, at: 99, total: 300, lines: [dk.lines[1], cay] }), false, 'đổi ngày');
  assert.equal(set(w, 'moves', 'o1', { ...dk, type: 'adj' }, dk), false, 'đổi loại');
  const xoa = (prev, rl = rolls) => canWriteDoc(w, 'moves', 'o1', undefined, prev, true, rl) && !needsPin('moves', undefined, prev, true, rl);
  assert.equal(xoa({ ...dk, lines: [g('b1', 10)] }), true, 'còn đúng một dòng không chia cây');
  assert.equal(xoa(dk), false, 'còn nhiều dòng');
  assert.equal(xoa({ ...dk, lines: [cay] }), false, 'tồn đầu kỳ theo cây');
  assert.equal(needsPin('moves', { type: 'open', qa: 1 }, undefined, false), true, 'tạo tồn đầu kỳ mới vẫn cần PIN');
  const cu = { ...dk, total: 100, lines: [{ ...g('b1', 10), lot: 'Tồn gộp' }] };
  assert.equal(canWriteDoc(w, 'moves', 'o1', { ...dk, total: 120, lines: [g('b1', 12)] }, cu, false, rolls), true, 'app đổi tên lô cũ "Tồn gộp" khi đọc');
});

test('sửa khách đã có cần p_edit; bán/nhập chỉ được tạo khách mới', () => {
  const k = { name: 'A', kind: 'customer', phone: '1' };
  assert.equal(set(nv(ROLE.sales), 'partners', 'k1', { name: 'B', kind: 'customer' }, k), false);
  assert.equal(set(nv(['n_in']), 'partners', 'k1', {}, k), false);
  assert.equal(set(nv(['p_edit']), 'partners', 'k1', { ...k, name: 'B' }, k), true);
  assert.equal(set(nv(['p_pay']), 'partners', 'k1', { ...k, ob: 5, obAt: 1 }, k), true, 'thu chi nhập nợ đầu kỳ');
  assert.equal(set(nv(['p_pay']), 'partners', 'k1', { ...k, name: 'B' }, k), false, 'thu chi không đổi tên');
  assert.equal(set(nv(['p_pay']), 'partners', 'k1', { ...k, ob: 5, obNote: 'sổ cũ' }, k), true, 'kèm ghi chú nợ đầu kỳ');
  const khongSo = { name: 'A', kind: 'customer' };
  assert.equal(set(nv(['p_pay']), 'partners', 'k1', { ...khongSo, ob: 5, phone: '9' }, khongSo), true, 'điền số điện thoại đang trống');
  assert.equal(set(nv(['p_pay']), 'partners', 'k1', { ...k, ob: 5, phone: '9' }, k), false, 'không đổi số đã có');
  assert.equal(set(nv(ROLE.sales), 'partners', 'k2', { name: 'Mới' }), true);
});

// ---------- CR-002: chuyển hàng duyệt hai bước là sửa phiếu đã có, không phải hủy phiếu ----------
const CK = { type: 'tr', no: 'CK1', br: '', to: 'b1', st: 'wait', ship: 150, cost: 500, lines: [{ fab: 'f', color: 'Đen', qty: 50, price: 0, cost: 500, cuts: [{ roll: 'r1', qty: 50, cost: 10 }] }], at: 1, by: 'A' };
const nhan = (rq, them = {}) => ({ ...CK, st: 'recv', recvAt: 2, recvBy: 'B', recvNote: '', lines: [{ ...CK.lines[0], cuts: [{ ...CK.lines[0].cuts[0], rq, ...them }] }] });
const chot = (cu, got, st = 'done') => ({ ...cu, st, doneAt: 3, doneBy: 'A', cost: got * 10, lines: [{ ...cu.lines[0], qty: got, cost: got * 10, cuts: [{ ...cu.lines[0].cuts[0], sq: 50, qty: got, ...(got ? { nr: 'r9' } : {}) }] }] });
const ghiDe = (w, moi, cu) => set(w, 'moves', 'ck', moi, cu) && !needsPin('moves', moi, cu, false);

test('CR-002: duyệt nhận, hủy đơn, chốt đơn không cần quyền hủy hay PIN', () => {
  for (const r of [ROLE.sales, ['n_in']]) {
    assert.equal(ghiDe(nv(r), nhan(45), CK), true, 'nhận ' + r);
    assert.equal(ghiDe(nv(r), { ...CK, st: 'rej', recvAt: 2, recvBy: 'B', recvNote: '', rejWhy: 'sai hàng' }, CK), true, 'hủy đơn ' + r);
    assert.equal(ghiDe(nv(r), chot(nhan(45), 45), nhan(45)), true, 'chốt ' + r);
    const tuChoi = { ...CK, st: 'rej', recvAt: 2, recvBy: 'B', recvNote: '', rejWhy: 'sai hàng' };
    assert.equal(ghiDe(nv(r), chot(tuChoi, 0, 'cx'), tuChoi), true, 'chốt đơn bị hủy ' + r);
  }
  assert.equal(ghiDe(nv(ROLE.viewer), nhan(45), CK), false, 'chỉ xem');
});

test('CR-002: không lợi dụng bước duyệt để sửa phiếu', () => {
  const w = nv(ROLE.sales);
  assert.equal(ghiDe(w, nhan(51), CK), false, 'nhận nhiều hơn gửi');
  assert.equal(ghiDe(w, nhan(-1), CK), false, 'nhận số âm');
  assert.equal(ghiDe(w, nhan(45, { qty: 45 }), CK), false, 'đổi số gửi khi nhận');
  assert.equal(ghiDe(w, { ...nhan(45), ship: 0 }, CK), false, 'đổi chi phí vận chuyển');
  assert.equal(ghiDe(w, { ...nhan(45), to: 'b2' }, CK), false, 'đổi nơi nhận');
  assert.equal(ghiDe(w, { ...nhan(45), lines: [] }, CK), false, 'bỏ dòng');
  assert.equal(ghiDe(w, chot(CK, 50), CK), false, 'chốt khi nơi nhận chưa duyệt');
  assert.equal(ghiDe(w, chot(nhan(45), 50), nhan(45)), false, 'chốt khác số đã nhận');
  assert.equal(ghiDe(w, chot(nhan(45, { bad: 1 }), 45), nhan(45, { bad: 1 })), false, 'cây lỗi không vào kho nơi nhận');
  const xong = chot(nhan(45), 45);
  assert.equal(ghiDe(w, { ...xong, st: 'wait' }, xong), false, 'mở lại đơn đã xong');
});

// ---------- CR-011: đơn đang làm dở muốn hủy phải được bên kia xác nhận ----------
const XIN = (cu, them = {}) => ({ ...cu, st: 'ask', was: cu.st, askAt: 4, askBy: 'A', askWhy: 'gửi nhầm', ...them });
test('CR-011: yêu cầu hủy cần quyền hủy, mật mã và lý do; trả lời, rút lại thì không', () => {
  const huy = nv(['d_cancel']), nhanVien = nv(['n_in']);
  for (const cu of [CK, nhan(45)]) {
    const xin = XIN(cu);
    assert.equal(set(huy, 'moves', 'ck', xin, cu), true); assert.equal(needsPin('moves', xin, cu, false), true);
    assert.equal(set(nhanVien, 'moves', 'ck', xin, cu), false, 'không có quyền hủy phiếu');
    assert.equal(set(huy, 'moves', 'ck', XIN(cu, { askWhy: ' ' }), cu), false, 'thiếu lý do');
    assert.equal(set(huy, 'moves', 'ck', XIN(cu, { was: 'done' }), cu), false, 'sai bước cũ');
    assert.equal(set(huy, 'moves', 'ck', XIN(cu, { ship: 0 }), cu), false, 'đổi phiếu kèm theo');
    assert.equal(ghiDe(nhanVien, { ...cu, askAt: 4, askBy: 'A', askWhy: 'gửi nhầm', noAt: 5, noBy: 'B', noNote: '' }, xin), true, 'không đồng ý');
    assert.equal(ghiDe(huy, cu, xin), true, 'rút lại');
    assert.equal(ghiDe(nhanVien, chot(xin, 0, 'cx'), xin), true, 'đồng ý');
    assert.equal(ghiDe(nhanVien, chot(xin, 45, 'done'), xin), false, 'đang chờ hủy thì không chốt được');
  }
  assert.equal(ghiDe(nhanVien, nhan(45), XIN(CK)), false, 'đang chờ hủy thì không duyệt nhận được');
  assert.equal(ghiDe(nhanVien, { ...CK, st: 'rej', recvAt: 2, recvBy: 'B', recvNote: '' }, CK), false, 'nơi nhận hủy mà không ghi lý do');
});

test('CR-011: không ai xóa thẳng hay nhảy bước đơn chuyển đang làm dở, kể cả chủ shop', () => {
  for (const cu of [CK, nhan(45), XIN(CK), { ...CK, st: 'rej' }]) for (const w of [CHU, nv(RIGHT_KEYS)]) {
    assert.equal(del(w, 'moves', 'ck', cu), false, cu.st);
    assert.equal(set(w, 'moves', 'ck', { ...cu, st: 'done' }, cu), false, cu.st);
    assert.equal(set(w, 'moves', 'ck', { ...cu, imgs: ['a'] }, cu), true, 'thêm ảnh');
  }
  assert.equal(del(CHU, 'moves', 'ck', chot(nhan(45), 45)), true, 'đơn đã xong');
  assert.equal(del(CHU, 'moves', 'ck', { ...CK, st: undefined }), true, 'phiếu cũ trước CR-002');
});

// ---------- review kế hoạch 4 ----------
test('phiếu chuyển mới phải bắt đầu ở bước chờ duyệt', () => {
  assert.equal(set(nv(ROLE.sales), 'moves', 'ck', nhan(50)), false, 'phiếu đã hủy sống lại ở bước đã nhận');
  assert.equal(set(nv(ROLE.sales), 'moves', 'ck', { type: 'tr' }), false);
});

test('nhật ký chỉ thêm, không sửa', () => {
  assert.equal(set(nv(ROLE.sales), 'logs', 'l1', { what: 'x' }, { what: 'hủy phiếu' }), false);
});

test('PIN: mọi thay đổi của khoản tiền, chi phí trừ thêm ảnh và ghi chú', () => {
  const y = { partner: 'n', dir: 'out', amount: 100, method: 'cash', cny: 1, rate: 3600, at: 1, exp: 'e1', move: 'm1', note: '' };
  for (const k of [{ cny: 999 }, { rate: 1 }, { at: 2 }, { exp: '' }, { move: 'm2' }]) assert.equal(pinSet('payments', { ...y, ...k }, y), true, JSON.stringify(k));
  assert.equal(pinSet('payments', { ...y, note: 'a', imgs: ['x'] }, y), false);
  const e = { amount: 100, cat: 'ship', partner: 'n', at: 1 };
  for (const k of [{ partner: '' }, { cat: 'other' }, { at: 2 }]) assert.equal(pinSet('expenses', { ...e, ...k }, e), true, JSON.stringify(k));
});

test('PIN: thay ảnh chứng từ cũ bằng ảnh khác', () => {
  for (const c of ['moves', 'payments', 'expenses']) assert.equal(pinSet(c, { type: 'out', imgs: ['a', 'c'] }, { type: 'out', imgs: ['a', 'b'] }), true, c);
});

test('người thu chi nhập nợ đầu kỳ theo tệ cho NCC chưa có loại tiền, tỷ giá', () => {
  const n = { kind: 'supplier', name: 'NCC Thử', phone: '1' }, moi = { ...n, cur: 'cny', rate: 3600, ob: 36000, obCny: 10, obAt: 1 };
  assert.equal(set(nv(['p_pay']), 'partners', 'n1', moi, n), true);
  assert.equal(set(nv(['p_pay']), 'partners', 'n1', { ...moi, rate: 1 }, { ...n, cur: 'cny', rate: 3600 }), false, 'đổi tỷ giá đã có');
  assert.equal(set(nv(['b_out']), 'partners', 'n1', { ...n, cur: 'cny' }, n), false);
});

test('slipLack: phiếu nhập, bán, trả mới phải có tên và giá (CR-008)', () => {
  const l = price => [{ price }];
  const du = { in: { partner: 'n', lines: l(5), buy: [{ vnd: 5 }] }, ret: { partner: 'k', lines: l(5) }, rs: { partner: 'n', lines: l(5) }, out: { partner: '', lines: l(5) } };
  for (const [type, m] of Object.entries(du)) {
    assert.equal(slipLack('moves', { type, ...m }), '', type);
    assert.equal(slipLack('moves', { type, ...m, lines: l(0) }), 'price', type);
    if (type !== 'out') assert.equal(slipLack('moves', { type, ...m, partner: '' }), 'partner', type);
  }
  assert.equal(slipLack('moves', { type: 'in', partner: 'n', lines: l(5), buy: [{ vnd: 0, ship: 5 }] }), 'price', 'chỉ có cước, không có giá vải');
  assert.equal(slipLack('moves', { type: 'out', lines: l(0) }, { type: 'out', lines: l(0) }), '', 'phiếu cũ đã có thì không chặn (gắn ảnh)');
  for (const type of ['tr', 'open', 'adj']) assert.equal(slipLack('moves', { type, lines: l(0) }), '', type);
  assert.equal(slipLack('rolls', { type: 'in' }), '');
});

test('tên đối tác: trùng ở mọi nơi, mọi loại; giữ tên cũ thì được (CR-016)', () => {
  const P = { a: { kind: 'customer', name: 'Chị Lan' }, b: { kind: 'customer', name: 'Chị Lan', br: 'cn1' }, c: { kind: 'supplier', name: 'Minh Phát' } };
  assert.equal(dupName('m', { name: 'chị  lan.' }, undefined, P), true);
  assert.equal(dupName('m', { name: 'Minh Phát', kind: 'customer' }, undefined, P), true);
  assert.equal(dupName('m', { name: 'Chị Lản' }, undefined, P), false);
  assert.equal(dupName('m', { name: 'Khách Lẻ' }, undefined, {}), true);
  assert.equal(dupName('m', { name: 'Khách Lê' }, undefined, {}), false, 'tên người, không phải Khách lẻ');
  assert.equal(dupName('b', { name: 'Chị Lan', ob: 1 }, P.b, P), false, 'tên trùng sẵn vẫn ghi được nợ');
  assert.equal(dupName('b', { name: 'Minh Phát' }, P.b, P), true);
});

test('nối hai tên của cùng một người cần quyền sửa khách và xem công nợ (CR-016)', () => {
  const cu = { kind: 'customer', name: 'A' }, noi = { ...cu, same: 'g' };
  assert.equal(set(nv(['p_edit', 'p_view']), 'partners', 'k', noi, cu), true);
  assert.equal(set(nv(['p_edit', 'p_view']), 'partners', 'k', cu, noi), true);
  assert.equal(set(nv(['p_edit']), 'partners', 'k', noi, cu), false);
  assert.equal(set(nv(['b_out', 'p_view']), 'partners', 'k', noi), false);
  assert.equal(set(CHU, 'partners', 'k', noi, cu), true);
});

test('đơn bàn giao: ai được bán thì lập được; chỉ admin xóa (CR-019)', () => {
  for (const w of [nv(['b_out']), CHU]) { assert.equal(set(w, 'deliv', 'd', { st: 'wait' }), true); assert.equal(del(w, 'deliv', 'd', { st: 'wait' }), false); }
  for (const w of [nv(['n_in', 'k_edit', 'd_cancel']), LA]) assert.equal(set(w, 'deliv', 'd', { st: 'wait' }), false);
  assert.equal(del(AD, 'deliv', 'd', {}), true);
});

test('CR-033: nhóm giá của khách chỉ người sửa được khách hoặc sửa được giá mới đặt', () => {
  const moi = (r) => set(nv(r), 'partners', 'kt', { kind: 'customer', name: 'Mới', tier: 'si' });
  assert.equal(moi(ROLE.sales), false); assert.equal(moi(['b_out', 'b_price']), true); assert.equal(moi(['p_edit']), true);
  assert.equal(set(nv(ROLE.sales), 'partners', 'kt', { name: 'A', tier: 'si', phone: '1' }, { name: 'A', tier: 'si' }), true, 'không đổi nhóm: như cũ');
});

test('đơn đặt NCC (CR-044): người nhập vải ghi được, không ai trong nhân viên xóa được', () => {
  const w = nv(['n_in']), d = { no: 'DH1', partner: 'p', st: 'open', lines: [] };
  assert.equal(set(w, 'porders', 'd1', d), true);
  assert.equal(set(w, 'porders', 'd1', { ...d, st: 'closed' }, d), true);
  assert.equal(del(w, 'porders', 'd1', d), false);
  for (const r of [ROLE.sales, ROLE.viewer, ['n_ret'], ['p_pay']]) assert.equal(set(nv(r), 'porders', 'd1', d), false, r.join());
});
