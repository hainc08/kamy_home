// CR-022: người có quyền nhập chỉ ghi được chi phí vận chuyển đi cùng đúng một phiếu trả NCC mới.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { startServer, api, admin, taoTk } from './helpers/server.mjs';

test('cước trả NCC của thủ kho: đúng một khoản dương, cùng nơi, đi cùng phiếu có hàng', async () => {
  const s = await startServer({}); try {
    const ad = await admin(s), { cookie } = await taoTk(s, ad, { username: 'kho', role: 'stock' });
    await api(s.url, '/api/set', { cookie: ad, body: { c: 'fabrics', id: 'f1', data: { code: 'K01', unit: 'm' } } });
    let n = 0; const rs = o => ({ type: 'set', c: 'moves', id: 'm' + n, data: { type: 'rs', partner: 'x', total: 1000, at: 1, lines: [{ fab: 'f1', qty: 1, price: 1000 }], ...o } }), fee = (o, i = '') => ({ type: 'set', c: 'expenses', id: 'e' + n + i, data: { cat: 'ship', amount: 5000, move: 'm' + n, at: 1, ...o } });
    const gui = async f => { n++; return (await api(s.url, '/api/batch', { cookie, body: { ops: f() } })).status; };
    assert.equal(await gui(() => [rs(), fee()]), 200);
    for (const [ten, f] of Object.entries({ 'không có phiếu': () => [fee()], 'số âm': () => [rs(), fee({ amount: -5000 })], 'hai khoản': () => [rs(), fee(), fee({}, 'b')], 'phiếu không hàng': () => [rs({ lines: [] }), fee()], 'khác nơi': () => [rs(), fee({ br: 'b1' })], 'loại khác': () => [rs(), fee({ cat: 'rent' })], 'phiếu đã có': () => [fee({ move: 'm1' })] })) assert.equal(await gui(f), 403, ten);
  } finally { await s.stop(); }
});
