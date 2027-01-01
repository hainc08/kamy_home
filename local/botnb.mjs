/*
 * Bot Zalo cho nhóm nhân viên (CR-122, docs/spec/06 §6.17): hỏi một mã còn bao nhiêu, ở đâu. Chỉ đọc.
 * Ai ở trong nhóm đã duyệt cũng xem được, nên KHÔNG thêm giá, giá vốn, công nợ, lương, tên khách vào câu trả lời.
 * Server tự cộng và soạn câu trả lời. AI chỉ đổi câu hỏi thành mã hoặc từ khóa: đừng đưa số tồn cho AI, đừng gửi chữ AI viết vào nhóm.
 * KHÔNG ghi ra log: token, nội dung tin, tên người nhắn.
 */
import crypto from "node:crypto";
import { maGan, maKey } from "./bot.mjs";
import { makeGoiZalo, docTin } from "./botzalo.mjs";
import { nameKey } from "./dupcheck.mjs";
import { heldLines } from "./giaohang.mjs";
import { inTransit } from "./transfer.mjs";

const NHO = 10 * 60e3, CHO_MAX = 20, PHUT_MAX = 30, MA_MAX = 3, TIM_MAX = 10;
const STS = { cat: "Cắt", theu: "In, thêu", may: "May", giat: "Giặt", ht: "Hoàn thiện" }, THU_TU = Object.keys(STS);
export const KHONG_TIEN = "Bot này chỉ xem được số lượng hàng, không xem được giá, lãi, công nợ, lương. Phần đó xem trong app.";
export const CHAT_RIENG = "Bot này chỉ trả lời trong nhóm nhân viên đã được Admin duyệt.";
export const HUONG_DAN = "Gõ mã hàng để xem còn bao nhiêu, ở đâu. Ví dụ: 7732 còn bao nhiêu, hoặc 7732 màu đen.";

/* ---------- số từng nơi, cùng phép cộng với app: brStock, mHoldOf (index.html), tongOf (tong.mjs) ---------- */
const cong = (o, mau, size, n) => { const c = (o[mau] ||= {}); c[size] = (c[size] || 0) + n; };
const sumQ = (q) => Object.values(q).reduce((a, o) => a + Object.values(o).reduce((b, v) => b + v, 0), 0);
const dauBr = (m) => (["in", "xin", "badj"].includes(m.type) ? 1 : m.type === "ret" ? (m.restock === false ? 0 : 1) : ["out", "back", "wsh", "xout"].includes(m.type) ? -1 : 0);
const tach = (k) => { const i = k.lastIndexOf("__"); return i < 0 ? [k, ""] : [k.slice(0, i), k.slice(i + 2)]; };

/** mau: chỉ lấy các màu này. q là { màu: { size: số } }, size trống là chưa chia size. */
export function tonNoi(db, code, mau) {
  const lay = (c) => !mau?.length || mau.includes(c), p = db.products?.[code] || {}, main = {};
  for (const c of p.colors || []) if (lay(c)) main[c] = {};
  for (const [k, n] of Object.entries(p.stock || {})) { const [c, z] = tach(k); if (+n && lay(c)) cong(main, c, z, +n); }
  const brs = Object.entries(db.branches || {}).filter(([, b]) => b && b.status !== "deleted").sort(([, a], [, b]) => (a.at || 0) - (b.at || 0)).map(([id, b]) => ({ id, ten: b.name || "Chi nhánh", q: {} })), theoBr = new Map(brs.map((b) => [b.id, b]));
  for (const m of Object.values(db.bmoves || {})) {
    const b = m && m.status !== "deleted" && theoBr.get(m.br), s = b && dauBr(m); if (!s) continue;
    for (const l of m.lines || []) if (l.code === code && lay(l.color)) {
      const n = +l.qty || 0, z = s < 0 ? Math.min(Math.max(n, 0), Math.max(0, +l.z0 || 0)) : 0; // z: phần đã trừ vào SL tổng (CR-047)
      cong(b.q, l.color, l.size || "", s * (n - z)); if (z) cong(b.q, l.color, "", -z);
    }
  }
  const giu = {}, them = (u, l, n) => { if (u && u !== "KHO" && u !== "LOSS" && l.code === code && lay(l.color)) giu[u] = (giu[u] || 0) + n; };
  for (const d of Object.values(db.mprod || {})) {
    for (const l of d?.lines || []) { const n = +l.qty || 0; if (d.from) them(d.from, l, -n); if (d.op !== "done") them(l.to, l, n); }
    if (d?.from) for (const l of d.extra || []) them(d.from, l, +l.qty || 0);
  }
  const xuong = Object.entries(giu).filter(([u, n]) => n && db.munits?.[u]).map(([u, n]) => ({ ten: db.munits[u].name || "Xưởng", st: db.munits[u].stage, n })).sort((a, b) => THU_TU.indexOf(a.st) - THU_TU.indexOf(b.st) || a.ten.localeCompare(b.ten, "vi"));
  const chuyen = Object.entries(inTransit(db)[code] || {}).reduce((a, [k, n]) => a + (lay(tach(k)[0]) ? n : 0), 0);
  const giao = heldLines(db).reduce((a, l) => a + (l.code === code && lay(l.color) ? +l.qty || 0 : 0), 0);
  const kho = sumQ(main), cn = brs.map((b) => ({ ten: b.ten, q: b.q, n: sumQ(b.q) })).filter((b) => b.n || Object.values(b.q).some((o) => Object.values(o).some(Boolean))), cut = giu.CUT || 0;
  const nCn = cn.reduce((a, b) => a + b.n, 0), lam = cut + xuong.reduce((a, x) => a + x.n, 0);
  return { main, kho, brs: cn, nCn, cut, xuong, lam, chuyen, giao, tong: kho + nCn + lam + chuyen + giao };
}

const so = (n) => (Math.round(n * 1000) / 1000).toLocaleString("vi-VN");
const gioNgay = (t) => { const d = new Date(t + 7 * 3600e3).toISOString(); return `${d.slice(11, 16)} ${d.slice(8, 10)}/${d.slice(5, 7)}`; };
function dongMau(mau, o) {
  const n = Object.values(o).reduce((a, v) => a + v, 0), L = Object.entries(o).filter(([, v]) => v), chua = o[""] || 0, co = L.filter(([z]) => z);
  return `- ${mau || "Không màu"} ${so(n)}` + (!L.length ? "" : !co.length ? " (chưa chia size)" : ` (${[...co.map(([z, v]) => `${z} ${so(v)}`), ...(chua ? [`chưa chia size ${so(chua)}`] : [])].join(", ")})`);
}
/** Câu trả lời cho một mã. mau: các màu được hỏi, rỗng là mọi màu. */
export function traLoiTon(db, code, mau, luc) {
  const p = db.products[code], x = tonNoi(db, code, mau), dong = [`${p.code || code} ${p.name || ""}`.trim() + (mau?.length ? `, màu ${mau.join(", ")}` : "") + (p.stop ? " (đã dừng kinh doanh)" : "")];
  dong.push(`Kho chính: ${so(x.kho)} cái`, ...Object.entries(x.main).map(([c, o]) => dongMau(c, o)));
  if (x.brs.length) dong.push(`Chi nhánh: ${so(x.nCn)} cái`, ...x.brs.map((b) => `- ${b.ten} ${so(b.n)}: ${Object.entries(b.q).map(([c, o]) => [c, Object.values(o).reduce((a, v) => a + v, 0)]).filter(([, n]) => n).map(([c, n]) => `${c || "Không màu"} ${so(n)}`).join(", ") || "lệch size"}`));
  if (x.cut || x.xuong.length) dong.push(`Đang làm: ${so(x.lam)} cái`, ...(x.cut ? [`- Đã cắt, chưa giao: ${so(x.cut)}`] : []), ...x.xuong.map((u) => `- ${u.ten}${STS[u.st] ? ` (${STS[u.st]})` : ""}: ${so(u.n)}`));
  if (x.chuyen) dong.push(`Đang chuyển: ${so(x.chuyen)} cái`);
  if (x.giao) dong.push(`Đang giao khách: ${so(x.giao)} cái`);
  dong.push(`Tổng thực tế: ${so(x.tong)} cái`);
  const am = [x.main, ...x.brs.map((b) => b.q)].some((q) => Object.values(q).some((o) => sumQ({ o }) < 0)) || x.cut < 0 || x.xuong.some((u) => u.n < 0);
  if (am) dong.push("Có số âm, cần kiểm kê lại.");
  return [...dong, `Số lúc ${gioNgay(luc)}`].join("\n");
}

/* ---------- hiểu câu hỏi ---------- */
const nho = (s) => String(s ?? "").normalize("NFC").toLowerCase(), tu = (s) => nho(s).split(/[^\p{L}\p{M}\d]+/u).filter(Boolean);
const khongTag = (s) => s.replace(/[\u200b-\u200f\u2060\ufeff]/g, " ");
const manh = (s) => khongTag(s).split(/[\s,;:?!()"'@]+/).map((x) => x.replace(/^[.]+|[.]+$/g, "")).filter(Boolean);
/** Mã có thật nằm trong câu, mã có dấu cách cũng nhận. Chỉ xét mã có chữ số: mã toàn chữ dễ trùng từ thường. */
export function maTrong(db, text) {
  const theo = new Map(Object.keys(db.products || {}).filter((c) => db.products[c]).map((id) => [maKey(db.products[id].code || id), id])), M = manh(text), ra = [];
  for (let i = 0; i < M.length; i++) for (let n = 3; n; n--) {
    if (i + n > M.length) continue;
    const k = maKey(M.slice(i, i + n).join("")); if (!/\d/.test(k) || !theo.has(k)) continue;
    if (!ra.includes(theo.get(k))) ra.push(theo.get(k)); i += n - 1; break;
  }
  return ra.slice(0, MA_MAX);
}
const giongMa = (text) => manh(text).filter((x) => /\d/.test(x) && x.length >= 3 && !/^\d+([.,]\d+)?(k|m|kg|g|tr|cái|cai|h)$/i.test(x));
/** Màu của mã có trong câu. Câu có dấu thì so đúng dấu, để "đến" không thành "đen". */
export function mauTrong(p, text) {
  const coDau = nho(text) !== nho(text).normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d"), khoa = coDau ? (s) => ` ${tu(s).join(" ")} ` : (s) => ` ${tu(nameKey(s)).join(" ")} `, cau = khoa(text);
  const L = (p.colors || []).filter((c) => String(c).trim() && cau.includes(khoa(c)));
  return L.filter((c) => !L.some((d) => d !== c && khoa(d).includes(khoa(c)))); // "xanh đậm" thì bỏ "xanh"
}
const TIEN = ["giá", "vốn", "lãi", "nợ", "lương"];
const hoiTien = (text) => { const T = tu(text); return T.some((x) => TIEN.includes(x)) || / doanh thu /.test(` ${T.join(" ")} `); };
const hoiTon = (text) => /tồn|ở đâu|mấy cái|còn(?!\s+nợ)/.test(nho(text));
const dongY = (text) => !/không|ko|sai/.test(nho(text)) && tu(text).some((x) => ["đúng", "dung", "phải", "ừ", "uh", "ok", "oke", "okie", "vâng", "dạ", "rồi", "chuẩn"].includes(x));
const tuChoi = (text) => /^(không|ko|k|sai)\b|không phải/u.test(nho(text).trim()) && tu(text).length <= 4;

const LOI_NHAC = `Bạn đổi câu hỏi của nhân viên một shop quần áo thành lệnh tra tồn kho. Không trả lời câu hỏi, không viết số lượng.
- Hỏi về hàng còn bao nhiêu, ở đâu, còn không: gọi tra_ton. ma là mã hàng nếu câu hỏi nói tới mã. Không có mã thì tim là loại hàng, ví dụ "quần bò", không kèm màu, size hay từ thừa.
- Câu hỏi tiếp mà không nói tên hàng ("thế màu đen thì sao", "còn ở đâu"): dùng mã vừa hỏi.
- Chuyện khác: trả lời đúng một chữ KHAC.`;
const TOOLS = [{ type: "function", function: { name: "tra_ton", description: "Tra số lượng còn của mã hàng ở từng nơi", parameters: { type: "object", properties: { ma: { type: "string", description: "Mã hàng, không rõ thì để trống" }, tim: { type: "string", description: "Loại hàng hoặc tên hàng, có mã rồi thì để trống" } }, required: ["ma", "tim"] } } }];

/** ai: makeBotAi() hoặc null (chỉ nhận câu có mã). db(): dữ liệu đang giữ. ghi(ops): ghi lỗi thì ném. */
export function makeBotNb({ token, ai = null, db, ghi, url, fetch: go = fetch, now = Date.now, log = console.log }) {
  const { goi, gui } = makeGoiZalo({ token, ...(url ? { url } : {}), fetch: go, log });
  const nhomDb = () => db().botnb || {};
  const ngu = new Map(); // chat → { cuoi: mã vừa hỏi, hoi: câu hỏi chờ xác nhận, gan: [mã], luc }: chỉ trong bộ nhớ
  const daCo = new Set(), nhip = new Map(), daBao = new Map(), theoChat = new Map();
  let ten = "", xep = Promise.resolve();
  const lanLuot = (fn) => { const p = xep.then(fn); xep = p.catch(() => {}); return p; };
  const gon = (M, max = 1000) => { while (M.size > max) M.delete(M.keys().next().value); };

  async function aiHieu(text, cuoi) {
    if (!ai) return null;
    try {
      const [t] = await ai.goi([{ role: "system", content: LOI_NHAC }, { role: "user", content: (cuoi ? `[Mã vừa hỏi: ${cuoi}]\n` : "") + text.slice(0, 500) }], TOOLS);
      const c = t.tool_calls?.find((x) => x.function?.name === "tra_ton"), a = c && JSON.parse(c.function.arguments || "{}"); if (!a || typeof a !== "object") return null;
      const s = (v) => (typeof v === "string" ? v.trim().slice(0, 100) : ""); return s(a.ma) || s(a.tim) ? { ma: s(a.ma), tim: s(a.tim) } : null;
    } catch (e) { log(`Bot nội bộ: AI chưa hiểu câu hỏi, ${e?.name}`); return null; }
  }
  const tenHang = (id) => { const p = db().products[id]; return `${p.code || id} ${p.name || ""}`.trim(); };
  const tim = (chu) => { const T = nameKey(chu).split(" ").filter(Boolean); return !T.length ? [] : Object.entries(db().products || {}).filter(([id, p]) => { if (!p || p.stop) return false; const s = " " + nameKey([p.code || id, p.name, ...(p.colors || [])].join(" ")); return T.every((t) => s.includes(" " + t)); }).map(([id]) => id).sort((a, b) => a.localeCompare(b, "vi")); };
  function hoiLai(chat, go2, text) {
    const gan = maGan(db(), go2); if (!gan.length) return "";
    ngu.set(chat, { gan: gan.map((g) => g.ma), hoi: text, luc: now() });
    return `Không có mã ${go2.slice(0, 30)}. Có phải ${gan.map((g) => `${g.ma} ${g.ten}`.trim()).join(", ")} không?`;
  }
  const traMa = (chat, ids, text) => { ngu.set(chat, { cuoi: ids.at(-1), luc: now() }); gon(ngu); return ids.map((id) => traLoiTon(db(), id, mauTrong(db().products[id], text), now())).join("\n\n"); };

  async function traLoi(chat, text) {
    const nhoLai = ngu.get(chat), n = nhoLai && now() - nhoLai.luc < NHO ? nhoLai : {}, tien = hoiTien(text);
    const ids = maTrong(db(), text);
    if (tien && !hoiTon(text)) return KHONG_TIEN;
    if (ids.length) return traMa(chat, ids, text) + (tien ? "\n\n" + KHONG_TIEN : "");
    if (n.gan) {
      if (tuChoi(text)) { ngu.delete(chat); return HUONG_DAN; }
      if (n.gan.length === 1 && dongY(text)) { const d = maTrong(db(), n.gan[0]); if (d.length) return traMa(chat, d, n.hoi); }
    }
    for (const g of giongMa(text)) { const t = hoiLai(chat, g, text); if (t) return t; }
    const cuoi = n.cuoi && db().products?.[n.cuoi] ? n.cuoi : "", a = await aiHieu(text, cuoi && (db().products[cuoi].code || cuoi)); if (!a) return HUONG_DAN;
    if (a.ma) { const d = maTrong(db(), a.ma); if (d.length) return traMa(chat, d, text); const t = hoiLai(chat, a.ma, text); if (t) return t; }
    const L = tim(a.tim || a.ma);
    if (!L.length) return "Không thấy hàng nào khớp. " + HUONG_DAN;
    if (L.length === 1) return traMa(chat, L, text);
    return `Có ${so(L.length)} mã khớp, gõ mã muốn xem:\n${L.slice(0, TIM_MAX).map((id) => "- " + tenHang(id)).join("\n")}${L.length > TIM_MAX ? `\nCòn ${so(L.length - TIM_MAX)} mã nữa, gõ tên rõ hơn.` : ""}`;
  }

  /** Nhóm lạ: ghi vào danh sách chờ duyệt, trả câu báo kèm mã nhóm. Mười phút báo một lần. */
  async function nhomLa(chat, tenNguoi) {
    if (now() - (daBao.get(chat) || -Infinity) < NHO) return "";
    const ma = await lanLuot(async () => {
      const N = nhomDb(), x = Object.hasOwn(N, chat) ? N[chat] : null; if (x) return x.ma;
      const co = new Set(Object.values(N).map((y) => y.ma)); let m, i = 0;
      do m = String(crypto.createHash("sha256").update(`${chat}|${i++}`).digest().readUInt32BE(0) % 9000 + 1000); while (co.has(m));
      const cu = Object.entries(N).filter(([, y]) => y.st === "cho").sort(([, a], [, b]) => a.luc - b.luc), bo = cu.slice(0, Math.max(0, cu.length + 1 - CHO_MAX)).map(([id]) => ({ kind: "del", c: "botnb", id }));
      await ghi([...bo, { kind: "set", c: "botnb", id: chat, data: { ma: m, st: "cho", ten: tenNguoi, luc: now(), at: 0, byName: "" } }]); return m;
    });
    daBao.set(chat, now()); gon(daBao);
    return `Nhóm này chưa được duyệt nên bot chưa trả lời. Mã nhóm: ${ma}. Admin vào app → Cài đặt → Bot Zalo → Bot nhân viên, duyệt đúng mã này.`;
  }
  const duocXem = (chat) => Object.hasOwn(nhomDb(), chat) && nhomDb()[chat].st === "duoc";
  async function xuLy(t) {
    if (!t.nhom) { if (now() - (daBao.get(t.chat) || -Infinity) < NHO) return; daBao.set(t.chat, now()); gon(daBao); await gui(t.chat, CHAT_RIENG); return; }
    if (!duocXem(t.chat)) { const c = await nhomLa(t.chat, t.ten); if (c) await gui(t.chat, c); return; }
    const N = (nhip.get(t.chat) || []).filter((x) => now() - x < 60e3); if (N.length >= PHUT_MAX) return; nhip.set(t.chat, [...N, now()]); gon(nhip);
    const c = await traLoi(t.chat, t.n);
    if (duocXem(t.chat)) await gui(t.chat, c); // vừa bị bỏ duyệt lúc AI đang nghĩ thì thôi
  }
  const doiMa = (ma, fn) => lanLuot(async () => { const e = Object.entries(nhomDb()).find(([, x]) => x.ma === String(ma)); if (!e) return false; await ghi([fn(...e)]); daBao.delete(e[0]); ngu.delete(e[0]); return true; });

  return {
    goi,
    /** Nhận tin rồi trả ngay. Mất tin lúc server khởi động lại thì nhân viên hỏi lại, nên không ghi hàng chờ. */
    nhan(sk) {
      sk = sk?.result?.message ? sk.result : sk; if (!sk?.message) return false;
      const t = docTin(sk, ""); if (!t || !t.n) return false;
      const k = t.chat + "|" + t.id; if (daCo.has(k)) return false; daCo.add(k); if (daCo.size > 1000) daCo.delete(daCo.values().next().value);
      const p = (theoChat.get(t.chat) || Promise.resolve()).then(() => xuLy(t)).catch((e) => log(`Bot nội bộ: lỗi khi trả lời, ${e?.name}`)).finally(() => { if (theoChat.get(t.chat) === p) theoChat.delete(t.chat); });
      theoChat.set(t.chat, p); return true;
    },
    async xong() { while (theoChat.size) await Promise.all(theoChat.values()); },
    /** Danh sách cho màn Cài đặt: không kèm mã chat. */
    nhom: () => Object.values(nhomDb()).map(({ ma, st, ten, luc, at, byName }) => ({ ma, st, ten, luc, at, byName })).sort((a, b) => b.luc - a.luc),
    duyet: (ma, byName) => doiMa(ma, (id, x) => ({ kind: "set", c: "botnb", id, data: { ...x, st: "duoc", at: now(), byName } })),
    bo: (ma) => doiMa(ma, (id) => ({ kind: "del", c: "botnb", id })),
    async hoiTen() { const r = ten ? null : await goi("getMe"); if (r?.ok) ten = String(r.result?.account_name || "").slice(0, 80); return ten; },
  };
}
