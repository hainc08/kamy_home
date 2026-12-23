// Công thức nạp trong Node (không trình duyệt) phải ra đúng golden master của app.
// Node == trình duyệt == app cũ: bằng chứng công thức tách ra không đổi.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadCore, readTables } from '../helpers/core.mjs';
import { snapshotNumbers } from '../golden/capture.mjs';
import { FIXTURE_DIR, CN1 } from '../fixtures/shop-basic/index.mjs';

const golden = name => JSON.parse(fs.readFileSync(new URL(`../golden/${name}.snapshot.json`, import.meta.url), 'utf8'));

for (const [br, key] of [['', 'chinh'], [CN1, CN1]]) {
  test(`công thức trong Node khớp golden shop-basic (${key})`, () => {
    const core = loadCore();
    core.set({ ...readTables(FIXTURE_DIR), br });
    const { errors, ...want } = golden('shop-basic')[key];
    assert.deepEqual(snapshotNumbers(core.k), want);
  });
}

test('công thức trong Node khớp golden cửa hàng rỗng', () => {
  const core = loadCore();
  core.set({});
  const { errors, ...want } = golden('empty').chinh;
  assert.deepEqual(snapshotNumbers(core.k), want);
});
