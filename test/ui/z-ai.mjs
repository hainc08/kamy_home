// AI bằng Cloudflare (CR-035), Cloudflare giả ở test/ai-gia.mjs. Trả lời theo câu người dùng gõ.
import { tc, eq, has, yes, base } from "./tc.mjs";
import { aiGia } from "../ai-gia.mjs";

const last = (b) => { const m = b.messages.findLast((x) => x.role === "user").content; return Array.isArray(m) ? m[0].text : m; };
const g = await aiGia((b) => {
  const t = last(b), c = t.match(/\nCâu: ([^\n]*)/)?.[1] || t;
  if (/het luot/.test(c)) return { status: 429, json: { errors: [{ code: 3036 }] } };
  if (/khach mot/.test(c)) return { text: '```json\n' + JSON.stringify({ action: "stock", type: "out", reason: "store", partner: "Khách Một", items: [{ code: "AO-01", color: "Đen", size: "S", qty: 2, price: 200000 }], paid: null, paidFull: false, method: null, message: "" }) + "\n```" };
  if (/anh phieu/.test(c)) return { text: JSON.stringify({ action: "stock", type: "in", reason: "store", partner: "NCC Một", items: [{ code: "AO-01", color: "Đen", size: "M", qty: 7, price: 90000 }] }) };
  if (/them nhan vien/.test(c)) return { text: JSON.stringify({ action: "staff", op: "add", email: "a@vidu.com", name: "A", role: "sales" }) };
  if (/nhac nhe/.test(t)) return b.messages.at(-1).role === "tool" ? { text: "Chị thử bài này nhé" } : { calls: [{ id: "c1", type: "function", function: { name: "youtube_link", arguments: '{"query":"nhạc nhẹ"}' } }] };
  if (b.stream) return { chunks: ["Bước 1: bấm ", "Phiếu"] };
  return { text: "không rõ" };
});
const G = { env: g.env, seed: base() };
const go = (p) => p.run(() => T.until(() => __ev("!!P['AO-01']&&!!sample&&!sample.off&&Object.keys(PA).length>2"), 8000, "AI bật"));
const cau = (p, t) => p.run(async (t) => { show("kho"); await T.sl(150); T.set("#q", t); T.q("#qgo").click(); await T.sl(900); }, t);

tc("AI-02", "CR-035", "Cao", "Gõ lệnh bán hàng: AI điền phiếu, chưa lưu; người dùng xem lại rồi mới lưu", { ...G, given: "Đã bật AI", steps: "Gõ “ban cho khach mot ao-01 den s 2” ở trang chủ", expect: "Mở phiếu kiểm tra có đủ khách, mã, số; kho chưa trừ tới khi lưu" }, async ({ s, p }) => {
  await go(p); await cau(p, "ban cho khach mot ao-01 den s 2"); const t = await p.run(() => T.until(() => /Khách Một/.test(T.text("#sh")) && T.text("#sh"), 5000, "phiếu kiểm tra")); has(t, /AO-01/, "mã hàng");
  eq([s.list("moves").length, s.all("products")["AO-01"].stock["Đen__S"]], [0, 10], "chưa lưu gì");
  yes(!(await p.run(() => performance.getEntriesByType("resource").some((x) => /cloudflare/.test(x.name)))), "trình duyệt gọi thẳng Cloudflare");
});
tc("AI-03", "CR-035", "Cao", "Hết lượt miễn phí: không treo, mở bảng Nhờ app AI khác, chuyện khác vẫn làm được", { ...G, given: "Cloudflare báo hết 10.000 đơn vị", steps: "Gõ một lệnh", expect: "Có bảng Nhờ app AI khác, không có phiếu nào được ghi" }, async ({ s, p }) => {
  await go(p); await cau(p, "ban het luot ao-01"); await p.run(() => T.until(() => document.querySelector("#aifb"), 5000, "bảng Nhờ app AI khác")); eq(s.list("moves").length, 0, "phiếu");
});
tc("AI-04", "CR-035", "Cao", "Gửi ảnh phiếu: ảnh tới AI, phiếu nhập được điền sẵn", { ...G, given: "Một ảnh PNG đính kèm ở ô tìm", steps: "Đính kèm ảnh, gõ “nhap theo anh phieu” rồi gửi", expect: "AI nhận đúng một ảnh; phiếu nhập có 7 cái, chưa lưu" }, async ({ s, p }) => {
  await go(p); const n = g.log.length;
  await p.run(async () => { const c = document.createElement("canvas"); c.width = c.height = 40; const blob = await new Promise((r) => c.toBlob(r, "image/png")); window.__a = { kind: "img", name: "phieu.png", blob, url: URL.createObjectURL(blob) }; __ev("ATT.q=[window.__a];void aiCommand('nhap theo anh phieu','','q')"); await T.until(() => /NCC Một/.test(T.text("#sh")), 6000, "phiếu nhập"); });
  const m = g.log.slice(n).map((x) => x.body.messages[0].content).find((c) => Array.isArray(c) && /anh phieu/.test(c[0].text)); yes(m, "không gửi ảnh"); eq(m.filter((x) => x.type === "image_url").length, 1, "số ảnh"); has(m[1].image_url.url, /^data:image\/png;base64,/, "ảnh nhúng"); eq(s.list("moves").length, 0, "chưa lưu");
});
tc("AI-05", "CR-035", "Vừa", "Trò chuyện: chữ hiện dần; công cụ trong mục Nghe nhạc chạy được", { ...G, given: "Đã bật AI", steps: "Gọi trò chuyện; hỏi “nhac nhe”", expect: "Trả lời đủ câu; công cụ mở nhạc được gọi" }, async ({ p }) => {
  await go(p); const r = await p.run(async () => { const s = __ev("sample"), L = [], x = await s([{ role: "user", content: "tạo phiếu thế nào" }], { onText: ({ text }) => L.push(text) }), q = []; const y = await s([{ role: "user", content: "nhac nhe" }], { tools: [{ name: "youtube_link", description: "", inputSchema: { type: "object", properties: {} }, execute: ({ query }) => { q.push(query); return "Đã hiện nút"; } }], onText() {} }); return [L, x.text, q, y.text]; });
  eq(r, [["Bước 1: bấm", "Bước 1: bấm Phiếu"], "Bước 1: bấm Phiếu", ["nhạc nhẹ"], "Chị thử bài này nhé"], "trò chuyện");
});
tc("AI-06", "CR-035", "Vừa", "Lệnh “thêm nhân viên” mở màn Nhân viên và chỉ chỗ làm, không lỗi", { ...G, given: "Đã bật AI", steps: "Gõ “them nhan vien a”", expect: "Màn Nhân viên và lời nhắc" }, async ({ p }) => {
  await go(p); await cau(p, "them nhan vien a"); yes(await p.run(() => T.until(() => T.vis(document.querySelector("#v-nhanvien")), 5000, "màn Nhân viên")), "màn");
});
