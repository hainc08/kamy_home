// LT-007: đọc số tiền gõ tay. LT-008: chốt sổ tính cả tiền góp, rút quỹ.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../helpers/core.mjs';

test('đọc tiền: các cách gõ thường gặp', () => {
  const { mon } = loadCore().k;
  for (const [s, v] of Object.entries({
    '85000': 85000, '85.000': 85000, '85,000': 85000, '85k': 85000, '85 nghìn': 85000, '1,5tr': 1500000, '1.5tr': 1500000, '1tr2': 1200000, '1tr25': 1250000, '1tr250': 1250000, '85m': 85e6,
    '1tr250k': 1250000, '2tr500k': 2500000, '1 triệu 50 nghìn': 1050000, '12tr5k': 12005000,
    '1,5 tỷ': 1500000000, '2 tỷ': 2e9, '1tỷ2': 1200000000, '1 tỷ 200tr': 1200000000,
    '1.500k': 1500000, '150kđ': 150000, '150k đ': 150000, '150.000đ': 150000, '1.500.000 đ': 1500000, '1.500.000 VND': 1500000, '1tr5đ': 1500000,
    '85k/m': 85000, '85.000/m': 85000, '85.000đ/kg': 85000,
    '1.500.000,00': 1500000, '150.000,5': 150001, '1,500,000.00': 1500000, '1.500.000': 1500000, '1,500,000': 1500000,
    '-50.000': -50000, '-2tr': -2000000, '': 0, 'abc': 0,
  })) assert.equal(mon(s), v, s);
});

const at = new Date(2026, 11, 18, 10).getTime(), D0 = new Date(2026, 11, 18).getTime();
const fu = (acc, kind, amount, o = {}) => ({ acc, kind, amount, at, note: 'x', ...o });
test('chốt sổ: góp và rút quỹ trong ngày vào tiền phải có, số dư đầu và đặt lại thì không', () => {
  const c = loadCore();
  c.set({ funds: { a: fu('cash', 'set', 9e6, { to: 9e6, note: 'Số dư ban đầu' }), b: fu('cash', 'add', 2e6), c: fu('cash', 'out', -5e6), d: fu('bank', 'add', 3e6), e: fu('cash', 'set', -12000, { to: 6e6 }), g: fu('cash', 'out', -1e6, { at: at - 864e5 }), h: fu('cash', 'open', 4e6, { open: 1 }) } });
  const S = c.k.daySum(D0);
  assert.deepEqual([S.qiC, S.qoC, S.qiT, S.qoT, S.netC, S.netT], [2e6, 5e6, 3e6, 0, -3e6, 3e6]);
  assert.deepEqual([...S.rows.map(r => r[4])].sort((a, b) => a - b), [-5e6, 2e6, 3e6]);
});
