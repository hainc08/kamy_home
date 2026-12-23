// Golden master: số liệu nghiệp vụ của app trên dữ liệu mẫu phải giữ nguyên.
// Cập nhật ảnh chụp chỉ khi thay đổi số liệu là cố ý: npm run golden:update
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startServer } from '../helpers/server.mjs';
import { FIXTURE_DIR, CN1 } from '../fixtures/shop-basic/index.mjs';
import { captureNumbers } from './capture.mjs';

const readJson = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const writeJson = (f, o) => fs.writeFileSync(f, JSON.stringify(o, null, 1) + '\n');

for (const [fixture, branches] of [['shop-basic', ['', CN1]], ['empty', ['']]]) {
  test(`golden master ${fixture}`, async () => {
    const s = await startServer({ env: { KAMY_AUTH: 'none' }, seedDir: fixture === 'empty' ? undefined : FIXTURE_DIR });
    try {
      const got = {};
      for (const b of branches) got[b || 'chinh'] = await captureNumbers(s.url, { branch: b });
      for (const k in got) assert.deepEqual(got[k].errors, [], k);
      const file = new URL(`./${fixture}.snapshot.json`, import.meta.url);
      if (process.env.UPDATE_GOLDEN) writeJson(file, got);
      assert.deepEqual(got, readJson(file));
    } finally { await s.stop(); }
  });
}
