// Đăng nhập, nhân viên, phân quyền (docs/spec/00 mục 3, docs/spec/06)
import { tc, eq, has, yes, stock as st, base, move } from "./tc.mjs";
import { login, mkAcc, setPin } from "../helpers.mjs";
import { PW, PIN } from "./lib.mjs";

const OWNER = "chu@shop.vn"; // đăng nhập bằng tài khoản "chu"
export const ON = { auth: "password", env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: OWNER } };
const K_ALL = ["p_view", "p_add", "p_edit", "p_del", "p_cost", "s_in", "s_ret", "s_out", "s_rets", "s_pick", "m_view", "m_edit", "m_done", "m_pay", "i_view", "i_edit", "k_view", "k_edit", "k_del", "k_pay", "o_view", "o_edit", "o_cancel", "y_del", "r_view", "r_profit", "c_view", "c_send", "x_pdf", "x_tem", "x_ai", "a_staff"];
export const only = (...k) => Object.fromEntries(K_ALL.map((x) => [x, x === "p_view" || k.includes(x)]));
export const SALES = only("s_out", "s_rets", "s_pick", "k_view", "o_view", "o_edit", "c_view", "c_send", "x_pdf", "x_tem", "x_ai");
const post = (s, p, b, c) => s.post(p, b, c);
// Cửa hàng có Admin và một nhân viên (tài khoản nv) với bộ quyền cho trước; a_staff nghĩa là Chủ shop.
export async function shop(s, rights, data = base()) {
  const o = await login(s.base, "chu", PW); if (o.status !== 200) throw new Error("chủ không đăng nhập được: " + o.status);
  await setPin(s.base, o.cookie, PIN);
  for (const [c, m] of Object.entries(data)) for (const [id, d] of Object.entries(m)) { const r = await post(s, "/api/set", { c, id, data: d, bulk: true }, o.cookie); if (r.status !== 200) throw new Error(`nạp ${c}/${id}: ${r.status}`); }
  if (!rights) return { own: o.cookie };
  const n = await mkAcc(s.base, o.cookie, rights.a_staff ? { user: "nv", name: "Nhân viên", role: "shop", email: "nv@shop.vn" } : { user: "nv", name: "Nhân viên", role: "sales", rights });
  return { own: o.cookie, nv: n.cookie, uid: n.uid, pw: n.pw };
}
// Gõ vào màn đăng nhập; trả câu báo lỗi ("" nếu vào được)
export const form = async (p, user, pw) => {
  await p.run(async (user, pw) => { await T.until(() => document.querySelector("input[name=user]"), 8000, "màn đăng nhập"); T.set("input[name=user]", user); T.set("input[name=password]", pw); document.querySelector("form button").click(); }, user, pw);
  await new Promise((r) => setTimeout(r, 900));
  return p.run(() => document.querySelector("form .e")?.textContent || "").catch(() => "");
};
// Đợi về màn đăng nhập; trang đang chuyển giữa chừng thì thử lại.
export const atLogin = async (p) => {
  for (const t = Date.now(); Date.now() - t < 10000; await new Promise((r) => setTimeout(r, 150))) if (await p.run(() => !!document.querySelector("input[name=user]")).catch(() => false)) return true;
  return false;
};

tc("DN-01", "BR-AU-01…04", "Cao", "Màn đăng nhập chỉ có tài khoản và mật khẩu, báo lỗi không lộ tên nào có thật", { ...ON, raw: true, okErr: /401/, given: "Tài khoản chu có thật", steps: "Nhập chu sai mật khẩu; tài khoản không có; nhập email thay tài khoản", expect: "Hai ô nhập, một nút; cả ba lần cùng một câu “Tài khoản hoặc mật khẩu không đúng”" }, async ({ page }) => {
  const p = await page({ raw: true }); await p.goto(); eq(await p.run(() => [T.qa("input").map((i) => i.name), T.qa("button").map(T.n), T.qa("a").length]), [["user", "password"], ["Đăng nhập"], 0], "ô nhập, nút, link");
  for (const u of ["chu", "khongco", OWNER]) eq(await form(p, u, u === OWNER ? PW : "saimatkhau"), "Tài khoản hoặc mật khẩu không đúng", u);
});
tc("DN-02", "BR-AU-05", "Cao", "Admin đăng nhập, tải lại trang vẫn còn đăng nhập", { ...ON, raw: true, given: "Tài khoản cũ tạo bằng email", steps: "Đăng nhập bằng phần trước @ → tải lại trang", expect: "Vào app với toàn quyền, có mục Nhân viên, không hỏi lại mật khẩu" }, async ({ page }) => {
  const p = await page({ raw: true }); await p.goto(); eq(await form(p, "chu", PW), "", "lỗi đăng nhập"); await p.ready(); await p.open(); eq(await p.ev("[isOwn,admin]"), [true, true], "quyền chủ"); yes(await p.run(() => T.vis(document.querySelector("#nav [data-v=nhanvien]"))), "không thấy mục Nhân viên");
});
tc("DN-03", "BR-AU-06", "Cao", "Có nút Đăng xuất trong Cài đặt", { ...ON, raw: true, okErr: /401/, given: "Đang đăng nhập", steps: "Cài đặt → Đăng xuất", expect: "Về màn đăng nhập, phiên cũ hết dùng" }, async ({ s, page }) => {
  const { own } = await shop(s); const p = await page({ cookie: own }); await p.run(async () => { __ev("openSettings()"); await T.sel("#setw [data-kpout]"); }).catch(() => {}); yes(await atLogin(p), "không về màn đăng nhập"); eq((await fetch(s.base + "/api/me", { headers: { Cookie: own } })).status, 401, "phiên cũ");
});
tc("DN-04", "BR-AU-06", "Cao", "Đăng xuất bằng /logout", { ...ON, raw: true, okErr: /401/, given: "Đang đăng nhập", steps: "Mở /logout", expect: "Về màn đăng nhập, phiên cũ hết dùng" }, async ({ s, page }) => {
  const { own } = await shop(s); const p = await page({ cookie: own }); await p.S("Page.navigate", { url: s.base + "/logout" }); await p.run("new Promise(r=>setTimeout(r,900))").catch(() => {}); await p.goto(); yes(await atLogin(p), "không hiện form"); eq((await fetch(s.base + "/api/me", { headers: { Cookie: own } })).status, 401, "phiên cũ");
});
tc("DN-05", "BR-AU-07", "Cao", "Nhân viên không tự đổi được mật khẩu, được chỉ cách liên hệ quản trị", { ...ON, raw: true, given: "Nhân viên Bán hàng đang đăng nhập", steps: "Mở Cài đặt; gọi thẳng API đặt lại mật khẩu", expect: "Không có ô đổi mật khẩu, có câu liên hệ quản trị; API trả 403" }, async ({ s, page }) => {
  const { nv, uid } = await shop(s, SALES); const p = await page({ cookie: nv }); const t = await p.run(async () => { __ev("openSettings()"); await T.sl(500); return T.n(document.querySelector("#sh")); }); has(t, /liên hệ quản trị để được đặt lại/, "câu hướng dẫn"); eq((await post(s, "/api/accounts/password", { uid, password: "matkhaumoi" }, nv)).status, 403, "API");
});
tc("DN-06", "6.1", "Thấp", "Màn đăng nhập ghi cách xử lý khi quên mật khẩu", { ...ON, raw: true, given: "Chưa đăng nhập", steps: "Đọc chữ ở màn đăng nhập", expect: "“Quên mật khẩu? Liên hệ quản trị để được đặt lại.”" }, async ({ page }) => {
  const p = await page({ raw: true }); await p.goto(); has(await p.run(() => document.body.innerText), "Quên mật khẩu? Liên hệ quản trị để được đặt lại.", "chữ");
});
tc("NV-01", "US-NV-01", "Cao", "Admin tạo tài khoản Thủ kho, nhân viên vào thẳng app đúng quyền", { ...ON, raw: true, given: "Admin mở màn Nhân viên", steps: "Tạo tài khoản → kho_1, vai trò Thủ kho, mật khẩu ban đầu; người đó đăng nhập", expect: "Vào app ngay, không hỏi tên, có quyền Thủ kho" }, async ({ s, page }) => {
  const { own } = await shop(s); const p = await page({ cookie: own }); await p.run(async (pw) => { show("nhanvien"); await T.sel('[data-kpa="new"]'); T.set(".kpbox [name=user]", "kho_1"); T.set(".kpbox [name=nm]", "Chị Kho"); T.set(".kpbox [name=role]", "stock"); T.set(".kpbox [name=pw]", pw); await T.sel(".kpbox .btn:not([type])"); await T.toast(/Đã tạo kho_1/); await T.until(() => /Chị Kho/.test(T.text("#nv")), 4000, "thẻ tài khoản mới"); }, PW);
  const q = await page({ raw: true }); await q.goto(); eq(await form(q, "KHO_1", PW), "", "nhân viên đăng nhập"); await q.ready(); await q.run(() => T.sl(500)); eq(await q.run(() => [document.querySelector("#ov").classList.contains("on"), T.vis(document.querySelector('#v-kho [data-ht="in"]')), T.vis(document.querySelector("#nav [data-v=khach]"))]), [false, true, false], "hộp hỏi tên, Nhập hàng, Khách");
});
tc("NV-02", "Ma trận quyền: Bán hàng", "Cao", "Nhân viên Bán hàng chỉ thấy phần của mình", { ...ON, raw: true, given: "Nhân viên quyền Bán hàng", steps: "Mở app, xem trang chủ, menu, chi tiết mã hàng", expect: "Có Bán / Xuất; không có Nhập hàng, Báo cáo, Nhân viên; không thấy giá vốn" }, async ({ s, page }) => {
  const { nv } = await shop(s, SALES); const p = await page({ cookie: nv }); const r = await p.run(async () => { const v = (x) => T.vis(document.querySelector(x)); const o = [v('#v-kho [data-ht="out"]'), v('#v-kho [data-ht="in"]'), v("#nav [data-v=baocao]"), v("#nav [data-v=nhanvien]")]; __ev("openProduct('AO-01')"); await T.sl(300); return { o, t: T.text("#sh") }; });
  eq(r.o, [true, false, false, false], "Bán, Nhập, Báo cáo, Nhân viên"); yes(!/100\.000/.test(r.t), "lộ giá vốn: " + r.t.slice(0, 300));
});
tc("NV-03", "Ma trận quyền: Thủ kho", "Cao", "Thủ kho không thấy khách và tiền", { ...ON, raw: true, given: "Quyền: sửa mã, nhập, xuất, sản xuất, xem đơn", steps: "Mở app, xem menu, trang chủ", expect: "Có Nhập hàng; không có Khách, Thu chi, Báo cáo, Nhân viên" }, async ({ s, page }) => {
  const { nv } = await shop(s, only("p_add", "p_edit", "p_del", "s_in", "s_ret", "s_out", "s_rets", "s_pick", "m_view", "m_edit", "m_done", "o_view", "o_edit", "c_view", "c_send")); const p = await page({ cookie: nv });
  eq(await p.run(() => { const v = (x) => T.vis(document.querySelector(x)); return [v('#v-kho [data-ht="in"]'), v("#nav [data-v=khach]"), v("#nav [data-v=tien]"), v("#nav [data-v=baocao]"), v("#nav [data-v=nhanvien]")]; }), [true, false, false, false, false], "Nhập, Khách, Thu chi, Báo cáo, Nhân viên");
});
tc("NV-04", "Ma trận quyền: Chỉ xem", "Cao", "Người chỉ xem kho không có nút ghi nào", { ...ON, raw: true, given: "Chỉ có quyền Xem kho", steps: "Mở trang chủ và chi tiết mã", expect: "Không có Tạo mã, Nhập, Bán, Khách trả, Sửa số tồn, Xóa mã" }, async ({ s, page }) => {
  const { nv } = await shop(s, only()); const p = await page({ cookie: nv }); eq(await p.run(async () => { const v = (x) => T.vis(document.querySelector(x)); const o = ["#knew", '#v-kho [data-ht="in"]', '#v-kho [data-ht="out"]', '#v-kho [data-ht="ret"]'].filter(v); __ev("openProduct('AO-01')"); await T.sl(300); return o.concat(["[data-edit]", "[data-adj]", "[data-delp]"].filter((x) => T.q("#sh " + x))); }), [], "nút ghi còn hiện");
});
tc("NV-05", "NFR-02, G-07", "Cao", "Server chặn nhân viên ghi dữ liệu ngoài quyền", { ...ON, raw: true, given: "Nhân viên Bán hàng, gọi thẳng vào server (không qua giao diện)", steps: "Đổi giá vốn mã; thêm khoản vốn; xóa nhật ký; tự xóa khoản thu", expect: "Server từ chối cả bốn" }, async ({ s }) => {
  const { nv, own } = await shop(s, SALES, { ...base(), logs: { l1: { kind: "move", title: "x", at: 1 } }, payments: { p1: { partner: "k1", amount: 1000, dir: "in", method: "cash", at: 1 } } }); const r = [];
  for (const [n, p, b] of [["đổi giá vốn", "/api/update", { c: "products", id: "AO-01", data: { cost: 1 } }], ["thêm khoản vốn", "/api/set", { c: "capital", id: "z", data: { kind: "cap", amount: 9 } }], ["xóa nhật ký", "/api/delete", { c: "logs", id: "l1" }], ["xóa khoản thu", "/api/delete", { c: "payments", id: "p1" }]]) if ((await post(s, p, b, nv)).status === 200) r.push(n);
  yes(own && !r.length, "nhân viên Bán hàng vẫn làm được: " + r.join(", "));
});
tc("NV-06", "NFR-02, R1", "Cao", "Server không gửi dữ liệu ngoài quyền xuống máy nhân viên", { ...ON, raw: true, given: "Nhân viên chỉ xem kho; shop có lương, giá vốn, công nợ", steps: "Xem dữ liệu server gửi về máy nhân viên", expect: "Không có khoản lương, giá vốn, khoản thu chi", okErr: /./ }, async ({ s, page }) => {
  const { nv } = await shop(s, only(), { ...base(), capital: { c1: { kind: "exp", cat: "Lương nhân viên", emp: "Lan", amount: 7800000, at: 1 } }, payments: { p1: { partner: "k1", amount: 123456, dir: "in", method: "cash", at: 1 } } });
  const p = await page({ cookie: nv }); const t = await p.run(() => new Promise((r) => { const e = new EventSource("/api/events"); e.addEventListener("snapshot", (x) => { e.close(); r(x.data); }); })); const D = JSON.parse(t), L = []; if (D.capital?.c1) L.push("lương"); if (D.payments?.p1) L.push("thu chi"); if (D.products?.["AO-01"]?.cost) L.push("giá vốn"); yes(!L.length, "máy nhân viên nhận được: " + L.join(", ") + " (giao diện ẩn, nhưng xem được bằng công cụ trình duyệt)");
});
tc("NV-07", "G-13, 6.2", "Cao", "Xóa tài khoản qua giao diện: bị đẩy ra ngay và không vào lại được", { ...ON, raw: true, okErr: /401/, given: "Nhân viên đang mở app", steps: "Admin mở Nhân viên → bấm vào người đó → Xóa tài khoản → đồng ý", expect: "Máy nhân viên về màn đăng nhập; đăng nhập lại bị từ chối" }, async ({ s, page }) => {
  const { own, nv, uid, pw } = await shop(s, SALES); const q = await page({ cookie: nv }); const p = await page({ cookie: own }); await p.run(async (u) => { await T.acc(u); await T.sel('[data-kpa="del"]'); await T.asks(1, 1500); await T.toast(/Đã xóa tài khoản/); await T.until(() => T.q("[data-kpu]") && !T.q(`[data-kpu="${u}"]`), 4000, "về danh sách, không còn người đó"); }, uid);
  yes(await atLogin(q), "máy nhân viên không về màn đăng nhập"); eq((await fetch(s.base + "/api/me", { headers: { Cookie: nv } })).status, 401, "phiên cũ"); eq((await login(s.base, "nv", pw)).status, 401, "đăng nhập lại");
});
tc("NV-08", "Cập nhật quyền tức thì", "Cao", "Đổi quyền thì máy nhân viên đổi ngay, không cần tải lại", { ...ON, raw: true, given: "Nhân viên Bán hàng đang mở app", steps: "Admin bấm vào người đó → tích Nhập hàng → Lưu quyền", expect: "Trong 3 giây máy nhân viên hiện nút Nhập hàng" }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, SALES); const q = await page({ cookie: nv }); const p = await page({ cookie: own }); yes(await q.run(() => !T.vis(document.querySelector('#v-kho [data-ht="in"]'))), "chưa cấp đã thấy"); await p.run(async (u) => { await T.acc(u); T.set('[data-rt="s_in"]', true); await T.blk("quyen"); await T.toast(/Đã lưu quyền/); }, uid); await q.run(() => T.until(() => T.vis(document.querySelector('#v-kho [data-ht="in"]')), 3000, "nút Nhập hàng"));
});
tc("NV-09", "CR-001, G-01", "Cao", "Nhân viên không có quyền thì không nhập được tồn đầu kỳ", { ...ON, raw: true, given: "Thủ kho không có quyền Ghi vốn", steps: "Tìm nút Nhập tồn đầu kỳ; gọi thẳng server", expect: "Không có nút, server từ chối; tồn không đổi" }, async ({ s, page }) => {
  const { nv } = await shop(s, only("s_in", "s_out", "p_edit", "m_view", "m_edit")); const p = await page({ cookie: nv }); yes(await p.run(() => !T.vis(document.querySelector("#gopen"))), "vẫn thấy nút Nhập tồn đầu kỳ"); eq((await post(s, "/api/set", { c: "settings", id: "openstock", data: { rows: [] } }, nv)).status, 403, "server"); eq(st(s)["Đen__S"], 10, "tồn");
});
tc("NV-10", "G-05", "Cao", "Chủ shop tạo được nhân viên, không tạo được Chủ shop, không sửa được Admin", { ...ON, raw: true, given: "Tài khoản vai trò Chủ shop", steps: "Mở Nhân viên → tạo tài khoản; mở chi tiết Admin và chính mình", expect: "Tạo được; danh sách vai trò không có Chủ shop; chi tiết Admin và của chính mình chỉ xem, ô quyền bị khóa, không có nút lưu" }, async ({ s, page }) => {
  const { nv, uid } = await shop(s, { ...SALES, a_staff: true }); const p = await page({ cookie: nv }); yes(await p.run(() => T.vis(document.querySelector("#nav [data-v=nhanvien]"))), "không thấy mục Nhân viên"); eq(await p.ev("[isOwn,full,admin]"), [false, false, true], "isOwn, full, admin");
  const r = await p.run(async (pw, me) => { show("nhanvien"); await T.sel('[data-kpa="new"]'); const roles = [...document.querySelectorAll(".kpbox [name=role] option")].map((o) => o.value); T.set(".kpbox [name=user]", "cat_1"); T.set(".kpbox [name=role]", "cut"); T.set(".kpbox [name=pw]", pw); await T.sel(".kpbox .btn:not([type])"); await T.toast(/Đã tạo cat_1/); await T.until(() => /cat_1/.test(T.text("#nv")), 4000, "thẻ mới"); const dem = async (u) => { await T.acc(u); const n = [T.qa("[data-kpd] input,[data-kpd] select").filter((i) => !i.disabled).length, T.qa("[data-kpd] button").map(T.n)]; await T.sel('[data-kpa="list"]'); await T.until(() => T.q("[data-kpu]")); return n; }; const adm = T.q('[data-kpg="admin"] [data-kpu]').dataset.kpu; return { roles, adm: await dem(adm), me: await dem(me) }; }, PW, uid); eq(r, { roles: ["sales", "stock", "prod", "acct", "branch", "cut", "ship"], adm: [0, ["‹ Danh sách"]], me: [0, ["‹ Danh sách"]] }, "vai trò chọn được; ô bấm được, nút ở chi tiết Admin và chính mình");
});
tc("NV-11", "6.2", "Vừa", "Màn Nhân viên không còn hướng dẫn mời qua Gmail, claude.ai", { ...ON, raw: true, given: "Admin", steps: "Mở Nhân viên", expect: "Không nhắc Gmail, claude.ai, Share" }, async ({ s, page }) => {
  const { own } = await shop(s, SALES); const p = await page({ cookie: own }); const t = await p.run(async () => { show("nhanvien"); await T.until(() => T.q('[data-kpa="new"]')); return T.text("#nv"); }); yes(!/claude\.ai|Gmail|Share/.test(t), t.slice(0, 300));
});
tc("NV-12", "G-16", "Vừa", "Nhân viên có quyền sản xuất thêm được công đoạn", { ...ON, raw: true, given: "Nhân viên có Xem và Ghi sản xuất", steps: "Lưu cài đặt công đoạn", expect: "Server cho lưu (đặc tả 03 mục 3.1: quyền m_edit + m_view)" }, async ({ s }) => { const { nv } = await shop(s, only("m_view", "m_edit")); eq((await post(s, "/api/set", { c: "settings", id: "stages", data: { list: [] } }, nv)).status, 200, "lưu công đoạn bị từ chối"); });
tc("NV-13", "Ma trận quyền: hủy phiếu", "Cao", "Không có quyền Hủy phiếu thì không thấy nút hủy", { ...ON, raw: true, given: "Nhân viên Bán hàng, có 1 phiếu bán", steps: "Mở đơn", expect: "Không có nút Hủy phiếu" }, async ({ s, page }) => {
  const { nv } = await shop(s, SALES, { ...base(), moves: { a: move("out", [["Đen", "S", 1, 200000]], { partner: "k1" }) } }); const p = await page({ cookie: nv }); const b = await p.run(async () => { __ev("viewOrder('a')"); await T.sl(300); return T.qa("#sh button").map(T.n); }); yes(b.length && !b.some((x) => /^Hủy (phiếu|đơn)/.test(x)), "nút: " + b);
});
tc("NV-14", "Bảo mật, mất quyền giữa chừng", "Cao", "Người chưa được mời không đọc được gì", { ...ON, raw: true, given: "Không đăng nhập", steps: "Gọi /api/me, /api/events, /api/audit, ảnh, lưu dữ liệu", expect: "Tất cả trả 401" }, async ({ s }) => {
  const g = (p) => fetch(s.base + p).then((r) => r.status); eq([await g("/api/me"), await g("/api/events"), await g("/api/audit"), await g("/_blob/local/x.png"), (await post(s, "/api/set", { c: "chat", id: "a", data: {} })).status], [401, 401, 401, 401, 401], "mã trả về");
});
