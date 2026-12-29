// Kho, mã hàng, phiếu nhập xuất, phiếu sắp hàng, đơn hàng (docs/spec/01)
import { tc, eq, has, yes, nz, stock as st, base, prod, move } from "./tc.mjs";

const newCode = (p, o) => p.run(async (o) => {
  await T.click("+ Tạo mã"); T.set("#fcode", o.code); T.set("#fname", o.name || "Áo thử");
  if (o.cost) T.set("#fcost", o.cost); if (o.price) T.set("#fprice", o.price);
  for (const c of o.colors || []) { T.set("#fcolx", c); await T.sel("#fcoladd"); }
  if (o.sizes) for (;;) { const i = [...document.querySelectorAll("#v-them [data-zi]")].find((x) => !o.sizes.includes(x.value)); if (!i) break; document.querySelector(`#v-them [data-zdel="${i.dataset.zi}"]`).click(); await T.asks(1, 80); }
  await T.sl(100);
  for (const [k, v] of Object.entries(o.stock || {})) { const [c, z] = k.split("|"); T.set(T.cell("#v-them", c, z), v); }
  await T.sel("#fsave"); const asks = await T.asks(2); await T.sl(300);
  await T.until(() => !T.q("#fsave").disabled, 4000, "lưu xong").catch(() => {}); const ag = T.q('#kpagain [data-a="home"]'); if (ag) { ag.click(); await T.sl(150); } // CR-008: hộp hỏi tạo mã tiếp
  return { asks, t: T.toasts.map((x) => x.s).join("|") };
}, o);
const adj = (p, cells, count) => p.run(async (cells, count) => {
  __ev("adjust('AO-01')"); if (count) await T.sel("#sh [data-acnt]");
  for (const [k, v] of Object.entries(cells)) { const [c, z] = k.split("|"); T.set(T.cell("#sh", c, z), v); }
  const b = document.querySelector("#sh [data-y]"), off = b.disabled; b.click(); await T.sl(400);
  return { off, t: T.text("#sh") + T.toasts.map((x) => x.s).join("|"), box: document.querySelector(".kpbox")?.innerText || "" };
}, cells, count);

tc("KHO-01", "US-SP-01, BR-SP-01", "Cao", "Tạo mã có màu, size và tồn ban đầu", { given: "Chưa có mã hàng", steps: "Kho → + Tạo mã → mã “ao 01”, màu Đen, Trắng, size S, M, giá vốn 100.000, tồn Đen S = 5 → Lưu", expect: "Mã lưu là AO-01, tồn Đen S = 5, có 1 phiếu nhập ban đầu 5 cái" }, async ({ s, p }) => {
  await newCode(p, { code: "ao 01", colors: ["Đen", "Trắng"], sizes: ["S", "M"], cost: 100000, price: 200000, stock: { "Đen|S": 5 } });
  yes(s.all("products")["AO-01"], "không có mã AO-01"); eq(nz(st(s)), { "Đen__S": 5 }, "tồn");
  const m = s.list("moves"); eq([m.length, m[0]?.type, m[0]?.reason, m[0]?.lines[0].qty, m[0]?.lines[0].unit], [1, "in", "init", 5, 100000], "phiếu ban đầu");
});
tc("KHO-02", "US-SP-01, CR-006 A", "Cao", "Không cho tạo trùng mã", { given: "Đã có AO-01", steps: "Tạo mã mới cũng tên AO-01, bấm Lưu", expect: "Báo ngay dưới ô mã, nút Lưu khóa, mã cũ không đổi", seed: base() }, async ({ s, p }) => {
  const r = await p.run(async () => { await T.click("+ Tạo mã"); T.set("#fcode", "AO-01"); T.set("#fname", "Áo thử"); await T.sl(150); document.querySelector("#fsave").click(); await T.sl(300); return { t: T.text("#v-them .kpdup"), off: document.querySelector("#fsave").disabled }; });
  has(r.t, "Mã AO-01 đã có", "câu báo"); eq([r.off, s.all("products")["AO-01"].name, s.list("products").length], [true, "Hàng AO-01", 1], "nút khóa, mã cũ");
});
tc("KHO-03", "BR-SP-01", "Vừa", "Chặn mã có ký tự lạ và mã không có màu", { given: "Form tạo mã", steps: "Lưu mã “ÁO/1”; lưu mã A02 không có màu", expect: "Báo lỗi mã; báo “Cần ít nhất 1 màu”; không lưu gì" }, async ({ s, p, page }) => {
  await newCode(p, { code: "ÁO/1", colors: ["Đen"] }); has(await p.run(() => T.text("#v-them .kpdup")), /không dùng được: Á {1,2}\//, "báo mã sai"); eq(await p.run(() => document.querySelector("#fsave").disabled), true, "nút Lưu"); // CR-046: báo ngay dưới ô
  has((await newCode(await page(), { code: "A02" })).t, /Cần ít nhất 1 màu/, "báo thiếu màu"); eq(s.list("products").length, 0, "số mã");
});
tc("KHO-04", "US-SP-02, BR-SP-03, CR-016", "Cao", "Mã hết hàng thì đổi được mã, phiếu cũ đổi theo", { given: "AO-01 tồn 0 mọi nơi, có 3 phiếu", steps: "Sửa AO-01 → đổi thành AO-99 → Lưu → đồng ý", expect: "Còn AO-99, không còn AO-01, 3 phiếu hiện AO-99", seed: { ...base({}), moves: { a: move("in", [["Đen", "S", 5, 100000]]), b: move("out", [["Đen", "S", 4, 200000]]), c: move("out", [["Đen", "S", 1, 200000]]) } } }, async ({ s, p }) => {
  const a = await p.run(async () => { await T.has("MV.length===3"); __ev("editProduct('AO-01')"); await T.sl(200); if (T.q("#fcode").readOnly) throw new Error("ô mã bị khóa dù hết hàng"); T.set("#fcode", "AO-99"); await T.sel("#fsave"); const a = await T.asks(3); await T.sl(500); return a; });
  has(a.join("|"), /Đổi mã AO-01 thành AO-99/, "câu hỏi");
  const P = s.all("products"); yes(P["AO-99"] && !P["AO-01"], "mã chưa đổi: " + Object.keys(P)); eq(s.list("moves").map((m) => m.lines[0].code), ["AO-99", "AO-99", "AO-99"], "mã trên phiếu");
});
tc("KHO-05", "BR-SP-02, CR-016", "Vừa", "Bấm Xóa màu, Xóa size đang còn hàng thì bị chặn; màu hết hàng xóa được", { given: "Đen size S 10, M 20; Trắng 0", steps: "Sửa AO-01 → bấm xóa màu Đen, xóa size M; xóa màu Trắng → Lưu", expect: "Đen và M bị chặn, báo còn ở đâu, không hỏi; Trắng xóa được, tồn giữ nguyên", seed: base() }, async ({ s, p }) => {
  const a = await p.run(async () => { __ev("editProduct('AO-01')"); await T.sl(200); T.q('#fcl [data-cdel="0"]').click(); await T.toast(/màu Đen còn hàng \(kho tổng 30\)/); const n = __ev("fCol.length"); T.q('#fszl [data-zdel="1"]').click(); await T.toast(/size M còn hàng \(kho tổng 20\)/); const m = __ev("fSz.length"); T.q('#fcl [data-cdel="1"]').click(); await T.asks(2); await T.sel("#fsave"); await T.asks(2); await T.sl(400); return [n, m]; });
  eq(a, [2, 2], "form giữ nguyên"); eq([s.all("products")["AO-01"].colors, nz(st(s))], [["Đen"], { "Đen__S": 10, "Đen__M": 20 }], "màu, tồn");
});
tc("KHO-06", "BR-SP-04, CR-016", "Cao", "Không xóa được mã, chỉ dừng kinh doanh và kinh doanh lại", { given: "AO-01 tồn 30", steps: "Chi tiết mã → Dừng kinh doanh; thử nhập thêm, bán 1 cái; Kinh doanh lại", expect: "Không có nút Xóa mã; mã còn, tồn 30, có nhãn; không nhập thêm được, bán được; mở lại thì nhập được", seed: base() }, async ({ s, p }) => {
  const nut = () => p.run(async () => { __ev("close();openProduct('AO-01')"); await T.sl(150); const b = T.q("#sh [data-delp]"), t = [T.n(b), T.text("#sh h2")]; b.click(); const a = await T.asks(2); await T.sl(500); return [...t, a.join("|")]; });
  const a = await nut(); eq(a[0], "Dừng kinh doanh", "nút"); has(a[2], /kho tổng 30/, "câu hỏi"); eq([!!s.all("products")["AO-01"].stop, nz(st(s))], [true, { "Đen__S": 10, "Đen__M": 20 }], "đã dừng, tồn giữ nguyên");
  const n = await p.run(async () => { const o = {}; o.nhan = T.text("#list [data-open='AO-01']"); __ev("PL.length=0;setType('in');addLine('AO-01')"); await T.toast(/đã dừng kinh doanh/); o.in = __ev("PL.length"); __ev("setType('out');addLine('AO-01')"); o.out = __ev("PL.length"); __ev("PL.length=0;renderPhieu()"); return o; });
  has(n.nhan, /Dừng kinh doanh/, "nhãn ở kho"); eq([n.in, n.out], [0, 1], "nhập bị chặn, bán được");
  const b = await nut(); eq(b[0], "Kinh doanh lại", "nút mở lại"); has(b[1], /Dừng kinh doanh/, "nhãn ở chi tiết"); eq(!!s.all("products")["AO-01"].stop, false, "mở lại"); eq(await p.run(() => { __ev("setType('in');addLine('AO-01')"); return __ev("PL.length"); }), 1, "nhập được");
});
tc("KHO-07", "1.2 Bộ lọc nhanh", "Vừa", "Ô số liệu và bộ lọc Hết hàng, Sắp hết", { given: "3 mã: tồn 0, 5 và 60", steps: "Mở Kho; bấm ô “mã đã hết hàng”; bấm ô “mã sắp hết”", expect: "3 mã, 65 sản phẩm; hết hàng ra H0; sắp hết ra H5", seed: { products: { H0: prod("H0"), H5: prod("H5", { stock: { "Đen__S": 5 } }), H60: prod("H60", { stock: { "Đen__S": 60 } }) } } }, async ({ page }) => {
  const f = async (k) => { const p = await page(); return p.run(async (k) => { const o = { all: T.text("#v-kho [data-kall]"), ton: T.text("#v-kho [data-kton]") }; await T.sel(`#v-kho [data-kf="${k}"]`); await T.sl(150); o.L = T.qa("#v-kho [data-open]").map((x) => x.dataset.open); return o; }, k); };
  const a = await f("0"), b = await f("low"); has(a.all, /^3/, "số mã"); has(a.ton, /^65/, "tổng tồn"); eq(a.L, ["H0"], "lọc hết hàng"); eq(b.L, ["H5"], "lọc sắp hết");
});
tc("KHO-08", "Mục 8, tìm không dấu", "Vừa", "Tìm mã theo tên không dấu", { given: "A1 “Áo khoác đỏ”, A2 “Quần bò”", steps: "Gõ “ao khoac do” ở ô tìm Kho", expect: "Chỉ còn A1", seed: { products: { A1: prod("A1", { name: "Áo khoác đỏ" }), A2: prod("A2", { name: "Quần bò" }) } } }, async ({ p }) => {
  eq(await p.run(async () => { T.set("#q", "ao khoac do"); await T.sl(500); return T.qa("#v-kho [data-open]").map((x) => x.dataset.open); }), ["A1"], "kết quả tìm");
});
tc("KHO-09", "1.3, BR-ADJ-02", "Cao", "Chia số lượng tổng vào size", { given: "Đen có 30 chưa chia size", steps: "Sửa số tồn → S 10, M 20 → Lưu", expect: "Tồn S 10, M 20; phiếu điều chỉnh ròng bằng 0; giá vốn không đổi", seed: base({ "Đen__": 30 }) }, async ({ s, p }) => {
  await adj(p, { "Đen|S": 10, "Đen|M": 20 }); eq(nz(st(s)), { "Đen__S": 10, "Đen__M": 20 }, "tồn");
  const m = s.list("moves"); eq([m.length, m[0].type, m[0].lines.reduce((a, l) => a + l.qty, 0), s.all("products")["AO-01"].cost], [1, "adj", 0, 100000], "phiếu điều chỉnh, giá vốn");
});
tc("KHO-10", "1.3", "Cao", "Chia size sai tổng thì không cho lưu", { given: "Đen có 30 chưa chia size", steps: "Sửa số tồn → S 10, M 25 → Lưu", expect: "Báo chưa khớp, tồn không đổi", seed: base({ "Đen__": 30 }) }, async ({ s, p }) => {
  const r = await adj(p, { "Đen|S": 10, "Đen|M": 25 }); yes(r.off || /chưa khớp|thừa|thiếu/i.test(r.t), "không báo lệch"); eq([nz(st(s)), s.list("moves").length], [{ "Đen__": 30 }, 0], "dữ liệu");
});
tc("KHO-11", "1.3, BR-ADJ-02", "Cao", "Kiểm kê đếm lại tổng tồn", { given: "Đen S 10, M 20", steps: "Sửa số tồn → Kiểm kê → Đen S = 7 → Lưu", expect: "Tồn S 7, phiếu điều chỉnh -3, giá vốn giữ nguyên", seed: base() }, async ({ s, p }) => {
  await adj(p, { "Đen|S": 7 }, true); await p.run(() => T.asks(2)); eq([st(s)["Đen__S"], s.list("moves")[0]?.lines.map((l) => l.qty), s.all("products")["AO-01"].cost], [7, [-3], 100000], "tồn, chênh, giá vốn");
});
tc("KHO-12", "CR-001 (tồn âm)", "Cao", "Kiểm kê ô đang âm phải có lý do", { given: "Đen S tồn -8", steps: "Kiểm kê Đen S = 5 → Lưu → chọn lý do", expect: "Hiện hộp hỏi lý do; chưa chọn thì chưa lưu; chọn xong tồn 5, phiếu có lý do", seed: base({ "Đen__S": -8 }) }, async ({ s, p }) => {
  const r = await adj(p, { "Đen|S": 5 }, true); has(r.box, /lý do/i, "hộp lý do"); eq(st(s)["Đen__S"], -8, "chưa có lý do mà đã lưu");
  await p.run(async () => { await T.sel(".kpbox [data-r=hh]"); await T.asks(2); await T.sl(500); });
  const m = s.list("moves")[0]; eq(st(s)["Đen__S"], 5, "tồn"); yes(JSON.stringify(m).includes("hh") || /hao hụt/i.test(m.note), "phiếu không ghi lý do: " + JSON.stringify(m));
});
tc("PH-01", "US-PH-01, BR-PH-11", "Cao", "Bán và thu tiền ngay", { given: "Đen M tồn 20, khách nợ 0", steps: "Bán / Xuất → Khách Một → Đen M 3 cái, giá 200.000, trả 500.000 tiền mặt → xác nhận", expect: "Tồn 17, 1 khoản thu 500.000 gắn phiếu, khách nợ 100.000", seed: base() }, async ({ s, p }) => {
  const r = await p.run((o) => T.slip(o), { type: "out", partner: "k1", cells: { "Đen|M": 3 }, unit: 200000, paid: 500000, method: "cash" });
  const y = s.list("payments"), m = s.list("moves"); eq(st(s)["Đen__M"], 17, "tồn"); eq([y.length, y[0]?.amount, y[0]?.dir, y[0]?.method, y[0]?.move], [1, 500000, "in", "cash", m[0].id], "khoản thu");
  eq(await p.ev("balance('k1')"), 100000, "công nợ"); has(r.rc, /Còn nợ lại ?100\.000/, "biên lai");
});
tc("PH-02", "US-PH-02, BR-PH-03, LỆCH-02", "Cao", "Bán vượt tồn: cảnh báo; không đồng ý thì không lưu, vẫn bán thì tồn âm", { given: "Đen S tồn 2", steps: "Bán 5 cái → cảnh báo → Hủy; bấm lại → Vẫn bán", expect: "Lần đầu không lưu; lần sau tồn -3", seed: base({ "Đen__S": 2 }) }, async ({ s, p }) => {
  const t = await p.run(async () => { await T.slipFill({ type: "out", cells: { "Đen|S": 5 } }); await T.slipMoney({ unit: 200000, paid: 1000000 }); await T.sel("#sh [data-ok]"); await T.sel("#sh [data-done]"); await T.until(T.ov2); const t = T.text("#sh2"); document.querySelector("#sh2 [data-n]").click(); await T.sl(300); return t; });
  has(t, /Kho sẽ bị âm/, "cảnh báo"); eq([st(s)["Đen__S"], s.list("moves").length], [2, 0], "đã hủy mà vẫn lưu");
  await p.run(async () => { await T.sel("#sh [data-done]"); await T.asks(3); await T.toast(/Đã lưu/); }); eq(st(s)["Đen__S"], -3, "tồn sau Vẫn bán");
});
tc("PH-03", "US-PH-03, BR-PH-09", "Cao", "Nhập hàng tính giá vốn bình quân", { given: "Tồn 10, giá vốn 100.000", steps: "Nhập 10 cái giá 120.000 từ NCC Một, trả 0", expect: "Tồn 20, giá vốn 110.000, nợ NCC 1.200.000", seed: base({ "Đen__S": 10 }) }, async ({ s, p }) => {
  await p.run((o) => T.slip(o), { type: "in", partner: "n1", cells: { "Đen|S": 10 }, unit: 120000, paid: 0 }); eq([st(s)["Đen__S"], s.all("products")["AO-01"].cost, await p.ev("balance('n1')")], [20, 110000, -1200000], "tồn, giá vốn, nợ NCC");
});
tc("PH-04", "US-PH-04, NFR-07", "Cao", "Hai máy bán cùng lúc không mất lượt ghi", { given: "Đen S tồn 5; hai máy mở sẵn phiếu bán 3 cái", steps: "Hai máy bấm Xác nhận cùng một lúc", expect: "Cả hai phiếu lưu, tồn -1", seed: base({ "Đen__S": 5 }) }, async ({ s, p, page }) => {
  const b = await page(); const prep = (q) => q.run(async () => { await T.slipFill({ type: "out", cells: { "Đen|S": 3 } }); await T.slipMoney({ unit: 200000, paid: 600000 }); await T.sel("#sh [data-ok]"); await T.until(() => T.q("#sh [data-done]")); });
  await prep(p); await prep(b); const go = (q) => q.run(async () => { T.q("#sh [data-done]").click(); await T.asks(3, 700); return T.toast(/Đã lưu|Không lưu|Chưa lưu/, 12000); });
  const r = await Promise.all([go(p), go(b)]); eq([s.list("moves").length, st(s)["Đen__S"]], [2, -1], `số phiếu, tồn cuối (${r.join(" / ")})`);
});
tc("PH-05", "US-PH-05, BR-PH-04", "Cao", "Trả NCC vượt tồn bị chặn", { given: "Đen S tồn 2", steps: "Trả hàng NCC 3 cái → lưu", expect: "Báo chỉ còn 2 cái, không lưu", seed: base({ "Đen__S": 2 }) }, async ({ s, p }) => {
  const t = await p.run(async () => { await T.slipFill({ type: "rets", partner: "n1", cells: { "Đen|S": 3 } }); await T.sl(300); let o = T.text("#sh"); for (const k of ["ok", "done"]) { const b = T.q(`#sh [data-${k}]`); if (b && !b.disabled) { b.click(); await T.sl(250); await T.asks(2); } } return o + T.toasts.map((x) => x.s).join("|"); });
  has(t, /còn 2/i, "thông báo"); eq([st(s)["Đen__S"], s.list("moves").length], [2, 0], "dữ liệu");
});
tc("PH-06", "US-PH-06", "Cao", "Sửa phiếu bán: kho và khoản thu tính lại", { given: "Đã bán 3 cái, thu 600.000", steps: "Mở đơn → Sửa → 2 cái, trả 400.000 → Xác nhận sửa", expect: "Tồn cộng lại 1, chỉ còn 1 khoản thu 400.000, có ghi giờ sửa", seed: base() }, async ({ s, p }) => {
  await p.run((o) => T.slip(o), { type: "out", partner: "k1", cells: { "Đen|M": 3 }, unit: 200000, paid: 600000 }); const id = s.list("moves")[0].id;
  const r = await p.run(async (id) => { await T.home(); __ev(`editOrder('${id}')`); await T.until(() => document.querySelector('#ct-lines input[data-f="qty"]')); T.set('#ct-lines input[data-f="qty"]', 2); await T.sl(80); T.set("#ct-paid", 400000); await T.sl(80); return T.slipSave(); }, id);
  has(r.toasts.join("|"), /Đã sửa phiếu/, "thông báo"); const y = s.list("payments"); eq([st(s)["Đen__M"], y.length, y[0]?.amount, y[0]?.move, await p.ev("balance('k1')")], [18, 1, 400000, id, 0], "tồn, khoản thu, công nợ"); yes(s.all("moves")[id].editedAt, "không ghi giờ sửa");
});
tc("PH-07", "1.5, NFR-04", "Cao", "Hủy phiếu bán hoàn kho, xóa tiền; khôi phục được", { given: "Đã bán 3 cái, thu 600.000", steps: "Mở đơn → Hủy phiếu → đồng ý; sau đó Khôi phục ở nhật ký", expect: "Hủy: tồn về 20, không còn khoản thu, có nhật ký. Khôi phục: tồn 17, khoản thu 600.000 trở lại", seed: base() }, async ({ s, p }) => {
  await p.run((o) => T.slip(o), { type: "out", partner: "k1", cells: { "Đen|M": 3 }, unit: 200000, paid: 600000 }); const id = s.list("moves")[0].id;
  const a = await p.run(async (id) => { await T.home(); __ev(`viewOrder('${id}')`); await T.click(/Hủy (phiếu|đơn)/); const a = await T.asks(2); await T.sl(500); return a; }, id);
  has(a.join("|"), /hoàn lại kho/, "câu hỏi"); eq([st(s)["Đen__M"], s.list("moves").length, s.list("payments").length, s.list("logs").length], [20, 0, 0, 1], "sau hủy");
  await p.run(() => T.restore()); eq([st(s)["Đen__M"], s.list("payments").map((y) => y.amount)], [17, [600000]], "sau khôi phục");
});
tc("PH-08", "US-PH-07", "Cao", "Không cho hủy phiếu nhập khi kho không còn đủ", { given: "Nhập 10, đã bán 8", steps: "Mở phiếu nhập → Hủy phiếu", expect: "Báo không hủy được, không đổi gì", seed: base({}) }, async ({ s, p }) => {
  await p.run((o) => T.slip(o), { type: "in", partner: "n1", cells: { "Đen|S": 10 }, unit: 100000, paid: 0 }); const id = s.list("moves")[0].id; await p.run((o) => T.slip(o), { type: "out", cells: { "Đen|S": 8 }, unit: 200000, paid: 1600000 });
  await p.run(async (id) => { await T.home(); __ev(`viewOrder('${id}')`); await T.click(/Hủy (phiếu|đơn)/); await T.asks(2); await T.until(() => /Không hủy được đơn này/.test(T.text("#sh"))); }, id); eq([st(s)["Đen__S"], s.list("moves").length], [2, 2], "dữ liệu");
});
tc("PH-09", "BR-PH-07", "Cao", "Khách trả: có hoặc không cộng kho", { given: "Đen S tồn 10", steps: "Khách trả 2 cái có cộng kho; trả 1 cái hàng lỗi, bỏ tích cộng kho", expect: "Tồn 12 sau cả hai; shop nợ khách 600.000", seed: base() }, async ({ s, p }) => {
  await p.run((o) => T.slip(o), { type: "ret", partner: "k1", cells: { "Đen|S": 2 }, unit: 200000, paid: 0 }); eq(st(s)["Đen__S"], 12, "trả có cộng kho");
  await p.run((o) => T.slip(o), { type: "ret", partner: "k1", cells: { "Đen|S": 1 }, unit: 200000, paid: 0, restock: false }); eq([st(s)["Đen__S"], await p.ev("balance('k1')")], [12, -600000], "tồn, công nợ");
});
tc("PH-10", "CR-001 (tồn âm)", "Cao", "Tồn đang âm vẫn nhập được", { given: "Đen S tồn -8", steps: "Nhập 3 cái", expect: "Lưu được, tồn -5", seed: base({ "Đen__S": -8 }) }, async ({ s, p }) => { const r = await p.run((o) => T.slip(o), { type: "in", partner: "n1", cells: { "Đen|S": 3 }, unit: 100000, paid: 0 }); eq(st(s)["Đen__S"], -5, "tồn (" + r.toasts + ")"); });
tc("PH-11", "BR-PH-02", "Vừa", "Không lưu phiếu chưa điền số lượng", { given: "Phiếu bán có mã nhưng trống số", steps: "Chọn mã, không điền số → Tiếp tục", expect: "Báo “Chưa điền số lượng nào”", seed: base() }, async ({ s, p }) => { await p.run(async () => { await T.slipFill({ type: "out", cells: {} }); await T.toast(/Chưa điền số lượng/); }); eq(s.list("moves").length, 0, "số phiếu"); });
tc("PH-12", "BR-PH-05", "Cao", "Màu chưa chia size thì bán theo SL tổng", { given: "Đen có 30 chưa chia size", steps: "Bán 4 cái ở ô SL tổng", expect: "SL tổng còn 26, không sinh tồn theo size", seed: base({ "Đen__": 30 }) }, async ({ s, p }) => { await p.run((o) => T.slip(o), { type: "out", cells: { "Đen|": 4 }, unit: 200000, paid: 800000 }); eq(nz(st(s)), { "Đen__": 26 }, "tồn"); });
tc("PH-13", "BR-PH-12", "Vừa", "Bán dưới giá thành phải hỏi lại", { given: "Mã có giá thành 100.000", steps: "Bán giá 50.000", expect: "Cảnh báo thấp hơn giá thành; chọn Vẫn bán thì lưu", seed: { ...base(), bom: { "AO-01": { mats: [], wage: { may: 100000 }, other: 0, lock: true } } } }, async ({ s, p }) => { const r = await p.run((o) => T.slip(o), { type: "out", cells: { "Đen|S": 1 }, unit: 50000, paid: 50000 }); has(r.asks.join("|"), /giá thành/i, "cảnh báo"); eq(s.list("moves").length, 1, "số phiếu"); });
tc("PH-14", "BR-PH-08", "Vừa", "Xuất khác (hỏng, tặng) không tính tiền", { given: "Đen S tồn 10", steps: "Bán / Xuất → Xuất khác → Khách Một → 2 cái", expect: "Tồn giảm 2, khách không nợ", seed: base() }, async ({ s, p }) => { await p.run((o) => T.slip(o), { type: "out", reason: "other", partner: "k1", cells: { "Đen|S": 2 }, note: "Tặng khách" }); eq([st(s)["Đen__S"], s.list("moves")[0].reason, await p.ev("balance('k1')")], [8, "other", 0], "tồn, lý do, công nợ"); });
tc("PH-15", "1.4 Đơn giá mặc định", "Vừa", "Khách trả hàng tự lấy giá đã bán cho khách đó", { given: "Đã bán Khách Một giá 180.000 (niêm yết 200.000)", steps: "Khách trả → Khách Một → Đen S 1 cái", expect: "Ô giá điền sẵn 180.000", seed: { ...base(), moves: { a: move("out", [["Đen", "S", 2, 180000]], { partner: "k1" }) } } }, async ({ p }) => { eq(await p.run(async () => { await T.has("MV.length===1"); await T.slipFill({ type: "ret", partner: "k1", cells: { "Đen|S": 1 } }); await T.until(() => T.q("#sh [data-ok]")); return document.querySelector('#ct-lines input[data-f="unit"]').value.replace(/\D/g, ""); }), "180000", "giá điền sẵn"); });
tc("PH-16", "NFR-13", "Vừa", "Tải lại trang khi đang làm dở thì còn bản nháp", { given: "Phiếu bán đang điền Đen S 2", steps: "Đợi tự lưu nháp → tải lại trang → Tiếp tục", expect: "Hỏi bản nháp; tiếp tục thì còn đủ số", seed: base() }, async ({ p }) => {
  await p.run(async () => { await T.home(); await T.sel('#v-kho [data-ht="out"]'); await T.pickCode("#pq", "AO-01"); T.set(T.cell("#plines", "Đen", "S"), 2); await T.until(() => Object.values(localStorage).some((v) => v.includes("AO-01")), 6000, "lưu nháp"); }); await p.open();
  const v = await p.run(async () => { await T.until(() => /bản nháp/i.test(T.text()), 5000, "câu hỏi bản nháp"); await T.click(/^Tiếp tục/); await T.sl(500); return T.qa("input").map((x) => x.value); }); yes(v.includes("2"), "mất số đã điền: " + v);
});
tc("PK-01", "US-PK-01, 1.6", "Cao", "Phiếu sắp hàng chuyển thành phiếu bán", { given: "Đen S tồn 10", steps: "Tạo phiếu sắp hàng 5 cái cho Khách Một; mở phiếu → chuyển thành phiếu bán → lưu", expect: "Lúc sắp hàng kho không đổi; bán xong tồn 5, phiếu sắp hàng đã xong và gắn phiếu bán", seed: base() }, async ({ s, p }) => {
  await p.run(async () => { await T.slipFill({ type: "pick", partner: "k1", cells: { "Đen|S": 5 } }); await T.sl(300); const d = T.ov2() ? null : T.q("#sh button:not([data-x]):not([data-back])"); if (document.querySelector("#ov").classList.contains("on") && d) await T.click(/^(Lưu|Xác nhận)/); await T.asks(2); await T.sl(400); });
  const k = s.list("picks"); eq([k.length, k[0]?.status, st(s)["Đen__S"]], [1, "open", 10], "phiếu sắp hàng");
  await p.run(async (id) => { await T.home(); __ev(`viewPick(PK.find(k=>k.id==='${id}'))`); await T.sl(200); await T.click(/phiếu bán|bán hàng/i); await T.until(() => T.q("#psave") || T.q("#sh [data-ok]")); await T.sl(200); if (!T.q("#sh [data-ok]")) await T.sel("#psave"); await T.slipMoney({ unit: 200000, paid: 1000000 }); return T.slipSave(); }, k[0].id);
  const k2 = s.list("picks")[0]; eq([k2.status, st(s)["Đen__S"], k2.moveId], ["done", 5, s.list("moves")[0]?.id], "sau khi bán");
});
tc("DH-01", "1.7, BR-CN-02", "Vừa", "Lọc đơn theo loại và “Chỉ đơn còn nợ”", { given: "1 phiếu nhập đã trả đủ, 1 phiếu bán đủ tiền, 1 phiếu bán còn nợ", steps: "Đơn hàng → Tất cả ngày → loại Bán → tích Chỉ đơn còn nợ", expect: "Lần lượt 3, 2, 1 đơn", seed: { ...base(), moves: { a: move("in", [["Đen", "S", 5, 100000]], { partner: "n1" }), b: move("out", [["Đen", "S", 1, 200000]], { partner: "k1" }), c: move("out", [["Đen", "S", 1, 200000]], { partner: "k2" }) }, payments: { x: { partner: "n1", amount: 500000, method: "cash", dir: "out", move: "a", at: 5 }, y: { partner: "k1", amount: 200000, method: "cash", dir: "in", move: "b", at: 6 } } } }, async ({ p }) => {
  eq(await p.run(async () => {
    await T.has("MV.length===3&&PY.length===2"); show("don"); await T.sl(200); const v = document.querySelector("#v-don"), o = [];
    const N = () => ["a", "b", "c"].filter((i) => T.qa("*", v).some((e) => Object.values(e.dataset).includes(i))).length;
    T.qa("[data-rg]", v).find((b) => b.dataset.d === "0").click(); await T.sl(150); o.push(N()); await T.click(/^Bán/, v); await T.sl(150); o.push(N()); const c = [...v.querySelectorAll("input[type=checkbox]")].find((x) => /nợ/.test(T.n(x.closest("label") || x.parentElement))); T.set(c, true); await T.sl(150); o.push(N()); return o;
  }), [3, 2, 1], "số đơn");
});
tc("KHO-41", "BR-SP-03, CR-016", "Cao", "Còn hàng thì không đổi được mã; đổi tên màu thì tồn chi nhánh, hàng ở xưởng, tồn đầu kỳ đổi theo", { given: "AO-01 Đen S: Q1 có 10, xưởng may giữ 5; có định mức và dòng tồn đầu kỳ", steps: "Mở sửa AO-01, thử đổi thành AO-09; trả mã cũ, đổi màu Đen thành Than → Lưu", expect: "Ô mã bị khóa, báo còn ở đâu; Q1 có 10 và xưởng giữ 5 ở màu Than", seed: { ...base(), branches: { b1: { name: "Q1", staff: [], at: 1 } }, munits: { m1: { name: "May 1", stage: "may", at: 1 } }, bom: { "AO-01": { mats: [], wage: {}, other: 7000, lock: true } },
  bmoves: { x: { br: "b1", type: "xin", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 10, cost: 100000, unit: 0 }], at: 5 } }, mprod: { d: { op: "in", stage: "may", from: "CUT", lines: [{ code: "AO-01", color: "Đen", qty: 5, to: "m1" }], at: 6 } }, settings: { openstock: { rows: [{ id: "o1", k: "b", br: "b1", bm: "x", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 10, cost: 100000 }], at: 5 }] } } } }, async ({ s, p }) => {
  const r = await p.run(async () => { await T.until(() => __ev("BM.length===1&&MP.length===1")); __ev("editProduct('AO-01')"); await T.sl(250); const khoa = [T.q("#fcode").readOnly, T.text("#kpfcode")]; T.set("#fcode", "AO-09"); await T.sel("#fsave"); await T.toast(/AO-01 còn hàng/); T.set("#fcode", "AO-01"); T.set('#fcl [data-ci="0"]', "Than"); await T.sel("#fsave"); await T.asks(3); await T.sl(800); return [__ev("brStock('b1')"), __ev("MH.m1"), __ev("Object.keys(BOM)"), khoa]; });
  eq(r[3][0], true, "khóa ô mã"); has(r[3][1], /kho tổng 30, Q1 10, May 1 5/, "còn ở đâu"); eq([r[0]["AO-01"]["Than__S"], r[1]["AO-01"].Than], [10, 5], "tồn Q1, xưởng giữ"); eq([r[2], s.all("bom")["AO-01"].other], [["AO-01"], 7000], "định mức");
  const o = s.all("settings").openstock.rows[0].lines[0]; eq([o.code, o.color, Object.keys(s.all("products"))], ["AO-01", "Than", ["AO-01"]], "tồn đầu kỳ, mã");
});
tc("KHO-42", "CR-016", "Cao", "Xóa màu, size còn hàng thì bị chặn", { given: "AO-01: Đen còn ở kho tổng; Q1 còn 4 Trắng size M, kho tổng hết Trắng", steps: "Sửa AO-01, bỏ màu Trắng → Lưu", expect: "Báo màu Trắng còn ở Q1, không hỏi xóa số tồn, mã giữ nguyên", seed: { ...base({ "Đen__S": 5 }), branches: { b1: { name: "Q1", staff: [], at: 1 } }, bmoves: { x: { br: "b1", type: "xin", lines: [{ code: "AO-01", color: "Trắng", size: "M", qty: 4, cost: 1, unit: 0 }], at: 5 } } } }, async ({ s, p }) => {
  await p.run(async () => { await T.until(() => __ev("BM.length===1")); __ev("editProduct('AO-01')"); await T.sl(250); __ev("fCol=fCol.filter(x=>x.orig!=='Trắng')"); await T.sel("#fsave"); await T.toast(/AO-01 màu Trắng còn hàng \(Q1 4\)/); await T.sl(300); });
  yes(s.all("products")["AO-01"].colors.includes("Trắng"), "màu còn nguyên");
});
tc("KHO-43", "CR-015", "Cao", "Đổi tên màu thì phiếu cũ đổi theo, đổi chéo hai tên cũng đúng", { given: "AO-01 hết hàng, màu Đen, Trắng; đơn cũ bán 3 Đen S và 2 Trắng M", steps: "Sửa mã: Đen → Trắng, Trắng → Đen → Lưu", expect: "Đơn cũ thành 3 Trắng S và 2 Đen M, không trộn", seed: { ...base({}), moves: { m1: move("out", [["Đen", "S", 3, 200000], ["Trắng", "M", 2, 200000]]) } } }, async ({ s, p }) => {
  await p.run(async () => { await T.until(() => __ev("MV.length===1")); __ev("editProduct('AO-01')"); await T.sl(250); __ev("{const a=fCol.find(x=>x.orig==='Đen'),b=fCol.find(x=>x.orig==='Trắng');a.name='Trắng';b.name='Đen'}"); await T.sel("#fsave"); await T.asks(2); await T.sl(600); });
  eq(s.all("moves").m1.lines.map((l) => [l.color, l.size, l.qty]), [["Trắng", "S", 3], ["Đen", "M", 2]], "đơn cũ");
});
// Hàng chưa chia size nằm ở ô SL tổng (khóa "Trắng__"): form sửa mã phải giữ nguyên (CR-082)
const SLT = () => { const b = base({ "Đen__S": 5, "Đen__M": 0, "Trắng__": 40 }); b.products["AO-02"] = { ...b.products["AO-01"], code: "AO-02", stock: { "Đen__": -3, "Trắng__S": 7 } }; return { ...b, moves: { m1: move("out", [["Trắng", "S", 2, 200000]]) } }; };
const suaMa = (p, ma, viec) => p.run(async (ma, v) => { await T.until(() => __ev("permReady&&loaded&&MV.length===1&&!!P['AO-02']"), 9000, "dữ liệu"); __ev(`editProduct('${ma}')`); await T.sl(250);
  if (v.doi) T.set(`#fcl [data-ci="${v.doi[0]}"]`, v.doi[1]); if (v.them) { T.set("#fcolx", v.them); await T.sel("#fcoladd"); } if (v.ten) T.set("#fname", v.ten);
  await T.sel("#fsave"); const hoi = await T.asks(2); await T.sl(700); return JSON.stringify(hoi || []); }, ma, viec);
for (const [n, env] of [["a", {}], ["b", { env: { KAMY_GD: "moi" }, gd: 1 }]]) tc("KHO-44" + n, "CR-082", "Cao", "Đổi tên màu, thêm màu, đổi tên hàng khi hàng còn ở ô SL tổng: không hỏi xóa, không mất số nào", { ...env, seed: SLT(), given: "AO-01: Đen S 5, Trắng 40 chưa chia size; AO-02: Đen −3 ở SL tổng, Trắng S 7", steps: "AO-01: Trắng → Kem rồi lưu; thêm màu Xanh rồi lưu; AO-02: đổi tên hàng rồi lưu", expect: "AO-01 vẫn Đen S 5, Kem 40; phiếu cũ thành màu Kem, số lượng, tiền giữ nguyên; AO-02 không đổi số nào" }, async ({ s, p }) => {
  const co = (ma) => Object.fromEntries(Object.entries(s.all("products")[ma].stock).filter(([, v]) => v)), hoi = [await suaMa(p, "AO-01", { doi: [1, "Kem"] })];
  eq(co("AO-01"), { "Đen__S": 5, "Kem__": 40 }, "đổi tên màu"); hoi.push(await suaMa(p, "AO-01", { them: "Xanh" })); eq([co("AO-01"), s.all("products")["AO-01"].colors], [{ "Đen__S": 5, "Kem__": 40 }, ["Đen", "Kem", "Xanh"]], "thêm màu");
  hoi.push(await suaMa(p, "AO-02", { ten: "Áo hai" })); eq([co("AO-02"), s.all("products")["AO-02"].name], [{ "Đen__": -3, "Trắng__S": 7 }, "Áo hai"], "đổi tên hàng");
  eq(/sẽ bị xóa khỏi kho/.test(hoi.join()), false, "không hỏi xóa tồn"); eq(s.all("moves").m1.lines.map((l) => [l.color, l.size, l.qty, l.unit]), [["Kem", "S", 2, 200000]], "phiếu cũ");
});
tc("KHO-45", "CR-082, CR-016", "Cao", "Xóa màu còn hàng ở ô SL tổng vẫn bị chặn", { seed: SLT(), given: "AO-01 còn 40 Trắng chưa chia size", steps: "Sửa mã, bỏ màu Trắng, lưu", expect: "Báo còn hàng, không lưu" }, async ({ s, p }) => {
  await p.run(async () => { await T.until(() => __ev("permReady&&loaded&&!!P['AO-02']"), 9000, "dữ liệu"); __ev("editProduct('AO-01')"); await T.sl(250); __ev("fCol.splice(1,1)"); await T.sel("#fsave"); await T.asks(2); await T.sl(600); });
  eq([s.all("products")["AO-01"].colors, s.all("products")["AO-01"].stock["Trắng__"]], [["Đen", "Trắng"], 40], "giữ nguyên");
});
