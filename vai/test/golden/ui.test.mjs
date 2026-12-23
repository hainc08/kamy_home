// Ảnh chụp giao diện: vị trí, kích thước, màu, cỡ chữ của từng phần tử hiển thị trên 7 màn,
// cỡ điện thoại và máy tính. Chụp một lần từ app cũ (index.html một file) rồi giữ làm chuẩn:
// tách CSS/JS mà lệch bố cục hay màu là đỏ. Ghi lại: UPDATE_UI=1 (chỉ khi đổi giao diện có chủ ý).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from '../helpers/server.mjs';
import { FIXTURE_DIR } from '../fixtures/shop-basic/index.mjs';
import { captureUi } from './ui.capture.mjs';

const SNAP = path.join(path.dirname(fileURLToPath(import.meta.url)), 'ui.snapshot.json');
const CLOCK = Date.UTC(2026, 11, 19, 2); // 09:00 ngày 19/12 giờ VN, sau mọi phiếu mẫu

for (const [width, height] of [[390, 844], [1280, 800]]) {
  test(`giao diện ${width}x${height} không đổi`, async () => {
    const s = await startServer({ env: { KAMY_AUTH: 'none' }, seedDir: FIXTURE_DIR });
    try {
      const { views, errors } = await captureUi(s.url, { viewport: { width, height }, clock: CLOCK });
      assert.deepEqual(errors, []);
      const actual = Object.fromEntries(Object.entries(views).map(([v, rows]) => [`${width}x${height}/${v}`, rows]));
      if (process.env.UPDATE_UI) {
        const all = fs.existsSync(SNAP) ? JSON.parse(fs.readFileSync(SNAP, 'utf8')) : {};
        fs.writeFileSync(SNAP, JSON.stringify({ ...all, ...actual }, null, 0).replace(/\],\[/g, '],\n[') + '\n');
      }
      const snap = JSON.parse(fs.readFileSync(SNAP, 'utf8'));
      for (const [k, rows] of Object.entries(actual)) {
        try { assert.deepEqual(rows, snap[k], k); }
        catch (e) {
          const out = path.join(os.tmpdir(), 'kamy-ui-actual.json');
          fs.writeFileSync(out, JSON.stringify(actual, null, 1));
          const i = rows.findIndex((r, j) => JSON.stringify(r) !== JSON.stringify(snap[k]?.[j]));
          assert.fail(`${k}: lệch từ phần tử thứ ${i}\n  có:  ${JSON.stringify(rows[i])}\n  chuẩn: ${JSON.stringify(snap[k]?.[i])}\n  bản thực tế: ${out}`);
        }
      }
    } finally { await s.stop(); }
  });
}
