// Quyền, tài khoản, giao diện của chi nhánh như cửa hàng chính (CR-043, docs/spec/04 mục 4.1)
import { tc, eq, yes, has } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop, SALES } from "./c-quyen.mjs";
import { SEED } from "./z-rieng.mjs";

const O = { ...ON, raw: true };
const vao = async (page, ck, x = "BM.length>0") => { const p = await page({ cookie: ck }); await p.run((x) => T.until(() => __ev("!!P['AO-01']&&permReady&&" + x), 8000, "app"), x); return p; };
const taiKhoan = async (s, own, user = "cnq1") => mkAcc(s.base, own, { user, role: "branch", br: "b1" });
const thu = () => { const d = SEED(); d.bpays = { y1: { br: "b1", partner: "k1", amount: 50000, method: "cash", dir: "in", bmove: "", note: "", by: "x", byName: "Demo", at: Date.now() - 5e6 } }; return d; };

tc("CQ-01", "CR-043", "Cao", "Chủ shop tạo tài khoản ngay trong màn chi nhánh, chi nhánh đã chọn sẵn; danh sách quyền chỉ còn mục của chi nhánh, lưu không mất quyền đang ẩn", { ...O, given: "Chi nhánh Q1, Q2", steps: "Mở Cửa hàng Q1 → + Tạo tài khoản; vào Nhân viên mở tài khoản đó, tắt Kiểm kê rồi lưu", expect: "Tài khoản thuộc Q1; không có mục sản xuất, vải; quyền ẩn giữ nguyên" }, async ({ s, page }) => {
  const { own } = await shop(s, SALES, SEED()), o = await vao(page, own), pw = "cq-" + Date.now();
  const r = await o.run(async (pw) => { __ev("brView('b1')"); await T.sl(300); await T.sel("#brw [data-cnacc]"); await T.sl(100); const v = [T.q(".kpbox [name=role]").value, T.q(".kpbox [name=rbr]").value, T.q(".kpbox [data-rbr]").hidden]; T.set(".kpbox [name=user]", "chq1"); T.set(".kpbox [name=nm]", "Nhân viên Q1"); T.set(".kpbox [name=pw]", pw); T.q(".kpbox .btn:not([type])").click(); await T.until(() => !T.q(".kpbox"), 5000, "tạo xong"); await T.until(() => /Nhân viên Q1/.test(T.text("#brw")), 5000, "tên ở chi nhánh"); return v; }, pw);
  eq(r, ["branch", "b1", false], "chọn sẵn"); const [uid] = Object.entries(s.all("accounts")).find(([, a]) => a.user === "chq1"); yes(s.all("branches").b1.staff.includes(uid), "gán vào Q1"); const truoc = s.all("staff")[uid].rights;
  const t = await o.run(async (uid) => { __ev("close();show('nhanvien')"); await T.until(() => T.q(`[data-kpu="${uid}"]`), 5000, "danh sách"); T.q(`[data-kpu="${uid}"]`).click(); await T.until(() => T.q("[data-blk=quyen] [data-rt]"), 5000, "quyền"); const L = T.qa("[data-rt]").map((x) => x.dataset.rt), txt = T.text("[data-blk=quyen] [data-rts]"); const i = T.q('[data-rt="o_cancel"]'); i.click(); T.q("[data-blk=quyen] [data-ok]").click(); await T.sl(900); return { L, txt }; }, uid);
  yes(!t.L.some((k) => /^(m_|i_|f_(?!edit$)|j_|d_|t_ok|y_fund|p_add|p_edit|s_rets)/.test(k)) && ["s_ret", "o_cancel", "k_pay", "y_del", "s_count", "b_in", "f_edit"].every((k) => t.L.includes(k)), "ô quyền: " + t.L); yes(!/sản xuất|xưởng|cắt/i.test(t.txt), "chữ");
  eq(s.all("staff")[uid].rights, { ...truoc, o_cancel: false }, "chỉ đổi đúng ô vừa bấm");
});
tc("CQ-02", "CR-043", "Cao", "Nhân viên chi nhánh chỉ có quyền Bán hàng: không có nút sửa, hủy phiếu, thu nợ, xóa khoản thu, khách trả", { ...O, given: "Nhân viên Bán hàng gán vào Q1, tắt sửa, hủy, thu tiền", steps: "Mở trang chủ, một phiếu bán, khách, mục Thanh toán", expect: "Chỉ có nút theo quyền; phiếu bán vẫn lập được" }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, { ...SALES, s_ret: false, o_edit: false, o_cancel: false, k_pay: false, y_del: false, k_view: true }, thu()); eq((await s.post("/api/update", { c: "branches", id: "b1", data: { staff: [uid] } }, own)).status, 200, "gán");
  const xem = async () => { const w = async (f) => { __ev(f); await T.sl(250); return T.qa("#sh button").map((b) => ["bded", "bddel", "bydel", "bcol", "cncol", "bsell"].find((k) => k in b.dataset)).filter(Boolean); }; __ev("BRT='stock';brView('b1')"); await T.sl(250); const o = T.qa("#brw [data-bnew]").map((b) => b.dataset.bnew); return [o, await w("brDoc('a2')"), await w("brPartner('b1','k1')"), await w("BRT='pay';brView('b1')")]; };
  const p = await vao(page, nv), a = await p.run(xem); yes(a[0].includes("out") && !a[0].includes("ret"), "ô việc " + a[0]); eq(a.slice(1), [[], ["bsell"], []], "nút của nhân viên");
  const q = await vao(page, (await taiKhoan(s, own)).cookie), b = await q.run(xem); yes(b[0].includes("ret"), "có khách trả"); eq(b.slice(1), [["bded", "bddel"], ["bydel", "bcol", "bsell"], ["cncol"]], "nút của Cửa hàng chi nhánh");
  await p.run((x) => { __ev("BRT='stock'"); return T.br(x); }, { type: "out", cells: { "Đen|S": 1 }, price: 250000, partner: "k1" }); eq(s.list("bmoves").filter((m) => m.type === "out" && m.br === "b1").length, 3, "bán được");
});
tc("CQ-03", "CR-043", "Cao", "Màn chi nhánh như cửa hàng chính: ô việc có biểu tượng, form phiếu cả trang, đổi loại phiếu và menu ngay trên form", { ...O, given: "Tài khoản Cửa hàng chi nhánh Q1", steps: "Bấm Bán hàng, đổi sang Khách trả, thêm mã rồi bấm Đơn hàng", expect: "Form chiếm cả trang, không ràng buộc chọn chi nhánh; đang soạn dở thì hỏi trước khi rời" }, async ({ s, page }) => {
  const { own } = await shop(s, SALES, SEED()), p = await vao(page, (await taiKhoan(s, own)).cookie);
  const r = await p.run(async () => {
    const tran = () => document.documentElement.scrollWidth > innerWidth + 1, R = {};
    await T.until(() => T.qa("#brw [data-cnact] .cni").length >= 5, 5000, "ô việc"); R.nhan = T.qa("#brw [data-cnact] .cnl").map(T.n); R.t0 = tran();
    await T.sel('#sh [data-bnew="out"]'); await T.sl(250); const b = T.q("#sh").getBoundingClientRect(); R.ca = b.bottom >= innerHeight - 1 && b.top < 100 && b.width >= Math.min(innerWidth, 1100) - 1; R.loai = T.qa("#bsw [data-cntp]").map((x) => x.dataset.cntp); R.menu = T.qa("#bsw .cnnav button").length; R.cn = T.qa("#bsw [data-bsbr]").some((x) => x.offsetParent); R.t1 = tran();
    await T.sel('#bsw [data-cntp="ret"]'); await T.sl(250); R.ret = __ev("BS.type");
    T.set("#bsq", "AO-01"); await T.sl(150); await T.sel('#sh [data-bsadd="AO-01"]'); await T.sl(150); T.set('#bsl [data-bq="AO-01"]', 1); await T.sl(100);
    T.q('#bsw .cnnav [data-brt="slips"]').click(); await T.sl(250); R.hoi = !!T.q("#bsw") && __ev("BRT"); await T.asks(1, 500); await T.sl(300); R.sau = [!!T.q("#bsw"), __ev("BRT"), T.q("#brw").dataset.cnt]; return R;
  });
  eq([r.nhan.slice(0, 5), r.t0, r.ca, r.loai, r.menu, r.cn, r.t1, r.ret], [["Bán hàng", "Phiếu sắp hàng", "Khách trả hàng", "Trả về kho", "Xuất khác"], false, true, ["out", "pick", "ret", "back", "xout"], 7, false, false, "ret"], "form");
  eq([r.hoi, r.sau], ["stock", [false, "slips", "slips"]], "hỏi rồi mới rời");
});
tc("CQ-05", "CR-043", "Vừa", "Form phiếu chi nhánh: thông báo nổi không che nút Tiếp tục; máy tính thì menu ở trên đầu, điện thoại ở dưới", { ...O, given: "Admin mở phiếu bán của Q1", steps: "Hiện thông báo rồi kéo tới nút Tiếp tục", expect: "Bấm được nút; menu đúng chỗ" }, async ({ s, page }) => {
  const { own } = await shop(s, SALES, SEED()), p = await vao(page, own);
  const r = await p.run(async () => { __ev("brNew('out','b1')"); await T.sl(500); const m = T.q("#bsw .cnnav").getBoundingClientRect(), pc = innerWidth >= 900, dung = pc ? m.top < 120 : m.bottom >= innerHeight - 1; __ev("toast('Đã điền số cũ. Xem lại rồi bấm lưu.')"); await T.sl(80); const b = T.q("#bsw [data-bsok]"); b.scrollIntoView({ block: "center" }); await T.sl(80); const k = b.getBoundingClientRect(), t = T.q("#toast").getBoundingClientRect(); return [dung, t.height > 0, t.bottom <= k.top, b.contains(document.elementFromPoint(k.x + k.width / 2, k.y + k.height / 2))]; });
  eq(r, [true, true, true, true], "menu, thông báo hiện, không đè nút, bấm được");
});
tc("CQ-04", "CR-043", "Vừa", "Chưa có chi nhánh nào: vai trò Cửa hàng chi nhánh vẫn hiện, có lời nhắc tạo chi nhánh trước", { ...O, given: "Shop chưa có chi nhánh", steps: "Nhân viên → Tạo tài khoản → chọn Cửa hàng chi nhánh", expect: "Nhắc tạo chi nhánh trước" }, async ({ s, page }) => {
  const d = SEED(); d.branches = {}; d.bmoves = {}; d.partners = { kc: d.partners.kc }; const { own } = await shop(s, SALES, d), o = await vao(page, own, "true");
  has(await o.run(async () => { __ev("show('nhanvien')"); await T.sel('[data-kpa="new"]'); T.set(".kpbox [name=role]", "branch"); await T.sl(100); return T.text(".kpbox [data-rh]"); }), /Chưa có chi nhánh nào. Tạo chi nhánh trước/, "lời nhắc");
});
