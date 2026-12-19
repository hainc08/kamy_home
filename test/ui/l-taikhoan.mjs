// Tài khoản, giao việc, trang việc của người cắt và người giao (docs/spec/03 mục 3.8, docs/spec/06 mục 6.2)
import { tc, eq, has, yes, base, move, stock as st } from "./tc.mjs";
import { login, mkAcc } from "../helpers.mjs";
import { PW } from "./lib.mjs";
import { ON, SALES, atLogin, form, shop } from "./c-quyen.mjs";

const D = () => ({ ...base(), partners: { k1: { kind: "customer", name: "Chị Lan", phone: "0901 234 567", address: "12 Hàng Đào, Hà Nội", createdAt: 1 } },
  cutords: Object.fromEntries([["c1", 1], ["c2", 2], ["c3", 3]].map(([id, at]) => [id, { status: "open", at, note: id === "c1" ? "Cắt gấp trước thứ 6" : "", by: "x", byName: "Kho", lines: [{ code: "AO-01", color: "Đen", qty: 100 * at }, { code: "AO-01", color: "Trắng", qty: 50 }] }])),
  moves: { m1: move("out", [["Đen", "S", 2, 200000]], { partner: "k1", reason: "online", at: 1e12 }), m2: move("out", [["Đen", "M", 1, 200000]], { partner: "", at: 1e12 + 1 }) } });
async function team(s) {
  const { own } = await shop(s, null, D()), T = { own };
  for (const [k, role] of [["kho", "stock"], ["cat1", "cut"], ["cat2", "cut"], ["giao1", "ship"], ["giao2", "ship"]]) T[k] = await mkAcc(s.base, own, { user: k, name: "Bạn " + k, role });
  return T;
}
const give = (s, t, k, id, w) => s.post("/api/job/assign", { k, id, uid: t[w].uid }, t.own);
const O = { ...ON, raw: true };
const so = (p) => p.run(() => T.qa(".st b").map(T.n).map(Number));
const errs = (p) => p.run(() => T.qa(".e").map(T.n));
const rong = (p) => p.run(() => document.documentElement.scrollWidth - innerWidth);

tc("TK-01", "Đặt lại mật khẩu", "Cao", "Đặt lại mật khẩu nhân viên: máy đang mở bị đăng xuất, mật khẩu mới dùng được", { ...O, okErr: /401/, given: "Nhân viên đang mở app", steps: "Admin → Nhân viên → Đặt lại mật khẩu → nhập mật khẩu mới", expect: "Máy nhân viên về màn đăng nhập; mật khẩu cũ sai, mới đúng" }, async ({ s, page }) => {
  const { own, nv, uid, pw } = await shop(s, SALES), moi = PW + "x"; const q = await page({ cookie: nv }), p = await page({ cookie: own });
  await p.run(async (u, m) => { show("nhanvien"); await T.sel(`[data-acc="${u}"] [data-kpa="pw"]`); T.set(".kpbox [name=pw]", m); await T.sel(".kpbox .btn:not([type])"); await T.toast(/Đã đặt lại mật khẩu/); }, uid, moi);
  yes(await atLogin(q), "không về màn đăng nhập"); has(await form(q, "nv", pw), /không đúng/, "mật khẩu cũ"); eq(await form(q, "nv", moi), "", "mật khẩu mới"); await q.ready();
});
tc("TK-02", "Khóa tài khoản", "Cao", "Khóa rồi mở khóa tài khoản", { ...O, okErr: /401|403/, given: "Nhân viên cắt đang mở trang việc", steps: "Admin bấm Khóa; nhân viên đăng nhập lại; Admin bấm Mở khóa", expect: "Bị đẩy ra ngay, báo tài khoản đang bị khóa; mở khóa thì vào lại được" }, async ({ s, page }) => {
  const t = await team(s), q = await page({ raw: true, cookie: t.cat1.cookie }), p = await page({ cookie: t.own }); await q.goto(); await q.run(() => T.until(() => T.q(".st"), 5000));
  const bam = (re) => p.run(async (u, re) => { show("nhanvien"); await T.sel(`[data-acc="${u}"] [data-kpa="lock"]`); await T.asks(1, 1500); await T.toast(new RegExp(re)); await T.sl(300); }, t.cat1.uid, re);
  await bam("Đã khóa"); yes(await atLogin(q), "không về màn đăng nhập"); has(await form(q, "cat1", t.cat1.pw), /đang bị khóa/, "báo khóa"); await bam("Đã mở khóa"); eq((await login(s.base, "cat1", t.cat1.pw)).status, 200, "vào lại");
});
tc("TK-03", "Tạo tài khoản", "Vừa", "Form tạo tài khoản báo lỗi tại chỗ, không mất chữ đã gõ", { ...O, okErr: /400|409/, given: "Đã có tài khoản nv", steps: "Tạo nv (trùng); tên có dấu; Chủ shop thiếu email", expect: "Báo đúng lỗi trong hộp, hộp còn mở, chữ còn nguyên" }, async ({ s, page }) => {
  const { own } = await shop(s, SALES), p = await page({ cookie: own });
  const r = await p.run(async (pw) => { show("nhanvien"); await T.sel('[data-kpa="new"]'); const go = async (u) => { T.set(".kpbox [name=user]", u); await T.sel(".kpbox .btn:not([type])"); await T.sl(400); return T.text(".kpe"); }; T.set(".kpbox [name=nm]", "Tên gõ dở"); T.set(".kpbox [name=pw]", pw); const a = [await go("NV"), await go("chị hà")]; T.set(".kpbox [name=role]", "shop"); await T.sl(50); return [...a, document.querySelector(".kpbox [name=email]").required, document.querySelector(".kpbox [name=nm]").value]; }, PW);
  has(r[0], /đã có người dùng/, "trùng"); has(r[1], /chữ thường không dấu/, "có dấu"); eq(r.slice(2), [true, "Tên gõ dở"], "bắt buộc email, chữ đã gõ");
});
tc("TK-04", "Chủ shop: PIN, sao lưu", "Cao", "Chủ shop không đổi được mật mã, không thấy sao lưu", { ...O, given: "Tài khoản Chủ shop", steps: "Mở Nhân viên, Cài đặt; gọi thẳng API đặt mật mã, đọc sao lưu", expect: "Không có phần sao lưu; server từ chối" }, async ({ s, page }) => {
  const { nv } = await shop(s, { a_staff: true }), p = await page({ cookie: nv });
  eq(await p.run(async () => { show("nhanvien"); await T.sl(500); const a = T.vis(document.querySelector("#bkw")); __ev("openSettings()"); await T.sl(500); return [a, T.qa("#setbk button, #pinset, [data-pinset]").filter((b) => !b.closest(".lock")).length]; }), [false, 0], "sao lưu, nút mật mã"); eq((await s.post("/api/set", { c: "pin", id: "main", data: { hash: "x" } }, nv)).status, 403, "đặt mật mã"); eq((await s.post("/api/set", { c: "backups", id: "b", data: { x: 1 } }, nv)).status, 403, "sao lưu");
});
tc("CV-01", "Giao việc cắt", "Cao", "Thủ kho giao phiếu cắt, máy người cắt hiện ngay; đổi người thì chuyển máy", { ...O, given: "Phiếu #1 chờ cắt; cat1, cat2 đang mở trang việc", steps: "Thủ kho mở phiếu → chọn cat1; rồi đổi sang cat2", expect: "Phiếu hiện ở máy cat1, sau khi đổi thì mất ở cat1 và hiện ở cat2; danh sách phiếu cắt ghi tên người cắt" }, async ({ s, page }) => {
  const t = await team(s), a = await page({ raw: true, cookie: t.cat1.cookie }), b = await page({ raw: true, cookie: t.cat2.cookie }), p = await page({ cookie: t.kho.cookie }); await a.goto(); await b.goto(); await a.run(() => T.until(() => T.q(".st"), 5000)); eq(await so(a), [0, 0, 0], "lúc đầu");
  const chon = (u) => p.run(async (u) => { __ev("coView('c1')"); const s = await T.until(() => T.q("#sh [data-kpjob] select"), 5000, "khung giao việc"); T.set(s, u); await T.asks(1, 300); await T.toast(/Đã giao cho/); await T.sl(500); }, u);
  await chon(t.cat1.uid); await a.run(() => T.until(() => T.q('[data-card="c1"]'), 3000, "phiếu ở cat1")); eq(await so(a), [1, 0, 1], "cat1"); has(await a.run(() => T.text("main")), /Cắt gấp trước thứ 6/, "ghi chú");
  await chon(t.cat2.uid); await b.run(() => T.until(() => T.q('[data-card="c1"]'), 3000, "phiếu ở cat2")); await a.run(() => T.until(() => !T.q('[data-card="c1"]'), 3000, "cat1 mất phiếu")); eq([await so(a), await so(b)], [[0, 0, 0], [1, 0, 1]], "sau khi đổi");
  has(await p.run(async () => { __ev("close()"); __ev("coList()"); return T.until(() => document.querySelector("#ov [data-coid=c1] [data-kpt],[data-coid=c1] [data-kpt]")?.textContent, 4000, "tên người cắt ở danh sách"); }), /Bạn cat2/, "danh sách");
});
tc("CV-02", "Người cắt", "Cao", "Bắt đầu cắt, báo cắt xong theo màu, sửa lại; ba con số khớp danh sách trên cả hai máy", { ...O, okErr: /400/, given: "cat1 có 3 phiếu, mở ở hai máy", steps: "Máy 1 bắt đầu #1; báo xong Đen 98, Trắng 50; Sửa lại", expect: "Số: 3-0-3 → 3-1-2 → 2-0-2 → 3-1-2 ở cả hai máy; phiếu cắt và kho không đổi; Bàn giao có tin báo" }, async ({ s, page }) => {
  const t = await team(s); for (const c of ["c1", "c2", "c3"]) await give(s, t, "cut", c, "cat1"); const truoc = JSON.stringify([s.all("cutords"), s.all("products")]);
  const a = await page({ raw: true, cookie: t.cat1.cookie }), b = await page({ raw: true, cookie: t.cat1.cookie }); await a.goto(); await b.goto();
  const doi = async (x, what) => { for (const p of [a, b]) await p.run((x) => T.until(() => JSON.stringify(T.qa(".st b").map((e) => +T.n(e))) === x, 4000, "số " + x), JSON.stringify(x)).catch(async (e) => { throw new Error(what + ": " + e.message + " | " + (await so(p))); }); eq(await a.run(() => [T.qa(".tag.doing").length, T.qa(".tag.todo").length]), [x[1], x[2]], "thẻ: " + what); };
  await doi([3, 0, 3], "đầu"); await a.run(() => T.sel('[data-card="c1"] [data-a="start"]')); await doi([3, 1, 2], "bắt đầu"); yes((await rong(a)) <= 0, "trang bị tràn ngang");
  await a.run(async () => { await T.sel('[data-card="c1"] [data-a="open"]'); const i = T.qa('[data-card="c1"] input'); T.set(i[0], "9x"); await T.sel('[data-a="send"]'); }); has((await errs(a))[0] || "", /số nguyên/, "nhập sai");
  await a.run(async () => { const i = T.qa('[data-card="c1"] input'); T.set(i[0], "98"); await T.sel('[data-a="send"]'); }); await doi([2, 0, 2], "báo xong"); has(await a.run(() => T.text("main")), /Đã báo xong, chờ xác nhận \(1\).*98 \/ 100/, "mục chờ xác nhận");
  eq(s.all("cutjobs").c1.cut.map((l) => l.qty), [98, 50], "số lưu"); eq(JSON.stringify([s.all("cutords"), s.all("products")]), truoc, "phiếu, kho"); has(JSON.stringify(s.list("chat")), /báo cắt xong Phiếu cắt #1/, "tin Bàn giao");
  await b.run(() => T.sel('[data-card="c1"] [data-a="reopen"]')); await doi([3, 1, 2], "sửa lại");
});
tc("CV-03", "Người cắt", "Vừa", "Đang nhập số thì máy khác giao thêm việc, số đang gõ không mất", { ...O, given: "cat1 đang nhập số báo cắt", steps: "Admin giao thêm phiếu #2", expect: "Hiện phiếu #2, ô đang nhập giữ nguyên" }, async ({ s, page }) => {
  const t = await team(s); await give(s, t, "cut", "c1", "cat1"); const a = await page({ raw: true, cookie: t.cat1.cookie }); await a.goto(); await a.run(async () => { await T.sel('[data-card="c1"] [data-a="open"]'); T.set(T.q('[data-card="c1"] input'), "77"); }); await give(s, t, "cut", "c2", "cat1"); await a.run(() => T.until(() => T.q('[data-card="c2"]'), 4000, "phiếu mới")); eq(await a.run(() => T.q('[data-card="c1"] input').value), "77", "số đang gõ");
});
tc("CV-04", "Người giao", "Cao", "Người giao thấy khách, địa chỉ, hàng; bấm Đã giao, hoàn tác; không đụng kho và nợ", { ...O, given: "giao1 có đơn #1 (Chị Lan), #2 (khách lẻ)", steps: "Mở trang; bấm Đã giao đơn #1; Hoàn tác", expect: "2-2-0 → 2-1-1 → 2-2-0; không thấy tiền; tồn và công nợ không đổi" }, async ({ s, page }) => {
  const t = await team(s); await give(s, t, "ship", "m1", "giao1"); await give(s, t, "ship", "m2", "giao1"); const a = await page({ raw: true, cookie: t.giao1.cookie }); await a.goto(); const cho = (x) => a.run((x) => T.until(() => JSON.stringify(T.qa(".st b").map((e) => +T.n(e))) === x, 4000, "số " + x), JSON.stringify(x));
  await cho([2, 2, 0]); const tx = await a.run(() => T.text("main")); for (const re of [/Chị Lan/, /0901 234 567/, /12 Hàng Đào/, /Khách lẻ/, /×2/]) has(tx, re, "thông tin đơn"); yes(!/200\.000|100\.000|400\.000/.test(tx), "lộ tiền"); eq(await a.run(() => T.q("a.tel").getAttribute("href")), "tel:0901234567", "gọi điện"); yes((await rong(a)) <= 0, "tràn ngang");
  await a.run(() => T.sel('[data-card="m1"] [data-a="done"]')); await cho([2, 1, 1]); await a.run(() => T.sel('[data-card="m1"] [data-a="undo"]')); await cho([2, 2, 0]); eq([st(s)["Đen__S"], s.list("payments").length], [10, 0], "tồn, thu chi");
});
tc("CV-05", "Giao đơn", "Cao", "Giao đơn bán cho người giao ngay trong đơn; đơn đã giao thì khóa chọn", { ...O, given: "Thủ kho mở đơn #1", steps: "Chọn giao1; giao1 bấm Đã giao; mở lại đơn", expect: "Đơn ghi đã giao và giờ giao, không còn ô đổi người" }, async ({ s, page }) => {
  const t = await team(s), p = await page({ cookie: t.kho.cookie }); await p.run(async (u) => { __ev("viewOrder('m1')"); T.set(await T.until(() => T.q("#sh [data-kpjob] select"), 5000, "khung giao đơn"), u); await T.toast(/Đã giao cho/); }, t.giao1.uid);
  eq((await s.post("/api/viec/act", { id: "m1", a: "done" }, t.giao1.cookie)).status, 200, "Đã giao"); await p.run(() => T.until(() => /đã giao/.test(T.text("#sh [data-kpjob]")) && !T.q("#sh [data-kpjob] select"), 4000, "trạng thái trong đơn"));
});
tc("CV-06", "Bán hàng không giao việc", "Vừa", "Nhân viên Bán hàng không chọn được người giao nhưng xem được ai giao", { ...O, given: "Đơn #1 đã giao cho giao1", steps: "Bán hàng mở đơn #1 và #2", expect: "#1 ghi tên người giao, không có ô chọn; #2 không có khung" }, async ({ s, page }) => {
  const t = await team(s); await give(s, t, "ship", "m1", "giao1"); const n = await mkAcc(s.base, t.own, { user: "ban", role: "sales" }), p = await page({ cookie: n.cookie }); const r = await p.run(async () => { const o = []; for (const i of ["m1", "m2"]) { __ev(`viewOrder('${i}')`); await T.sl(700); o.push([T.q("#sh [data-kpjob]") ? T.text("#sh [data-kpjob]") : "", !!T.q("#sh [data-kpjob] select")]); } return o; }); has(r[0][0], /Bạn giao1 · chưa giao/, "#1"); eq([r[0][1], r[1]], [false, ["", false]], "ô chọn, #2");
});
tc("CV-07", "Lịch sử", "Vừa", "Lịch sử thay đổi ghi giao việc, tiến độ, tài khoản bằng tiếng Việt", { ...O, given: "Đã tạo tài khoản, giao phiếu, người cắt bắt đầu, đặt lại mật khẩu", steps: "Admin mở Lịch sử thay đổi", expect: "Có tên phiếu, người làm, “đang cắt”, “Đặt lại mật khẩu”; không có mật khẩu" }, async ({ s, page }) => {
  const t = await team(s); await give(s, t, "cut", "c1", "cat1"); await s.post("/api/viec/act", { id: "c1", a: "start" }, t.cat1.cookie); await s.post("/api/accounts/password", { uid: t.cat2.uid, password: PW + "z" }, t.own); const p = await page({ cookie: t.own }); const x = await p.run(async () => { window.kpOpenHistory(); await T.until(() => T.q("#kph .kpg"), 5000); await T.sl(200); return T.text("#kph .kplist"); }); for (const re of [/Giao việc: Phiếu cắt #1/, /Người làm: Bạn cat1/, /đang cắt/, /Đặt lại mật khẩu/, /Vai trò: Nhân viên cắt/]) has(x, re, "lịch sử"); yes(!x.includes(PW), "lộ mật khẩu");
});
