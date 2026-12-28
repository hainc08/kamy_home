// Quyền ghi chi tiết của nhân viên, kiểm ở server. Hàm thuần, không đọc gì ngoài tham số.
// Bảng quyền lấy từ kiểm kê mọi chỗ ghi trong web/js (kế hoạch 3): nhân viên ghi một bảng khi có ÍT NHẤT MỘT
// quyền mà giao diện dùng để ghi bảng đó. Thêm chỗ ghi mới trong app → cập nhật bảng này và test/server/quyen.test.mjs.

import { delivOpen } from './giao.mjs';

export const RIGHT_KEYS = ['k_edit', 'k_cost', 'n_in', 'n_ret', 'b_out', 'b_price', 'p_view', 'p_edit', 'p_pay', 'd_view', 'd_cancel', 'e_edit', 'r_view', 'r_all', 'l_cong', 'a_shop'];

const STAFF_ROLES = ['sales', 'stock', 'accountant'];
/** Quyền theo vai của tài khoản: admin, chủ shop, quản lý (CR-034; phần tài khoản do server/tai-khoan.mjs chặn) → mọi quyền; nhân viên → staff/<uid>.rights. */
export function rightsOf(db, u) {
  if (!u) return { uid: '', owner: false, admin: false, member: false, rights: {} };
  const admin = u.role === 'admin';
  if (admin || u.role === 'owner' || u.role === 'manager') return { uid: u.uid, owner: true, admin, member: true, rights: Object.fromEntries(RIGHT_KEYS.map((k) => [k, true])) };
  const rec = db.staff?.[u.uid], member = STAFF_ROLES.includes(u.role); // vai khác (nhân viên cắt, giao, chỉ xem kho): không có quyền nào
  const rights = {};
  for (const k of RIGHT_KEYS) rights[k] = member && !!rec?.rights?.[k];
  return { uid: u.uid, owner: false, admin: false, member, rights };
}

// Ghi (set) theo bảng; moves theo type.
const SET = {
  fabrics: ['k_edit', 'n_in', 'n_ret', 'd_cancel'],
  rolls: ['k_edit', 'n_in', 'n_ret', 'b_out', 'd_cancel'],
  partners: ['p_edit', 'n_in', 'n_ret', 'b_out', 'p_pay'],
  payments: ['b_out', 'n_in', 'n_ret', 'p_pay', 'e_edit', 'd_cancel'],
  expenses: ['b_out', 'e_edit', 'd_cancel'],
  holds: ['b_out', 'd_cancel'],
  funds: ['p_pay'],
  closings: ['p_pay', 'r_view'],
  porders: ['n_in'],
};
const DEL = {
  fabrics: ['k_edit'],
  rolls: ['k_edit', 'n_in', 'n_ret', 'b_out', 'd_cancel'],
  partners: ['p_edit'],
  payments: ['p_pay', 'd_cancel'],
  expenses: ['e_edit', 'd_cancel'],
  holds: ['d_cancel'],
};
const MOVE = { in: ['n_in'], ret: ['n_ret'], rs: ['n_in'], out: ['b_out'], tr: ['b_out'], adj: ['k_edit', 'n_in'], open: ['k_edit', 'n_in'] };
const IMGS = ['d_cancel', 'b_out', 'n_in', 'n_ret'];

const any = (w, list) => !!list && list.some((k) => w.rights[k]);
const num = (v) => +v || 0;
// App đổi tên lô cũ "Tồn gộp" thành "Tồn kỳ trước" lúc đọc, nên bản ghi lại khác bản lưu ở đúng chữ này.
const text = (v) => JSON.stringify(v)?.replaceAll("Tồn gộp", "Tồn kỳ trước");
const same = (a, b) => text(a) === text(b);
/** a và b giống nhau ở mọi trường trừ các trường `skip`. */
function sameExcept(a, b, ...skip) {
  const keys = new Set([...Object.keys(a || {}), ...Object.keys(b || {})]);
  for (const k of keys) if (!skip.includes(k) && !same(a?.[k], b?.[k])) return false;
  return true;
}

// Duyệt đơn chuyển hàng (CR-002): phiếu tr đổi trạng thái tại chỗ, chỉ các trường của bước đó được đổi.
// CR-011: nơi gửi hủy đơn đang làm dở thì chỉ là yêu cầu (ask, nhớ bước cũ ở `was`), nơi nhận trả lời: cx hoặc về bước cũ.
const TR_NEXT = { wait: ['recv', 'rej'], recv: ['done'], rej: ['cx'], ask: ['cx'] };
const TR_ASK = ['st', 'was', 'askAt', 'askBy', 'askWhy', 'noAt', 'noBy', 'noNote'];
const trOpen = (m) => m?.type === 'tr' && !!TR_NEXT[m.st];
const has = (v) => !!String(v || '').trim();
const TR_RIGHT = ['b_out', 'n_in'];
const EPS = 0.005;
const near = (a, b) => Math.abs(num(a) - num(b)) <= EPS;
/** Mỗi cây của phiếu cũ khớp một cây của phiếu mới, và `ok(cũ, mới)` đúng với mọi cây. */
function cutsOk(prev, data, skipLine, ok) {
  const A = prev.lines || [], B = data.lines || [];
  return Array.isArray(B) && A.length === B.length && A.every((l, i) => {
    const ca = l.cuts || [], cb = B[i]?.cuts || [];
    return sameExcept(l, B[i], 'cuts', ...skipLine) && ca.length === cb.length && ca.every((x, j) => ok(x, cb[j] || {}));
  });
}

// Sửa số tồn kỳ trước tại chỗ: không phải hủy phiếu. Chỉ dòng không chia cây (bulk) còn nguyên, chưa bán, được sửa số hoặc bỏ.
const freeLine = (l, rolls) => !!l?.bulk && (l.rolls || []).every((r) => !rolls?.[r] || near(rolls[r].left, rolls[r].len));
function openEdit(data, prev, rolls) {
  if (prev?.type !== 'open' || data?.type !== 'open' || !sameExcept(data, prev, 'lines', 'total')) return false;
  const A = prev.lines || [], B = data.lines;
  if (!Array.isArray(B) || !B.length || B.length > A.length) return false;
  if (!near(data.total, B.reduce((s, l) => s + Math.round(num(l?.qty) * num(l?.cost)), 0))) return false;
  if (A.length === B.length) return A.every((l, i) => same(l, B[i]) || (freeLine(l, rolls) && num(B[i]?.qty) > 0 && sameExcept(l, B[i], 'lens', 'qty', 'price', 'cost')));
  let j = 0;
  for (const l of A) { if (j < B.length && same(l, B[j])) j++; else if (!freeLine(l, rolls)) return false; }
  return j === B.length;
}
const openDel = (prev, rolls) => prev?.type === 'open' && prev.lines?.length === 1 && freeLine(prev.lines[0], rolls);

/** Nơi gửi yêu cầu hủy đơn đang làm dở: cần quyền hủy phiếu, mật mã và lý do. */
const trAsk = (data, prev) => prev?.type === 'tr' && ['wait', 'recv'].includes(prev.st) && data?.st === 'ask'
  && data.was === prev.st && has(data.askWhy) && sameExcept(data, prev, ...TR_ASK);
/** Không đồng ý hủy, hoặc nơi gửi rút lại yêu cầu: phiếu về đúng bước cũ. */
const trBackStep = (data, prev) => prev?.type === 'tr' && prev.st === 'ask' && data?.st === prev.was && data.was === undefined && sameExcept(data, prev, ...TR_ASK);
/** Đơn chuyển được chốt là đã hủy: phí vận chuyển ghi kèm được xóa cùng gói (không cần quyền hủy phiếu hay mật mã). */
export const trCancels = (data, prev) => data?.st === 'cx' && trStep(data, prev);

function trStep(data, prev) {
  if (trBackStep(data, prev)) return true;
  if (prev?.type !== 'tr' || data?.type !== 'tr' || !TR_NEXT[prev.st]?.includes(data.st)) return false;
  if (prev.st === 'wait') {
    if (!sameExcept(data, prev, 'st', 'lines', 'recvAt', 'recvBy', 'recvNote', 'rejWhy')) return false;
    if (data.st === 'rej' && !has(data.rejWhy)) return false;
    return cutsOk(prev, data, [], (x, y) => sameExcept(x, y, 'rq', 'bad')
      && (data.st === 'rej' || (Number.isFinite(y.rq) && y.rq >= 0 && y.rq <= num(x.qty) + EPS)));
  }
  if (!sameExcept(data, prev, 'st', 'lines', 'cost', 'doneAt', 'doneBy')) return false;
  return cutsOk(prev, data, ['qty', 'cost'], (x, y) => sameExcept(x, y, 'qty', 'sq', 'nr')
    && near(y.sq, x.qty) && near(y.qty, data.st === 'done' && !x.bad ? Math.min(num(x.qty), num(x.rq)) : 0));
}

/* ---------- phiếu đã hủy (CR-015): bảng voids, id = id phiếu ---------- */
const canon = (v) => (Array.isArray(v) ? v.map(canon) : v && typeof v === 'object'
  ? Object.fromEntries(Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => [k, canon(v[k])])) : v);
const eq = (a, b) => text(canon(a)) === text(canon(b));
const TR_LATER = ['recvAt', 'recvBy', 'recvNote', 'rejWhy', 'doneAt', 'doneBy', 'was', 'askAt', 'askBy', 'askWhy', 'noAt', 'noBy', 'noNote'];
const r2 = (n) => Math.round((num(n) + Number.EPSILON) * 100) / 100;
/** Đơn chuyển khôi phục: về bước chờ duyệt với số đã gửi. Giống trFresh trong web/js/35-khoi-phuc-phieu.js. */
export function trFresh(m) {
  const n = { ...m, st: 'wait' };
  for (const k of TR_LATER) delete n[k];
  n.lines = (m.lines || []).map((l) => {
    const cuts = (l.cuts || []).map((x) => { const { sq, rq, nr, bad, ...c } = x; return { ...c, qty: sq ?? x.qty }; });
    return { ...l, qty: r2(cuts.reduce((a, x) => a + num(x.qty), 0)), cost: Math.round(cuts.reduce((a, x) => a + num(x.qty) * num(x.cost), 0)), cuts };
  });
  n.cost = n.lines.reduce((a, l) => a + l.cost, 0);
  return n;
}
const VOID_OF = { py: 'payments', ex: 'expenses', rl: 'rolls', ho: 'holds' };
/**
 * Các lệnh của gói `ops` thuộc về hủy kèm cất bản cũ, khôi phục, hoặc thay bằng phiếu mới. `db` = dữ liệu trước gói.
 * keep: id phiếu được cất đúng nguyên bản; back: id phiếu được dựng lại đúng bản đã cất; swap: id bản cất được ghi "đã thay bằng".
 */
export function voidSteps(ops, db) {
  const keep = new Set(), back = new Set(), swap = new Set();
  const voids = ops.filter((o) => o.c === 'voids');
  if (!voids.length) return { keep, back, swap };
  const twice = new Set(ops.map((o) => o.c + '/' + o.id)).size !== ops.length; // ghi một bản hai lần trong gói: không nhận
  const move = (id) => ops.find((o) => o.c === 'moves' && o.id === id);
  if (!twice) for (const o of voids) {
    const prev = db.voids?.[o.id], m = db.moves?.[o.id], mo = move(o.id), v = o.data;
    if (o.type === 'del') {
      if (!prev || prev.rep || mo?.type !== 'set' || (m && !(m.type === 'tr' && m.st === 'cx'))) continue;
      if (eq(mo.data, prev.m?.type === 'tr' ? trFresh(prev.m) : prev.m)) back.add(o.id);
    } else if (m && (mo?.type === 'del' || (mo && trCancels(mo.data, m)))) {
      // Phiếu đang có bị hủy: cất đè được lên bản cũ còn sót (khôi phục sao lưu dựng lại phiếu mà không xóa bản cất).
      if (!eq(v?.m, m) || v.rep) continue;
      if (!Object.entries(VOID_OF).every(([k, c]) => Array.isArray(v[k]) && v[k].every((x) => db[c]?.[x?.id] && eq(x.d, db[c][x.id])))) continue;
      // Đủ mọi khoản tiền, chi phí của phiếu, không thêm khoản của phiếu khác.
      if (['py', 'ex'].every((k) => v[k].every((x) => x.d.move === o.id) && v[k].length === Object.values(db[VOID_OF[k]] || {}).filter((d) => d?.move === o.id).length)) keep.add(o.id);
    } else if (!prev) continue;
    else if (prev.edit && !prev.rep && has(v?.rep) && sameExcept(v, prev, 'rep', 'repId')) {
      const n = v.repId !== o.id && move(v.repId);
      if (n?.type === 'set' && !db.moves?.[v.repId] && n.data.type === prev.type && n.data.no === v.rep && n.data.edited === prev.no) swap.add(o.id);
    }
  }
  return { keep, back, swap };
}

/**
 * Người `w` (kết quả rightsOf) có được ghi bản ghi c/id không.
 * @param data bản ghi mới (undefined khi xóa) @param prev bản ghi cũ (undefined khi chưa có) @param del true = xóa
 * @param rolls bảng cây vải trước lệnh ghi (để biết cây đã bán chưa)
 */
export function canWriteDoc(w, c, id, data, prev, del, rolls) {
  if (!w || !w.member) return false;
  // Tin nhắn nhóm (CR-019): ai cũng gửi được, không ai sửa; xóa tin của mình, chủ shop và admin xóa mọi tin.
  if (c === 'chat') return del ? w.owner || (!!prev && !prev.auto && prev.byId === w.uid) : !prev;
  if (c === 'staff' || c === 'invites') return false; // quyền nhân viên chỉ đổi qua /api/accounts
  if (c === 'cutjobs') return false; // việc cắt do server lập theo đơn, phiếu (server/cat.mjs)
  if (w.admin) return true;
  if (c === 'voids') return false; // chỉ qua voidSteps (server.mjs)
  if (c === 'logs') return !del && !prev; // nhật ký chỉ thêm, không sửa
  // Đơn bàn giao (CR-019): lập và sửa đơn chờ giao; mọi bước khác qua server/giao.mjs, không ai xóa.
  if (c === 'deliv') return !del && any(w, ['b_out']);
  // PIN chỉ admin đặt. Từ chối cả khi gửi đúng mã băm đang dùng, để không ai dò được PIN qua đây.
  if (c === 'settings' && id === 'shop' && (del || data?.liqh !== undefined)) return false;
  // Đơn chuyển đang làm dở: chỉ đi từng bước, không ai xóa thẳng hay nhảy bước (CR-011).
  if (c === 'moves' && trOpen(prev)) {
    if (del) return false;
    if (sameExcept(data, prev, 'imgs')) return any(w, IMGS);
    if (trAsk(data, prev)) return any(w, ['d_cancel']);
    return trStep(data, prev) && any(w, trBackStep(data, prev) ? [...TR_RIGHT, 'd_cancel'] : TR_RIGHT);
  }
  if (w.owner) return true;
  if (c === 'members') return id === w.uid;
  if (c === 'settings') {
    if (del) return false;
    if (id === 'shop') return w.rights.a_shop;
    if (id === 'costs') return w.rights.e_edit;
    return false;
  }
  if (c === 'moves') {
    if (del) return any(w, ['d_cancel']) || (openDel(prev, rolls) && any(w, MOVE.open));
    if (!prev) return any(w, MOVE[data?.type]) && (data.type !== 'tr' || data.st === 'wait');
    if (sameExcept(data, prev, 'imgs') && any(w, IMGS)) return true;
    if (openEdit(data, prev, rolls)) return any(w, MOVE.open);
    // Ghi đè phiếu đã có = hủy phiếu cũ rồi lập phiếu mới: cần quyền hủy và quyền của cả hai loại.
    return any(w, ['d_cancel']) && any(w, MOVE[prev.type]) && any(w, MOVE[data?.type]);
  }
  if (del) return any(w, DEL[c]);
  if (!any(w, SET[c])) return false;
  // Nối với tên ở nơi khác (same) là cho hai nơi xem công nợ của nhau (CR-016).
  if (c === 'fabrics' && offMoved(data, prev)) return w.rights.k_edit;
  if (c === 'partners' && (data?.same || '') !== (prev?.same || '') && !(w.rights.p_edit && w.rights.p_view)) return false;
  // Nhóm giá quyết định giá bán tự điền (CR-033): người bị khóa giá không tự đặt được.
  if (c === 'partners' && (data?.tier || '') !== (prev?.tier || '') && !(w.rights.p_edit || w.rights.b_price)) return false;
  if (c === 'partners' && prev) {
    // Bán, nhập chỉ được tạo khách mới; sửa khách đã có cần p_edit, riêng nợ đầu kỳ cần p_pay.
    const skip = ['ob', 'obCny', 'obAt', 'obNote', ...(prev.phone ? [] : ['phone']),
      ...(w.rights.p_pay ? ['cur', 'rate'].filter((k) => !prev[k]) : [])]; // nợ đầu kỳ bằng tệ điền loại tiền, tỷ giá còn trống
    if (!sameExcept(data, prev, ...skip) && !w.rights.p_edit) return false;
  }
  if (c === 'partners' && (num(data?.ob) !== num(prev?.ob) || num(data?.obCny) !== num(prev?.obCny))) return w.rights.p_pay;
  return true;
}

/* ---------- dừng kinh doanh mã vải (CR-017) ---------- */
/** Dừng hoặc mở lại kinh doanh: trường `off` (lúc dừng) đổi. */
const offMoved = (data, prev) => (data?.off || 0) !== (prev?.off || 0);
const hasFab = (id) => (x) => (x?.lines || []).some((l) => l?.fab === id);
/** Mã đã phát sinh: có cây vải, phiếu, phần giữ hàng, kể cả phiếu đã hủy. Giống fabUsed trong web/js/51-ma-dung-kinh-doanh.js */
export function fabUsed(id, db) {
  const on = hasFab(id), all = (c) => Object.values(db[c] || {});
  return all('rolls').some((r) => r?.fab === id) || all('moves').some(on) || all('holds').some(on) || all('deliv').some(on) || all('voids').some((v) => on(v?.m));
}
/** Mã còn hàng ở một nơi nào đó, đang chuyển, hoặc khách đang giữ. Giống offWhy trong web/js/51-ma-dung-kinh-doanh.js */
export function fabBusy(id, db) {
  const on = hasFab(id), all = (c) => Object.values(db[c] || {});
  return all('rolls').some((r) => r?.fab === id && num(r.left) > EPS) || all('moves').some((m) => trOpen(m) && on(m)) || all('holds').some((h) => h?.status === 'open' && on(h))
    || all('deliv').some((d) => delivOpen(d) && on(d));
}
/**
 * Luật mã vải của một gói. `db` = dữ liệu trước gói, `post` = sau gói, `back` = id phiếu đang khôi phục.
 * Trả { error } khi phải từ chối, hoặc { open: [id mã đã dừng nay có hàng trở lại, phải tự mở] }.
 */
export function fabRules(ops, db, post, back) {
  const stay = new Set(); // mã đã dừng mà gói này có đụng tới hàng
  const isOff = (id) => !!post.fabrics?.[id]?.off;
  for (const o of ops) {
    const prev = db[o.c]?.[o.id], data = post[o.c]?.[o.id];
    if (o.c === 'fabrics') {
      if (o.type === 'del') { if (prev && (fabUsed(o.id, db) || fabUsed(o.id, post))) return { error: 'fab-del' }; continue; } // CR-030: chưa từng dùng thì xóa được
      if (prev && String(data?.code ?? '') !== String(prev.code ?? '') && (fabUsed(o.id, db) || fabUsed(o.id, post))) return { error: 'fab-lock' };
      if (data?.off && !prev?.off && fabBusy(o.id, post)) return { error: 'fab-stock' };
    }
    // Phiếu nhập, đầu kỳ, chuyển hàng, giữ hàng lập mới không được dùng mã đã dừng; khôi phục phiếu cũ thì được.
    const fresh = o.type === 'set' && !prev && (o.c === 'moves' ? !back.has(o.id) && ['in', 'open', 'tr'].includes(data?.type) : o.c === 'holds' && data?.status === 'open') || (o.type === 'set' && o.c === 'deliv' && data?.st === 'wait');
    if (fresh && (data.lines || []).some((l) => isOff(l?.fab))) return { error: 'fab-off' };
    // Máy khác còn làm dở với mẫu vừa bị xóa (CR-030): không để phiếu trỏ vào mẫu không còn.
    const khTra = o.type === 'set' && !prev && o.c === 'moves' && !back.has(o.id) && data?.type === 'ret'; // khách trả mã đã dừng thì được, mã đã xóa thì không
    if ((fresh || khTra) && (data.lines || []).some((l) => l?.fab && !post.fabrics?.[l.fab])) return { error: 'fab-gone' };
    if (o.c === 'rolls' && isOff(data?.fab)) stay.add(data.fab);
    if (o.c === 'moves' || o.c === 'holds') for (const l of data?.lines || []) if (isOff(l?.fab)) stay.add(l.fab);
  }
  return { open: [...stay].filter((id) => fabBusy(id, post)) };
}

const bare = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[đĐ]/g, 'd').toLowerCase();
const codeKey = (s) => bare(s).replace(/[\s.\-_]+/g, ''); // như codeKey trong web/js/00-nen.js
/** Mẫu vải mới, hoặc đổi sang mã khác, mà mã trùng mẫu khác trong `fabrics` (CR-009). Mẫu đang trùng sẵn vẫn sửa được thông tin khác. */
export function dupCode(id, data, prev, fabrics) {
  const k = codeKey(data?.code);
  if (!k || (prev && codeKey(prev.code) === k)) return false;
  return Object.entries(fabrics || {}).some(([x, f]) => x !== id && codeKey(f?.code) === k);
}

const nameKey = (s) => String(s || '').normalize('NFC').toLowerCase().replace(/[\s.\-_–—]+/g, ''); // như nameKey trong web/js/10-cong-thuc.js
const isLe = (k) => /^kh[aá]chl[eẻ]$/.test(k); // như isLe trong web/js/10-cong-thuc.js
/** Đối tác mới, hoặc đổi sang tên khác, mà tên đã có ở bất kỳ nơi nào, loại nào, hoặc là "Khách lẻ" (CR-016). */
export function dupName(id, data, prev, partners) {
  const k = nameKey(data?.name);
  if (!k || (prev && nameKey(prev.name) === k)) return false;
  return isLe(k) || Object.entries(partners || {}).some(([x, p]) => x !== id && nameKey(p?.name) === k);
}

/** Phiếu nhập, bán, trả MỚI thiếu tên ('partner') hay thiếu giá ('price') thì không nhận (CR-008); '' = đủ. Bán cho Khách lẻ không có tên. */
export function slipLack(c, data, prev) {
  if (c !== 'moves' || prev || !['in', 'out', 'ret', 'rs'].includes(data?.type)) return '';
  if (data.type !== 'out' && !data.partner) return 'partner';
  const free = (data.lines || []).some((l) => !(num(l?.price) > 0)) || (data.buy || []).some((b) => !(num(b?.vnd) > 0));
  return free ? 'price' : '';
}

/**
 * Lệnh ghi cần vừa nhập PIN (giao diện hỏi PIN trước các thao tác này). Chỉ admin không bị server đòi PIN.
 * Chỉ gồm những lệnh server nhận ra được từ bản ghi; xem bảng ở kế hoạch 3, Task 3.
 */
export function needsPin(c, data, prev, del, rolls) {
  const imgsCut = () => (prev?.imgs || []).some((x) => !(Array.isArray(data?.imgs) && data.imgs.some((y) => same(x, y))));
  switch (c) {
    case 'chat': return false;
    case 'fabrics': return !!del || offMoved(data, prev);
    case 'funds': return !!del || !!prev && !sameExcept(data, prev, 'imgs', 'note');
    // Dòng tồn kỳ trước chưa bán: giao diện đưa về 0 không hỏi mật mã (web/js/20-kho.js).
    case 'rolls': return !!del && !(prev?.open && prev.bulk && near(prev.left, prev.len));
    case 'moves':
      if (del) return !openDel(prev, rolls);
      if (prev && (openEdit(data, prev, rolls) || trStep(data, prev))) return false;
      if (prev && !sameExcept(data, prev, 'imgs')) return true;
      if (data?.liq && !prev?.liq) return true;
      if (data?.qa && (data.type === 'open' || data.ob)) return !prev || !sameExcept(data, prev, 'imgs');
      return imgsCut();
    case 'partners':
      if (del) return true;
      if (!prev || (num(prev.ob) === 0 && num(prev.obCny) === 0)) return false;
      return num(data?.ob) !== num(prev.ob) || num(data?.obCny) !== num(prev.obCny);
    case 'payments':
      if (del) return true;
      if (!prev) return false;
      // Khách lấy hàng đã giữ: khoản cọc được gắn vào phiếu bán.
      return !sameExcept(data, prev, 'imgs', 'note', ...(prev.hold && !prev.move ? ['move'] : [])) || imgsCut();
    case 'expenses':
      if (del) return true;
      if (!prev) return false;
      // Thanh toán khoản đang ghi chưa trả (CR-079): chỉ đổi ngày trả, cách trả.
      if (prev.paid === false && data?.paid !== false && sameExcept(data, prev, 'paid', 'paidAt', 'paidBy', 'method', 'imgs')) return imgsCut();
      return !sameExcept(data, prev, 'imgs', 'note') || imgsCut();
    case 'holds': return !!del || data?.status === 'cancel' && prev?.status !== 'cancel';
    default: return !!del;
  }
}
