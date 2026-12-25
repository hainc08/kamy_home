// CR-048: người giao ghi vị trí, ẩn phiếu đã xong. CR-049: người cắt tự cắt, phiếu chờ cắt ở chi tiết mã
import { tc, eq, has, yes } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop } from "./c-quyen.mjs";
import { DB, xong } from "./z-nguoicat.mjs";

const O = { ...ON, raw: true };
const team = async (s, db) => { const { own } = await shop(s, null, db), t = { own }; for (const [k, role] of [["giao", "ship"], ["cat", "cut"]]) t[k] = await mkAcc(s.base, own, { user: k, name: "Bạn " + k, role }); return t; };
const viec = async (page, c) => { const p = await page({ raw: true, cookie: c }); await p.goto(); await p.run(() => T.until(() => T.q(".st"), 8000, "trang việc")); return p; };

tc("VT-20", "CR-048", "Cao", "Nhân viên giao ghi vị trí để hàng của cửa hàng chính, không hỏi mật mã", { ...O, given: "AO-01 chưa ghi vị trí", steps: "Tìm mã AO-01, Ghi vị trí: Kệ 5 tầng 2, Lưu", expect: "Mã hàng có loc_main, không trường nào khác đổi; hiện ngay trên trang", vp: 360 }, async ({ s, page }) => {
  const t = await team(s, DB()), a = s.all("products")["AO-01"], p = await viec(page, t.giao.cookie);
  await p.run(async () => { await T.sel('[data-tab="kho"]'); await T.until(() => T.q('[data-k="q"]')); T.set('[data-k="q"]', "ao-01"); await T.sel('[data-pd="AO-01"]'); await T.sel('[data-a="vt"]'); T.set("#vt", "Kệ 5 tầng 2"); await T.sel('[data-a="vtok"]'); await T.until(() => !T.q("#vt") && /Kệ 5 tầng 2/.test(T.text("[data-detail]")), 5000, "vị trí mới"); });
  const { loc_main, updatedAt, ...b } = s.all("products")["AO-01"], { updatedAt: _, ...a0 } = a; eq(loc_main, "Kệ 5 tầng 2", "đã lưu"); eq(b, a0, "trường khác");
});
tc("VT-21", "CR-048", "Cao", "Trang người giao chỉ hiện phiếu chưa xong, có nút bật tắt, nhớ theo máy", { ...O, given: "Hai phiếu sắp hàng: một chờ duyệt, một đã thành phiếu bán", steps: "Mở Sắp hàng; bấm Hiện phiếu đã xong; tải lại trang", expect: "Đầu tiên chỉ có phiếu chờ; bấm thì đủ hai; tải lại vẫn đủ hai" }, async ({ s, page }) => {
  const t = await team(s, DB()), k = (st) => ({ status: st, by: t.giao.uid, byName: "g", at: 5, doneAt: 6, reason: "store", partner: "", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 1 }] });
  for (const [id, st] of [["p1", "open"], ["p2", "done"]]) await s.post("/api/set", { c: "picks", id, data: k(st), bulk: true }, t.own);
  const p = await viec(page, t.giao.cookie), dem = () => p.run(async () => { await T.until(() => T.q('[data-tab="pk"]')); await T.sel('[data-tab="pk"]'); await T.sl(200); return document.querySelectorAll("[data-pk]").length; });
  eq(await dem(), 1, "mặc định"); await p.run(async () => { await T.sel('[data-a="xem"]'); await T.sl(100); }); eq(await dem(), 2, "bật"); await p.goto(); eq(await dem(), 2, "tải lại");
});
tc("NG-20", "CR-049", "Cao", "Người cắt tự cắt hàng trực tiếp, xong là hoàn thành phiếu và trừ vải", { ...O, given: "Người cắt không có phiếu nào được giao", steps: "Cắt hàng trực tiếp, chọn AO-01 màu Đen, Bắt đầu cắt; chọn vải V1 1,2 m, điền 50, xác nhận", expect: "Phiếu cắt Đã cắt 50 cái, vải trừ 60 m, không thấy giá", vp: 360 }, async ({ s, page }) => {
  const d = DB(); d.cutords = {}; const t = await team(s, d), p = await viec(page, t.cat.cookie);
  await p.run(async () => { await T.sel('[data-a="tc"]'); await T.until(() => T.q("#tcq")); await T.sl(500); T.set("#tcq", "ao-01"); await T.sel('[data-a="tcadd"][data-code="AO-01"]'); await T.sel('[data-a="tcm"][data-v="Trắng"]'); });
  await p.run(() => { document.querySelector('[data-a="tcok"]').click(); }); await new Promise((r) => setTimeout(r, 1500));
  await p.run(() => T.until(() => T.q("#msave") && document.querySelectorAll("#mlines input").length, 15000, "màn cắt"));
  await p.run(async () => { await T.sl(500); const i = [...document.querySelectorAll("#mlines input")].find((x) => x.dataset.k === "AO-01|Đen|CUT"); if (!i) throw new Error("thiếu ô Đen: " + T.text("#mlines")); T.set(i, 50); await T.sl(200); __ev("PRD.cfab={'AO-01|Đen':[{f:'V1',fc:''}]};cfSync();PRD.fper={V1:{'AO-01':'1,2'}};PRD.froll={V1:['b1:0:0']};renderProd()"); await T.sl(300); });
  const txt = await xong(p);
  yes(!/41[.]?234|40[.]?111|88[.]?777/.test(txt), "lộ giá: " + txt);
  for (let i = 0; i < 60 && s.list("cutords")[0]?.status !== "done"; i++) await new Promise((r) => setTimeout(r, 200));
  const k = s.list("cutords")[0]; eq([k.status, k.cut, s.list("mprod").length, s.all("mats").V1.stock], ["done", [{ code: "AO-01", color: "Đen", qty: 50 }], 1, 300], "phiếu, vải");
});
tc("NG-21", "CR-049", "Vừa", "Người cắt bỏ phiếu tự lập; phiếu đã xong chỉ hiện khi bật", { ...O, given: "Người cắt có một phiếu đã cắt xong", steps: "Tự lập phiếu rồi Bỏ phiếu", expect: "Phiếu về Đã xóa, không trừ vải; phiếu đã xong ẩn, bấm thì hiện" }, async ({ s, page }) => {
  const d = DB(), t = await team(s, d); await s.post("/api/set", { c: "cutords", id: "k9", data: { ...d.cutords.k1, status: "done", doneBy: t.cat.uid, doneAt: 9, cut: [{ code: "AO-01", color: "Đen", qty: 7 }] }, bulk: true }, t.own);
  await s.post("/api/viec/tucat", { a: "new", id: "abcdefghij0123456789", lines: [{ code: "AO-01", color: "Đen" }] }, t.cat.cookie);
  const p = await viec(page, t.cat.cookie), r = await p.run(async () => { window.confirm = () => true; const a = document.querySelectorAll("[data-done]").length; await T.sel('[data-a="bo"]'); await T.until(() => !T.q('[data-a="bo"]'), 5000, "bỏ phiếu"); await T.sel('[data-a="xem"]'); await T.sl(100); return [a, document.querySelectorAll("[data-done]").length]; });
  eq(r, [0, 1], "ẩn, hiện"); eq([s.all("cutords").abcdefghij0123456789.status, s.all("mats").V1.stock], ["deleted", 360], "đã bỏ");
});
tc("NG-22", "CR-049", "Cao", "Xem mã hàng có mục Phiếu chờ cắt: mở để giao, lập phiếu mới cho mã đó", { ...O, given: "Phiếu k1 chưa giao ai", steps: "Mở AO-01; bấm phiếu chờ cắt; mở lại AO-01, bấm Lập phiếu cắt mã này", expect: "Phiếu hiện chưa giao người cắt; mở ra có ô chọn người cắt; màn tạo phiếu đã có sẵn AO-01" }, async ({ s, page }) => {
  const t = await team(s, DB()), p = await page({ cookie: t.own });
  const r = await p.run(async () => { await T.until(() => { try { return __ev("CO.length===1&&!!P['AO-01']"); } catch { return false; } }, 8000); __ev("openProduct('AO-01')"); await T.until(() => T.q("#kpcho")); const a = T.text("#kpcho"); await T.sel("#kpcho [data-kptco]"); await T.until(() => T.q("[data-kpjob] select"), 5000, "ô người cắt"); __ev("close();openProduct('AO-01')"); await T.until(() => T.q("[data-kptnew]")); await T.sel("[data-kptnew]"); await T.until(() => document.querySelector("#mlines input"), 5000, "bảng màu"); return [a, __ev("[PRD.codes,!!PRD.cord,PRD.cord?.id]"), T.text("#v-phieu>h2")]; });
  has(r[0], /Phiếu chờ cắt \(1\).*150 cái.*chưa giao người cắt/, "mục"); eq(r[1], [["AO-01"], true, null], "phiếu mới"); has(r[2], "Tạo phiếu cắt hàng", "tiêu đề");
});
