// CR-004 đợt 2: luật việc cắt (server/cat.mjs), hàm thuần.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sameCut, planCut, stepCut, cancelCut, reviveCut, finishCut, freeCutter, cutView } from '../../server/cat.mjs';

const CHU = { uid: 'chu', name: 'Chủ', owner: true }, A = { uid: 'a', name: 'Cắt A', cutter: true }, B = { uid: 'b', name: 'Cắt B', cutter: true }, BAN = { uid: 'ban', name: 'Bán' };
const c = (o = {}) => ({ now: 1000, crew: { a: 'Cắt A', b: 'Cắt B' }, ...o });
const LE = { fab: 'f1', color: 'Đen', whole: 0, cuts: [{ roll: 'r1', qty: 12.5 }] }, CAY = { fab: 'f1', color: 'Đỏ', whole: 1, cuts: [{ roll: 'r2', qty: 30, whole: 1 }] };
const src = (lines, o = {}) => ({ src: 'deliv', no: 'BG1', br: '', lines, ...o });
const viec = (o = {}) => planCut(src([LE, CAY]), null, { to: 'a' }, CHU, c(o)).cut;

test('chỉ phần cắt lẻ thành việc, không kèm giá; nguyên cây hoặc chưa có người cắt nào thì không có việc', () => {
  const j = planCut(src([{ ...LE, price: 9, cuts: [{ ...LE.cuts[0], cost: 7 }] }, CAY]), null, {}, BAN, c()).cut;
  assert.deepEqual(j.lines, [{ fab: 'f1', color: 'Đen', cuts: [{ roll: 'r1', qty: 12.5 }] }]);
  assert.deepEqual([j.src, j.no, j.st, j.who, j.at], ['deliv', 'BG1', 'wait', '', 1000]);
  assert.equal(planCut(src([CAY]), null, {}, CHU, c()).cut, undefined);
  assert.equal(planCut(src([LE]), null, {}, CHU, c({ crew: {} })).cut, undefined);
  const mix = planCut(src([{ ...CAY, cuts: [...CAY.cuts, { roll: 'k', qty: 5, bulk: 1 }] }]), null, {}, CHU, c()).cut;
  assert.deepEqual(mix.lines[0].cuts, [{ roll: 'k', qty: 5 }], 'phần lấy từ tồn kỳ trước vẫn phải cắt');
});

test('chỉ chủ shop chọn được người cắt, và phải là tài khoản cắt đang dùng', () => {
  assert.equal(planCut(src([LE]), null, { to: 'a' }, BAN, c()).error, 'permission-denied');
  assert.equal(planCut(src([LE]), null, { to: 'x' }, CHU, c()).error, 'cat-who');
  assert.equal(planCut(src([LE]), null, { to: '__proto__' }, CHU, c()).error, 'cat-who');
  assert.deepEqual([viec().who, viec().whoName], ['a', 'Cắt A']);
});

test('sửa đơn: hàng đổi thì cắt lại, giữ người; hàng không đổi thì giữ nguyên; hết phần cắt thì bỏ việc', () => {
  const j = stepCut(viec(), 'start', {}, A, c()).cut;
  assert.equal(j.st, 'doing');
  const doi = planCut(src([{ ...LE, cuts: [{ roll: 'r1', qty: 9 }] }]), j, {}, BAN, c()).cut;
  assert.deepEqual([doi.st, doi.who, doi.startAt], ['wait', 'a', undefined]);
  assert.equal(planCut(src([CAY, LE]), j, {}, BAN, c()).cut, undefined, 'không có gì đổi thì không ghi');
  assert.equal(planCut(src([CAY]), j, {}, CHU, c()).cut.st, 'cancel');
  const nguoi = planCut(src([LE]), j, { to: 'b' }, CHU, c()).cut;
  assert.deepEqual([nguoi.st, nguoi.who], ['wait', 'b']);
  assert.equal(planCut(src([LE]), j, { to: 'a' }, CHU, c()).cut, undefined);
});

test('bắt đầu, cắt xong đúng thứ tự; người khác, máy thấy bản cũ thì không được; chủ shop bấm hộ, mở lại', () => {
  const j = viec();
  assert.equal(stepCut(j, 'done', {}, A, c()).error, 'conflict', 'chưa bắt đầu');
  assert.equal(stepCut(j, 'start', {}, B, c()).error, 'permission-denied');
  assert.equal(stepCut(j, 'start', {}, BAN, c()).error, 'permission-denied');
  assert.equal(stepCut(j, 'start', { from: 0 }, A, c()).error, 'conflict');
  const x = stepCut(j, 'start', { from: 1 }, A, c({ now: 2000 })).cut, z = stepCut(x, 'done', { say: ' Thiếu nửa mét ' }, A, c({ now: 3000 })).cut;
  assert.deepEqual([x.startAt, z.st, z.endAt, z.say, z.hist.length], [2000, 'done', 3000, 'Thiếu nửa mét', 3]);
  assert.equal(stepCut(z, 'assign', { to: 'b' }, CHU, c()).error, 'conflict');
  assert.equal(stepCut(z, 'reopen', {}, A, c()).error, 'permission-denied');
  assert.deepEqual([stepCut(z, 'reopen', {}, CHU, c()).cut.st, stepCut(z, 'reopen', {}, CHU, c()).cut.endAt], ['wait', undefined]);
  assert.equal(stepCut(z, 'reopen', {}, CHU, c({ gone: true })).error, 'conflict', 'hàng đã giao');
  assert.equal(stepCut(j, 'done', {}, CHU, c()).cut.st, 'done');
  const doi = stepCut(x, 'assign', { to: 'b' }, CHU, c()).cut;
  assert.deepEqual([doi.st, doi.who, doi.startAt], ['wait', 'b', undefined]);
  assert.equal(stepCut(x, 'assign', { to: 'x' }, CHU, c()).error, 'cat-who');
  for (const act of ['constructor', '', undefined, 'cancel']) assert.equal(stepCut(j, act, {}, CHU, c()).error, 'invalid-argument');
  assert.equal(stepCut(undefined, 'done', {}, CHU, c()).error, 'conflict');
});

test('hủy rồi khôi phục: về đúng bước trước khi hủy; người cắt đã nghỉ thì chưa giao cho ai', () => {
  const x = stepCut(viec(), 'start', {}, A, c()).cut, h = cancelCut(x, CHU, 5);
  assert.deepEqual([h.st, h.was], ['cancel', 'doing']);
  const l = reviveCut(h, CHU, c());
  assert.deepEqual([l.st, l.was, l.who], ['doing', undefined, 'a']);
  const n = reviveCut(h, CHU, c({ crew: { b: 'Cắt B' } }));
  assert.deepEqual([n.st, n.who], ['wait', '']);
  assert.deepEqual([finishCut(x, CHU, 9).st, finishCut(x, CHU, 9).endAt], ['done', 9]);
  // Phiếu sửa: việc cũ đã hủy làm mẫu cho việc mới.
  assert.equal(planCut(src([LE], { src: 'move', no: 'B2' }), h, {}, BAN, c()).cut.st, 'doing');
  assert.equal(planCut(src([LE], { src: 'move', no: 'B2' }), h, {}, BAN, c()).cut.no, 'B2');
});

test('khóa người cắt: việc chưa xong về chưa giao cho ai, việc xong giữ tên', () => {
  const x = stepCut(viec(), 'start', {}, A, c()).cut, z = finishCut(x, CHU, 9);
  const L = freeCutter({ x, z, k: planCut(src([LE]), null, { to: 'b' }, CHU, c()).cut }, 'a', 'Chủ', 10);
  assert.deepEqual(L.map((y) => [y.id, y.cut.who, y.cut.st, y.cut.startAt]), [['x', '', 'wait', undefined]]);
});

test('máy người cắt: chỉ việc của mình, việc xong chỉ trong hôm nay, không giá, không khách', () => {
  const now = Date.UTC(2026, 11, 21, 3), hom = now - 864e5;
  const db = { cutjobs: { m1: { ...viec(), note: 'Cắt thẳng canh' }, m2: { ...viec(), who: 'b' }, cu: finishCut(viec(), CHU, hom), nay: finishCut(viec(), CHU, now), huy: cancelCut(viec(), CHU, now) },
    fabrics: { f1: { code: 'K01', name: 'Kate', unit: 'm', cost: 777 } }, rolls: { r1: { lot: 'L1', n: 3, left: 50, cost: 777 } },
    deliv: { m1: { partner: 'kh', phone: '0900', addr: 'Số 1', ship: 777 } }, settings: { branches: { list: [] } } };
  const v = cutView('a', db, now);
  assert.deepEqual(Object.keys(v).sort(), ['m1', 'nay']);
  assert.deepEqual(v.m1, { no: 'BG1', st: 'wait', from: 'Cửa hàng chính', note: 'Cắt thẳng canh', say: '', n: 1, at: 1000, lines: [{ name: 'K01 Kate', color: 'Đen', unit: 'm', cuts: [{ roll: 'Lô L1 · cây 3', qty: 12.5 }] }] });
  assert.doesNotMatch(JSON.stringify(v), /777|0900|Số 1|price|cost|partner|phone|addr|hist|who/);
});

test('soát 21/12: cùng phần cắt mà tách, đảo dòng thì không phải cắt lại', () => {
  const HAI = { ...LE, cuts: [{ roll: 'r2', qty: 30 }, { roll: 'r1', qty: 10 }] }, TACH = [{ ...LE, cuts: [HAI.cuts[1]] }, { ...LE, cuts: [HAI.cuts[0]] }];
  const j = stepCut(planCut(src([HAI]), null, { to: 'a' }, CHU, c()).cut, 'done', {}, CHU, c()).cut;
  assert.equal(sameCut([HAI], TACH), true);
  assert.equal(planCut(src(TACH), j, {}, CHU, c()).cut, undefined);
  assert.equal(sameCut([HAI], [{ ...LE, cuts: [{ roll: 'r2', qty: 30 }, { roll: 'r1', qty: 9 }] }]), false);
});

test('soát 21/12: người cắt cũ đã nghỉ thì vẫn sửa được đơn; mở lại việc thì chưa giao cho ai; bấm muộn thì báo việc đã đổi', () => {
  const nghi = c({ crew: { b: 'Cắt B' } }), x = stepCut(viec(), 'done', {}, CHU, c()).cut;
  assert.deepEqual(planCut(src([LE]), x, { to: 'a', note: '' }, CHU, nghi), {});
  const doi = planCut(src([{ ...LE, cuts: [{ roll: 'r1', qty: 9 }] }]), x, { to: 'a' }, CHU, nghi).cut;
  assert.deepEqual([doi.st, doi.who], ['wait', '']);
  const mo = stepCut(x, 'reopen', {}, CHU, nghi).cut; assert.deepEqual([mo.st, mo.who, mo.whoName], ['wait', '', '']);
  const sang = stepCut(viec(), 'assign', { to: 'b' }, CHU, c()).cut;
  assert.equal(stepCut(sang, 'start', { from: 1 }, A, c()).error, 'conflict');
  assert.equal(stepCut(sang, 'start', { from: 2 }, A, c()).error, 'permission-denied');
});

test('CR-035: người cắt ghi số cắt thật; sai dạng, không dương, quá số còn của cây thì từ chối; máy cũ không gửi thì như trước', () => {
  const x = stepCut(viec(), 'start', {}, A, c()).cut, xong = (real, o = {}) => stepCut(x, 'done', { real }, A, c({ avail: { r1: 13 }, ...o }));
  assert.deepEqual(xong([[12]]).cut.lines[0].cuts, [{ roll: 'r1', qty: 12.5, real: 12 }]);
  assert.equal(xong([[13]]).cut.st, 'done');
  for (const sai of [[[0]], [[-1]], [['12']], [[NaN]], [[0.001]], [[1, 2]], [], [[]], 'x', {}]) assert.equal(xong(sai).error, 'cat-real', JSON.stringify(sai));
  assert.equal(xong([[13.1]]).error, 'cat-stock');
  assert.equal(stepCut(x, 'done', {}, A, c()).cut.lines[0].cuts[0].real, undefined);
  assert.equal(stepCut(x, 'done', { real: [[5]] }, CHU, c()).cut.lines[0].cuts[0].real, undefined, 'chủ shop bấm hộ thì không ghi số thật');
  // Hai phần cùng một cây: cộng lại mới được bao nhiêu.
  const hai = stepCut(planCut(src([LE, { ...LE, cuts: [{ roll: 'r1', qty: 3 }] }]), null, { to: 'a' }, CHU, c()).cut, 'start', {}, A, c()).cut;
  assert.equal(stepCut(hai, 'done', { real: [[12], [3]] }, A, c({ avail: { r1: 14 } })).error, 'cat-stock');
});

test('CR-035: sửa ghi chú, sửa phiếu mà phần cắt không đổi thì giữ số thật; đổi phần cắt, mở lại thì bỏ', () => {
  const z = stepCut(stepCut(viec(), 'start', {}, A, c()).cut, 'done', { real: [[12]] }, A, c({ avail: { r1: 50 } })).cut, real = (j) => j.lines[0].cuts[0].real;
  assert.equal(real(planCut(src([LE]), z, { note: 'mới' }, CHU, c()).cut), 12);
  assert.equal(real(planCut(src([LE], { src: 'move', no: 'B2' }), cancelCut(z, CHU, 9), {}, CHU, c()).cut), 12);
  assert.equal(real(planCut(src([{ ...LE, cuts: [{ roll: 'r1', qty: 9 }] }]), z, {}, CHU, c()).cut), undefined);
  assert.equal(real(stepCut(z, 'reopen', {}, CHU, c()).cut), undefined);
  assert.equal(real(reviveCut(cancelCut(z, CHU, 9), CHU, c())), 12);
  const v = cutView('a', { cutjobs: { z }, fabrics: {}, rolls: {}, settings: {} }, 1000);
  assert.equal(v.z.lines[0].cuts[0].real, 12);
});

test('CR-035 sau rà: sửa phiếu theo đúng số đã cắt thì việc vẫn xong, không bắt cắt lại', () => {
  const HAI = [{ ...LE, cuts: [{ roll: 'r1', qty: 10 }, { roll: 'r2', qty: 20 }] }], so = (a, b) => [{ ...LE, cuts: [{ roll: 'r1', qty: a }, { roll: 'r2', qty: b }] }];
  const z = stepCut(stepCut(planCut(src(HAI), null, { to: 'a' }, CHU, c()).cut, 'start', {}, A, c()).cut, 'done', { real: [[9.5, 19]] }, A, c({ avail: { r1: 50, r2: 50 } })).cut;
  for (const [a, b] of [[9.5, 19], [9.5, 20], [10, 19]]) {
    const n = planCut(src(so(a, b)), z, {}, CHU, c()).cut;
    assert.deepEqual([n.st, n.who, n.lines[0].cuts], ['done', 'a', [{ roll: 'r1', qty: a, real: 9.5 }, { roll: 'r2', qty: b, real: 19 }]]);
  }
  assert.equal(planCut(src(so(9.5, 19), { src: 'move', no: 'B2' }), cancelCut(z, CHU, 9), {}, CHU, c()).cut.st, 'done', 'phiếu sửa');
  assert.equal(planCut(src(so(9, 19)), z, {}, CHU, c()).cut.st, 'wait', 'số khác hẳn thì cắt lại');
  assert.equal(planCut(src(so(10, 20)), z, {}, CHU, c()).cut, undefined);
});
