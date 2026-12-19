// Đăng nhập, nhân viên, phân quyền (docs/spec/00 mục 3, docs/spec/06)
import { tc, eq, has, yes, stock as st, base, move } from "./tc.mjs";
import { login } from "../helpers.mjs";

const OWNER = "chu@shop.vn", PW = "matkhau1";
export const ON = { auth: "password", env: { KAMY_SIGNUP: "invite", OWNER_EMAILS: OWNER } };
const K_ALL = ["p_view", "p_add", "p_edit", "p_del", "p_cost", "s_in", "s_ret", "s_out", "s_rets", "s_pick", "m_view", "m_edit", "m_done", "m_pay", "i_view", "i_edit", "k_view", "k_edit", "k_del", "k_pay", "o_view", "o_edit", "o_cancel", "y_del", "r_view", "r_profit", "c_view", "c_send", "x_pdf", "x_tem", "x_ai", "a_staff"];
const only = (...k) => Object.fromEntries(K_ALL.map((x) => [x, x === "p_view" || k.includes(x)]));
export const SALES = only("s_out", "s_rets", "s_pick", "k_view", "o_view", "o_edit", "c_view", "c_send", "x_pdf", "x_tem", "x_ai");
const post = (s, p, b, c) => s.post(p, b, c);
// Cửa hàng có chủ và một nhân viên với bộ quyền cho trước
export async function shop(s, rights, data = base()) {
  const o = await login(s.base, OWNER, PW); if (o.status !== 200) throw new Error("chủ không đăng nhập được: " + o.status);
  for (const [c, m] of Object.entries(data)) for (const [id, d] of Object.entries(m)) { const r = await post(s, "/api/set", { c, id, data: d }, o.cookie); if (r.status !== 200) throw new Error(`nạp ${c}/${id}: ${r.status}`); }
  if (!rights) return { own: o.cookie };
  await post(s, "/api/set", { c: "invites", id: "nv@shop.vn", data: { email: "nv@shop.vn", name: "Nhân viên", rights, at: 1 } }, o.cookie);
  const n = await login(s.base, "nv@shop.vn", PW); if (n.status !== 200) throw new Error("nhân viên không đăng nhập được");
  const me = await (await fetch(s.base + "/api/me", { headers: { Cookie: n.cookie } })).json();
  // như sau khi nhân viên đã vào app và được ghép: có members, staff, không còn lời mời
  for (const [c, id, d] of [["members", me.uid, { name: "Nhân viên", email: "nv@shop.vn", role: "contributor", joinedAt: 1, seenAt: Date.now() }], ["staff", me.uid, { rights, updatedAt: 2 }]]) await post(s, "/api/set", { c, id, data: d }, o.cookie);
  await post(s, "/api/delete", { c: "invites", id: "nv@shop.vn" }, o.cookie);
  return { own: o.cookie, nv: n.cookie, uid: me.uid };
}
const form = (p, email, pw) => p.run(async (email, pw) => { await T.until(() => document.querySelector("input[name=email]"), 8000, "form đăng nhập"); T.set("input[name=email]", email); T.set("input[name=password]", pw); document.querySelector("form:has(input[name=email]) button").click(); await T.sl(900); return document.querySelector("form:has(input[name=email]) .e")?.textContent || ""; }, email, pw);

tc("DN-01", "BR-AU-01…04", "Cao", "Đăng nhập sai: báo đúng lỗi bằng tiếng Việt", { ...ON, raw: true, okErr: /401|403|400/, given: "Chỉ email được mời mới vào được", steps: "Nhập mật khẩu 3 ký tự; email chưa được mời; email chủ sai mật khẩu", expect: "“Mật khẩu cần ít nhất 6 ký tự”; “Email này chưa được chủ cửa hàng mời”; “Sai mật khẩu”" }, async ({ s, page }) => {
  await login(s.base, OWNER, PW); const p = await page({ raw: true }); await p.goto();
  has(await form(p, OWNER, "123"), /Mật khẩu cần ít nhất 6 ký tự/, "mật khẩu ngắn"); has(await form(p, "la@shop.vn", PW), /chưa được chủ cửa hàng mời/, "chưa mời"); has(await form(p, OWNER, "saimatkhau"), /Sai mật khẩu/, "sai mật khẩu");
});
tc("DN-02", "BR-AU-05", "Cao", "Chủ shop đăng nhập, tải lại trang vẫn còn đăng nhập", { ...ON, raw: true, given: "Email chủ đã cấu hình", steps: "Đăng nhập → tải lại trang", expect: "Vào app với toàn quyền, có mục Nhân viên, không hỏi lại mật khẩu" }, async ({ page }) => {
  const p = await page({ raw: true }); await p.goto(); eq(await form(p, OWNER, PW), "", "lỗi đăng nhập"); await p.ready(); await p.open(); eq(await p.ev("[isOwn,admin]"), [true, true], "quyền chủ"); yes(await p.run(() => T.vis(document.querySelector("#nav [data-v=nhanvien]"))), "không thấy mục Nhân viên");
});
tc("DN-03", "BR-AU-06", "Cao", "Có nút Đăng xuất trong app", { ...ON, raw: true, given: "Nhân viên dùng chung máy", steps: "Tìm nút Đăng xuất ở menu và Cài đặt", expect: "Có nút Đăng xuất" }, async ({ s, page }) => {
  const { own } = await shop(s); const p = await page({ cookie: own }); const t = await p.run(async () => { __ev("openSettings()"); await T.sl(400); const t = document.body.innerText + document.querySelector("#sh").innerText; __ev("close()"); await T.sl(600); show("nhanvien"); await T.sl(200); return t + document.body.innerText; }); has(t.replace(/\s+/g, " ").match(/.{0,20}Đăng xuất.{0,20}/)?.[0] || "", /Đăng xuất/, "không có nút Đăng xuất ở menu, Cài đặt và Nhân viên, muốn thoát phải tự gõ địa chỉ /logout");
});
tc("DN-04", "BR-AU-06", "Cao", "Đăng xuất bằng /logout", { ...ON, raw: true, okErr: /401/, given: "Đang đăng nhập", steps: "Mở /logout", expect: "Về màn đăng nhập, phiên cũ hết dùng" }, async ({ s, page }) => {
  const { own } = await shop(s); const p = await page({ cookie: own }); await p.S("Page.navigate", { url: s.base + "/logout" }); await p.run("new Promise(r=>setTimeout(r,900))").catch(() => {}); await p.goto(); yes(await p.run(() => T.until(() => document.querySelector("input[name=email]"), 8000).then(() => true)), "không hiện form"); eq((await fetch(s.base + "/api/me", { headers: { Cookie: own } })).status, 401, "phiên cũ");
});
tc("DN-05", "F5 (đợt trước)", "Cao", "Người dùng tự đổi được mật khẩu đăng nhập", { ...ON, raw: true, given: "Đang đăng nhập", steps: "Tìm chức năng đổi mật khẩu đăng nhập trong Cài đặt", expect: "Có chức năng" }, async ({ s, page }) => {
  const { own } = await shop(s); const p = await page({ cookie: own }); const t = await p.run(async () => { __ev("openSettings()"); await T.sl(500); return T.n(document.querySelector("#sh")); }); yes(/mật khẩu đăng nhập/i.test(t), "không có chỗ đổi mật khẩu đăng nhập; chỉ đổi được bằng lệnh trên máy chủ (reset-password)");
});
tc("DN-06", "6.1", "Thấp", "Chữ hướng dẫn ở màn đăng nhập đúng với chế độ mời", { ...ON, raw: true, okErr: /401/, given: "KAMY_SIGNUP=invite", steps: "Đọc dòng chữ dưới nút Đăng nhập", expect: "Không nói “Người đăng ký đầu tiên là chủ cửa hàng”" }, async ({ page }) => {
  const p = await page({ raw: true }); await p.goto(); yes(!/Người đăng ký đầu tiên là chủ/.test(await p.run(async () => { await T.until(() => document.querySelector("form:has(input[name=email]) small")); return document.querySelector("form:has(input[name=email])").textContent; })), "vẫn ghi “Người đăng ký đầu tiên là chủ cửa hàng”, sai với chế độ mời");
});
tc("NV-01", "US-NV-01", "Cao", "Mời nhân viên, nhân viên vào lần đầu, quyền tự áp", { ...ON, raw: true, given: "Chủ đang mở màn Nhân viên", steps: "Thêm Gmail x@shop.vn vai trò Thủ kho; x đăng nhập, lưu tên; chủ mở lại màn Nhân viên", expect: "Có quyền Thủ kho gắn với tài khoản x, lời mời bị xóa" }, async ({ s, page }) => {
  const { own } = await shop(s); const p = await page({ cookie: own }); await p.run(async () => { show("nhanvien"); await T.sl(300); T.set("#ivE", "x@shop.vn"); T.set("#ivR", "stock"); await T.sel("#ivAdd"); await T.toast(/Đã thêm x@shop.vn/); });
  const q = await page({ raw: true }); await q.goto(); eq(await form(q, "x@shop.vn", PW), "", "nhân viên đăng nhập"); await q.ready(); await q.run(async () => { await T.sel("#sh [data-sv]"); await T.toast(/chờ chủ shop cấp quyền/); });
  await p.run(async () => { show("kho"); await T.sl(150); show("nhanvien"); await T.sl(900); }); const L = s.list("staff"); eq([L.length, L[0]?.rights?.s_in, L[0]?.rights?.k_view, s.list("invites").length], [1, true, false, 0], "quyền, lời mời");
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
tc("NV-07", "G-13, 6.2", "Cao", "Xóa nhân viên qua giao diện: bị đẩy ra ngay và không vào lại được", { ...ON, raw: true, okErr: /401|403/, given: "Nhân viên đang mở app", steps: "Chủ mở Nhân viên → Xóa nhân viên → đồng ý", expect: "Máy nhân viên về màn đăng nhập; đăng nhập lại bị từ chối" }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, SALES); const q = await page({ cookie: nv }); const p = await page({ cookie: own }); await p.run(async (u) => { show("nhanvien"); await T.sel(`[data-rmu="${u}"]`); await T.asks(2); await T.toast(/Đã xóa nhân viên/); }, uid);
  await q.run("new Promise(r=>setTimeout(r,4500))").catch(() => {}); eq((await fetch(s.base + "/api/me", { headers: { Cookie: nv } })).status, 401, "phiên cũ"); yes(await q.run(() => T.until(() => document.querySelector("input[name=email]"), 6000).then(() => true)), "máy nhân viên không về màn đăng nhập"); eq((await login(s.base, "nv@shop.vn", PW)).status, 403, "đăng nhập lại");
});
tc("NV-08", "Cập nhật quyền tức thì", "Cao", "Đổi quyền thì máy nhân viên đổi ngay, không cần tải lại", { ...ON, raw: true, given: "Nhân viên Bán hàng đang mở app", steps: "Chủ tích thêm quyền Nhập hàng", expect: "Trong 3 giây máy nhân viên hiện nút Nhập hàng" }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, SALES); const q = await page({ cookie: nv }); const p = await page({ cookie: own }); await p.run(async () => { show("nhanvien"); await T.sl(900); }); yes(await q.run(() => !T.vis(document.querySelector('#v-kho [data-ht="in"]'))), "chưa cấp đã thấy"); await p.run(async (u) => { const c = document.querySelector(`#nv [data-rk="s_in"][data-u="${u}"]`); if (!c) throw new Error("không có ô quyền"); c.closest("details") && (c.closest("details").open = true); c.click(); await T.toast(/Đã lưu quyền/); }, uid); await q.run(() => T.until(() => T.vis(document.querySelector('#v-kho [data-ht="in"]')), 3000, "nút Nhập hàng"));
});
tc("NV-09", "CR-001, G-01", "Cao", "Nhân viên không có quyền thì không nhập được tồn đầu kỳ", { ...ON, raw: true, given: "Thủ kho không có quyền Ghi vốn", steps: "Tìm nút Nhập tồn đầu kỳ; gọi thẳng server", expect: "Không có nút, server từ chối; tồn không đổi" }, async ({ s, page }) => {
  const { nv } = await shop(s, only("s_in", "s_out", "p_edit", "m_view", "m_edit")); const p = await page({ cookie: nv }); yes(await p.run(() => !T.vis(document.querySelector("#gopen"))), "vẫn thấy nút Nhập tồn đầu kỳ"); eq((await post(s, "/api/set", { c: "settings", id: "openstock", data: { rows: [] } }, nv)).status, 403, "server"); eq(st(s)["Đen__S"], 10, "tồn");
});
tc("NV-10", "G-05", "Vừa", "Người được giao quyền Quản lý nhân viên thêm được người", { ...ON, raw: true, given: "Nhân viên có quyền Quản lý nhân viên", steps: "Mở Nhân viên → thêm Gmail mới", expect: "Thêm được", okErr: /403/ }, async ({ s, page }) => {
  const { nv } = await shop(s, { ...SALES, a_staff: true }); const p = await page({ cookie: nv }); const v = await p.run(() => T.vis(document.querySelector("#nav [data-v=nhanvien]"))); yes(v, "không thấy mục Nhân viên dù được cấp quyền"); await p.run(async () => { show("nhanvien"); await T.until(() => T.q("#ivE")); T.set("#ivE", "moi@shop.vn"); await T.sel("#ivAdd"); await T.toast(/Đã thêm/); }); yes(s.all("invites")["moi@shop.vn"], "chưa có lời mời");
});
tc("NV-11", "R6, 6.2", "Vừa", "Nội dung thư mời đúng với bản web", { ...ON, raw: true, given: "Đã mời một người chưa vào", steps: "Nhân viên → xem hướng dẫn thêm người và nội dung thư mời", expect: "Link là địa chỉ web đang chạy, không bảo nhân viên đăng nhập claude.ai" }, async ({ s, page }) => {
  const { own } = await shop(s); await post(s, "/api/set", { c: "invites", id: "y@shop.vn", data: { email: "y@shop.vn", name: "Y", rights: SALES, at: 1 } }, own); const p = await page({ cookie: own }); const m = await p.ev("invMail('y@shop.vn',INV['y@shop.vn']).txt"); has(m, s.base, "link"); yes(!/claude\.ai/.test(m), "thư mời vẫn ghi: “" + (m.match(/.*claude\.ai.*/) || [""])[0] + "”; màn Nhân viên cũng còn hướng dẫn bấm Share trên claude.ai");
});
tc("NV-12", "G-16", "Vừa", "Nhân viên có quyền sản xuất thêm được công đoạn", { ...ON, raw: true, given: "Nhân viên có Xem và Ghi sản xuất", steps: "Lưu cài đặt công đoạn", expect: "Server cho lưu (đặc tả 03 mục 3.1: quyền m_edit + m_view)" }, async ({ s }) => { const { nv } = await shop(s, only("m_view", "m_edit")); eq((await post(s, "/api/set", { c: "settings", id: "stages", data: { list: [] } }, nv)).status, 200, "lưu công đoạn bị từ chối"); });
tc("NV-13", "Ma trận quyền: hủy phiếu", "Cao", "Không có quyền Hủy phiếu thì không thấy nút hủy", { ...ON, raw: true, given: "Nhân viên Bán hàng, có 1 phiếu bán", steps: "Mở đơn", expect: "Không có nút Hủy phiếu" }, async ({ s, page }) => {
  const { nv } = await shop(s, SALES, { ...base(), moves: { a: move("out", [["Đen", "S", 1, 200000]], { partner: "k1" }) } }); const p = await page({ cookie: nv }); const b = await p.run(async () => { __ev("viewOrder('a')"); await T.sl(300); return T.qa("#sh button").map(T.n); }); yes(b.length && !b.some((x) => /^Hủy (phiếu|đơn)/.test(x)), "nút: " + b);
});
tc("NV-14", "Bảo mật, mất quyền giữa chừng", "Cao", "Người chưa được mời không đọc được gì", { ...ON, raw: true, given: "Không đăng nhập", steps: "Gọi /api/me, /api/events, /api/audit, ảnh, lưu dữ liệu", expect: "Tất cả trả 401" }, async ({ s }) => {
  const g = (p) => fetch(s.base + p).then((r) => r.status); eq([await g("/api/me"), await g("/api/events"), await g("/api/audit"), await g("/_blob/local/x.png"), (await post(s, "/api/set", { c: "chat", id: "a", data: {} })).status], [401, 401, 401, 401, 401], "mã trả về");
});
