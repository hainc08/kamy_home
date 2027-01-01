// Việc đang chờ thành từng dòng trong luồng tin Bàn giao (CR-115, docs/spec/06 mục 6.4)
import { tc, eq, yes, has, base, units } from "./tc.mjs";
import { ON, shop, SALES, only } from "./c-quyen.mjs";

const CR = "CR-115", T0 = Date.now() - 36e5, B = { by: "x", byName: "Demo" }, l = (q, o = {}) => ({ code: "AO-01", color: "Đen", size: "S", qty: q, ...o });
const DB = () => ({
  ...base({ "Đen__S": 50 }), ...units, branches: { b1: { name: "Cửa hàng Q1", at: 1 } },
  cutords: { c1: { lines: [l(30)], note: "", status: "open", at: T0 + 1000, hist: [], ...B }, c2: { lines: [l(9)], status: "done", at: T0, hist: [], ...B } },
  ships: { s1: { lines: [l(12, { unit: 0 })], note: "", status: "open", dist: {}, picks: [], at: T0 + 3000, hist: [], ...B } },
  picks: { p1: { partner: "k1", reason: "store", lines: [l(5, { unit: 200000 })], status: "open", at: T0 + 5000, ...B }, p2: { partner: "k2", reason: "store", lines: [l(1, { unit: 200000 })], status: "done", at: T0, ...B }, pb: { pbr: "b1", partner: "", lines: [l(3, { unit: 200000 })], status: "open", at: T0 + 5500, ...B } },
  chat: { a: { text: "Nhớ khóa cửa", name: "Lan", role: "staff", at: T0 + 2000, by: "x" }, m: { text: "✂️ Phiếu cắt hàng mới PC1: AO-01 · 30 cái. Người cắt mở Bàn giao › Phiếu cắt hàng để báo đã cắt và chuyển giao.", name: "Lan", role: "staff", at: T0 + 1001, by: "x" }, z: { text: "Mai hàng về", name: "Lan", role: "staff", at: T0 + 4000, by: "x" } },
});
const san = (p) => p.run(async () => { await T.until(() => __ev("!!P['AO-01']&&loaded&&PK.length>1&&CM.length>2"), 8000, "app"); show("chat"); await T.until(() => T.qa("#clist .tinv").length >= 3, 6000, "dòng việc"); });
const luong = (p) => p.run(() => T.qa("#clist > .tinv, #clist > .cm").map((e) => (e.classList.contains("tinv") ? e.dataset.tinv.split("|").slice(0, 2).join(":") : T.n(e.querySelector(".ct")))));

for (const vp of ["phone", "pc"]) tc("TVB-01" + (vp === "pc" ? "b" : "a"), CR, "Cao", `Bàn giao: mỗi việc đang chờ một dòng có giờ, xen đúng thứ tự với tin nhắn, bấm mở thẳng phiếu${vp === "pc" ? " (máy tính)" : ""}`, { vp, seed: DB(), given: "1 phiếu cắt, 1 phiếu trở hàng, 1 phiếu sắp hàng chờ; 2 phiếu đã xong; 2 tin nhắn thường, 1 tin app tự gửi", steps: "Mở Bàn giao; bấm từng dòng", expect: "3 dòng việc, không có phiếu đã xong, không có tin trùng; bấm ra đúng phiếu" }, async ({ p }) => {
  await san(p); eq(await luong(p), ["co:c1", "Nhớ khóa cửa", "sh:s1", "Mai hàng về", "pk:p1"], "thứ tự"); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/tv-${vp}.png`);
  const r = await p.run(() => T.qa("#clist .tinv").map((e) => [/^\d\d:\d\d$/.test(T.n(e.querySelector("time"))), e.getBoundingClientRect().height <= 60, e.getBoundingClientRect().height >= 44, e.scrollWidth <= e.clientWidth + 1])); eq(r, Array(3).fill([true, true, true, true]), "một dòng, có giờ");
  for (const [k, rx] of [["co", /30/], ["sh", /12/], ["pk", /Khách Một/]]) has(await p.run(async (k) => { T.q(`#clist [data-tinv^="${k}|"]`).click(); await T.until(() => T.q("#ov.on"), 4000, "mở phiếu"); await T.sl(400); const t = T.text("#sh"); __ev("sheetDirty=false;close()"); await T.sl(200); return t; }, k), rx, "phiếu " + k);
});
tc("TVB-02", CR, "Cao", "Phiếu làm xong ở máy khác thì dòng tự ẩn, phiếu mới thì tự hiện, chữ đang gõ còn nguyên", { seed: DB(), given: "Đang mở Bàn giao, gõ dở tin nhắn", steps: "Máy khác báo đã cắt, bán xong phiếu sắp hàng, lập phiếu cắt mới", expect: "Chỉ còn phiếu đang chờ" }, async ({ s, p }) => {
  await san(p); await p.run(() => T.set("#cin", "đang viết dở")); const u = (c, id, data) => s.post("/api/update", { c, id, data, bulk: true });
  eq([(await u("cutords", "c1", { status: "done" })).status, (await u("picks", "p1", { status: "done" })).status, (await s.post("/api/set", { c: "cutords", id: "c9", data: { lines: [l(7)], note: "", status: "open", at: Date.now(), hist: [], ...B }, bulk: true })).status], [200, 200, 200], "ghi");
  await p.run(() => T.until(() => T.qa("#clist .tinv").map((e) => e.dataset.tinv.slice(0, 5)).join() === "sh|s1,co|c9", 6000, "tự cập nhật")); eq(await p.run(() => document.querySelector("#cin").value), "đang viết dở", "chữ đang gõ");
  await p.run(async () => { T.set("#cq", "7 cai"); await T.sl(200); }); eq(await luong(p), ["co:c9"], "tìm");
});
tc("TVB-03", CR, "Cao", "Nhân viên chỉ thấy việc của quyền mình", { ...ON, raw: true, ms: 60000, given: "Nhân viên chỉ có quyền xem sản xuất và bàn giao", steps: "Mở Bàn giao", expect: "Chỉ có phiếu cắt; tin về phiếu cắt không lặp" }, async ({ s, page }) => {
  const { nv } = await shop(s, only("m_view", "c_view"), DB()), p = await page({ cookie: nv }); await p.run(async () => { await T.until(() => __ev("!!P['AO-01']&&permReady&&CM.length>2"), 8000, "app"); show("chat"); await T.until(() => T.q("#clist .tinv"), 6000, "dòng việc"); await T.sl(1800); });
  eq((await luong(p)).filter((x) => /^\w\w:/.test(x)), ["co:c1"], "việc");
});
tc("TVB-04", CR, "Cao", "Bàn giao chi nhánh: phiếu chuyển tới và phiếu sắp hàng của chi nhánh thành dòng; nhận xong thì ẩn, việc sang cửa hàng chính", { seed: DB(), ms: 60000, given: "Chuyển 10 cái sang Q1", steps: "Mở Bàn giao Q1, bấm dòng, chi nhánh xác nhận", expect: "Dòng mất ở Q1, hiện ở cửa hàng chính" }, async ({ s, p }) => {
  await san(p); eq((await s.post("/api/transfer", { a: "create", id: "xf1", type: "in", br: "b1", dest: "", lines: [l(10, { unit: 0, cost: 100000 })], note: "", fee: 0, feeM: "cash" })).status, 200, "chuyển");
  const q1 = () => p.run(() => T.qa("#cnchat .tinv").map((e) => e.dataset.tinv)); await p.run(async () => { await T.until(() => __ev("!!BRS.b1"), 6000, "chi nhánh"); __ev("BRT='chat';brView('b1')"); await T.until(() => T.qa("#cnchat .tinv").length === 2, 6000, "hai dòng"); }); eq(await q1(), ["cp|pb|", "xf|xf1|b1"], "Q1"); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/tv-cn.png`);
  has(await p.run(async () => { T.q('#cnchat [data-tinv^="xf|"]').click(); await T.until(() => T.q("#kpxd"), 4000, "phiếu chuyển"); return T.text("#kpxd"); }), /Chờ chi nhánh duyệt/, "phiếu");
  eq((await s.post("/api/transfer", { a: "accept", id: "xf1", st: "wait_br", recv: [l(10)], lines: [l(10)] })).status, 200, "nhận"); await p.run(async () => { await T.sl(500); __ev("BRT='chat';brView('b1')"); await T.sl(1800); }); eq(await q1(), ["cp|pb|"], "Q1 sau khi nhận");
  await p.run(async () => { __ev("close()"); show("chat"); await T.until(() => T.q('#clist [data-tinv^="xf|xf1"]'), 6000, "sang cửa hàng chính"); });
});
tc("TVB-05", CR, "Cao", "Đơn giao chờ xác nhận và phiếu thừa thiếu chưa xác định cũng thành dòng, bấm mở đúng màn", { given: "Một đơn giao 4 cái đã giao xong chờ xác nhận; hoàn thiện nhập kho thiếu 3 cái chưa chia trách nhiệm", steps: "Mở Bàn giao, bấm từng dòng; chia xong phần thiếu", expect: "Hai dòng, đơn giao không lặp với phiếu sắp hàng; chia xong thì dòng mất", seed: { ...DB(), cutords: {}, ships: {},
  delis: { p1: { st: "wait", to: "g1", toName: "Tuấn", partner: "k1", lines: [l(4, { need: 5 })], hold: [l(4)], at: T0 + 5000, hist: [{ a: "done", at: T0 + 6000 }] } },
  mprod: { g: { op: "give", from: "CUT", to: "h1", lines: [{ code: "AO-01", color: "Đen", qty: 20 }], at: T0 + 100, nv: 1, ...B }, n: { op: "done", from: "h1", dcw: 1, lines: [{ code: "AO-01", color: "Đen", qty: 17, to: "SHOP" }, { code: "AO-01", color: "Đen", qty: 3, to: "LOSS" }], at: T0 + 7000, nv: 1, ...B } } } }, async ({ s, p }) => {
  await p.run(async () => { await T.until(() => __ev("!!P['AO-01']&&loaded&&PK.length>1"), 8000, "app"); show("chat"); await T.until(() => T.qa("#clist .tinv").length >= 2, 6000, "dòng việc"); await T.sl(1800); });
  eq((await luong(p)).filter((x) => /^\w\w:/.test(x)), ["gh:p1", "dc:n"], "việc"); has(await p.run(() => T.text("#clist")), /4 cái · Khách Một[^]*3 cái · AO-01 Đen/, "nội dung");
  for (const [k, sel] of [["gh", "#kpgh"], ["dc", "#sh .kpdcp"]]) await p.run(async (k, sel) => { T.q(`#clist [data-tinv^="${k}|"]`).click(); await T.until(() => T.q(sel), 4000, "mở " + k); __ev("sheetDirty=false;close()"); await T.sl(200); }, k, sel);
  const r = await s.post("/api/doichieu", { id: "n", rows: [{ kind: "thieu", code: "AO-01", color: "Đen", shares: [{ to: "shop", qty: 3, t: "mat" }] }] }); eq(r.status, 200, JSON.stringify(r.body));
  await p.run(() => T.until(() => !T.q('#clist [data-tinv^="dc|"]'), 6000, "dòng đối chiếu tự ẩn"));
});
