// Tài khoản, giao việc, trang việc của người cắt và người giao (docs/spec/03 mục 3.8, docs/spec/06 mục 6.2)
import { tc, eq, has, yes, base, move, stock as st } from "./tc.mjs";
import { login, mkAcc } from "../helpers.mjs";
import { PW } from "./lib.mjs";
import { ON, SALES, atLogin, form, only, shop } from "./c-quyen.mjs";
import { RIGHT_KEYS } from "../../local/accounts.mjs";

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

tc("TK-01", "Đặt lại mật khẩu", "Cao", "Đặt lại mật khẩu nhân viên: máy đang mở bị đăng xuất, mật khẩu mới dùng được", { ...O, okErr: /401/, given: "Nhân viên đang mở app", steps: "Admin → Nhân viên → bấm vào người đó → nhập mật khẩu mới → Đặt lại mật khẩu", expect: "Máy nhân viên về màn đăng nhập; mật khẩu cũ sai, mới đúng" }, async ({ s, page }) => {
  const { own, nv, uid, pw } = await shop(s, SALES), moi = PW + "x"; const q = await page({ cookie: nv }), p = await page({ cookie: own });
  await p.run(async (u, m) => { await T.acc(u); T.set('[data-blk="mk"] [name=pw]', m); await T.blk("mk"); await T.toast(/Đã đặt lại mật khẩu/); await T.until(() => T.q('[data-blk="mk"] [name=pw]').value === "", 3000, "ô mật khẩu được xóa trắng"); }, uid, moi);
  yes(await atLogin(q), "không về màn đăng nhập"); has(await form(q, "nv", pw), /không đúng/, "mật khẩu cũ"); eq(await form(q, "nv", moi), "", "mật khẩu mới"); await q.ready();
});
tc("TK-02", "Khóa tài khoản", "Cao", "Khóa rồi mở khóa tài khoản", { ...O, okErr: /401|403/, given: "Nhân viên cắt đang mở trang việc", steps: "Admin bấm Khóa; nhân viên đăng nhập lại; Admin bấm Mở khóa", expect: "Bị đẩy ra ngay, báo tài khoản đang bị khóa; mở khóa thì vào lại được" }, async ({ s, page }) => {
  const t = await team(s), q = await page({ raw: true, cookie: t.cat1.cookie }), p = await page({ cookie: t.own }); await q.goto(); await q.run(() => T.until(() => T.q(".st"), 5000));
  const bam = (re) => p.run(async (u, re) => { if (!T.q("[data-kpd]")) await T.acc(u); await T.sel('[data-kpa="lock"]'); await T.asks(1, 1500); await T.toast(new RegExp(re)); await T.sl(300); }, t.cat1.uid, re);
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
tc("TK-05", "Danh sách tài khoản", "Cao", "Vào Nhân viên thấy danh sách gọn theo vai trò, chỉ Admin và Chủ shop thấy", { ...O, okErr: /403/, given: "Đủ các vai trò, một người bị khóa", steps: "Admin mở Nhân viên; Thủ kho tìm mục Nhân viên", expect: "Nhóm theo vai trò, mỗi dòng một người, không có nút sửa, khóa, xóa; người khóa có nhãn; Thủ kho không thấy mục và API trả 403" }, async ({ s, page }) => {
  const t = await team(s); await s.post("/api/accounts/update", { uid: t.cat2.uid, locked: true }, t.own); const p = await page({ cookie: t.own });
  const r = await p.run(async () => { show("nhanvien"); await T.until(() => T.q("[data-kpu]")); return { g: T.qa("[data-kpg]").map((x) => [x.dataset.kpg, x.querySelectorAll("[data-kpu]").length]), nut: T.qa("#nv button:not([data-kpu])").map(T.n), khoa: T.qa("[data-kpu]").filter((x) => /Đã khóa/.test(T.n(x))).map(T.n) }; });
  eq(r.g, [["admin", 1], ["stock", 1], ["cut", 2], ["ship", 2]], "nhóm"); eq(r.nut, ["+ Tạo tài khoản"], "nút ở danh sách"); eq(r.khoa.length, 1, "nhãn khóa"); has(r.khoa[0], /Bạn cat2.*cat2/, "dòng bị khóa");
  const k = await page({ cookie: t.kho.cookie }); eq(await k.run(async () => { const a = T.vis(document.querySelector("#nav [data-v=nhanvien]")); show("nhanvien"); await T.sl(300); return [a, !!T.q("[data-kpu]")]; }), [false, false], "Thủ kho"); eq((await fetch(s.base + "/api/accounts", { headers: { Cookie: t.kho.cookie } })).status, 403, "API");
});
tc("TK-06", "Chi tiết tài khoản", "Cao", "Bấm vào một người là thấy ngay quyền đang gán, đổi và lưu tại chỗ", { ...O, given: "Nhân viên Bán hàng", steps: "Bấm vào dòng; bỏ tích, tích thêm; Lưu quyền; tải lại màn", expect: "Ô tích đúng quyền đang có, số đếm từng nhóm đổi theo, lưu xong vẫn ở chi tiết" }, async ({ s, page }) => {
  const { own, uid } = await shop(s, SALES), p = await page({ cookie: own });
  const r = await p.run(async (u) => { await T.acc(u); const on = T.qa("[data-rt]").filter((i) => i.checked && !i.disabled).map((i) => i.dataset.rt).sort(), dem = () => T.n(T.q('[data-kpr] [data-rt="p_add"]').closest("[data-kpr]").querySelector("[data-rn]")); const a = dem(); T.set('[data-rt="p_add"]', true); const b = dem(); await T.blk("quyen"); await T.toast(/Đã lưu quyền/); await T.sl(400); return { on, a, b, con: !!T.q("[data-kpd]"), tich: T.q('[data-rt="p_add"]').checked, bep: innerHeight }; }, uid);
  eq(r.on, [...Object.keys(SALES).filter((k) => SALES[k] && k !== "p_view"), "b_price", "s_pickok", "s_price"].sort(), "quyền đang gán"); eq([r.a, r.b, r.con, r.tich], ["1/6", "2/6", true, true], "đếm trước, sau, còn ở chi tiết, còn tích"); eq(s.all("staff")[uid].rights.p_add, true, "lưu");
});
tc("TK-14", "CR-023", "Cao", "Admin tắt quyền của Chủ shop: máy đang mở mất ngay, tải lại vẫn mất, bật lại thì có", { ...O, given: "Chủ shop đang mở app", steps: "Admin bấm vào Chủ shop; bỏ tích Xem lợi nhuận, Xem lịch sử; Lưu quyền; Chủ shop tải lại trang; Admin tích lại", expect: "Danh sách quyền đủ và đang tích hết; máy Chủ shop mất quyền ngay, tải lại vẫn mất, bật lại thì có; vẫn vào được Nhân viên" }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, only("a_staff")); await s.post("/api/accounts/update", { uid, rights: Object.fromEntries(RIGHT_KEYS.map((k) => [k, true])) }, own);
  const q = await page({ cookie: nv }), p = await page({ cookie: own }), co = () => q.run(() => [__ev("R('r_profit')"), __ev("R('h_view')"), !!document.getElementById("gkph"), __ev("admin"), __ev("R('s_out')")]);
  const cho = (v) => q.run((v) => T.until(() => __ev("R('r_profit')") === v, 4000, "quyền đổi ngay"), v);
  await q.run(() => T.until(() => document.getElementById("gkph"), 4000, "nút Lịch sử")); eq(await co(), [true, true, true, true, true], "lúc đầu");
  eq(await p.run(async (u) => { await T.acc(u); const L = T.qa("[data-rt]"); return [L.length, L.filter((i) => i.checked && !i.disabled).length, !!T.q('[data-rt="a_staff"]')]; }, uid), [42, 42, false], "danh sách quyền");
  const luu = (v) => p.run(async (v) => { T.set('[data-rt="r_profit"]', v); T.set('[data-rt="h_view"]', v); await T.blk("quyen"); await T.toast(/Đã lưu quyền/); await T.sl(300); return [T.q('[data-rt="r_profit"]').checked, T.n(T.q('[data-rt="r_profit"]').closest("[data-kpr]").querySelector("[data-rn]"))]; }, v);
  eq(await luu(false), [false, "2/3"], "sau khi tắt"); await cho(false); await q.run(() => T.until(() => !document.getElementById("gkph"), 4000, "mất nút Lịch sử")); eq(await co(), [false, false, false, true, true], "mất ngay");
  await q.open(); await q.run(() => T.sl(600)); eq(await co(), [false, false, false, true, true], "tải lại vẫn mất");
  eq(await luu(true), [true, "3/3"], "bật lại"); await cho(true); eq((await co()).slice(0, 2), [true, true], "có lại");
});
tc("TK-15", "CR-023", "Cao", "Chủ shop xem quyền của mình và Chủ shop khác nhưng không sửa được; không cấp được quyền mình không có", { ...O, given: "Chủ shop bị tắt Xem lợi nhuận", steps: "Mở tài khoản của mình; mở nhân viên Bán hàng; mở Admin", expect: "Của mình: ô bị khóa, có dòng lý do, không có nút lưu; của nhân viên: sửa được, trừ ô Xem lợi nhuận" }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, only("a_staff")); await s.post("/api/accounts/update", { uid, rights: Object.fromEntries(RIGHT_KEYS.map((k) => [k, k !== "r_profit"])) }, own); const b = await mkAcc(s.base, own, { user: "ban", role: "sales" });
  const p = await page({ cookie: nv }), xem = () => p.run(() => { const L = T.qa("[data-rt]"); return [L.length, L.filter((i) => !i.disabled).length, !!T.q('[data-blk="quyen"] [data-ok]'), /Chỉ Admin/.test(T.text('[data-blk="quyen"]')), T.q('[data-rt="r_profit"]')?.checked]; });
  await p.run((u) => T.acc(u), uid); eq(await xem(), [42, 0, false, true, false], "của mình");
  await p.run(async (u) => { await T.sel('[data-kpa="list"]'); await T.sl(200); await T.acc(u); }, b.uid); eq(await xem(), [41, 40, true, false, false], "của nhân viên");
});
tc("TK-16", "CR-023", "Vừa", "Chi tiết Chủ shop ở 360 px không tràn ngang", { ...O, given: "Admin mở Chủ shop trên điện thoại", steps: "Đo bề ngang", expect: "Không tràn, ô bấm cao từ 44 px" }, async ({ s, page }) => {
  const { own, uid } = await shop(s, only("a_staff")), p = await page({ cookie: own }); eq(await p.run(async (u) => { await T.acc(u); return [document.documentElement.scrollWidth <= innerWidth, T.qa("[data-rt]").length === 42 && T.qa("[data-rt]").every((i) => i.closest("label").getBoundingClientRect().height >= 44)]; }, uid), [true, true], "bố cục");
});
tc("TK-07", "Chi tiết tài khoản", "Cao", "Đang sửa dở mà quay lại thì hỏi; nút Back của điện thoại về danh sách", { ...O, given: "Đang ở chi tiết một người", steps: "Sửa tên; bấm ‹ Danh sách → Hủy; bấm Back → đồng ý; mở lại, bấm Back khi chưa sửa; mở lại, sửa dở, bấm sang Kho", expect: "Hủy thì còn nguyên chữ; đồng ý thì về danh sách, vẫn ở màn Nhân viên; chưa sửa thì không hỏi" }, async ({ s, page }) => {
  const { own, uid } = await shop(s, SALES), p = await page({ cookie: own });
  const r = await p.run(async (u) => { const o = [], ten = '[data-blk="info"] [name=nm]', man = () => [!!T.q("[data-kpd]"), !!T.q("[data-kpu]"), __ev("cur()")]; const no = async () => { await T.until(() => T.ov2(), 2000, "hộp hỏi"); const t = T.n(document.querySelector("#sh2")); document.querySelector("#sh2 [data-n]").click(); await T.sl(200); return t; };
    await T.acc(u); T.set(ten, "Gõ dở"); T.q('[data-kpa="list"]').click(); o.push(await no(), T.q(ten).value); history.back(); await T.sl(200); o.push(await no(), T.q(ten).value); history.back(); await T.until(() => T.ov2(), 2000); await T.asks(1); await T.sl(300); o.push(man());
    await T.acc(u); o.push(T.q(ten).value); history.back(); await T.sl(400); o.push(T.ov2(), man());
    await T.acc(u); T.set(ten, "Gõ dở"); document.querySelector("#nav [data-v=kho]").click(); await T.until(() => T.ov2(), 2000); await T.asks(1); await T.sl(300); o.push(__ev("cur()")); show("nhanvien"); await T.sl(400); o.push(man()); return o; }, uid);
  has(r[0], /Bỏ thay đổi chưa lưu\?/, "câu hỏi"); eq(r.slice(1), ["Gõ dở", r[0], "Gõ dở", [false, true, "nhanvien"], "Nhân viên", false, [false, true, "nhanvien"], "kho", [false, true, "nhanvien"]], "các bước");
});
tc("TK-08", "Chi tiết tài khoản", "Cao", "Máy khác đổi dữ liệu: phần đang nhập dở giữ nguyên, phần khác cập nhật", { ...O, given: "Admin đang gõ tên ở chi tiết", steps: "Chủ shop đổi quyền của người đó ở máy khác; người đó bị xóa", expect: "Tên đang gõ còn nguyên, ô quyền đổi theo; bị xóa thì về danh sách và báo" }, async ({ s, page }) => {
  const { own, uid } = await shop(s, SALES), p = await page({ cookie: own }); await p.run(async (u) => { await T.acc(u); T.set('[data-blk="info"] [name=nm]', "Đang gõ"); }, uid);
  await s.post("/api/accounts/update", { uid, rights: { ...SALES, m_view: true } }, own); await p.run(() => T.until(() => T.q('[data-rt="m_view"]').checked, 4000, "ô quyền cập nhật")); eq(await p.run(() => T.q('[data-blk="info"] [name=nm]').value), "Đang gõ", "chữ đang gõ");
  await s.post("/api/accounts/delete", { uid }, own); await p.run(async () => { await T.until(() => T.q("[data-kpu]"), 5000, "về danh sách"); await T.toast(/không còn/); });
});
tc("TK-09", "Chi tiết tài khoản", "Cao", "Lưu thông tin, đổi vai trò, gán chi nhánh ngay trong chi tiết", { ...O, okErr: /400|409/, given: "Admin, có chi nhánh Q1", steps: "Đặt trùng tài khoản; sửa đúng và gán Q1; đổi vai trò sang Nhân viên cắt", expect: "Trùng thì báo tại khối, giữ chữ; lưu được; đổi vai trò thì quyền chi tiết thay bằng câu mô tả" }, async ({ s, page }) => {
  const { own, uid } = await shop(s, SALES, { ...base(), branches: { b1: { name: "Q1", status: "active", staff: [], emails: [], at: 1 } } }), p = await page({ cookie: own });
  const r = await p.run(async (u) => { await T.until(() => __ev("!!BRS.b1")); await T.acc(u); const o = [], q = (n) => T.q(`[data-blk="info"] [name=${n}]`); T.set(q("user"), "chu"); T.set(q("br"), "b1"); await T.blk("info"); await T.sl(400); o.push(T.text('[data-blk="info"] .kpe'), q("user").value); T.set(q("user"), "nv.moi"); T.set(q("nm"), "Tên mới"); await T.blk("info"); await T.toast(/Đã lưu thông tin/); await T.sl(500); o.push(q("br").value, T.text("[data-kpd] h2")); T.set('[data-blk="quyen"] [name=role]', "cut"); o.push(T.qa("[data-rt]").length); await T.blk("quyen"); await T.toast(/Đã đổi vai trò/); await T.sl(400); o.push(T.qa("[data-rt]").length, T.text('[data-blk="quyen"]')); return o; }, uid);
  has(r[0], /đã có người dùng/, "trùng"); eq(r.slice(1, 6), ["chu", "b1", "Tên mới", 0, 0], "chữ giữ lại, chi nhánh, tên, ô quyền"); has(r[6], /Chỉ thấy phiếu cắt được giao cho mình/, "mô tả"); eq(s.all("branches").b1.staff, [uid], "chi nhánh lưu"); const a = s.all("accounts")[uid]; eq([a.user, a.name, a.role], ["nv.moi", "Tên mới", "cut"], "tài khoản");
});
tc("TK-12", "Chi tiết tài khoản", "Vừa", "Rời màn giữa chừng không để lại mật khẩu đã gõ; tải lại trang rồi Back vẫn về danh sách", { ...O, given: "Đang gõ mật khẩu mới ở chi tiết", steps: "Sang Kho → Bỏ thay đổi; tải lại trang khi đang ở chi tiết, mở một người rồi bấm Back", expect: "Không còn ô mật khẩu trong trang; Back về danh sách ngay lần đầu" }, async ({ s, page }) => {
  const { own, uid } = await shop(s, SALES), p = await page({ cookie: own });
  eq(await p.run(async (u) => { await T.acc(u); T.set('[data-blk="mk"] [name=pw]', "xxxxxx"); document.querySelector("#nav [data-v=kho]").click(); await T.until(() => T.ov2(), 2000); await T.asks(1); await T.sl(300); return [__ev("cur()"), document.querySelectorAll("#nv [name=pw]").length, document.querySelector("#v-nhanvien").classList.contains("kpdetail")]; }, uid), ["kho", 0, false], "sau khi sang Kho");
  await p.run((u) => T.acc(u), uid); await p.open(); await p.run((u) => T.acc(u), uid);
  eq(await p.run(async () => { history.back(); await T.sl(500); return [!!T.q("[data-kpd]"), !!T.q("[data-kpu]")]; }), [false, true], "Back sau khi tải lại");
});
tc("TK-13", "Chi tiết tài khoản", "Vừa", "Vai trò vừa đổi ở máy khác thì không ghi đè bằng phần đang sửa dở", { ...O, given: "Admin đang tích quyền cho một Bán hàng", steps: "Máy khác đổi người đó thành Thủ kho; bấm Lưu quyền", expect: "Báo vai trò vừa đổi, vẫn là Thủ kho" }, async ({ s, page }) => {
  const { own, uid } = await shop(s, SALES), p = await page({ cookie: own }); await p.run(async (u) => { await T.acc(u); T.set('[data-rt="p_add"]', true); }, uid);
  await s.post("/api/accounts/update", { uid, role: "stock" }, own); await p.run(() => T.until(() => /Thủ kho/.test(T.text("[data-kph]")), 4000, "đầu màn đổi vai trò"));
  has(await p.run(async () => { await T.blk("quyen"); await T.sl(500); return T.text('[data-blk="quyen"] .kpe'); }), /vừa được đổi/, "báo"); eq(s.all("accounts")[uid].role, "stock", "vai trò");
});
for (const [id, vp, w] of [["TK-10", "phone", 360], ["TK-11", "pc", 1440]])
  tc(id, "Chi tiết tài khoản", "Vừa", `Bố cục danh sách và chi tiết ở ${w} px`, { ...O, given: "Nhân viên tên dài", steps: "Mở danh sách, chi tiết", expect: "Không tràn ngang; nút, ô tích cao ít nhất 44 px; " + (w > 900 ? "khối quyền và các khối khác nằm hai cột" : "một cột") }, async ({ s, page }) => {
    const { own, uid } = await shop(s, SALES); await s.post("/api/accounts/update", { uid, name: "Nguyễn Thị Phương Thảo Nguyên Bán Hàng Cửa Hàng Số Hai" }, own); const p = await page({ cookie: own }); await p.vp({ width: w, height: 800, deviceScaleFactor: 1, mobile: w < 900 });
    const r = await p.run(async (u) => { const tran = () => document.documentElement.scrollWidth - innerWidth, thap = (q) => T.qa(q).filter((e) => e.getBoundingClientRect().height < 43.5).map((e) => T.n(e) || e.name); show("nhanvien"); await T.until(() => T.q("[data-kpu]")); const a = [tran(), thap("#nv button")]; await T.acc(u); const x = (b) => Math.round(T.q(`[data-blk="${b}"]`).getBoundingClientRect().x); return [...a, tran(), thap("[data-kpd] button,[data-kpd] label:has(input[type=checkbox]),[data-kpd] .in"), x("quyen") === x("info")]; }, uid); yes(r[0] <= 0 && r[2] <= 0, "tràn ngang " + r); eq([r[1], r[3], r[4]], [[], [], w < 900], "nút thấp, một cột");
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
tc("CV-08", "Người cắt", "Cao", "Thủ kho sửa phiếu lúc người cắt đang nhập, số đã gõ vẫn đúng màu", { ...O, given: "cat1 nhập Đen 98, Trắng 47 cho phiếu #1", steps: "Admin thêm màu Đỏ lên đầu phiếu; cat1 gửi", expect: "Đen 98, Trắng 47 giữ đúng màu; Đỏ hiện sẵn số cần cắt" }, async ({ s, page }) => {
  const t = await team(s); await give(s, t, "cut", "c1", "cat1"); const p = await page({ raw: true, cookie: t.cat1.cookie }); await p.goto();
  await p.run(async () => { await T.until(() => T.q('[data-a="open"]'), 5000); T.q('[data-a="open"]').click(); await T.sl(50); const g = (c, v) => { const i = T.qa("[data-card] input").find((x) => x.getAttribute("aria-label").endsWith(c)); i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); }; g("Đen", "98"); g("Trắng", "47"); });
  const c = s.all("cutords").c1; await s.post("/api/update", { c: "cutords", id: "c1", data: { lines: [{ code: "AO-01", color: "Đỏ", qty: 30 }, ...c.lines] } }, t.own);
  eq(await p.run(async () => { await T.until(() => T.qa("[data-card] input").length === 3, 5000, "có màu mới"); const v = T.qa("[data-card] input").map((i) => i.value); T.q('[data-a="send"]').click(); await T.sl(600); return v; }), ["30", "98", "47"], "ô nhập");
  eq(Object.fromEntries(s.all("cutjobs").c1.cut.map((l) => [l.color, l.qty])), { "Đỏ": 30, "Đen": 98, "Trắng": 47 }, "số đã báo");
});
tc("CV-09", "Người cắt", "Vừa", "Thủ kho đổi số cần cắt, ô chưa gõ lấy số mới", { ...O, given: "cat1 đang mở ô nhập, chưa gõ", steps: "Admin đổi Đen từ 100 thành 80", expect: "Ô Đen hiện 80" }, async ({ s, page }) => {
  const t = await team(s); await give(s, t, "cut", "c1", "cat1"); const p = await page({ raw: true, cookie: t.cat1.cookie }); await p.goto(); await p.run(() => T.sel('[data-card="c1"] [data-a="open"]'));
  const L = s.all("cutords").c1.lines; await s.post("/api/update", { c: "cutords", id: "c1", data: { lines: L.map((l) => (l.color === "Đen" ? { ...l, qty: 80 } : l)) } }, t.own);
  await p.run(() => T.until(() => /cần 80/.test(T.text('[data-card="c1"]')), 5000, "số cần mới")); eq(await p.run(() => T.q('[data-card="c1"] input').value), "80", "ô Đen");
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
tc("CV-07", "Lịch sử", "Vừa", "Lịch sử chỉnh sửa ghi giao việc, tiến độ, tài khoản bằng tiếng Việt", { ...O, given: "Đã tạo tài khoản, giao phiếu, người cắt bắt đầu, đặt lại mật khẩu", steps: "Admin mở Lịch sử chỉnh sửa, bật Hiện cả tạo mới", expect: "Có tên phiếu, người làm, “đang cắt”, “Đặt lại mật khẩu”; không có mật khẩu" }, async ({ s, page }) => {
  const t = await team(s); await give(s, t, "cut", "c1", "cat1"); await s.post("/api/viec/act", { id: "c1", a: "start" }, t.cat1.cookie); await s.post("/api/accounts/password", { uid: t.cat2.uid, password: PW + "z" }, t.own); const p = await page({ cookie: t.own }); const x = await p.run(async () => { window.kpOpenHistory(); await T.until(() => T.q("#kph .kpg"), 5000); T.set("#kph [data-kpadd]", true); await T.until(() => /Người làm/.test(T.text("#kph .kplist")), 4000, "dòng giao việc"); return T.text("#kph .kplist"); }); for (const re of [/Giao việc: Phiếu cắt #1/, /Người làm: Bạn cat1/, /đang cắt/, /Đặt lại mật khẩu/, /Vai trò: Nhân viên cắt/]) has(x, re, "lịch sử"); yes(!x.includes(PW), "lộ mật khẩu");
});
