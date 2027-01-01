// Sửa phiếu: một câu báo thay đổi trước khi lưu, bù kho hay không, báo ngày đã chốt sổ (CR-107)
import { tc, eq, yes, has } from "./tc.mjs";
import { DB2, snap, slip, br, mm, newest, FULL } from "./t-tongthe.mjs";
const ton = (s, k = "Đen__S", c = "AO-01") => +s.all("products")[c].stock?.[k] || 0;
const ngay = (t = Date.now()) => { const d = new Date(t), z = (n) => String(n).padStart(2, "0"); return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`; };
// Mở form sửa đơn, đặt số, lưu; cach "a" thì chọn không bù kho. Trả các hộp đã hiện.
const sua = (p, id, o, cach) => p.run(async (id, o, cach) => {
  await T.home(); __ev(`editOrder('${id}')`); await T.until(() => T.q('#ct-lines input[data-f="qty"]')); for (const [f, v] of Object.entries(o)) { T.set(f === "paid" ? "#ct-paid" : `#ct-lines [data-f="${f}"]`, v); await T.sl(120); }
  await T.sel("#sh [data-ok]"); await T.asks(2, 200); (await T.until(() => T.q("#sh [data-done]"), 4000, "biên lai")).click(); const H = [];
  for (let i = 0; i < 4; i++) { const t = Date.now(); while (Date.now() - t < 500 && !T.ov2()) await T.sl(25); if (!T.ov2()) break; if (cach === "a" && T.q("#sh2 input[value=a]")) { T.q("#sh2 input[value=a]").click(); await T.sl(50); } H.push({ cau: T.q("#sh2 [data-kpcau]")?.textContent || "", a: !!T.q("#sh2 input[value=a]"), t: T.n(T.q("#sh2")) }); T.q("#sh2 [data-y]").click(); await T.sl(120); }
  await T.sl(900); return H;
}, id, o, cach);
const hop = (H) => H.find((x) => x.cau) || {};

tc("SPH-01", "CR-107", "Cao", "Sửa đơn bán: câu báo thay đổi; bù kho và không bù kho", { given: "Kho Đen S 30, bán nợ 10 cái giá 200.000", steps: "Sửa còn 8, bù kho; sửa còn 5, không bù kho; sửa lên 9, không bù kho", expect: "Câu báo đúng số nợ, số kho; không bù thì kho giữ nguyên, phần chênh vào hao hụt hoặc thừa; Vốn thực tế khớp lãi sau từng bước", seed: DB2(), ms: 90000 }, async ({ s, p }) => {
  await FULL(p).catch(() => {}); await slip(p, { type: "out", partner: "k1", cells: { "Đen|S": 10 }, unit: 200000, paid: 0 }); const id = newest(s, "moves"); let a = await snap(p); eq(ton(s), 20, "sau bán");
  let h = hop(await sua(p, id, { qty: 8 })); has(h.cau, /^AO-01 Đen S 10 → 8 cái: khách .+ bớt nợ 400\.000 đ, kho AO-01 Đen S \+2\.$/, "câu bù kho"); eq(h.a, true, "có hai cách"); let b = await snap(p); eq([ton(s), b.kh - a.kh, b.loss - a.loss, b.lech - a.lech], [22, -400000, 0, 0], "bù kho"); a = b;
  h = hop(await sua(p, id, { qty: 5 }, "a")); has(h.cau, /5 cái: .+ bớt nợ 600\.000 đ, kho giữ nguyên, ghi hao hụt 3 cái\.$/, "câu không bù"); b = await snap(p); eq([ton(s), b.kh - a.kh, b.loss - a.loss, b.lech - a.lech], [22, -600000, 270000, 0], "không bù, hao hụt"); a = b;
  h = hop(await sua(p, id, { qty: 9 }, "a")); has(h.cau, /tăng nợ 800\.000 đ, kho giữ nguyên, ghi thừa 4 cái\.$/, "câu thừa"); b = await snap(p); eq([ton(s), b.kh - a.kh, b.loss - a.loss, b.lech - a.lech], [22, 800000, -360000, 0], "không bù, thừa");
  const A = s.list("moves").filter((m) => m.type === "adj"); eq(A.map((m) => [m.sp === id, m.lines[0].qty]).sort(), [[true, -3], [true, 4]], "phiếu điều chỉnh");
});
tc("SPH-02", "CR-107", "Cao", "Sửa đơn: đổi sang mã khác thì bắt buộc bù kho; vượt tồn vẫn hỏi; Quay lại thì không đổi gì", { given: "Bán 4 cái AO-01, B02 còn 9", steps: "Đổi mã sang B02; tăng lên 300; mở hộp rồi Quay lại", expect: "Đổi mã không có cách thứ hai, kho AO-01 +4, B02 −4; 300 thì hỏi bán âm kho", seed: (() => { const d = DB2(); d.products.B02.stock = { "Đen__S": 9 }; d.products.B02.cost = 110000; return d; })(), ms: 90000 }, async ({ s, p }) => {
  await FULL(p).catch(() => {}); await slip(p, { type: "out", partner: "k1", cells: { "Đen|S": 4 }, unit: 200000, paid: 0 }); const id = newest(s, "moves");
  const h = hop(await sua(p, id, { code: "B02" })); eq(h.a, false, "chỉ bù kho"); has(h.cau, /kho AO-01 Đen S \+4, B02 Đen S −4/, "câu"); eq([ton(s), ton(s, "Đen__S", "B02")], [30, 5], "kho");
  const H = await sua(p, id, { qty: 300 }); has(H[0].t, /Bán vượt số lượng tồn kho/, "hỏi vượt tồn"); await sua(p, id, { qty: 4 }); const k = JSON.stringify(s.all("moves")[id].lines);
  await p.run(async (id) => { await T.home(); __ev(`editOrder('${id}')`); await T.until(() => T.q('#ct-lines input[data-f="qty"]')); T.set('#ct-lines [data-f="qty"]', 2); await T.sl(100); await T.sel("#sh [data-ok]"); (await T.until(() => T.q("#sh [data-done]"))).click(); await T.until(() => T.ov2()); T.q("#sh2 [data-n]").click(); await T.sl(500); }, id); eq(JSON.stringify(s.all("moves")[id].lines), k, "quay lại");
});
tc("SPH-03", "CR-107", "Cao", "Ngày đã chốt sổ: sửa, hủy đơn đều báo", { given: "Bán hôm nay, đã chốt sổ hôm nay", steps: "Sửa đơn; hủy đơn", expect: "Cả hai hộp có dòng Ngày … đã chốt sổ; ngày chưa chốt thì không có", seed: DB2(), ms: 60000 }, async ({ s, p }) => {
  await FULL(p).catch(() => {}); await slip(p, { type: "out", partner: "k1", cells: { "Đen|S": 5 }, unit: 200000, paid: 0 }); const id = newest(s, "moves");
  yes(!/chốt sổ/.test(hop(await sua(p, id, { qty: 4 })).t), "chưa chốt thì không báo"); eq((await s.post("/api/set", { c: "ksclose", id: ngay(), data: { day: ngay(), book: 1, counted: 1, diff: 0, at: Date.now() } })).status, 200, "chốt"); await p.run(() => T.sl(500));
  has(hop(await sua(p, id, { qty: 3 })).t, /đã chốt sổ/, "sửa"); const t = await p.run(async (id) => { await T.home(); __ev(`viewOrder('${id}')`); await T.click(/Hủy (phiếu|đơn)/); return (await T.asks(2)).join("|"); }, id); has(t, /đã chốt sổ/, "hủy");
});
tc("SPH-04", "CR-107", "Cao", "Chi nhánh: câu báo, bù kho và không bù kho", { given: "Chi nhánh có 10, bán nợ 3", steps: "Sửa còn 1 bù kho; sửa lên 4 không bù kho; sửa còn 2 không bù kho", expect: "Câu báo có tên chi nhánh; kho chi nhánh chỉ đổi khi bù; có phiếu nhập khác, xuất khác đi kèm", seed: DB2(), ms: 90000 }, async ({ s, p }) => {
  await FULL(p).catch(() => {}); await br(p, { type: "out", cells: { "Đen|S": 3 }, price: 200000, partner: "k3" }); const id = newest(s, "bmoves", (m) => m.type === "out"), q = () => p.ev("brStock('b1')['AO-01']['Đen__S']");
  const sua1 = (tu, den, cach) => p.run(async (id, tu, den, cach) => { await T.home(); __ev(`brDoc('${id}')`); await T.sel("#sh [data-bded]"); await T.sl(400); T.set(T.qa("#bsw input").find((x) => x.value === String(tu)), den); await T.sl(200); await T.click(/^(Kiểm tra|Tiếp|Xem lại|Lưu)/); await T.until(() => T.ov2(), 3000, "hộp"); if (cach === "a") { T.q("#sh2 input[value=a]").click(); await T.sl(50); } const c = T.q("#sh2 [data-kpcau]").textContent; T.q("#sh2 [data-y]").click(); await T.sl(1000); return c; }, id, tu, den, cach);
  has(await sua1(3, 1), /^AO-01 Đen S 3 → 1 cái: khách Khách Quận Một bớt nợ 400\.000 đ, kho Cửa hàng Q1 AO-01 Đen S \+2\.$/, "câu"); eq(await q(), 9, "bù"); let a = await snap(p);
  has(await sua1(1, 4, "a"), /kho Cửa hàng Q1 giữ nguyên, ghi thừa 3 cái/, "thừa"); eq(await q(), 9, "giữ kho"); let b = await snap(p); eq(b.kh - a.kh, 600000, "nợ"); a = b;
  has(await sua1(4, 2, "a"), /ghi hao hụt 2 cái/, "hao hụt"); eq(await q(), 9, "giữ kho 2"); b = await snap(p); eq([b.loss - a.loss, b.lech - a.lech], [180000, 0], "hao hụt vào lỗ");
  eq(s.list("bmoves").filter((m) => m.sp === id).map((m) => [m.type, m.lines[0].qty]).sort(), [["xin", 3], ["xout", 2]], "phiếu kèm");
});
tc("SPH-05", "CR-107", "Cao", "Sửa phiếu mua NVL: câu báo nợ, tồn", { given: "Mua chỉ 50 × 30.000 nợ", steps: "Sửa còn 40", expect: "Câu có 50 → 40, NCC bớt nợ 300.000, kho −10", seed: DB2(), ms: 60000 }, async ({ s, p }) => {
  await FULL(p).catch(() => {}); await mm(p, "buy", [["CHI", 50, 30000]], "v1", 0); const id = newest(s, "matmv");
  const t = await p.run(async (id) => { __ev(`matEdit(MMV.find(x=>x.id==='${id}'))`); await T.sl(400); T.set('#sh [data-f="qty"]', 40); await T.sl(100); await T.sel("#sh [data-mmok]"); await T.until(() => T.ov2(), 3000, "hộp"); const c = T.q("#sh2 [data-kpcau]").textContent; await T.asks(2); await T.sl(700); return c; }, id);
  has(t, /^CHI 50 → 40 cuộn: NCC NCC Chỉ bớt nợ 300\.000 đ, kho CHI −10\.$/, "câu"); eq(s.all("mats").CHI.stock, 140, "tồn");
});
