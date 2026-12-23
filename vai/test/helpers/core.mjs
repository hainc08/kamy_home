// Nạp công thức của app trong Node (không trình duyệt) để unit test và đối chiếu golden master.
// Ghép web/js/00-nen.js + web/js/10-cong-thuc.js thành một khối { … } như server làm, chạy trong vm riêng,
// rồi dựng trạng thái từ dữ liệu bảng giống phần "KẾT NỐI DỮ LIỆU" (web/js/88-ket-noi-du-lieu.js).
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

process.env.TZ = 'Asia/Ho_Chi_Minh'; // ngày giờ như trình duyệt của test, có ngay khi nạp module

const JS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/js');
export const CORE_FILES = ['00-nen.js', '10-cong-thuc.js'];
// Công thức còn đọc vài biến khai báo ở file giao diện (không nạp ở đây). Thay bằng giá trị
// của trình duyệt mới mở: chưa chọn khách (BP, 26-ban-vai.js), chưa giữ hàng (H, 56), chưa chốt sổ (CL, 58),
// localStorage trống (LSG, 24-nhap-vai.js).
const STUBS = `let BP='',H={},CL={};const LSG=k=>'';\n`;
const NAMES = ['poLeft', 'poOpen', 'poMap', 'tierPrice', 'listPrice', 'retPrice', 'drawSum', 'restock', 'stDue', 'stRest', 'stPay', 'stUsed', 'mon', 'stockOf', 'balance', 'cnyBal', 'pnl', 'fundBal', 'fundLines', 'realCap', 'capInfo', 'cash0', 'daySum', 'dkey', 'stNet', 'lastSale', 'paidOf', 'paidShip', 'scope', 'nameKey', 'nameClash', 'freeName', 'linkedOf', 'atPlace', 'stockAll', 'sumPlaces', 'repPlaces', 'capGap', 'debtSum', 'cashFlow', 'pnlR', 'sentVal', 'dueQ', 'qf', 'dec', 'money', 'tillOpen', 'fabPrice', 'audit', 'inPass'];

const EXPORT = `;globalThis.__core = {
  set(s) {
    const st = s.settings || {};
    F = s.fabrics || {};
    // đổi tên lô cũ như 88-ket-noi-du-lieu.js
    const lot = x => x && x.lot === 'Tồn gộp' ? { ...x, lot: 'Tồn kỳ trước' } : x;
    RAW.RL = Object.fromEntries(Object.entries(s.rolls || {}).map(([id, r]) => [id, lot(r)])); RAW.PA = { ...(s.partners || {}) }; RAW.H = { ...(s.holds || {}) };
    const arr = o => Object.entries(o || {}).map(([id, d]) => ({ ...d, id }));
    RAW.MV = arr(s.moves).map(m => { if (Array.isArray(m.lines)) m.lines = m.lines.map(lot); if (typeof m.note === 'string') m.note = m.note.replace(/Tồn gộp/g, 'Tồn kỳ trước'); return m; })
      .sort((a, b) => (b.at || 0) - (a.at || 0));
    RAW.PY = arr(s.payments); RAW.EX = arr(s.expenses); RAW.FU = arr(s.funds); RAW.DL = { ...(s.deliv || {}) }; RAW.PO = { ...(s.porders || {}) }; DVC = s.closing || '';
    COSTA = st.costs || { items: [] }; if (!Array.isArray(COSTA.items)) COSTA.items = [];
    BRS = Array.isArray(st.branches?.list) ? st.branches.list.filter(b => b && b.id) : [];
    BR = s.br || ''; if (BR && !BRS.some(b => b.id === BR)) BR = '';
    SHOP = st.shop || {};
    scope();
  },
  set BP(v) { BP = v; },
  get F() { return F }, get PA() { return PA }, get MV() { return MV }, get EX() { return EX }, get RL() { return RL }, get BR() { return BR },
  ${NAMES.join(', ')}
};\n`;

/** @returns {{ set(tables: object): void, k: object }} k: các hàm và biến như window.__kamy */
export function loadCore() {
  const src = '{\n' + STUBS + CORE_FILES.map(f => fs.readFileSync(path.join(JS, f), 'utf8')).join('\n') + EXPORT + '}\n';
  const ctx = vm.createContext({ console });
  vm.runInContext(src, ctx, { filename: 'core.js' });
  const k = ctx.__core;
  return { set: t => k.set(t), k };
}

/** Đọc thư mục db/ (mỗi bảng một file {id: bản ghi}) thành { fabrics, rolls, …, settings }. */
export function readTables(dir) {
  const out = {};
  for (const f of fs.readdirSync(dir)) if (f.endsWith('.json')) out[f.slice(0, -5)] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
  return out;
}
