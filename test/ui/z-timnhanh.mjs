// Tìm nhanh trong khung trò chuyện (CR-044, docs/spec/06 mục 6.8)
import { tc, eq, yes, has, units } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop, only } from "./c-quyen.mjs";
import { SEED } from "./z-rieng.mjs";

const O = { ...ON, raw: true };
const D = () => { const d = SEED(); return { ...d, partners: { ...d.partners, ncc: { kind: "supplier", name: "NCC Minh", createdAt: 1 } }, munits: { ...units.munits, hoa: { stage: "may", name: "Nhà may Hòa" } },
  mats: { VAI04: { code: "VAI04", name: "VAI04", fab: 1, unit: "m", colors: ["Đen"], stock: 0, at: 1 }, F9166: { code: "F9166", name: "Vải bò", fab: 1, unit: "m", colors: ["Xanh"], stock: 0, at: 2 }, CUC: { code: "CUC", name: "Cúc đồng", unit: "cái", stock: 5, at: 3 } } }; };
const vao = async (page, ck) => { const p = await page({ cookie: ck }); await p.run(() => T.until(() => __ev("!!P['AO-01']&&permReady&&loaded") && window.kpTn, 8000, "app")); return p; };
// Gõ vào ô Hỏi AI, trả các nút đang hiện: [tên, loại]
const go = (p, t, box = "mci") => p.run(async (t, box) => {
  if (box === "mci" && !T.q("#v-nhac.musov")) { __ev("musOpen('chat')"); await T.sl(200); }
  T.set("#" + box, t); await T.sl(120);
  return T.qa(`.kptnl[data-for="${box}"]:not([hidden]) .kptn`).map((b) => [T.n(b.querySelector("b")), T.n(b.querySelector("small"))]);
}, t, box);
const bam = (p, box = "mci", i = 0) => p.run(async (box, i) => { T.qa(`.kptnl[data-for="${box}"] .kptn`)[i].click(); await T.sl(1100); return { nhac: !!T.q("#v-nhac.musov"), sh: T.q("#ov.on") ? T.text("#sh") : "", v: __ev("cur()") }; }, box, i);

tc("TN-01", "CR-044", "Cao", "Hỏi AI: gõ Lương, Nvl, Vải hiện nút ngay dưới ô gõ như ảnh mẫu, bấm là vào đúng màn", { ...O, given: "Hai mã vải, AI chưa bật", steps: "Gõ lần lượt ba chữ, bấm nút", expect: "Nút đúng tên, nằm dưới ô gõ, không tràn màn; bấm mở đúng màn" }, async ({ s, page }) => {
  const { own } = await shop(s, null, D()), p = await vao(page, own);
  eq(await go(p, "Nvl"), [["Nguyên vật liệu", "Mở màn"]], "Nvl");
  eq((await go(p, "Vải")).slice(0, 3).sort(), [["F9166 Vải bò", "Mã vải"], ["VAI04", "Mã vải"], ["Vải", "Mở màn"]].sort(), "Vải");
  const r = await p.run(() => { const a = T.q("#mci").getBoundingClientRect(), b = T.q('.kptnl[data-for="mci"] .kptn').getBoundingClientRect(); return [b.top >= a.bottom, b.height >= 40, document.documentElement.scrollWidth <= innerWidth + 1, T.q("#mtab .on").textContent]; }); eq(r, [true, true, true, "Hỏi AI"], "vị trí");
  const v = await bam(p); yes(!v.nhac && /F9166|VAI04/.test(v.sh), "mở mã vải: " + v.sh.slice(0, 80));
  eq(await go(p, "Lương"), [["Lương nhân viên", "Mở màn"]], "Lương"); const l = await bam(p); yes(!l.nhac, "mở lương " + JSON.stringify(l).slice(0, 120)); yes(await p.run(() => !!T.q("#kplgw")), "bảng lương");
});
tc("TN-02", "CR-044", "Cao", "Gõ tên dữ liệu đã tạo: công nợ nhà may, khách, NCC, mã hàng, NVL, chi nhánh, nhân viên đều có nút và mở đúng", { ...O, given: "Shop đủ các loại dữ liệu, có nhân viên tên Nguyễn An", steps: "Gõ từng câu, bấm nút đầu", expect: "Mở đúng người, đúng mã" }, async ({ s, page }) => {
  const { own } = await shop(s, null, D()); await mkAcc(s.base, own, { user: "an1", name: "Nguyễn An", role: "sales" }); const p = await vao(page, own); await go(p, "a"); await p.run(() => T.sl(800));
  for (const [t, ten, loai, thay] of [["xem cong no nha may hoa", "Nhà may Hòa", /Công nợ/, /Nhà may Hòa/], ["khách chính", "Khách chính", /Khách hàng/, /Khách chính/], ["công nợ ncc minh", "NCC Minh", /Công nợ nhà cung cấp/, /NCC Minh/], ["ao01", "AO-01 Hàng AO-01", /Mã hàng/, /AO-01/], ["cúc", "CUC Cúc đồng", /Nguyên vật liệu/, /Cúc đồng/], ["khách q1", "Khách Q1", /Cửa hàng Q1/, /Khách Q1/], ["chi nhánh q2", "Cửa hàng Q2", /Chi nhánh/, /Cửa hàng Q2/]]) {
    const L = await go(p, t); eq(L[0]?.[0], ten, t); has(L[0][1], loai, t); const r = await bam(p); has(r.sh, thay, "mở " + t); yes(!r.nhac, "đóng Tiện ích");
  }
  eq((await go(p, "nhân viên nguyễn an"))[0], ["Nguyễn An", "Nhân viên"], "nhân viên"); await bam(p); await p.run(() => T.until(() => T.q("#v-nhanvien [data-blk=quyen]"), 5000, "chi tiết nhân viên")); has(await p.run(() => T.text("#v-nhanvien")), /Nguyễn An/, "đúng người");
});
const MAN = ["Bán hàng", "Nhập hàng", "Khách trả hàng", "Trả hàng nhà cung cấp", "Phiếu sắp hàng", "Bán thanh lý", "Hàng tồn kho", "Tạo mã hàng mới", "Khách hàng, nhà cung cấp", "Đơn hàng", "Thanh toán", "Báo cáo", "Báo cáo cắt vải", "Kết sổ cuối ngày", "Nhân viên sale", "Chấm công", "Lương nhân viên", "Bàn giao", "Nhân viên", "Khách đang nợ", "Công nợ nhà cung cấp hàng", "Công nợ nhà cung cấp vải", "Công nợ nhà cung cấp phụ liệu", "Công nợ tiền công gia công", "Khách chi nhánh đang nợ", "Khu vực sản xuất", "Cắt hàng", "In, thêu", "Nhà may", "Hàng giặt", "Hoàn thiện", "Phiếu cắt hàng", "Nhập vải", "Kiểm kê vải", "Trả vải, bán vải", "Nguyên vật liệu", "Nhập NVL", "Nhà cung cấp vải, NVL", "Giá thành, giá vốn", "Chi phí, vốn", "Tổng quan kinh doanh", "Nhập tồn đầu kỳ", "Nhập nợ cũ", "Tồn quỹ, tiền đang có", "Hàng hỏng, lỗi", "Hàng cắt giao đi", "Từng cây vải", "Lịch sử dùng nguyên vật liệu", "Lịch sử chỉnh sửa", "Sao lưu, khôi phục dữ liệu", "Chi nhánh cửa hàng", "Đơn vị vận chuyển", "Phiếu đã hủy, xóa, sửa", "Hướng dẫn sử dụng", "Cài đặt", "Lịch sử thông báo", "Bot Zalo", "Xóa công nợ"];
for (const [i, id] of ["TN-03", "TN-08", "TN-09"].entries()) tc(id, "CR-044", "Cao", `Mỗi màn trong danh sách đều mở được, không lỗi (phần ${i + 1}/3)`, { ...O, given: "Admin", steps: "Gõ tên từng màn rồi bấm", expect: "Mỗi nút mở ra một màn hoặc một bảng, không báo lỗi" }, async ({ s, page }) => {
  const { own } = await shop(s, null, D()), p = await vao(page, own);
  const M = MAN.filter((_, n) => n % 3 === i);
  const bad = await p.run(async (M) => {
    const bad = [], er = console.error; let loi = ""; console.error = (...a) => { loi = String(a[0]?.message || a[0]); };
    for (const m of M) {
      __ev("sheetDirty=false;close();show('kho')"); await T.sl(60); T.qa(".kpov.on").forEach((x) => x.remove()); loi = "";
      __ev("musOpen('chat')"); T.set("#mci", m); await T.sl(60);
      const b = T.qa('.kptnl[data-for="mci"] .kptn').find((x) => T.n(x.querySelector("b")) === m && /Mở màn/.test(x.textContent)); if (!b) { bad.push(m + ": không có nút"); __ev("musClose(false)"); await T.sl(450); continue; }
      const t0 = T.text("#sh"); b.click(); await T.sl(800);
      const mo = T.q("#ov.on") || __ev("cur()") !== "kho" || m === "Hàng tồn kho" || [...document.body.children].some((x) => x !== T.q("#ov") && getComputedStyle(x).position === "fixed" && T.vis(x) && x.getBoundingClientRect().height > innerHeight * 0.5); if (!mo || loi || T.q("#v-nhac.musov")) bad.push(m + ": " + (loi || "không mở"));
      if (T.q("#ov2.on")) bad.push(m + ": hỏi giữa chừng " + T.text("#ov2").slice(0, 60));
    }
    console.error = er; return bad;
  }, M);
  eq(bad, [], "màn lỗi");
});
tc("TN-04", "CR-044", "Cao", "Nhân viên chỉ thấy nút trong quyền của mình", { ...O, given: "Nhân viên chỉ có quyền bán hàng, xem khách, bàn giao", steps: "Gõ lương, nvl, vải, nhà may hòa, chi phí, nhân viên, báo cáo; gõ khách chính", expect: "Không ra mục ngoài quyền; khách và bán hàng thì ra" }, async ({ s, page }) => {
  const { nv } = await shop(s, only("s_out", "k_view", "c_view", "c_send"), D()), p = await vao(page, nv);
  for (const t of ["lương", "nvl", "vải", "công nợ nhà may hòa", "chi phí", "nhân viên", "báo cáo", "cúc đồng", "kết sổ"]) { const L = (await go(p, t)).map((x) => x[0]); yes(!L.some((x) => /Lương|Nguyên|Vải|VAI|Hòa|Chi phí|Nhân viên(?! sale)|Báo cáo|Cúc|Kết sổ|gia công/.test(x)), `${t}: ${L}`); }
  eq((await go(p, "khách chính"))[0][0], "Khách chính", "khách"); eq((await go(p, "bán hàng"))[0][0], "Bán hàng", "bán");
});
tc("TN-05", "CR-044", "Cao", "Bấm gửi ở Hỏi AI khi AI tắt: có câu trả lời kèm nút; hỏi cách làm thì có nút chỉ đường; không khớp thì chỉ cách gõ", { ...O, given: "AI chưa bật", steps: "Gửi ba câu; tải lại trang", expect: "Mỗi câu một trả lời; nút còn sau khi tải lại và vẫn bấm được" }, async ({ s, page }) => {
  const { own } = await shop(s, null, D()), p = await vao(page, own);
  const gui = async (t) => { await go(p, t); return p.run(async () => { T.q("#mcgo").click(); await T.sl(250); const m = T.qa("#mchat .msg.a").pop(); return [T.text("#mchat .msg:last-child .pv"), [...m.querySelectorAll(".kptn b")].map(T.n), [...m.querySelectorAll("[data-tgo]")].map(T.n)]; }); };
  const a = await gui("công nợ nhà may Hòa"); has(a[0], /Bấm vào mục/, "trả lời"); eq(a[1][0], "Nhà may Hòa", "nút");
  const b = await gui("cách nhập vải"); yes(b[2].some((x) => /Nhập vải/.test(x)), "chỉ đường " + b[2]); has((await gui("xyzabc"))[0], /Không thấy mục nào khớp/, "không khớp");
  await p.run(async () => { __ev("musClose(false)"); await T.sl(500); location.reload(); }).catch(() => {}); await new Promise((r) => setTimeout(r, 1500));
  await p.run(() => T.until(() => window.kpTn && __ev("!!P['AO-01']&&permReady&&loaded"), 8000, "tải lại")); const r = await p.run(async () => { __ev("musOpen('chat')"); await T.sl(300); const x = T.q("#mchat .kptn"); if (!x) return "mất nút"; x.click(); await T.sl(1100); return T.text("#sh"); }); has(r, /Nhà may Hòa/, "bấm lại");
});
tc("TN-06", "CR-044", "Cao", "Bàn giao: gõ thì hiện nút phía trên ô, gửi rồi nút nằm dưới tin; người xem khác quyền thấy khác nhau; tin viết dở không mất", { ...O, given: "Admin và nhân viên chỉ xem khách, bàn giao", steps: "Admin nhắn câu có khách, nhà may, mã hàng; nhân viên mở Bàn giao", expect: "Admin thấy ba nút, nhân viên không thấy nhà may; tin thường không có nút" }, async ({ s, page }) => {
  const { own, nv } = await shop(s, only("k_view", "c_view", "c_send"), D()), p = await vao(page, own), T1 = "Kiểm tra công nợ nhà may Hòa, khách chính và mã AO-01 nhé";
  await p.run(async () => { __ev("show('chat')"); await T.sl(300); }); const L = (await go(p, T1, "cin")).map((x) => x[0]); yes(["AO-01 Hàng AO-01", "Khách chính", "Nhà may Hòa"].every((x) => L.includes(x)), "đang gõ " + L);
  yes(await p.run(() => { const a = T.q('.kptnl[data-for="cin"]').getBoundingClientRect(), b = T.q("#cin").getBoundingClientRect(); return a.bottom <= b.top + 2 && a.top >= 0; }), "nút nằm trên ô gõ");
  const r = await bam(p, "cin"); yes(r.sh, "mở từ ô đang gõ"); eq(await p.run(async () => { __ev("sheetDirty=false;close();show('chat')"); await T.sl(200); return T.q("#cin").value; }), T1, "tin viết dở");
  await p.run(async () => { T.q("#csend").click(); await T.sl(600); T.set("#cin", "lần này giao số lượng ít thôi"); T.q("#csend").click(); await T.sl(600); });
  const nut = () => T.qa("#clist .cm").slice(-2).map((c) => [...c.querySelectorAll(".kptn b")].map(T.n).sort()); const A = await p.run(nut); yes(["AO-01 Hàng AO-01", "Khách chính", "Nhà may Hòa"].every((x) => A[0].includes(x)), "nút dưới tin " + A[0]); eq(A[1], [], "tin thường");
  const q = await vao(page, nv); await q.run(async () => { __ev("show('chat')"); await T.sl(400); }); const B = (await q.run(nut))[0]; yes(B.includes("AO-01 Hàng AO-01") && B.includes("Khách chính") && !B.includes("Nhà may Hòa"), "nhân viên " + B);
  has(await q.run(async () => { T.qa("#clist .kptn").find((b) => /Khách chính/.test(b.textContent)).click(); await T.sl(500); return T.text("#sh"); }), /Khách chính/, "nhân viên bấm");
});
tc("TN-07", "CR-044", "Cao", "Tài khoản chi nhánh: chỉ ra dữ liệu và màn của chi nhánh mình, cả ở Hỏi AI lẫn Bàn giao", { ...O, given: "Cửa hàng chi nhánh Q1", steps: "Gõ khách q1, khách q2, nhà may hòa, vải, bán hàng, báo cáo, AO-01", expect: "Chỉ khách Q1 và màn chi nhánh; bấm mở đúng trong màn chi nhánh" }, async ({ s, page }) => {
  const { own } = await shop(s, null, D()), a = await mkAcc(s.base, own, { user: "cnq1", role: "branch", br: "b1" }), p = await vao(page, a.cookie); await p.run(() => T.until(() => T.q("#brw"), 8000, "màn chi nhánh"));
  const L = (await go(p, "khách q")).map((x) => x[0]); yes(L.includes("Khách Q1") && !L.includes("Khách Q2"), "khách " + L); for (const t of ["nhà may hòa", "vải", "ncc minh", "cửa hàng q2"]) eq(await go(p, t), [], t);
  await go(p, "khách q1"); has((await bam(p)).sh, /Khách Q1/, "mở khách"); eq((await go(p, "bán hàng"))[0]?.[0], "Bán hàng", "bán"); await bam(p); yes(await p.run(() => !!T.q("#bsw")), "form bán chi nhánh");
  await p.run(async () => { __ev("sheetDirty=false;close();brView('b1')"); await T.sl(300); }); eq((await go(p, "báo cáo"))[0]?.[0], "Báo cáo", "báo cáo"); await bam(p); eq(await p.run(() => T.q("#brw")?.dataset.cnt), "rep", "mở mục Báo cáo");
  await p.run(async () => { __ev("BRT='chat';brView('b1')"); await T.sl(400); }); const c = (await go(p, "xem AO-01 cho khách q1", "cnin")).map((x) => x[0]); yes(c.includes("AO-01 Hàng AO-01") && c.includes("Khách Q1"), "bàn giao chi nhánh " + c);
  await p.run(async () => { T.q("[data-cnsend]").click(); await T.sl(700); }); eq(await p.run(() => T.qa("#cnchat .cm .kptn").length), 2, "nút dưới tin");
});
