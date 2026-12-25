// CR-056: màn báo cắt tự chọn lại vải, định mức để trống cho người cắt điền
import { tc, eq, has, yes } from "./tc.mjs";
import { DB, O, team, give, mo, so, xong } from "./z-nguoicat.mjs";

const nho = (o = {}) => { const d = DB(o); d.products["AO-01"].cfab = { Đen: [{ f: "V1", fc: "" }], Trắng: [{ f: "V1", fc: "" }] }; d.bom["AO-01"].mats.push({ mat: "V1", qty: 1.4 }); return d; };
const o = (p) => p.run(() => [...document.querySelectorAll("#mlines input[data-fper]")].map((i) => [i.dataset.fper, i.value, T.n(i.parentElement)]));
const kho = async (page, t, f) => { const q = await page({ cookie: t.kho.cookie }); await q.run(() => T.until(() => { try { return __ev("INV_FULL&&!!P['AO-01']&&!!MATS.V1"); } catch { return false; } }, 8000, "app")); return q; };

tc("DM-01", "Yêu cầu 46", "Cao", "Người cắt mở phiếu: vải có sẵn, định mức để trống; chưa điền thì không xác nhận được", { ...O, given: "Phiếu ghi V1, dự tính 1,2 m", steps: "Mở phiếu, bấm Tiếp tục khi chưa điền; điền 1,25 rồi xác nhận", expect: "Ô định mức trống, có ghi số trước 1,2; báo chưa điền; phiếu lưu định mức 1,25" }, async ({ s, page }) => {
  const t = await team(s, nho()); await give(s, t, "k1", "cat1"); const p = await mo(page, t), a = await o(p);
  yes(a.length > 0, "không có ô định mức"); eq(a.filter((x) => x[1]), [], "ô phải trống"); has(a[0][2], /1,2/, "số trước để tham khảo"); has(await p.run(() => T.text("#mlines")), /V1/, "vải có sẵn");
  await so(p, 98, 50, {}); const b = await p.run(async () => { await T.sel("#msave"); await T.sl(500); return [T.toasts.map((x) => x.s).join("|"), !!T.q("#sh [data-mok]")]; });
  has(b[0], /chưa điền vải tiêu hao/, "báo thiếu"); eq(b[1], false, "vẫn mở hộp xác nhận"); eq(s.list("mprod").length, 0, "chưa ghi");
  await so(p, 98, 50, { V1: "1,25" }); await xong(p); for (let i = 0; i < 40 && !s.list("mprod").length; i++) await new Promise((r) => setTimeout(r, 200));
  eq(s.list("mprod").map((x) => [x.fper.V1["AO-01"], x.fbal.V1.per["AO-01"]]), [[1.25, 1.25]], "định mức lưu");
});
tc("DM-02", "Yêu cầu 46", "Cao", "Thủ kho cắt lần tiếp theo: tự có vải lần gần nhất; đổi vải thì nhớ vải mới; định mức luôn phải điền", { ...O, given: "AO-01 đã nhớ vải V1, định mức cũ 1,4", steps: "Tạo phiếu cắt, thêm AO-01; đổi màu Đen sang V2; lưu; mở phiếu khác", expect: "V1 tự có; lần sau Đen là V2, Trắng là V1; khi báo cắt định mức trống" }, async ({ s, page }) => {
  const d = nho(); d.mats.V2 = { ...d.mats.V1, code: "V2", name: "Kate", stock: 0 }; const t = await team(s, d), q = await kho(page, t);
  const r = await q.run(async () => {
    const f = () => ["Đen", "Trắng"].map((c) => __ev(`(cfGet('AO-01','${c}')||[]).map(x=>x.f).join()`)), out = [];
    await __ev("coEdit(null)"); await T.sl(300); __ev("mAdd('AO-01')"); await T.sl(400); out.push(f());
    __ev("PRD.cfab['AO-01|Đen']=[{f:'V2',fc:''}];cfSync();renderProd()"); T.set([...document.querySelectorAll("#mlines input")].find((x) => x.dataset.k === "AO-01|Đen|CUT"), 20); await T.sl(300); __ev("cfRemember()"); await T.sl(1500);
    return out;
  });
  await q.goto(); r.push(...await q.run(async () => {
    const f = () => ["Đen", "Trắng"].map((c) => __ev(`(cfGet('AO-01','${c}')||[]).map(x=>x.f).join()`)), out = [];
    await T.until(() => { try { return __ev("INV_FULL&&!!P['AO-01']&&!!MATS.V1"); } catch { return false; } }, 8000, "app"); await __ev("coEdit(null)"); await T.sl(300); __ev("mAdd('AO-01')"); await T.sl(400); out.push(f());
    __ev("PRD.cord=null;PRD.cdone='x';renderProd()"); await T.sl(400); out.push([...document.querySelectorAll("#mlines input[data-fper]")].map((i) => i.value).join("")); return out;
  }));
  eq(r, [["V1", "V1"], ["V2", "V1"], ""], "vải tự có, định mức trống"); eq(s.all("products")["AO-01"].cfab.Đen, [{ f: "V2", fc: "" }], "nhớ vải mới");
});
tc("DM-03", "Yêu cầu 46", "Cao", "Phiếu người cắt tự lập (chưa ghi vải): mở ra vẫn tự có vải đã nhớ", { ...O, given: "Phiếu không ghi vải; AO-01 nhớ V1", steps: "Người cắt mở phiếu", expect: "Hai màu đều có V1, định mức trống" }, async ({ s, page }) => {
  const d = nho(); Object.assign(d.cutords.k1, { fabs: [], fper: {}, froll: {} }); const t = await team(s, d); await give(s, t, "k1", "cat1"); const p = await mo(page, t);
  eq(await p.run(() => ["Đen", "Trắng"].map((c) => __ev(`(cfGet('AO-01','${c}')||[]).map(x=>x.f).join()`))), ["V1", "V1"], "vải"); eq((await o(p)).filter((x) => x[1]), [], "định mức trống");
});
tc("DM-04", "Yêu cầu 46", "Cao", "Hai màu hai vải: điền một ô vẫn chưa đủ; server cũng chặn phiếu thiếu định mức", { ...O, okErr: /422/, given: "Đen dùng V1, Trắng dùng V2", steps: "Chỉ điền định mức V1, bấm Tiếp tục; gửi thẳng phiếu thiếu lên server", expect: "Báo thiếu, không mở hộp xác nhận; server trả 422" }, async ({ s, page }) => {
  const d = nho(); d.mats.V2 = { ...d.mats.V1, code: "V2", name: "Kate", stock: 50 }; Object.assign(d.cutords.k1, { fabs: ["V1", "V2"], fper: { V1: { "AO-01": 1.2 }, V2: { "AO-01": 1.1 } }, froll: {}, cfab: { "AO-01|Đen": [{ f: "V1", fc: "" }], "AO-01|Trắng": [{ f: "V2", fc: "" }] } });
  const t = await team(s, d); await give(s, t, "k1", "cat1"); const p = await mo(page, t); await so(p, 98, 50, { V1: "1,2" });
  const b = await p.run(async () => { await T.sel("#msave"); await T.sl(500); return [T.toasts.map((x) => x.s).join("|"), !!T.q("#sh [data-mok]") || !!T.ov2()]; }); has(b[0], /chưa điền vải tiêu hao/, "báo thiếu"); eq(b[1], false, "hộp xác nhận");
  const L = [{ code: "AO-01", color: "Trắng", to: "CUT", qty: 5 }], doc = (per) => ({ op: "in", stage: "cat", from: "", at: Date.now(), by: t.kho.uid, byName: "Kho", lines: L, cfab: { "AO-01|Trắng": [{ f: "V2", fc: "" }] }, fabs: ["V2"], fper: { V2: per } });
  eq((await s.post("/api/set", { c: "mprod", id: "thieu1", data: doc({}) }, t.kho.cookie)).status, 422, "thủ kho gửi thiếu"); eq((await s.post("/api/set", { c: "mprod", id: "du1", data: doc({ "AO-01": 1.1 }) }, t.kho.cookie)).status, 200, "đủ thì nhận");
});
tc("DM-05", "Yêu cầu 46", "TB", "Shop sửa phiếu lúc người cắt đang điền: định mức đã gõ còn nguyên", { ...O, given: "Người cắt đã gõ 1,25", steps: "Shop đổi ghi chú phiếu", expect: "Ô định mức vẫn 1,25" }, async ({ s, page }) => {
  const t = await team(s, nho()); await give(s, t, "k1", "cat1"); const p = await mo(page, t, "cat1"); await so(p, 98, 50, { V1: "1,25" });
  eq((await s.post("/api/update", { c: "cutords", id: "k1", data: { note: "Cắt kỹ", editedAt: Date.now() }, bulk: true }, t.own)).status, 200, "sửa phiếu"); await p.run(() => T.until(() => T.toasts.some((x) => /vừa sửa phiếu/.test(x.s)), 6000, "báo phiếu đổi")); await p.run(() => T.sl(300));
  eq([...new Set((await o(p)).map((x) => x[1]))], ["1,25"], "định mức");
});
