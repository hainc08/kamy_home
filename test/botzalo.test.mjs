/*
 * Luồng trả lời tin Zalo (CR-120). Phần 1 chuyển từ zalo_bot/test_bot.py, cùng tình huống, cùng kết quả. Không chuyển: getUpdates (nay là webhook),
 * shop.md, cauhinh.json, ETag, tải lại sau 60 giây, khóa KAMY (nay đọc thẳng trong server), lỗi Gemini/Cloudflare (ở botai.test.mjs), xuất CSV (ở màn Cài đặt).
 * Phần 2 là hàng chờ, khởi động lại, chạy song song.
 */
import test from "node:test";
import assert from "node:assert/strict";
import * as L from "../local/botluat.mjs";
import { khoaWebhook } from "../local/botzalo.mjs";
import { dung, tin, tinNhom, noi, tool, baoNv, luu, cfApp, LOI, STAFF, KHACH, TOKEN } from "./zalo-gia.mjs";

const eq = assert.deepEqual, ok = assert.ok;
const ca = (ten, fn, o) => test(ten, async () => { const s = dung(o); await fn(s); });

/* ---------- phần 1 ---------- */
ca("hỏi giá: lời nhắc có thông tin shop mới nhất, bỏ dấu sao đậm", async (s) => {
  s.cf = cfApp(); s.ai = [noi("Dạ **30.000đ** ạ."), noi("Dạ 40.000đ ạ.")];
  await s.nhan("Phí ship?"); ok(s.heThong().includes("Phí giao hàng: 30.000đ")); eq(s.goiAi[0].messages.at(-1), { role: "user", content: "Phí ship?" }); eq(s.toi(KHACH), ["Dạ 30.000đ ạ."]);
  s.cf = cfApp({ shop: [{ t: "Phí giao hàng", d: "40.000đ" }] }); await s.nhan("Còn giờ?"); ok(s.heThong().includes("40.000đ") && s.heThong().endsWith(L.CHOT_AN_TOAN));
});
ca("lưu khách, giữ nguyên chữ ký suy nghĩ", async (s) => {
  const g = tool("luu_khach", { ten: "Lan", sdt: "0912 345 678", nhu_cau: "10m vải thô" }); s.ai = [g, noi("Dạ em đã lưu ạ.")];
  await s.nhan("Chị Lan 0912 345 678, lấy 10m vải thô");
  const [k] = Object.values(s.db.botkh); eq([k.chat, k.ten, k.sdt, k.nhuCau], [KHACH, "Lan", "0912345678", "10m vải thô"]);
  const m = s.goiAi[1].messages; eq(m.at(-2), g); eq(m.at(-1).tool_call_id, "call1"); eq(s.ketQua(), { ok: true, da_bao_nhan_vien: true });
});
ca("không lưu số sai", async (s) => { s.ai = [luu("", "123"), noi("Dạ số chưa đúng ạ.")]; await s.nhan("sđt 123"); eq(s.sdt(), []); eq(s.ketQua().ok, false); });
ca("chuyển nhân viên", async (s) => {
  s.ai = [baoNv("Khách khiếu nại"), noi("Dạ em đã báo ạ.")]; await s.nhan("Hàng bị lỗi!");
  const [b] = s.toi(STAFF); ok(["Chị Lan", KHACH, "Khách khiếu nại", `/tl ${KHACH}`].every((x) => b.includes(x))); eq(s.toi(KHACH), ["Dạ em đã báo ạ."]);
});
ca("hứa chuyển nhân viên mà quên gọi tool thì nhắc", async (s) => {
  s.ai = [noi("Dạ em chuyển nhân viên kiểm tra ạ."), baoNv("Hỏi giá 8517"), noi("Dạ em đã báo nhân viên ạ.")]; await s.nhan("8517 giá sao?");
  ok(s.toi(STAFF)[0].includes("Hỏi giá 8517")); eq(s.toi(KHACH), ["Dạ em đã báo nhân viên ạ."]); ok(!s.lichSu().includes(L.NHAC_GOI_TOOL));
});
ca("nhắc tới nhân viên nhưng không hứa thì gửi câu gốc", async (s) => {
  s.ai = [noi("Dạ em không phải nhân viên, em là trợ lý tự động ạ."), noi("Câu viết lại")]; await s.nhan("Em là nhân viên à?");
  eq(s.toi(KHACH), ["Dạ em không phải nhân viên, em là trợ lý tự động ạ."]); eq(s.toi(STAFF), []);
});
ca("chưa khai người nhận thì không báo thành công", async (s) => { s.ai = [baoNv("x"), noi("Dạ cho em xin số ạ.")]; await s.nhan("Gặp người thật"); eq(s.ketQua().ok, false); }, { staff: "" });
ca("/tl thì bot im, /bat thì trả lời lại", async (s) => {
  await s.nhan(tin(`/tl ${KHACH} Chào chị,\nem là Hoa`, { chat: STAFF })); eq(s.toi(KHACH), ["Chào chị,\nem là Hoa"]); ok(s.toi(STAFF)[0].includes("2 giờ"));
  await s.nhan("Ok em", tin("", { loai: "image" })); eq(s.goiAi.length, 0); eq(s.toi(KHACH).length, 1);
  await s.nhan(tin(`/bat ${KHACH}`, { chat: STAFF })); s.ai = [noi("Dạ")]; await s.nhan("Còn hàng không?");
  const n = s.goiAi[0].messages.map((m) => m.content); ok(n.includes("Chào chị,\nem là Hoa") && n.includes("Ok em"));
});
ca("tạm dừng hết sau đúng số phút đã đặt", async (s) => {
  s.cf = cfApp({ imPhut: 90 }); await s.nhan(tin(`/tl ${KHACH} Chào`, { chat: STAFF })); ok(s.toi(STAFF)[0].includes("ngừng tự trả lời khách này 1 giờ 30 phút"));
  s.nay += 89 * 60e3; await s.nhan("a"); eq(s.goiAi.length, 0); s.nay += 2 * 60e3; s.ai = [noi("Dạ")]; await s.nhan("b"); eq(s.goiAi.length, 1);
});
ca("/tl gửi không được thì báo và không tạm dừng; sai cú pháp thì nhắc", async (s) => {
  s.guiLoi.add("saiid"); await s.nhan(tin("/tl saiid Chào", { chat: STAFF })); ok(s.toi(STAFF)[0].includes("Chưa gửi được")); ok(!s.db.botchat.saiid?.im);
  await s.nhan(tin("/tl khach1", { chat: STAFF }), tin("/bat", { chat: STAFF }), tin("/tl ../x chào", { chat: STAFF })); ok(s.toi(STAFF)[1].startsWith("Cú pháp") && s.toi(STAFF)[2].startsWith("Cú pháp") && s.toi(STAFF)[3].includes("Chưa gửi được"));
});
for (const staff of [STAFF, ""]) ca(`người lạ gửi lệnh bị bỏ qua, người nhận: "${staff}"`, async (s) => { await s.nhan(tin("/tl khach2 lừa đảo", { chat: "nguoila" }), tin("/bat khach2", { chat: "nguoila" })); eq(s.gui, []); eq(s.goiAi, []); eq(s.db.botchat, {}); }, { staff });
ca("tin trùng, tin của bot bị bỏ qua", async (s) => { s.ai = [noi("Dạ")]; await s.nhan(tin("Alo", { id: "trung" }), tin("Alo", { id: "trung" }), tin("Alo", { bot: true })); eq(s.goiAi.length, 1); eq(s.toi(KHACH), ["Dạ"]); });
for (const loai of ["image", "voice", "sticker", "unsupported", "file", "link"]) ca(`tin không phải chữ: ${loai}`, async (s) => { await s.nhan(tin("", { loai })); eq(s.toi(KHACH), [L.TRA_LOI_KHONG_PHAI_CHU]); eq(s.goiAi, []); });
ca("trả lời trong nhóm", async (s) => {
  s.ai = [noi("Dạ chào chị."), baoNv("Hỏi tồn kho"), noi("Dạ em báo rồi ạ.")]; await s.nhan(tinNhom("Alo"), tinNhom("Còn hàng không?", "Anh Nam"));
  eq(s.toi("nhom1"), ["Dạ chào chị.", "Dạ em báo rồi ạ."]); ok(s.heThong(0).includes("ĐANG CHAT TRONG NHÓM"));
  eq(s.goiAi[1].messages.slice(1).map((m) => m.content), ["Chị Lan: Alo", "Dạ chào chị.", "Anh Nam: Còn hàng không?"]); ok(s.toi(STAFF)[0].includes("Anh Nam (trong nhóm)") && s.toi(STAFF)[0].includes("nhom1"));
});
ca("nhóm: không đáp ảnh, không nhận lệnh", async (s) => { await s.nhan(tinNhom("", "A", "image"), tinNhom("/tl khach2 hi")); eq(s.gui, []); eq(s.goiAi, []); });
ca("AI lỗi: nhóm không xin số công khai, chat riêng xin số, có số thì lưu và báo", async (s) => {
  s.ai = [LOI, LOI, LOI]; await s.nhan(tinNhom("Alo"), "Alo", "Số chị 0912345678");
  eq(s.toi("nhom1"), [L.TRA_LOI_KHI_LOI_NHOM]); eq(s.toi(KHACH), [L.TRA_LOI_KHI_LOI, L.TRA_LOI_DA_CO_SDT]); eq(s.sdt(), ["0912345678"]); ok(s.toi(STAFF)[0].includes("0912345678"));
});
ca("lịch sử 20 tin, riêng từng khách, còn sau khi khởi động lại", async (s) => {
  for (let i = 0; i < 13; i++) { s.ai = [noi(`đáp ${i}`)]; await s.nhan(`tin ${i}`); }
  s.ai = [noi("x")]; await s.nhan(tin("của người khác", { chat: "khach2" }));
  const s2 = dung({ db: s.db }); s2.ai = [noi("Dạ")]; await s2.nhan("cuối");
  const n = s2.goiAi[0].messages.slice(1).map((m) => m.content); eq(n.length, 20); eq(n.at(-1), "cuối"); eq(n.at(-2), "đáp 12"); ok(!n.includes("của người khác"));
  eq(s2.db.botchat[KHACH].t.length, 20);
});
ca("đã báo nhân viên rồi AI hỏng thì nói câu có sẵn, vẫn lưu số", async (s) => {
  s.ai = [baoNv("hỏi mã 7737"), LOI]; await s.nhan("Mã 7737?"); eq(s.toi(KHACH), [L.TRA_LOI_DA_BAO]);
  s.ai = [baoNv("hỏi mã 7737"), LOI]; await s.nhan("Mã 7737? Gọi chị 0912345678"); eq(s.toi(KHACH)[1], L.TRA_LOI_DA_CO_SDT); eq(s.sdt(), ["0912345678"]); eq(s.toi(STAFF).length, 2);
});
ca("AI trả câu rỗng, gọi tool không dứt thì coi là lỗi", async (s) => { s.ai = [noi("  ")]; await s.nhan("a"); s.ai = Array(5).fill(tool("tra_hang", { ma: "", tim: "x" })); await s.nhan("b"); eq(s.toi(KHACH), [L.TRA_LOI_KHI_LOI, L.TRA_LOI_KHI_LOI]); });
ca("tra hàng đưa giá thật cho AI; lỗi, thiếu mã, tham số sai thì báo cho AI", async (s) => {
  s.hang = { items: [{ ma: "7732", ten: "Quần jean", gia: 185000, mau: [], soDo: [{ size: "M", bungNgang: "33-34", bungCaVong: "66-68" }] }], them: false };
  s.ai = [tool("tra_hang", { ma: 7732, tim: "" }), noi("Dạ 185.000đ ạ.")]; await s.nhan("7732 giá sao?");
  eq(s.goiHang, [{ ma: "7732", tim: "" }]); eq(s.ketQua().items[0].gia, 185000); ok(s.ketQua().items[0].luu_y_so_do.includes("vòng mông (size M)")); ok(s.heThong().includes("TRA HÀNG"));
  s.hang = new Error("x"); s.ai = [tool("tra_hang", { ma: "1", tim: "" }), noi("Dạ")]; await s.nhan("a"); eq(s.ketQua(), L.LOI_TRA_HANG);
  for (const a of [{ ma: " ", tim: null }, "{", "null", "[]"]) { const n = s.goiHang.length; s.ai = [tool("tra_hang", a), noi("Dạ")]; await s.nhan("a"); eq(s.ketQua().ok, false); eq(s.goiHang.length, n); }
  s.ai = [tool("la", {}), noi("Dạ")]; await s.nhan("a"); eq(s.ketQua().ok, false); s.ai = [tool("chuyen_nhan_vien", {}), noi("Dạ")]; await s.nhan("a"); eq(s.ketQua().ok, false);
});
ca("tắt bot: im, mỗi khách mỗi ngày báo nhân viên một lần", async (s) => {
  s.cf = cfApp({ on: false }); await s.nhan("Alo", "Có ai không", tin("", { loai: "image" })); eq(s.toi(KHACH), []); eq(s.goiAi, []); eq(s.toi(STAFF).length, 1);
  ok(s.toi(STAFF)[0].includes("Bot đang tắt") && s.toi(STAFF)[0].includes("Alo")); eq(s.lichSu(), ["Alo", "Có ai không", "[Khách gửi tin không phải chữ]"]);
  await s.nhan(tin("Khách khác", { chat: "khach2" })); eq(s.toi(STAFF).length, 2); s.nay = Date.parse("2026-12-29T17:01:00Z"); await s.nhan("Hôm sau"); eq(s.toi(STAFF).length, 3);
});
ca("tắt bot: báo nhân viên hỏng thì tin sau báo lại; nhóm chỉ im; lệnh nhân viên vẫn chạy", async (s) => {
  s.cf = cfApp({ on: false }); s.guiLoi.add(STAFF); await s.nhan("1"); s.guiLoi.clear(); await s.nhan("2"); eq(s.toi(STAFF).length, 1);
  await s.nhan(tinNhom("Alo")); eq(s.toi("nhom1"), []); eq(s.lichSu("nhom1").length, 1);
  await s.nhan(tin(`/tl ${KHACH} Chào chị`, { chat: STAFF })); eq(s.toi(KHACH), ["Chào chị"]); ok(s.db.botchat[KHACH].im > s.nay); await s.nhan(tin(`/bat ${KHACH}`, { chat: STAFF })); ok(!s.db.botchat[KHACH].im);
});
ca("ngoài giờ: gửi câu báo một lần, trong giờ thì trả lời; chọn vẫn trả lời thì trả lời", async (s) => {
  s.cf = cfApp({ gio: { tu: "08:00", den: "21:30", ngoai: "bao" }, noi: { ngoaiGio: "Sáng mai shop trả lời ạ" } }); s.nay = Date.parse("2026-12-29T15:00:00Z");
  await s.nhan("Alo", "Còn thức không", tinNhom("Alo nhóm")); eq(s.toi(KHACH), ["Sáng mai shop trả lời ạ"]); eq(s.toi(STAFF).length, 1); eq(s.toi("nhom1"), []); eq(s.goiAi, []);
  s.nay = Date.parse("2026-12-30T01:00:00Z"); s.ai = [noi("Dạ chào chị")]; await s.nhan("Chào shop"); eq(s.toi(KHACH).at(-1), "Dạ chào chị");
  s.cf = cfApp({ gio: { tu: "08:00", den: "21:30", ngoai: "traloi" } }); s.nay = Date.parse("2026-12-30T16:00:00Z"); s.ai = [noi("Dạ")]; await s.nhan("Alo"); eq(s.toi(KHACH).at(-1), "Dạ");
});
ca("câu khi bận, khi gửi ảnh lấy từ cài đặt", async (s) => {
  s.cf = cfApp({ noi: { ban: "Shop bận xíu", anh: "Nhắn chữ giúp shop" } }); s.ai = [LOI, LOI]; await s.nhan("Alo", tin("", { loai: "image" }), tinNhom("Alo")); eq(s.toi(KHACH), ["Shop bận xíu", "Nhắn chữ giúp shop"]); eq(s.toi("nhom1"), [L.TRA_LOI_KHI_LOI_NHOM]);
});
ca("hứa báo lại mà quên gọi tool", async (s) => {
  s.ai = [noi("Dạ em sẽ báo lại anh/chị sớm nhất có thể ạ."), baoNv("Hỏi vòng mông 7732"), noi("Dạ em sẽ báo lại sớm nhất có thể ạ.")]; await s.nhan("Vòng mông 7732?"); eq(s.toi(STAFF).length, 1); eq(s.toi(KHACH), ["Dạ em sẽ báo lại sớm nhất có thể ạ."]);
});
for (const cau of ["Dạ em sẽ báo lại anh/chị sớm nhất có thể ạ.", "Dạ em sẽ báo anh/chị lại sau ạ.", "Dạ em kiểm tra rồi trả lời anh/chị sau ạ.", "Dạ em sẽ thông báo cho mình sớm ạ.", "Dạ em đã chuyển nhân viên kiểm tra ạ."])
  for (const sau of [cau, "Dạ vâng ạ."]) ca(`hứa, nhắc rồi vẫn không gọi thì code tự báo: ${cau} / ${sau}`, async (s) => { s.ai = [noi(cau), noi(sau)]; await s.nhan("Vòng mông 7732?"); eq(s.toi(STAFF).length, 1); ok(s.toi(STAFF)[0].includes("Vòng mông 7732?")); eq(s.toi(KHACH), [cau]); });
for (const cau of ["Dạ anh/chị báo lại giúp em mã hàng và lỗi gì ạ.", "Dạ màu này đang hết, anh/chị có muốn em nhờ nhân viên kiểm tra thêm không ạ?", "Dạ em chưa rõ, chị báo lại giúp em mã hàng ạ."])
  ca(`không hứa thì không tự báo: ${cau}`, async (s) => { s.ai = [noi(cau), noi(cau)]; await s.nhan("Quần bị lỗi"); eq(s.toi(STAFF), []); eq(s.toi(KHACH), [cau]); });
for (const aiGoi of [true, false]) ca(`không tới được nhân viên thì xin số, không hứa (AI gọi: ${aiGoi})`, async (s) => {
  s.guiLoi.add(STAFF); const hua = noi("Dạ em sẽ báo lại anh/chị sớm nhất có thể ạ."); s.ai = aiGoi ? [baoNv("x"), hua] : [hua, hua]; await s.nhan("Vòng mông 7732?");
  const [c, ...du] = s.toi(KHACH); eq(du, []); ok(c.includes("số điện thoại") && !c.includes("báo lại"));
});
ca("hàng lỗi: hỏi trước rồi mới báo nhân viên", async (s) => {
  s.ai = [noi("Dạ em xin lỗi anh/chị, mình cho em xin mã hàng và lỗi gì ạ?")]; await s.nhan("Quần bị lỗi"); eq(s.toi(STAFF), []);
  s.ai = [baoNv("7732 rách đường may"), noi("Dạ em đã báo nhân viên ạ.")]; await s.nhan("7732, rách đường may"); eq(s.toi(STAFF).length, 1); eq(s.toi(KHACH).length, 2);
});
ca("xin bớt lần đầu thì chưa báo nhân viên, lần hai thì báo", async (s) => {
  s.ai = [baoNv("Khách mã 7732 xin mặc cả giá"), noi("Dạ mã 7732 giá 185.000đ ạ.")]; await s.nhan("7732 bớt cho chị đi"); eq(s.toi(STAFF), []); eq(s.toi(KHACH), ["Dạ mã 7732 giá 185.000đ ạ."]); ok(s.ketQua().loi.includes("lần đầu"));
  s.ai = [baoNv("Khách muốn bớt 20.000đ mã 7732"), noi("Dạ em đã báo nhân viên rồi ạ.")]; await s.nhan("Bớt 20 nghìn nhé"); eq(s.toi(STAFF).length, 1);
});
ca("xin bớt lần đầu mà AI vẫn đòi báo thì cho báo", async (s) => { const b = () => baoNv("Khách mặc cả"), d = noi("Dạ em đã báo nhân viên rồi ạ."); s.ai = [b(), d, b(), d]; await s.nhan("giảm giá cho chị"); eq(s.toi(STAFF).length, 1); eq(s.toi(KHACH), [d.content]); });
for (const [cau, ly] of [["7732 bị rách, giảm giá cho chị", "Hàng 7732 bị rách, khách muốn giảm giá"], ["bớt cho chị, không thì cho gặp nhân viên", "Khách muốn gặp nhân viên về giảm giá"], ["A01 vòng bụng bao nhiêu", "Khách hỏi vòng bụng A01"]])
  ca(`việc khác mặc cả thì báo ngay: ${cau}`, async (s) => { s.ai = [baoNv(ly), noi("Dạ em đã báo nhân viên rồi ạ.")]; await s.nhan(cau); eq(s.toi(STAFF).length, 1); });
const CO_BUNG = "Dạ size S cả vòng 62-64 cm. Vòng mông em chưa có thông tin ạ.";
ca("nói chưa có thông tin mà không báo thì code tự báo; không tới nhân viên thì xin số", async (s) => {
  s.ai = [noi(CO_BUNG), noi(CO_BUNG)]; await s.nhan("7732 S vòng bụng, vòng mông?"); eq(s.toi(KHACH), [CO_BUNG + L.HEN_BAO_LAI]); ok(s.toi(STAFF)[0].includes("7732 S vòng bụng, vòng mông?"));
  s.guiLoi.add(STAFF); await s.nhan("7732 S vòng mông?"); eq(s.toi(KHACH)[1], CO_BUNG + L.XIN_SDT_THEM);
});
const BAO_LOI = "Mã 7732 bị bung chỉ ở túi", HOI_LAI = "Dạ em xin lỗi ạ. Anh/chị tả chi tiết hơn giúp em nhé.";
ca("báo lỗi đủ mã trong nhóm mà AI chỉ hỏi lại thì nhắc báo", async (s) => { s.ai = [noi(HOI_LAI), baoNv("7732 bung chỉ ở túi"), noi("Dạ em xin lỗi, em đã báo nhân viên rồi ạ.")]; await s.nhan(tinNhom("@Bot kamy home \n" + BAO_LOI)); eq(s.toi(STAFF).length, 1); eq(s.toi("nhom1"), ["Dạ em xin lỗi, em đã báo nhân viên rồi ạ."]); });
ca("báo lỗi, nhắc rồi AI vẫn không báo thì code tự báo; không tới nhân viên thì xin số", async (s) => {
  s.ai = Array(4).fill(noi(HOI_LAI)); await s.nhan(BAO_LOI); ok(s.toi(STAFF)[0].includes(BAO_LOI)); eq(s.toi(KHACH), [HOI_LAI + L.DA_BAO_THEM]); s.guiLoi.add(STAFF); await s.nhan(BAO_LOI); eq(s.toi(KHACH)[1], L.TRA_LOI_XIN_SDT_LOI);
});
for (const cau of ["Hàng bị lỗi em ơi", "7732 có hay bị bung chỉ không?", "7732 giặt có phai màu ko"]) ca(`chưa rõ mã hoặc hỏi trước khi mua thì không tự báo lỗi: ${cau}`, async (s) => { s.ai = [noi("Dạ anh/chị cho em xin mã hàng ạ.")]; await s.nhan(cau); eq(s.toi(STAFF), []); eq(s.ai, []); });
ca("câu thiếu thông tin lên danh sách, trong nhóm bỏ tên khách và thẻ bot", async (s) => {
  s.ai = [baoNv("Khách hỏi ship Lào"), noi("Dạ em chưa có thông tin này, em sẽ báo lại ạ.")]; await s.nhan("Có ship sang Lào không?"); eq(s.cauHoi, [{ h: "Có ship sang Lào không?", ly: "Khách hỏi ship Lào" }]);
  s.ai = [noi("Dạ em chưa có thông tin này ạ.")]; await s.nhan(tinNhom("@Bot kamy home \n\nCó ship Lào không?")); eq(s.cauHoi[1], { h: "Có ship Lào không?", ly: "" });
});
for (const [cau, ly] of [["Bớt 20 nghìn nhé", "Khách mặc cả"], ["150 được không", "Khách mặc cả 150 nghìn"], ["Mã 7732 bị bung chỉ", "Hàng lỗi"], ["Cho chị gặp nhân viên", "Khách muốn gặp nhân viên"], ["Gọi chị 0912345678", "Khách để lại số"]])
  ca(`việc không phải câu hỏi thì không lên danh sách: ${cau}`, async (s) => { s.ai = [noi("Dạ giá 1đ ạ.")]; await s.nhan("bớt đi em"); s.ai = [baoNv(ly), noi("Dạ em đã báo nhân viên rồi ạ.")]; await s.nhan(cau); ok(s.toi(STAFF).length); eq(s.cauHoi, []); });
ca("ghi câu hỏi hỏng thì khách vẫn được trả lời trước đó", async (s) => { s.cauHoiHong = true; s.ai = [baoNv("Hỏi ship"), noi("Dạ em sẽ báo lại ạ.")]; await s.nhan("Có ship Lào không?"); eq(s.toi(KHACH), ["Dạ em sẽ báo lại ạ."]); eq(s.db.botchat[KHACH].cho, []); });
ca("khách để số: nhân viên nhận tin; cùng nhu cầu không báo lại, đổi món thì báo", async (s) => {
  for (const nc of ["Mua 2 cái 7732", "mua 2 cái  7732", "Mua 3 cái 7732"]) { s.ai = [luu(nc), noi("Dạ em đã lưu ạ.")]; await s.nhan("số chị 0912345678"); }
  eq(s.toi(STAFF).length, 2); ok(["Lan", "0912345678", "Mua 2 cái 7732", `/tl ${KHACH}`].every((x) => s.toi(STAFF)[0].includes(x))); eq(s.sdt().length, 1);
});
ca("AI quên lưu số thì code lưu và báo", async (s) => { s.ai = [noi("Dạ vâng ạ.")]; await s.nhan("Lấy 2 cái 7732, số chị 0912 345 678"); eq(s.sdt(), ["0912345678"]); eq(s.toi(STAFF).length, 1); ok(s.toi(STAFF)[0].includes("Lấy 2 cái 7732")); });
ca("báo số hỏng thì vẫn lưu và lần sau báo lại", async (s) => { s.guiLoi.add(STAFF); s.ai = [luu("Mua 7732"), noi("Dạ em đã lưu ạ.")]; await s.nhan("số chị 0912345678"); eq(s.sdt().length, 1); s.guiLoi.clear(); s.ai = [luu("Mua 7732"), noi("Dạ em đã lưu ạ.")]; await s.nhan("số chị 0912345678 nhé"); eq(s.toi(STAFF).length, 1); });

/* ---------- phần 2 ---------- */
const choToi = async (fn) => { for (let i = 0; i < 200; i++) { if (fn()) return; await new Promise((r) => setTimeout(r, 2)); } assert.fail("chờ quá lâu"); };
ca("tin trùng đến cùng lúc chỉ trả lời một lần", async (s) => { s.ai = [noi("Dạ")]; const t = tin("Alo"), kq = await Promise.all([s.bot.nhan(t), s.bot.nhan(t)]); await s.bot.xong(); eq(kq.sort(), [false, true]); eq(s.toi(KHACH), ["Dạ"]); });
ca("cùng chat thì lần lượt, khác chat không chờ nhau", async (s) => {
  let mo; const cua = new Promise((r) => { mo = r; }); s.treo = async (m) => { if (m.at(-1).content === "A1") await cua; }; s.ai = Array(3).fill(noi("Dạ"));
  await s.bot.nhan(tin("A1", { chat: "A" })); await s.bot.nhan(tin("A2", { chat: "A" })); await s.bot.nhan(tin("B1", { chat: "B" }));
  await choToi(() => s.toi("B").length); eq(s.toi("A"), []); eq(s.goiAi.map((x) => x.messages.at(-1).content), ["A1", "B1"]); mo(); await s.bot.xong(); eq(s.toi("A").length, 2);
  eq(s.goiAi[2].messages.slice(1).map((m) => m.content), ["A1", "Dạ", "A2"]);
});
ca("tối đa 4 chat cùng lúc", async (s) => { let mo; const cua = new Promise((r) => { mo = r; }); s.treo = () => cua; s.ai = Array(6).fill(noi("Dạ")); for (let i = 0; i < 6; i++) await s.bot.nhan(tin("x", { chat: "c" + i })); await choToi(() => s.goiAi.length === 4); await new Promise((r) => setTimeout(r, 20)); eq(s.goiAi.length, 4); mo(); await s.bot.xong(); eq(s.gui.length, 6); });
const cho = (o) => ({ botchat: { [KHACH]: { t: [], da: ["cu"], cho: [{ id: "cu", ten: "Chị Lan", n: "0302 dài bao nhiêu?", nhom: false, luc: Date.parse("2026-12-29T02:59:00Z"), bat: 0, ...o }], at: 1 } }, botkh: {}, botst: {} });
ca("tắt khi tin còn chờ: bật lại thì trả lời, Zalo gửi lại cũng không trả lời hai lần", async (s) => { s.ai = [noi("Dạ 1m2 ạ")]; await Promise.all([s.bot.chayTiep(), s.bot.nhan(tin("0302 dài bao nhiêu?", { id: "cu" }))]); await s.bot.xong(); eq(s.toi(KHACH), ["Dạ 1m2 ạ"]); eq(s.db.botchat[KHACH].cho, []); }, { db: cho({}) });
for (const [ten, o] of [["tắt giữa lúc đang trả lời", { bat: 5 }], ["tin chờ quá 10 phút", { luc: Date.parse("2026-12-29T02:49:00Z") }]]) ca(`${ten}: không trả lời, báo nhân viên`, async (s) => { await s.bot.chayTiep(); await s.bot.xong(); eq(s.toi(KHACH), []); eq(s.toi(STAFF).length, 1); ok(s.toi(STAFF)[0].includes("0302 dài bao nhiêu?")); eq(s.db.botchat[KHACH].cho, []); eq(s.goiAi, []); }, { db: cho(o) });
ca("tin vừa tới lúc đang khởi động thì không bị xử lý hai lần", async (s) => { s.ai = [noi("Dạ")]; await s.bot.nhan(tin("Alo")); await s.bot.chayTiep(); await s.bot.xong(); eq(s.toi(KHACH), ["Dạ"]); eq(s.toi(STAFF), []); });
ca("lúc đang trả lời, hàng chờ ghi là đã bắt đầu", async (s) => { let mo; const cua = new Promise((r) => { mo = r; }); s.treo = () => cua; s.ai = [noi("Dạ")]; await s.bot.nhan(tin("Alo")); await choToi(() => s.goiAi.length); ok(s.db.botchat[KHACH].cho[0].bat > 0); mo(); await s.bot.xong(); eq(s.db.botchat[KHACH].cho, []); });
ca("ghi database lỗi thì nhan() báo lỗi, không trả lời; Zalo gửi lại thì nhận", async (s) => { s.ghiHong = true; const t = tin("Alo"); await assert.rejects(s.bot.nhan(t)); await s.bot.xong(); eq(s.goiZalo, []); s.ghiHong = false; s.ai = [noi("Dạ")]; await s.nhan(t); eq(s.toi(KHACH), ["Dạ"]); });
ca("mã tin giữ 50, chat lạ hoặc sai khuôn thì bỏ", async (s) => {
  s.cf = cfApp({ on: false }); for (let i = 0; i < 60; i++) await s.nhan("x"); eq(s.db.botchat[KHACH].da.length, 50);
  for (const x of [null, {}, { message: {} }, { message: { message_id: "1" } }, tin("a", { chat: "../x" }), tin("a", { chat: "__proto__" }), tin("a", { kieu: "CHANNEL" }), { message: "x" }]) eq(await s.bot.nhan(x), false);
});
ca("một tin lỗi bất ngờ thì báo nhân viên, tin sau vẫn chạy", async (s) => { s.cf = null; await s.nhan("a"); eq(s.toi(STAFF).length, 1); s.cf = cfApp(); s.ai = [noi("Dạ")]; await s.nhan("b"); eq(s.toi(KHACH), ["Dạ"]); eq(s.db.botchat[KHACH].cho, []); });
ca("log không có token, nội dung chat, số điện thoại", async (s) => { s.mangHong = true; s.ai = [luu("mua quần", "0901234567"), noi("Dạ")]; await s.nhan("Chị bí mật, số 0901234567"); ok(s.log.length); const c = s.log.join("\n"); for (const k of [TOKEN, "bí mật", "0901234567", "mua quần"]) ok(!c.includes(k), k); });
ca("đếm tin trong ngày, sang ngày mới đếm lại, còn sau khi khởi động lại", async (s) => { s.cf = cfApp({ on: false }); await s.nhan("a", "b"); eq(dung({ db: s.db }).bot.trangThai().tin, 2); s.nay += 864e5; eq(s.bot.trangThai().tin, 0); await s.nhan("c"); eq(s.bot.trangThai().tin, 1); });
ca("dọn chat quá 30 ngày, giữ chat còn mới", async (s) => { s.cf = cfApp({ on: false }); await s.nhan("a"); s.nay += 20 * 864e5; await s.nhan(tin("b", { chat: "khach2" })); s.nay += 11 * 864e5; await s.bot.don(); eq(Object.keys(s.db.botchat), ["khach2"]); });
test("khóa webhook: 64 ký tự, đổi theo token, không lộ token", () => { const a = khoaWebhook(TOKEN); assert.match(a, /^[0-9a-f]{64}$/); assert.notEqual(a, khoaWebhook(TOKEN + "x")); });

test("câu còn chỗ trống [giá] thì tra lại, không gửi khách (gặp với AI thật 01/01/2027)", async () => {
  const s = dung(); s.ai = [noi("Dạ giá của mã 7732 là [giá] ạ."), tool("tra_hang", { ma: "7732" }), noi("Dạ mã 7732 giá 185.000đ ạ.")];
  await s.nhan("7732 bớt 20k được không?"); assert.deepEqual(s.toi(KHACH), ["Dạ mã 7732 giá 185.000đ ạ."]);
});
test("nhắc rồi vẫn còn chỗ trống thì dùng câu dự phòng", async () => {
  const s = dung(); s.ai = [noi("Giá là [giá] ạ"), noi("Giá là [giá bán] ạ")]; await s.nhan("giá?");
  assert.equal(s.toi(KHACH).length, 1); assert.ok(!s.toi(KHACH)[0].includes("["));
});
test("ngoặc vuông do shop tự ghi thì vẫn gửi", async () => {
  const s = dung(); s.cf = cfApp({ hoiDap: [{ h: "Có sale không?", d: "Dạ có chương trình [SALE Tết] ạ", on: true }] }); s.ai = [noi("Dạ có chương trình [SALE Tết] ạ")];
  await s.nhan("có sale không?"); assert.deepEqual(s.toi(KHACH), ["Dạ có chương trình [SALE Tết] ạ"]);
});

/* ---------- lỗi tìm ra khi soát nhánh, 01/01/2027 ---------- */
ca("tin bọc trong result cũng nhận; sai khuôn thì ghi log, không có nội dung", async (s) => {
  s.ai = [noi("Dạ")]; await s.nhan({ ok: true, result: tin("Alo") }); eq(s.toi(KHACH), ["Dạ"]); eq(s.log, []);
  eq(await s.bot.nhan({ la: "bí mật" }), false); eq(s.log.length, 1); ok(!s.log[0].includes("bí mật"));
});
ca("nhân viên trả lời lúc AI đang nghĩ thì bot không chen câu của nó vào", async (s) => {
  let mo; const cua = new Promise((r) => { mo = r; }); s.treo = () => cua; s.ai = [noi("Câu của bot")]; await s.bot.nhan(tin("Alo")); await choToi(() => s.goiAi.length);
  await s.bot.nhan(tin(`/tl ${KHACH} Chị đợi em nhé`, { chat: STAFF })); await choToi(() => s.toi(STAFF).length); mo(); await s.bot.xong(); eq(s.toi(KHACH), ["Chị đợi em nhé"]);
});
ca("khởi động lại mà chưa báo được nhân viên: nhắn khách xin số", async (s) => { s.guiLoi.add(STAFF); await s.bot.chayTiep(); eq(s.toi(KHACH), [L.TRA_LOI_KHI_LOI]); eq(s.db.botchat[KHACH].cho, []); }, { db: cho({ bat: 5 }) });
ca("chưa khai STAFF_CHAT_ID: khách vẫn nhận câu xin số", async (s) => { await s.bot.chayTiep(); eq(s.toi(KHACH), [L.TRA_LOI_KHI_LOI]); }, { db: cho({ bat: 5 }), staff: "" });
ca("Zalo hỏng hẳn lúc khởi động lại: giữ tin, lần sau báo; quá một ngày thì bỏ", async (s) => {
  s.mangHong = true; await s.bot.chayTiep(); eq(s.db.botchat[KHACH].cho.length, 1); s.mangHong = false; await s.bot.chayTiep(); eq(s.toi(STAFF).length, 1); eq(s.db.botchat[KHACH].cho, []); await s.bot.chayTiep(); eq(s.toi(STAFF).length, 1);
  const t = dung({ db: cho({ bat: 5 }) }); t.mangHong = true; t.nay += 25 * 3600e3; await t.bot.chayTiep(); eq(t.db.botchat[KHACH].cho, []);
}, { db: cho({ bat: 5 }) });
ca("khởi động lại: tin cũ trả lời trước tin vừa tới, không chờ báo nhân viên về chat khác", async (s) => {
  s.ai = [noi("một"), noi("hai")]; const p = s.bot.chayTiep(); await s.bot.nhan(tin("tin mới")); await p; await s.bot.xong(); eq(s.goiAi.map((x) => x.messages.at(-1).content), ["tin chờ", "tin mới"]); eq(s.toi(STAFF).length, 1);
}, { db: { botchat: { a: cho({ bat: 5 }).botchat[KHACH], [KHACH]: cho({ n: "tin chờ" }).botchat[KHACH] }, botkh: {}, botst: {} } });
ca("AI hỏng, không lưu cũng không báo được số: không nói là đã ghi", async (s) => { s.ai = [LOI]; s.guiLoi.add(STAFF); const g = s.db; await s.bot.nhan(tin("sđt 0912345678")); s.ghiHong = true; await s.bot.xong(); eq(s.toi(KHACH), [L.TRA_LOI_KHI_LOI]); eq(g.botkh, {}); });
ca("xóa khách: bỏ số khỏi lịch sử chat; khách để lại đúng số đó lần nữa thì nhân viên lại nhận tin", async (s) => {
  s.ai = [luu("mua quần"), noi("Dạ"), luu("mua quần"), noi("Dạ")]; await s.nhan("số em 0912 345 678 nhé, số kia 0987654321"); eq(s.toi(STAFF).length, 1); const [id] = Object.keys(s.db.botkh);
  eq(await s.bot.xoaKhach("la"), false); eq(await s.bot.xoaKhach(id), true); const d = JSON.stringify(s.db.botchat); ok(!/0912 345 678|0912345678/.test(d), d); ok(d.includes("0987654321")); ok(!s.db.botkh[id]);
  await s.nhan("gọi em 0912345678"); eq(s.toi(STAFF).length, 2);
});
ca("đã trả lời mà database lỗi lúc bỏ tin khỏi hàng chờ: lần quét sau không trả lời lại, không báo thừa", async (s) => {
  s.ai = [noi("Dạ")]; await s.bot.nhan(tin("Alo")); s.ghiHong = true; await s.bot.xong(); eq(s.toi(KHACH), ["Dạ"]); eq(s.db.botchat[KHACH].cho.length, 1);
  s.ghiHong = false; await s.bot.chayTiep(); await s.bot.xong(); eq(s.toi(KHACH), ["Dạ"]); eq(s.toi(STAFF), []); eq(s.db.botchat[KHACH].cho, []);
});
