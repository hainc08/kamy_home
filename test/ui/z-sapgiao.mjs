// Nhân viên giao tìm mã, xem tồn và vị trí, lập phiếu sắp hàng không giá (CR-027)
import { tc, eq, has, yes, base, stock as st } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop } from "./c-quyen.mjs";

const O = { ...ON, raw: true };
const SEED = () => {
  const d = base();
  d.products["AO-01"] = { ...d.products["AO-01"], loc_main: "Kệ 3", loc_b1: "Tủ kính" };
  d.branches = { b1: { name: "Q1", createdAt: 1 } };
  d.bmoves = { x1: { br: "b1", type: "in", lines: [{ code: "AO-01", color: "Đen", size: "M", qty: 4 }], by: "x", at: 1 }, x2: { br: "b1", type: "out", lines: [{ code: "AO-01", color: "Đen", size: "M", qty: 1, unit: 150000 }], by: "x", at: 2 } };
  return d;
};
async function team(s) {
  const { own } = await shop(s, null, SEED());
  return { own, g: await mkAcc(s.base, own, { user: "giao1", name: "Bạn giao1", role: "ship" }) };
}
const viec = async (page, ck) => { const a = await page({ raw: true, cookie: ck }); await a.goto(); await a.run(() => T.until(() => T.q('[data-tab="kho"]'), 6000, "trang việc")); return a; };
const tab = (a, k) => a.run(async (k) => { await T.sel(`[data-tab="${k}"]`); await T.sl(200); }, k);
const rong = (p) => p.run(() => document.documentElement.scrollWidth - innerWidth);
// Mở form, thêm AO-01, gõ số vào ô màu, size
async function soan(a, cells, o = {}) {
  await a.run(async (cells, o) => {
    await T.sel('[data-a="pknew"]');
    if (o.online) await T.sel('[data-a="kenh"][data-v="online"]');
    if (!o.khong) await T.sel(`[data-a="kh"][data-v="${o.k || "k1"}"]`); // CR-042: khách bắt buộc
    T.set(await T.until(() => T.q('[data-k="pq"]'), 4000, "ô tìm mã"), "ao 01");
    await T.sel('[data-a="add"][data-code="AO-01"]');
    for (const [c, z, v] of cells) T.set(await T.until(() => T.q(`[data-k='${JSON.stringify(["n", "AO-01", c + "__" + z])}']`), 3000, "ô " + c + z), String(v));
    if (o.note) T.set(T.q('[data-k="note"]'), o.note);
  }, cells, o);
}
const luu = (a) => a.run(async () => { await T.sel('[data-a="save"]'); await T.until(() => !T.q('[data-a="save"]'), 5000, "đã lưu"); });

tc("SG-01", "CR-027 điều 1, 7", "Cao", "Nhân viên giao tìm mã: thấy số còn ở cửa hàng chính, chi nhánh, đang chuyển và vị trí; không thấy giá, không sửa được", { ...O, given: "AO-01 còn 30 ở cửa hàng chính (để Kệ 3), 3 ở Q1 (Tủ kính)", steps: "Nhân viên giao mở trang việc → Tìm mã → gõ “ao 01 den” → bấm AO-01", expect: "Hiện 30 cái cửa hàng chính, Q1 3 cái, vị trí Kệ 3 và Q1: Tủ kính; không có giá, không có ô nhập; số khớp app" }, async ({ s, page }) => {
  const t = await team(s), a = await viec(page, t.g.cookie);
  await tab(a, "kho");
  const r = await a.run(async () => {
    T.set(await T.until(() => T.q('[data-k="q"]'), 5000, "ô tìm"), "ao 01 den");
    await T.sel('[data-pd="AO-01"]');
    const d = await T.until(() => T.q('[data-detail="AO-01"]'), 3000, "chi tiết");
    return [T.text('[data-detail="AO-01"]'), d.querySelectorAll("input,textarea,select").length];
  });
  for (const re of [/Cửa hàng chính: 30 cái/, /Q1: 3 cái/, /Cửa hàng chính: Kệ 3/, /Q1: Tủ kính/]) has(r[0], re, "chi tiết");
  yes(!/200\.000|150\.000|100\.000|giá/i.test(r[0]), "lộ giá");
  eq(r[1], 0, "ô nhập trong phần xem");
  const p = await page({ cookie: t.own });
  eq(await p.run(async () => { await T.until(() => __ev("!!P['AO-01']") && __ev("BM.length===2"), 8000, "dữ liệu app"); return [__ev("total(P['AO-01'])"), __ev("brSum(brStock('b1')['AO-01'])")]; }), [30, 3], "số của app");
  yes((await rong(a)) <= 0, "tràn ngang");
});

tc("SG-02", "CR-027 điều 2, 3", "Cao", "Lập phiếu sắp hàng không giá; vượt số còn thì cảnh báo vẫn lưu; trang chủ của chủ shop hiện thanh báo ngay", { ...O, given: "Chủ shop đang mở trang chủ", steps: "Nhân viên giao → Sắp hàng → + Phiếu sắp hàng → Online, khách Khách Một, AO-01 Đen S 12, Trắng M 1 → Lưu", expect: "Báo không đủ hàng nhưng lưu được; phiếu không có giá, kho không đổi; trang chủ hiện “Có 1 phiếu sắp hàng chờ duyệt”, bấm vào mở danh sách" }, async ({ s, page }) => {
  const t = await team(s), p = await page({ cookie: t.own }), a = await viec(page, t.g.cookie);
  await p.run(() => T.until(() => __ev("!!P['AO-01']"), 8000, "app"));
  await tab(a, "pk");
  await soan(a, [["Đen", "S", 12], ["Trắng", "M", 1]], { online: 1, k: "k1", note: "khách lấy chiều" });
  has(await a.run(() => T.text("main")), /không đủ cho AO-01 Đen S, AO-01 Trắng M/, "cảnh báo");
  yes(!(await a.run(() => /giá|đ\b/.test(T.text(".gr")))), "ô giá");
  await luu(a);
  const pk = s.list("picks");
  eq(pk.length, 1, "số phiếu");
  eq([pk[0].reason, pk[0].partner, pk[0].status, pk[0].note, pk[0].lines.map((l) => [l.color, l.size, l.qty, "unit" in l])], ["online", "k1", "open", "khách lấy chiều", [["Đen", "S", 12, false], ["Trắng", "M", 1, false]]], "phiếu");
  eq(st(s), { "Đen__S": 10, "Đen__M": 20 }, "kho không đổi");
  has(await a.run(() => T.text("main")), /Chờ duyệt/, "trạng thái trên trang việc");
  await p.run(async () => { __ev("show('home')"); const b = await T.until(() => T.q("#kpxpick"), 5000, "thanh báo"); if (!/Có 1 phiếu sắp hàng chờ duyệt/.test(T.n(b))) throw new Error(T.n(b)); b.click(); await T.until(() => T.vis(T.q("#pkw")) && /Khách Một/.test(T.text("#pkl")), 4000, "danh sách phiếu sắp hàng"); });
});

tc("SG-03", "CR-027 điều 4, 5, 6", "Cao", "Người có quyền chuyển thành phiếu bán; trang việc báo “đã thành phiếu bán”, phiếu không sửa, hủy được nữa", { ...O, given: "Nhân viên giao đã lập phiếu sắp hàng AO-01 Đen S 2", steps: "Chủ shop đánh dấu phiếu đã chuyển thành phiếu bán; xem trang việc; gọi thẳng API sửa phiếu", expect: "Trang việc hiện câu báo và nhãn Đã thành phiếu bán, không còn nút Sửa, Hủy; server trả 409" }, async ({ s, page }) => {
  const t = await team(s), a = await viec(page, t.g.cookie);
  const r = await s.post("/api/viec/pick", { a: "new", reason: "store", partner: "k1", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 2 }] }, t.g.cookie);
  eq(r.status, 200, "lập phiếu");
  await tab(a, "pk");
  await a.run(() => T.until(() => T.q('[data-a="pked"]'), 4000, "nút Sửa"));
  const p = await page({ cookie: t.own });
  await p.run(async (id) => { await T.until(() => __ev("PK.length===1"), 8000, "phiếu ở app"); await __ev(`pickDone('${id}','m1')`); }, r.body.id);
  const x = await a.run(async () => { await T.until(() => /Đã thành phiếu bán/.test(T.text("main")), 5000, "nhãn mới"); return [T.text(".ping"), !!T.q('[data-a="pked"]'), !!T.q('[data-a="pkdel"]')]; });
  has(x[0], /đã thành phiếu bán/, "câu báo");
  eq(x.slice(1), [false, false], "nút Sửa, Hủy");
  eq((await s.post("/api/viec/pick", { a: "edit", id: r.body.id, reason: "store", partner: "k1", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 1 }] }, t.g.cookie)).status, 409, "server chặn sửa");
});

tc("SG-04", "CR-027 điều 6", "Cao", "Khi còn chờ duyệt, người lập sửa hoặc hủy được phiếu của mình; app cập nhật ngay", { ...O, given: "Nhân viên giao đã lập phiếu AO-01 Đen S 2", steps: "Bấm Sửa → đổi thành 5 → Lưu thay đổi; bấm Hủy phiếu → đồng ý", expect: "App thấy số 5 rồi phiếu biến mất; trang việc ghi Đã hủy; nhật ký hủy, xóa có phiếu này" }, async ({ s, page }) => {
  const t = await team(s), a = await viec(page, t.g.cookie), p = await page({ cookie: t.own });
  const id = (await s.post("/api/viec/pick", { a: "new", reason: "store", partner: "k1", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 2 }] }, t.g.cookie)).body.id;
  await tab(a, "pk");
  await a.run(async () => {
    await T.sel('[data-a="pked"]');
    T.set(await T.until(() => T.q(`[data-k='${JSON.stringify(["n", "AO-01", "Đen__S"])}']`), 4000, "ô số"), "5");
    await T.sel('[data-a="save"]'); await T.until(() => !T.q('[data-a="save"]'), 5000, "đã lưu");
  });
  await p.run(() => T.until(() => __ev("PK[0]?.lines?.[0]?.qty===5"), 5000, "app thấy số mới"));
  await a.run(async () => { window.confirm = () => true; await T.sel('[data-a="pkdel"]'); await T.until(() => /Đã hủy/.test(T.text("main")), 5000, "nhãn Đã hủy"); });
  await p.run(() => T.until(() => __ev("PK.length===0"), 5000, "app bỏ phiếu"));
  yes(s.list("logs").some((l) => l.kind === "pick" && l.data?.id === id), "nhật ký hủy, xóa");
});

tc("SG-05", "CR-027 điều 7", "Cao", "Quyền “Lập phiếu sắp hàng” của Nhân viên giao ở màn Nhân viên: mặc định bật, tắt thì trang việc ẩn nút, server chặn", { ...O, given: "Tài khoản giao1 mới tạo", steps: "Admin mở giao1 → bỏ tích Lập phiếu sắp hàng → Lưu quyền", expect: "Lúc đầu ô được tích; sau khi tắt, trang việc không còn nút + Phiếu sắp hàng, gọi API bị 403" }, async ({ s, page }) => {
  const t = await team(s), p = await page({ cookie: t.own });
  const on = await p.run(async (u) => { await T.acc(u); const i = await T.until(() => T.q('[data-blk="quyen"] [data-rt="s_pick"]'), 5000, "ô quyền"); const v = i.checked; T.set(i, false); await T.blk("quyen"); await T.toast(/Đã lưu quyền/); return v; }, t.g.uid);
  eq(on, true, "mặc định bật");
  const a = await viec(page, t.g.cookie);
  eq(await a.run(async () => { await T.sel('[data-tab="kho"]'); await T.sl(300); return [!!T.q('[data-tab="pk"]'), !!T.q('[data-a="pknew"]')]; }), [false, false], "tab, nút phiếu");
  eq((await s.post("/api/viec/pick", { a: "new", reason: "store", partner: "k1", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 1 }] }, t.g.cookie)).status, 403, "server chặn");
});

tc("SG-06", "CR-027 (bố cục)", "Vừa", "Điện thoại 360: phần tìm mã và form phiếu sắp hàng không tràn ngang, ô số đủ to để bấm", { ...O, given: "Màn rộng 360", steps: "Mở Tìm mã, xem AO-01; mở + Phiếu sắp hàng, thêm AO-01", expect: "Không cuộn ngang trang; ô số cao ít nhất 40px" }, async ({ s, page }) => {
  const t = await team(s), a = await viec(page, t.g.cookie);
  await a.vp({ width: 360, height: 780, deviceScaleFactor: 1, mobile: true });
  await tab(a, "kho");
  await a.run(async () => { T.set(await T.until(() => T.q('[data-k="q"]'), 5000, "ô tìm"), "AO"); await T.sel('[data-pd="AO-01"]'); });
  yes((await rong(a)) <= 0, "tràn ngang ở tìm mã");
  await tab(a, "pk");
  await soan(a, [["Đen", "S", 1]]);
  yes((await rong(a)) <= 0, "tràn ngang ở form");
  yes((await a.run(() => T.q(".gr input").getBoundingClientRect().height)) >= 40, "ô số nhỏ");
});

tc("SG-07", "CR-027 (soát lại)", "Cao", "Đang gõ tìm mã, đang tìm khách mà số tồn đổi ở máy khác: ô đang dùng không bị thay, khách vừa chọn còn nguyên", { ...O, given: "Nhân viên giao đang soạn phiếu, vừa chọn Khách Một, ô chọn khách còn đang được chọn", steps: "Chủ shop đổi số tồn AO-01; nhân viên gõ tiếp ở ô Tìm mã", expect: "Ô chọn khách vẫn là ô cũ, vẫn ghi Khách Một; gõ “ao” ra kết quả mà ô tìm không bị dựng lại; rời ô thì số còn mới hiện ra" }, async ({ s, page }) => {
  const t = await team(s), a = await viec(page, t.g.cookie);
  await tab(a, "pk");
  await soan(a, [["Đen", "S", 1]], { k: "k1" });
  await a.run(async () => { await T.sel('[data-a="khd"]'); window.__sel = T.q('[data-k="kq"]'); __sel.focus(); T.set(__sel, "khach"); });
  await s.post("/api/update", { c: "products", id: "AO-01", data: { stock: { "Đen__S": 7, "Đen__M": 20 } }, bulk: true }, t.own);
  await a.run(() => T.sl(2500));
  eq(await a.run(() => [document.contains(__sel), __sel.value]), [true, "khach"], "ô tìm khách");
  const r = await a.run(async () => { const i = T.q('[data-k="pq"]'); i.focus(); T.set(i, "ao"); await T.sl(100); const same = document.contains(i) && document.activeElement === i; i.blur(); await T.until(() => /còn 7/.test(T.text(".gr")), 4000, "số còn mới sau khi rời ô"); return [same, !!T.q('[data-a="add"][data-code="AO-01"]')]; });
  eq(r, [true, true], "ô tìm không bị dựng lại, có kết quả");
});
