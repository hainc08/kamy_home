// Mật mã và lý do khi sửa, hủy, xóa; màn Lịch sử chỉnh sửa; xóa lịch sử (CR-005, CR-010)
import { tc, eq, has, yes, stock as st, base, units, move } from "./tc.mjs";
import { PIN } from "./lib.mjs";
import { shop, ON, SALES } from "./c-quyen.mjs";

const G = { env: { KAMY_GUARD: "on" }, init: "window.__pinTay=1" }; // ca tự điền hộp hỏi
const two = () => ({ ...base({ "Đen__S": 10 }), ...units, moves: { a: move("out", [["Đen", "S", 2, 200000]], { partner: "k1" }), b: move("out", [["Đen", "S", 3, 200000]], { partner: "k2", at: Date.now() - 50000 }) } });
const ready = (p) => p.run(() => T.until(() => __ev("MV.length>1&&!!P['AO-01']&&!!PA.k1")));
const why = async (s, ck) => (await (await fetch(s.base + "/api/audit", { headers: ck ? { Cookie: ck } : {} })).json()).items;
const box = (p) => p.run(() => T.until(() => T.q("#kppin"), 3000, "hộp mật mã").then((b) => ({ pin: !!T.q("#kppin [name=pin]"), txt: T.n(b) })));
const huy = (p, id) => p.run(async (id) => { __ev(`close();viewOrder('${id}')`); await T.sl(200); await T.click(/^Hủy đơn/); }, id);
const qua = (p, pin, why) => p.run(async (a, b) => { T.pin(a, b); await T.until(() => !T.q("#kppin"), 3000, "hộp đóng"); }, pin, why);

tc("LD-01", "CR-005", "Cao", "Hủy phiếu phải có mật mã và lý do trước khi có gì thay đổi", { ...G, given: "Đã đặt mật mã", steps: "Hủy đơn; xác nhận thiếu lý do; chọn Khác mà không gõ; sai mật mã; điền đủ", expect: "Thiếu thì báo trong hộp, phiếu còn nguyên; đủ thì hủy, lịch sử có lý do", seed: two() }, async ({ s, p }) => {
  await ready(p); await huy(p, "a"); yes((await box(p)).pin, "không có ô mật mã");
  const e = await p.run(async () => { const o = [], er = () => T.text("#kppin .kpe"), go = async () => { T.q("#kppin [data-ok]").click(); await T.sl(250); o.push(er()); }; T.set("#kppin [name=pin]", "2468"); await go(); [...document.querySelectorAll("#kppin [data-why]")].at(-1).click(); await go(); T.set("#kppin [name=why]", "Khách đổi mẫu <b>"); T.set("#kppin [name=pin]", "1111"); await go(); return o; });
  has(e[0], /Chưa ghi lý do/, "thiếu lý do"); has(e[1], /Chưa ghi lý do/, "Khác để trống"); has(e[2], /không đúng, còn 4 lần/, "sai mật mã"); eq(Object.keys(s.all("moves")).sort(), ["a", "b"], "phiếu còn"); eq(st(s)["Đen__S"], 10, "tồn");
  await p.run(async () => { T.set("#kppin [name=pin]", "2468"); T.q("#kppin [data-ok]").click(); await T.asks(3, 800); await T.toast(/Đã hủy|Đã xóa/); });
  eq([Object.keys(s.all("moves")), st(s)["Đen__S"]], [["b"], 12], "sau hủy"); const L = (await why(s)).filter((x) => x.op === "del"); eq([L[0].c, L[0].why], ["moves", "Khách đổi mẫu <b>"], "lịch sử");
});
tc("LD-02", "CR-005", "Cao", "Trong 5 phút không hỏi lại mật mã, vẫn hỏi lý do", { ...G, given: "Vừa hủy một phiếu", steps: "Hủy tiếp phiếu thứ hai", expect: "Hộp chỉ còn phần lý do; chưa chọn thì không qua; chọn rồi thì hủy", seed: two() }, async ({ s, p }) => {
  await ready(p); await huy(p, "a"); await box(p); await qua(p, PIN, "Sai giá"); await p.run(async () => { await T.asks(3, 800); await T.toast(/Đã hủy|Đã xóa/); await T.sl(300); });
  await huy(p, "b"); const b = await box(p); eq(b.pin, false, "còn ô mật mã"); eq(Object.keys(s.all("moves")), ["b"], "phiếu b còn"); await qua(p, "", "Khách đổi ý"); await p.run(() => T.asks(3, 800)); await p.run(() => T.until(() => __ev("!MV.length"), 4000, "hủy xong"));
  eq((await why(s)).filter((x) => x.op === "del" && x.c === "moves").map((x) => [x.id, x.why]), [["b", "Khách đổi ý"], ["a", "Sai giá"]], "lý do từng phiếu");
});
tc("LD-03", "CR-005", "Cao", "Bấm Hủy trong hộp thì không có gì thay đổi", { ...G, given: "Đã đặt mật mã", steps: "Hủy đơn → bấm Hủy trong hộp; thử lại bằng phím Esc", expect: "Phiếu, tồn, công nợ giữ nguyên, không có hộp nào khác", seed: two() }, async ({ s, p }) => {
  await ready(p); const t = JSON.stringify([s.all("moves"), s.all("products")]); await huy(p, "a"); await box(p); await p.run(async () => { T.q("#kppin [data-no]").click(); await T.sl(300); }); eq(await p.run(() => [!!T.q("#kppin"), T.ov2()]), [false, false], "còn hộp");
  await huy(p, "a"); await box(p); await p.run(async () => { T.q("#kppin").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await T.sl(300); }); eq(await p.run(() => [!!T.q("#kppin"), T.ov2()]), [false, false], "Esc"); eq(JSON.stringify([s.all("moves"), s.all("products")]), t, "dữ liệu");
});
const sua = (p) => p.run(async () => { __ev("close();viewOrder('a')"); await T.sl(200); await T.click(/^Sửa/); });
tc("LD-04", "CR-005", "Cao", "Server khởi động lại giữa lúc đang sửa phiếu: hỏi lại rồi lưu đủ; bấm Hủy thì không lưu nửa chừng", { ...G, lost: true, okErr: /428|ERR_|Failed|Chưa nhập mật mã/, given: "Đang mở form sửa phiếu bán 2 cái", steps: "Khởi động lại server; sửa thành 5; Lưu → Hủy hộp; Lưu → xác nhận", expect: "Lần đầu phiếu và tồn giữ nguyên; lần sau phiếu 5 cái, tồn giảm 3", seed: two() }, async ({ s, p }) => {
  await ready(p); await sua(p); await box(p); await qua(p, PIN, "Sai giá"); await p.run(() => T.until(() => document.querySelector('#ct-lines input[data-f="qty"]'), 4000, "form sửa")); await s.restart();
  const luu = async (f) => { await p.run(async () => { await T.until(async () => (await fetch("/api/pin").catch(() => null))?.ok, 8000, "server lên"); if (document.querySelector('#ct-lines input[data-f="qty"]')) { T.set(document.querySelector('#ct-lines input[data-f="qty"]'), 5); await T.sl(80); await T.sel("#sh [data-ok]"); } (await T.until(() => T.q("#sh [data-done]"), 4000, "biên lai")).click(); await T.until(() => T.q("#kppin") || T.ov2(), 4000, "hộp"); if (!T.q("#kppin")) { await T.asks(3, 500); await T.until(() => T.q("#kppin"), 4000, "hộp mật mã"); } }); await f(); };
  await luu(() => p.run(async () => { T.q("#kppin [data-no]").click(); await T.sl(600); })); eq([s.all("moves").a.lines[0].qty, st(s)["Đen__S"]], [2, 10], "sau khi bấm Hủy");
  await luu(() => qua(p, PIN, "Nhập sai số lượng")); await p.run(() => T.toast(/Đã sửa phiếu/)); await p.run(() => T.sl(300)); eq([s.all("moves").a.lines[0].qty, st(s)["Đen__S"]], [5, 7], "sau khi xác nhận"); eq((await why(s)).find((x) => x.c === "moves" && x.op === "edit").why, "Nhập sai số lượng", "lý do");
});
tc("LD-05", "CR-005", "Cao", "Mở sửa phiếu A rồi thoát, xóa phiếu B: hỏi lý do mới", { ...G, given: "Đã nhập lý do để sửa phiếu A", steps: "Thoát form, hủy phiếu B", expect: "Hộp hiện lại; lịch sử của B ghi lý do mới", seed: two() }, async ({ s, p }) => {
  await ready(p); await sua(p); await box(p); await qua(p, PIN, "Sai giá"); await p.run(async () => { await T.until(() => T.q("#plines input,#ct-lines input"), 4000, "form sửa"); __ev("sheetDirty=false;close()"); await T.sl(200); });
  await huy(p, "b"); await box(p); await qua(p, "", "Khách đổi ý"); await p.run(async () => { await T.asks(3, 800); await T.toast(/Đã hủy|Đã xóa/); await T.sl(200); }); eq((await why(s)).find((x) => x.op === "del").why, "Khách đổi ý", "lý do của B"); yes(!!s.all("moves").a, "A còn");
});
tc("LD-06", "CR-005", "Cao", "Chưa đặt mật mã: nhân viên thấy lời nhắc, Admin được mở hộp đặt", { ...ON, raw: true, init: "window.__pinTay=1", given: "Chưa đặt mật mã", steps: "Nhân viên, rồi Admin bấm Sửa khách", expect: "Nhân viên: nhờ Admin đặt; Admin: hộp đặt mật mã, đặt xong làm tiếp" }, async ({ s, page }) => {
  const { own, nv } = await shop(s, { ...SALES, k_edit: true }); await s.raw("/api/delete", { c: "pin", id: "main" }, own);
  const mo = (p) => p.run(async () => { await T.until(() => __ev("!!PA.k1")); __ev("openPartner('k1')"); await T.sl(200); await T.sel("#sh [data-ed]"); await T.sl(300); });
  const n = await page({ cookie: nv }); await mo(n); has(await n.run(() => T.text("#kppin")), /Nhờ Admin đặt mật mã trong Cài đặt/, "nhân viên"); eq(await n.run(() => !!T.q("#kppin [data-ok]")), false, "không có nút xác nhận");
  const p = await page({ cookie: own }); await mo(p); await p.run(async () => { T.set("#pin1", "97531"); T.set("#pin2", "97531"); await T.sel("#pinsv"); await T.until(() => T.q("#kppin [name=pin]"), 4000, "hỏi tiếp"); T.pin("97531"); await T.until(() => !T.q("#kppin") && T.qa("#sh input").some((x) => x.value === "Khách Một"), 4000, "form sửa khách"); });
});
tc("LD-07", "CR-005", "Cao", "Bán hàng, thu tiền, nhập hàng, báo cắt, giao may, về kho không hỏi mật mã", { ...G, ms: 90000, given: "Đã đặt mật mã", steps: "Làm lần lượt từng việc", expect: "Không hiện hộp nào, số liệu đúng", seed: two() }, async ({ s, p }) => {
  await ready(p); const r = await p.run(async () => { let n = 0; new MutationObserver(() => { if (document.querySelector("#kppin")) n++; }).observe(document.body, { childList: true });
    await T.slip({ type: "out", partner: "k1", cells: { "Đen|S": 1 }, unit: 200000, paid: 100000 }); await T.slip({ type: "in", partner: "n1", cells: { "Đen|S": 5 }, unit: 130000, paid: 0 });
    await T.prod({ tab: "may", dst: ["m1"], cells: { "Đen|m1": 10 }, rate: 15000 }); await T.prod({ tab: "may", op: "out", src: "m1", dst: ["g1"], cells: { "Đen|g1": 10 } }); await T.prod({ tab: "giat", op: "out", src: "g1", dst: ["h1"], cells: { "Đen|h1": 10 } }); await T.prod({ tab: "ht", op: "out", src: "h1", sizes: { "Đen|S": 10 } }); await T.sl(300); return { n, t: T.toasts.map((x) => x.s) }; });
  eq(r.n, 0, "số lần hiện hộp; " + r.t.join(" / ")); eq(st(s)["Đen__S"], 24, "tồn"); yes(s.list("mprod").length > 0, "chưa có phiếu sản xuất: " + r.t.join(" / "));
});
tc("LD-08", "CR-005", "Vừa", "Hộp mật mã vừa màn 360 px, nút đủ lớn", { ...G, given: "Điện thoại 360 px", steps: "Mở hộp", expect: "Không tràn ngang; nút và ô cao ít nhất 44 px", seed: two() }, async ({ p }) => {
  await p.vp({ width: 360, height: 640, deviceScaleFactor: 1, mobile: true }); await ready(p); await huy(p, "a"); await box(p);
  eq(await p.run(() => { const b = T.q("#kppin .kpbox").getBoundingClientRect(); return [b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight + 1, T.qa("#kppin button:not(.kplnk),#kppin input").filter((e) => e.getBoundingClientRect().height < 43.5).map(T.n)]; }), [true, []], "khung, nút thấp");
});
