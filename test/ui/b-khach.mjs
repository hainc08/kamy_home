// Khách, NCC, công nợ, thanh toán, chứng từ (docs/spec/02)
import { tc, eq, has, yes, stock as st, base, move } from "./tc.mjs";

const pay = (o) => ({ method: "cash", dir: "in", move: "", note: "", at: Date.now() - 50000, by: "demo-owner", byName: "Demo", ...o });
const full = (o = {}) => { const b = base(); Object.assign(b.partners.k1, { nd: 1000000, ndAt: 1 }); return { ...b, moves: { a: move("out", [["Đen", "S", 15, 200000]], { partner: "k1", at: Date.now() - 90000 }), b: move("ret", [["Đen", "S", 2, 250000]], { partner: "k1", at: Date.now() - 80000 }) }, payments: { p: pay({ partner: "k1", amount: 2000000 }) }, ...o }; };

tc("CN-01", "US-CN-01, BR-CN-01", "Cao", "Công nợ khách đúng công thức", { given: "Nợ đầu kỳ 1.000.000; bán 3.000.000; trả hàng 500.000; đã thu 2.000.000", steps: "Mở chi tiết Khách Một", expect: "Còn nợ 1.500.000, khớp số ở danh sách khách", seed: full() }, async ({ p }) => {
  const r = await p.run(async () => { await T.has("MV.length===2&&PY.length===1"); __ev("openPartner('k1')"); await T.sl(200); const a = T.text("#sh"); __ev("close()"); show("khach"); await T.sl(200); return { a, b: T.text("#v-khach") }; });
  eq(await p.ev("balance('k1')"), 1500000, "công nợ"); has(r.a, /1\.500\.000/, "màn chi tiết"); has(r.b, /1\.500\.000/, "màn danh sách");
});
tc("CN-02", "2.4, BR-TT", "Cao", "Thu nợ khách từ màn khách", { given: "Khách Một nợ 1.500.000", steps: "Chi tiết khách → Thu tiền → 500.000 chuyển khoản → Lưu", expect: "1 khoản thu 500.000 chuyển khoản, còn nợ 1.000.000", seed: full() }, async ({ s, p }) => {
  await p.run(async () => { await T.has("MV.length===2&&PY.length===1"); __ev("openPartner('k1')"); await T.sel("#sh [data-pay=in]"); T.set("#pf-a", 500000); await T.sel("#sh [data-m=transfer]"); await T.sel("#sh [data-sv]"); await T.asks(2); await T.sl(400); });
  const y = s.list("payments").find((x) => x.amount === 500000); eq([y?.method, y?.dir, y?.partner], ["transfer", "in", "k1"], "khoản thu"); eq(await p.ev("balance('k1')"), 1000000, "còn nợ");
});
tc("CN-03", "2.4", "Vừa", "Thu nợ số 0 bị chặn", { given: "Khách Một nợ 1.500.000", steps: "Thu tiền → xóa số → Lưu", expect: "Báo “Nhập số tiền”, không lưu", seed: full() }, async ({ s, p }) => { await p.run(async () => { await T.has("PY.length===1"); __ev("openPartner('k1')"); await T.sel("#sh [data-pay=in]"); T.set("#pf-a", ""); await T.sel("#sh [data-sv]"); await T.toast(/Nhập số tiền/); }); eq(s.list("payments").length, 1, "số khoản"); });
tc("CN-04", "US-ND-01, BR-ND-02, 03", "Cao", "Nhập nợ đầu kỳ không làm đổi doanh thu", { given: "Khách Hai chưa có giao dịch", steps: "Nhập nợ đầu kỳ 2.000.000, đang nợ", expect: "Công nợ 2.000.000, doanh thu vẫn 0", seed: base() }, async ({ s, p }) => {
  await p.run(async () => { __ev("openPartner('k2')"); await T.sl(100); __ev("ndEdit('pa','k2',()=>{})"); await T.sel("#sh [data-ndd='1'],#sh2 [data-ndd='1']"); T.set("#nda", 2000000); await T.sel("[data-ndok]"); await T.asks(2); await T.sl(400); });
  eq([s.all("partners").k2.nd, await p.ev("balance('k2')"), await p.ev("tqData(Date.now()).rev||0")], [2000000, 2000000, 0], "nợ đầu kỳ, công nợ, doanh thu");
});
tc("CN-05", "BR-ND-01 (trả dư)", "Vừa", "Nợ đầu kỳ NCC và khách trả dư đúng dấu", { given: "NCC Một, Khách Hai", steps: "Nhập nợ NCC 3.000.000 (shop đang nợ); Khách Hai trả dư 400.000", expect: "Công nợ NCC -3.000.000, khách -400.000", seed: base() }, async ({ p }) => {
  for (const [id, d, v] of [["n1", "1", 3000000], ["k2", "-1", 400000]]) await p.run(async (id, d, v) => { __ev(`ndEdit('pa','${id}',()=>{})`); await T.sel(`[data-ndd='${d}']`); T.set("#nda", v); await T.sel("[data-ndok]"); await T.asks(2); await T.sl(300); }, id, d, v);
  eq([await p.ev("balance('n1')"), await p.ev("balance('k2')")], [-3000000, -400000], "công nợ");
});
tc("CN-06", "BR-ND-04", "Vừa", "Nhập nợ cũ hàng loạt: tên mới tự tạo, tên trùng bị chặn", { given: "Chưa có Khách Ba", steps: "Nhập nợ cũ hàng loạt: 2 dòng cùng tên Khách Ba → Lưu; sửa dòng 2 thành Khách Một → Lưu", expect: "Lần đầu báo tên bị trùng; lần sau lưu đủ 2 khách", seed: base() }, async ({ s, p }) => {
  const t = await p.run(async () => {
    __ev("ndBulk()"); await T.sl(200); const R = (f) => T.qa(`#ov.on [data-f="${f}"]`); if (R("name").length < 2) { await T.click(/Thêm dòng/).catch(() => {}); }
    T.set(R("name")[0], "Khách Ba"); T.set(R("v")[0], 700000); await T.sl(80); if (R("name").length < 2) await T.click(/dòng/); T.set(R("name")[1], "Khách Ba"); T.set(R("v")[1], 100000); await T.sl(100);
    await T.sel("[data-ndbok]"); await T.asks(1); await T.sl(300); const t = T.toasts.map((x) => x.s).join("|") + T.text("#sh"); T.set(R("name")[1], "Khách Một"); await T.sl(100); await T.sel("[data-ndbok]"); await T.asks(2); await T.sl(800); return t;
  });
  has(t, /trùng/, "báo trùng"); const L = s.list("partners"); eq([L.find((x) => x.name === "Khách Ba")?.nd, L.find((x) => x.name === "Khách Một")?.nd], [700000, 100000], "nợ đã lưu");
});
tc("CN-07", "BR-CN-02", "Cao", "Trả sau không gắn phiếu thì trừ vào phiếu cũ trước", { given: "2 phiếu bán 400.000 và 600.000 chưa trả; thu 500.000 không gắn phiếu", steps: "Xem còn nợ từng phiếu", expect: "Phiếu cũ hết nợ, phiếu mới còn 500.000", seed: { ...base(), moves: { a: move("out", [["Đen", "S", 2, 200000]], { partner: "k1", at: 1e12 }), b: move("out", [["Đen", "S", 3, 200000]], { partner: "k1", at: 1.1e12 }) }, payments: { p: pay({ partner: "k1", amount: 500000 }) } } }, async ({ p }) => {
  const r = await p.run(async () => { await T.has("MV.length===2&&PY.length===1"); show("don"); await T.sl(150); T.qa("#v-don [data-rg]").find((b) => b.dataset.d === "0").click(); await T.sl(200); const c = T.qa("#v-don input[type=checkbox]").find((x) => /nợ/.test(T.n(x.closest("label") || x.parentElement))); T.set(c, true); await T.sl(200); return T.text("#v-don"); });
  has(r, /500\.000/, "còn nợ phiếu mới"); yes(await p.run(() => !T.qa("#v-don *").some((e) => Object.values(e.dataset).includes("a"))), "phiếu cũ vẫn hiện còn nợ");
});
tc("CN-08", "BR-TT-01", "Vừa", "Sửa khoản thu", { given: "Khoản thu 2.000.000", steps: "Thu chi → khoản thu → Sửa → 1.800.000 → Lưu → đồng ý", expect: "Khoản thu 1.800.000, công nợ 1.700.000", seed: full() }, async ({ s, p }) => {
  await p.run(async () => { await T.has("PY.length===1"); show("tien"); await T.sl(200); T.qa("#v-tien [data-rg=py]").find((b) => b.dataset.d === "0").click(); await T.sel("#ylist [data-payid]"); T.set("#vp-a", 1800000); await T.sel("#sh [data-sv]"); await T.asks(2); await T.sl(400); });
  eq([s.all("payments").p.amount, await p.ev("balance('k1')")], [1800000, 1700000], "khoản thu, công nợ");
});
tc("CN-09", "BR-TT-02, NFR-04", "Cao", "Xóa khoản thu rồi khôi phục", { given: "Khoản thu 2.000.000", steps: "Thu chi → mở khoản thu → Xóa → đồng ý; khôi phục ở nhật ký", expect: "Xóa: nợ 3.500.000; khôi phục: nợ 1.500.000", seed: full() }, async ({ s, p }) => {
  await p.run(async () => { await T.has("PY.length===1"); show("tien"); await T.sl(200); T.qa("#v-tien [data-rg=py]").find((b) => b.dataset.d === "0").click(); await T.sel("#ylist [data-payid]"); await T.sel("#sh [data-delpay]"); await T.asks(2); await T.sl(400); }); eq([s.list("payments").length, await p.ev("balance('k1')")], [0, 3500000], "sau khi xóa"); await p.run(() => T.restore('xoa')); eq([s.list("payments").length, await p.ev("balance('k1')")], [1, 1500000], "sau khôi phục");
});
tc("CN-10", "BR-KH-03", "Vừa", "Xóa khách còn nợ: cảnh báo, khôi phục được", { given: "Khách Một nợ 1.500.000", steps: "Chi tiết khách → Sửa thông tin → Xóa → đồng ý; khôi phục", expect: "Câu hỏi có nhắc còn nợ; khôi phục lại đủ", seed: full() }, async ({ s, p }) => {
  const a = await p.run(async () => { await T.has("PY.length===1"); __ev("openPartner('k1')"); await T.sel("#sh [data-ed]"); await T.sel("#sh [data-dl]"); const a = await T.asks(2); await T.sl(400); return a; }); has(a.join("|"), /nợ/, "cảnh báo"); yes(!s.all("partners").k1, "chưa xóa"); await p.run(() => T.restore('xoa')); eq(s.all("partners").k1?.name, "Khách Một", "sau khôi phục");
});
tc("CN-11", "2.1, BR-KH-01", "Vừa", "Thêm khách mới, bắt buộc có tên", { given: "Màn Khách", steps: "+ Thêm mới → Khách xưởng → bỏ trống tên → Lưu; điền “Chị Lan” → Lưu", expect: "Báo “Cần nhập tên”; sau đó có khách Chị Lan", seed: base() }, async ({ s, p }) => {
  await p.run(async () => { show("khach"); await T.sel("#kadd"); await T.click(/Khách xưởng|^Khách/); await T.sl(150); await T.click(/^Lưu/); await T.toast(/Cần nhập tên/); T.set(T.q("#sh input"), "Chị Lan"); await T.click(/^Lưu/); await T.sl(400); }); eq(s.list("partners").filter((x) => x.name === "Chị Lan").map((x) => x.kind), ["customer"], "khách mới");
});
tc("CN-12", "G-12, 1.5", "Cao", "Hủy đơn mà khách đã trả tiền riêng", { given: "Bán chịu 600.000, khách trả sau 600.000 không gắn phiếu", steps: "Hủy đơn bán", expect: "Công nợ thành -600.000 (shop giữ tiền của khách) và người hủy được báo trước điều này", seed: { ...base(), moves: { a: move("out", [["Đen", "S", 3, 200000]], { partner: "k1" }) }, payments: { p: pay({ partner: "k1", amount: 600000 }) } } }, async ({ p }) => {
  const a = await p.run(async () => { await T.has("MV.length===1&&PY.length===1"); __ev("viewOrder('a')"); await T.click(/Hủy (phiếu|đơn)/); const a = await T.asks(2); await T.sl(400); return a; });
  eq(await p.ev("balance('k1')"), -600000, "công nợ"); has(a.join("|"), /trả riêng|đã trả|âm|thu riêng/, "không báo trước công nợ sẽ âm");
});
tc("CT-01", "G-14, BR-CT-02", "Vừa", "Sửa phiếu bán không làm mất ảnh chứng từ chuyển khoản", { given: "Bán 3 cái, chuyển khoản 600.000, khoản thu có 1 ảnh chứng từ", steps: "Sửa phiếu còn 2 cái, trả 400.000", expect: "Ảnh chứng từ vẫn gắn với khoản thu của phiếu", seed: base() }, async ({ s, p }) => {
  await p.run((o) => T.slip(o), { type: "out", partner: "k1", cells: { "Đen|M": 3 }, unit: 200000, paid: 600000, method: "transfer" }); const y = s.list("payments")[0], m = s.list("moves")[0];
  await s.seed({ proofs: { ["payments__" + y.id]: { col: "payments", id: y.id, imgs: [{ id: "local/x.png" }], at: 1 } } });
  await p.run(async (id) => { await T.home(); __ev(`editOrder('${id}')`); await T.until(() => document.querySelector('#ct-lines input[data-f="qty"]')); T.set('#ct-lines input[data-f="qty"]', 2); await T.sl(60); T.set("#ct-paid", 400000); await T.sl(60); await T.slipSave(); }, m.id);
  const y2 = s.list("payments")[0]; yes(s.all("proofs")["payments__" + y2.id], "khoản thu mới có mã khác, ảnh chứng từ còn gắn với khoản thu cũ đã bị xóa nên không xem được từ phiếu");
});
tc("CT-02", "BR-CT-01", "Vừa", "Đính ảnh chuyển khoản khi thu tiền", { given: "Khách Một nợ 1.500.000", steps: "Thu tiền → Chuyển khoản → chọn ảnh → Lưu", expect: "Khoản thu có ảnh chứng từ xem được", seed: full() }, async ({ s, p }) => {
  const r = await p.run(async () => {
    await T.has("PY.length===1"); __ev("openPartner('k1')"); await T.sel("#sh [data-pay=in]"); T.set("#pf-a", 100000); await T.sel("#sh [data-m=transfer]"); await T.sl(200);
    const i = document.querySelector('#sh input[type=file]'); if (!i) throw new Error("không có ô chọn ảnh: " + T.text("#sh")); const cv = document.createElement("canvas"); cv.width = cv.height = 60; cv.getContext("2d").fillRect(0, 0, 30, 30); const b = await new Promise((r) => cv.toBlob(r, "image/png")); const dt = new DataTransfer(); dt.items.add(new File([b], "ck.png", { type: "image/png" })); i.files = dt.files; i.dispatchEvent(new Event("change", { bubbles: true })); await T.sl(600);
    await T.sel("#sh [data-sv]"); await T.asks(2); await T.sl(3000); return 1;
  });
  const y = s.list("payments").find((x) => x.amount === 100000), f = s.list("proofs")[0]; eq([f?.col, f?.id, f?.imgs?.length], ["payments", y.id, 1].map((v, i) => (i === 1 ? f?.id : v)), "bản ghi chứng từ"); yes(Object.keys(s.all("proofs"))[0] === "payments__" + y.id, "gắn sai khoản thu");
  const im = f.imgs[0], id = im.id || im; eq((await fetch(s.base + "/_blob/" + id)).status, 200, "mở ảnh");
});
tc("CN-13", "2.1 Nhóm, BR-KH-02", "Vừa", "Ô chọn khách chỉ hiện đúng nhóm", { given: "Có khách xưởng, khách chi nhánh, NCC", steps: "Mở ô chọn khách ở phiếu bán và ô chọn NCC ở phiếu nhập", expect: "Phiếu bán: chỉ khách xưởng; phiếu nhập: chỉ NCC hàng", seed: (() => { const b = base(); b.partners.kb = { kind: "customer", name: "Khách CN", branch: "b1", createdAt: 1 }; return { ...b, branches: { b1: { name: "CN Một" } } }; })() }, async ({ p }) => {
  const f = (t) => p.run(async (t) => { await T.home(); await T.sel(`#v-kho [data-ht="${t}"]`); await T.sel("#ppart"); const L = T.qa("#sh2 [data-pick]").map((x) => x.dataset.pick).filter(Boolean); document.querySelector("#ov2").classList.remove("on"); return L.sort(); }, t); eq(await f("out"), ["k1", "k2"], "phiếu bán"); eq(await f("in"), ["n1"], "phiếu nhập");
});
