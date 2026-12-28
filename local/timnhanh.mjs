// Tìm nhanh trong khung trò chuyện (CR-044): so chữ người dùng gõ với tên, mã đã có và tên tính năng.
// Dùng chung cho test và trình duyệt (server ghép vào đầu /kamy-timnhanh.js), nên không import gì ở đây.
//   Mục: { k: khóa, name, sub, ic, keys: [mã, tên, sđt…], code: true nếu keys[0] là mã, hint: [từ chỉ loại], all: nói mỗi loại cũng liệt kê }
//   Tính năng: { k, name, sub, ic, ph: [cụm từ có dấu] }

// Tách từ; giữ riêng phần dấu để "lần này" không khớp khách "Lan", "số lượng" không khớp "lương".
export const words = (s) => (String(s ?? "").normalize("NFC").match(/[\p{L}\p{N}]+/gu) || []).map((w) => {
  const d = w.normalize("NFD"), f = d.replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/^([hklmst]|qu)y$/, "$1i"); // "kì" và "kỳ", "lí" và "lý" là một
  return { w, f, m: [...(d.match(/[\u0300-\u036f]/g) || []), ...(/[đĐ]/.test(w) ? ["-"] : [])].sort().join("") };
});
// a là chữ người dùng gõ, b là tên đang có: gõ không dấu thì khớp mọi dấu; tên lưu không dấu thì cần từ hai từ trở lên.
const same = (a, b, loose) => a.f === b.f && (!a.m || a.m === b.m || loose);
const at = (W, i, P) => { if (i + P.length > W.length) return false; const loose = P.length > 1 && P.every((p) => !p.m); return P.every((p, j) => same(W[i + j], p, loose)); };
const pos = (W, P) => { for (let i = 0; i + P.length <= W.length; i++) if (at(W, i, P)) return i; return -1; };

// Từ chỉ loại: gợi ý người dùng đang nói tới loại nào, không phải tên riêng.
const KIND = [["may", ["nhà may", "xưởng may", "thợ may"]], ["giat", ["xưởng giặt", "nhà giặt", "nơi giặt", "giặt"]], ["theu", ["in thêu", "nhà in", "nhà thêu"]], ["ht", ["hoàn thiện"]], ["cat", ["tổ cắt", "nhà cắt"]], ["xuong", ["xưởng"]],
  ["khach", ["khách hàng", "khách"]], ["ncc", ["nhà cung cấp", "ncc"]], ["vai", ["mã vải", "vải"]], ["nvl", ["nguyên vật liệu", "nguyên phụ liệu", "phụ liệu", "nvl"]], ["nv", ["nhân viên", "nv"]], ["cn", ["chi nhánh", "cửa hàng"]],
  ["vc", ["đơn vị vận chuyển", "vận chuyển", "nhà xe"]], ["ma", ["mã hàng", "sản phẩm", "mã"]]].map(([k, L]) => [k, L.map(words)]);
const DEBT = ["công nợ", "còn nợ", "đang nợ", "nợ", "tiền công", "trả tiền", "thu tiền", "thanh toán"].map(words);
const STOP = [...KIND.flatMap(([, L]) => L), ...DEBT, ...["kiểm tra", "xem", "mở", "tìm", "cho", "tôi", "em", "của", "giúp", "với", "nhé", "đi", "vào", "màn", "mục", "giao diện", "hàng", "phiếu", "đơn", "chị", "anh", "cô", "chú", "bác", "thông tin", "tiền"].map(words)].sort((a, b) => b.length - a.length);
const TITLE = new Set(["chi", "anh", "co", "chu", "bac", "khach", "em", "ncc", "may", "xuong", "giat", "nv", "vien", "nhanh", "hang", "no", "ma", "vai", "cap", "theu", "thien", "cat"]);

export function parse(text) {
  const W = words(text), hint = new Set(), hit = (L) => L.some((p) => pos(W, p) >= 0);
  for (const [k, L] of KIND) if (hit(L)) hint.add(k);
  if (hint.has("xuong") && ["may", "giat"].some((k) => hint.has(k))) hint.delete("xuong");
  const rest = []; for (let i = 0; i < W.length;) { const s = STOP.find((p) => at(W, i, p)); if (s) i += s.length; else rest.push(W[i++]); }
  return { W, hint, debt: hit(DEBT), rest, raw: String(text ?? "") };
}

export function build(ents, feats) {
  const E = ents.map((e) => {
    const K = (e.keys || []).map(words); // mã, tên… mỗi khóa là một dãy từ
    return { e, K, bag: K.flat(), run: K.map((x) => x.map((w) => w.f).join("")) };
  });
  const first = new Map(); // từ đầu của mã, tên → mục, để quét tin nhắn dài không phải đi hết danh sách
  for (const x of E) x.K.forEach((P, j) => { if (!P.length) return; const f = P[0].f; if (!first.has(f)) first.set(f, []); first.get(f).push([x, P, j]); });
  return { E, first, F: feats.map((e) => ({ e, P: (e.ph || []).map(words).filter((p) => p.length) })) };
}

// Tên một từ dễ trùng chữ thường ("mai", "hoa"): trong câu dài phải viết hoa hoặc đứng sau từ xưng hô, từ chỉ loại.
function nameOk(q, i, P, isCode) {
  const t = P.map((p) => p.f).join("");
  if (isCode && /\d/.test(t)) return t.length >= 3 || (i > 0 && q.W[i - 1].f === "ma");
  if (P.length > 1 || q.W.length <= 2) return t.length >= 2;
  return t.length >= 2 && ((i > 0 && TITLE.has(q.W[i - 1].f)) || (i > 0 && /^\p{Lu}/u.test(q.W[i].w)));
}
const kindOk = (q, e) => (e.hint || []).some((h) => q.hint.has(h) || (h === "may" || h === "giat" ? q.hint.has("xuong") : false));

// Mục được nhắc nguyên mã, nguyên tên trong câu
function named(ix, q) {
  const M = new Map();
  q.W.forEach((w, i) => { for (const [x, P, j] of ix.first.get(w.f) || []) if (at(q.W, i, P) && nameOk(q, i, P, x.e.code && j === 0)) { const s = 100 + P.length * 5 + (kindOk(q, x.e) ? 30 : 0), o = M.get(x); if (!o || o.s < s) M.set(x, { x, s, i, n: P.length }); } });
  const L = [...M.values()]; // "Lan Anh" thì bỏ "Lan" nằm lọt bên trong
  return L.filter((a) => !L.some((b) => b.n > a.n && b.i <= a.i && b.i + b.n >= a.i + a.n));
}
// Đang gõ dở: mọi chữ còn lại đều là đầu một từ trong mã, tên
function partial(ix, q, whole) {
  const R = q.rest.length ? q.rest : q.W, one = R.map((w) => w.f).join(""), only = !q.rest.length;
  if (!R.length || R.length > 6 || (one.length < 2 && !(q.hint.size && !only))) return []; // "khách q": đã nói rõ loại thì một chữ cũng tìm
  const L = [];
  for (const x of ix.E) {
    let s = 0;
    if (R.every((w) => x.bag.some((b) => (whole ? same(w, b, false) : b.f.startsWith(w.f))))) s = 50;
    else if (!whole && x.e.code && x.run[0]?.includes(one)) s = 45;
    if (s && x.run.some((r) => r === one)) s = 95; else if (s && x.run.some((r) => r.startsWith(one))) s = 70;
    if (!s && only && x.e.all && kindOk(q, x.e)) s = 20;
    if (s) L.push({ x, s: s + (kindOk(q, x.e) ? 30 : 0) });
  }
  return L;
}
function feats(ix, q, typing, near) {
  const T = q.W.map((w) => w.f).join(" "), L = [];
  for (const { e, P } of ix.F) {
    let b = null;
    for (const p of P) { const i = pos(q.W, p); if (i >= 0 && !(i > 0 && p.length === 1 && p[0].f === "luong" && q.W[i - 1].f === "so") && (!b || p.length > b.n)) b = { e, i, n: p.length, s: 50 + p.length }; }
    if (!b && typing && T.length >= 2 && P.some((p) => p.map((w) => w.f).join(" ").startsWith(T))) b = { e, i: 0, n: 0, s: 10 };
    // Tin đã gửi: "khách Lan" đã có nút của Lan thì thôi nút "Khách hàng" chung
    if (b && !typing && near.some((x) => b.i <= x.i && b.i + b.n >= x.i)) continue;
    if (b) L.push(b);
  }
  const D = L.some((x) => x.n) ? L.filter((x) => x.n) : L; // gõ đúng tên một màn thì thôi các màn chỉ trùng chữ đầu
  return D.filter((a) => !D.some((b) => b.n > a.n && b.i <= a.i && b.i + b.n >= a.i + a.n)).sort((a, b) => b.s - a.s).map((x) => x.e);
}
const rank = (q, L) => {
  const H = L.filter((a) => kindOk(q, a.x.e)), U = H.length ? H : L; // nói rõ loại thì chỉ lấy đúng loại, trừ mã nhắc nguyên văn
  return L.filter((a) => U.includes(a) || a.i !== undefined).sort((a, b) => b.s - a.s || String(a.x.e.name).localeCompare(String(b.x.e.name), "vi", { numeric: true })).map((a) => a.x.e);
};

// Trả { ents, feats, debt }. typing: ô đang gõ; không thì là tin đã gửi, chỉ lấy mục nhắc rõ tên.
export function find(ix, text, typing = false) {
  const q = parse(text); if (!q.W.length) return { ents: [], feats: [], debt: false };
  let L = named(ix, q); const near = L;
  if (typing || (!L.length && q.W.length <= 6 && q.rest.length && q.rest.map((w) => w.f).join("").length >= 3 && q.hint.size)) { const S = new Set(L.map((a) => a.x)); L = L.concat(partial(ix, q, !typing).filter((a) => !S.has(a.x))); }
  return { ents: rank(q, L), feats: feats(ix, q, typing, near), debt: q.debt };
}
// Số phiếu trong câu: "#12", "đơn 12", "phiếu số 12"
export const slipNos = (text) => [...new Set([...String(text ?? "").normalize("NFC").matchAll(/#(\d{1,6})(?!\p{L}|\d)|(?:đơn|don|phiếu|phieu)(?:\s+(?:hàng|hang|số|so))*\s+(\d{1,6})(?![\p{L}\d])/giu)].map((m) => +(m[1] || m[2])))].slice(0, 3);
