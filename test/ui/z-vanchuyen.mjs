// Đơn vị vận chuyển, công nợ vận chuyển (CR-014 phần B): phí mặc định chưa trả, nợ từng đơn vị, trả chuyến cũ trước
import { tc, eq, has, base, units } from "./tc.mjs";

const CAR = { xt: { name: "Xe Tùng", phone: "0911", at: 1 }, xh: { name: "Xe Hải", at: 2 } };
const SEED = (o = {}) => ({ ...base({ "Đen__S": 20 }), ...units, branches: { b1: { name: "Cửa hàng Q1", createdAt: 1 } }, carriers: CAR, ...o });
const ready = (p) => p.run(() => T.until(() => __ev("Object.keys(BRS).length>0&&!!P['AO-01']") && Object.keys(kpRaw("carriers")).length > 1, 8000, "dữ liệu"));
// Số trên Vốn thực tế và Tồn quỹ; chi phí là tổng mọi khoản chi
const so = (p) => p.ev("(()=>{const v=vtData();return {tq:v.tq,vc:v.vc,net:v.net,chi:CAPS.filter(x=>x.kind==='exp').reduce((a,x)=>a+(+x.amount||0),0)}})()");
const no = (p, id) => p.ev(`kpVc.stat('${id}').owe`);
const chuyen = (p, o) => p.run((o) => T.br(o), { type: "in", cells: { "Đen|S": 10 }, fee: 200000, xong: true, ...o });
const xong = (p, n) => p.run((n) => T.until(() => __ev(`CAPS.filter(x=>x.trip).length>=${n}`), 6000, "khoản phí"), n);

tc("VC-01", "CR-014 B điều 8, 10", "Cao", "Phí 200.000 chưa trả: chưa chọn đơn vị thì không lưu; chọn Xe Tùng thì chi phí tăng, Tồn quỹ không đổi, nợ Xe Tùng", { given: "Kho tổng 20 cái, có Xe Tùng, Xe Hải", steps: "Chuyển 10 cái sang Q1, phí 200.000, không điền Đã trả; lần đầu không chọn đơn vị, lần hai chọn Xe Tùng; hoàn tất", expect: "Lần đầu báo chọn đơn vị vận chuyển, không có phiếu; lần hai: chi phí +200.000, Tồn quỹ không đổi, Shop còn nợ đơn vị vận chuyển 200.000", seed: SEED() }, async ({ s, p }) => {
  await ready(p); const a = await so(p);
  const r = await chuyen(p, { feePd: 0, xong: false }); has(r.toasts.join("|"), /chọn đơn vị vận chuyển/, "câu báo"); eq(s.list("transfers").length, 0, "số phiếu");
  await chuyen(p, { feePd: 0, car: "xt" }); await xong(p, 1);
  const b = await so(p); eq([b.chi - a.chi, b.tq - a.tq, b.vc, a.net - b.net], [200000, 0, 200000, 200000], "chi phí, tồn quỹ, nợ vận chuyển, vốn sau khi trả hết nợ");
  eq(s.list("capital").map((x) => [x.amount, x.paid, x.car]), [[200000, false, "xt"]], "khoản phí");
});
tc("VC-02", "CR-014 B điều 9", "Cao", "Phí 200.000 bấm Trả đủ lúc ghi: Tồn quỹ trừ ngay, không có nợ", { given: "Kho tổng 20 cái", steps: "Chuyển 10 cái sang Q1, phí 200.000, bấm Trả đủ, không chọn đơn vị; hoàn tất", expect: "Chi phí +200.000, Tồn quỹ −200.000, không nợ ai", seed: SEED() }, async ({ s, p }) => {
  await ready(p); const a = await so(p); await chuyen(p, {}); await xong(p, 1);
  const b = await so(p); eq([b.chi - a.chi, b.tq - a.tq, b.vc], [200000, -200000, 0], "chi phí, tồn quỹ, nợ vận chuyển");
  eq(s.list("capital").map((x) => x.paid), [true], "đã trả");
});
tc("VC-03", "CR-014 B điều 8, 11, 12", "Cao", "Trả Xe Tùng 150.000 ở màn Đơn vị vận chuyển; nợ Xe Hải không đổi; hủy phiếu thì hết nợ, phần đã trả vẫn là chi phí", { given: "Nợ Xe Tùng 200.000 (chuyển Q1), nợ Xe Hải 80.000", steps: "Mở Khách / nhà cung cấp › 🚚 Đơn vị vận chuyển › Xe Tùng › Thanh toán 150.000; rồi hủy phiếu chuyển hàng của Xe Tùng", expect: "Sau khi trả: Tồn quỹ −150.000, Xe Tùng còn 50.000, Xe Hải 80.000, chi phí không đổi. Sau khi hủy: hết nợ Xe Tùng; 150.000 đã trả vẫn là chi phí nên Tồn quỹ không đổi; chi phí −50.000 (phần chưa trả)", seed: SEED() }, async ({ s, p }) => {
  await ready(p);
  await chuyen(p, { feePd: 0, car: "xh", fee: 80000 }); await chuyen(p, { feePd: 0, car: "xt" }); await xong(p, 2);
  const a = await so(p);
  await p.run(async () => {
    await T.home(); __ev("show('khach')"); await T.sl(400); await T.sel("#kpvcbtn"); await T.sl(200);
    await T.sel('#sh [data-kpvcv="xt"]'); await T.sel('#sh [data-kpvcpay="xt"]'); T.set("#kpvc-amt", 150000); await T.sel("#sh [data-kpvcpaid]"); await T.sl(700);
  });
  const b = await so(p); eq([b.tq - a.tq, b.chi - a.chi, await no(p, "xt"), await no(p, "xh")], [-150000, 0, 50000, 80000], "tồn quỹ, chi phí, nợ Xe Tùng, nợ Xe Hải");
  has(await p.run(() => T.text("#sh")), /Còn nợ\s*50\.000/, "màn chi tiết");
  const id = s.list("transfers").find((t) => t.car === "xt").id;
  await p.run(async (id) => { __ev("close()"); await T.xfOpen(id); await T.xf("cancel"); await T.xf("agree"); }, id);
  await p.run(() => T.until(() => !__ev("CAPS.some(x=>x.car==='xt'&&x.paid===false)"), 6000, "khoản nợ Xe Tùng đã xóa"));
  const c = await so(p); eq([c.tq - b.tq, b.chi - c.chi, await no(p, "xt"), await no(p, "xh")], [0, 50000, 0, 80000], "sau khi hủy");
});
tc("VC-04", "CR-014 B mục Công nợ điều 4, 8", "Cao", "Không trả quá số nợ; hủy một lần trả cần mật mã và lý do", { given: "Nợ Xe Tùng 200.000", steps: "Thanh toán 300.000; rồi trả 120.000; rồi bấm Hủy lần trả đó", expect: "300.000 bị từ chối, nợ vẫn 200.000; trả 120.000 còn 80.000; hủy xong nợ lại 200.000, Tồn quỹ như ban đầu", seed: SEED() }, async ({ s, p }) => {
  await ready(p); await chuyen(p, { feePd: 0, car: "xt" }); await xong(p, 1); const a = await so(p);
  const r = await p.run(async () => { __ev("kpVc.open()"); await T.sl(200); await T.sel('#sh [data-kpvcv="xt"]'); await T.sel('#sh [data-kpvcpay="xt"]'); T.set("#kpvc-amt", 300000); const k = T.toasts.length; await T.sel("#sh [data-kpvcpaid]"); await T.sl(700); return T.toasts.slice(k).map((x) => x.s).join("|"); });
  has(r, /không trả quá/, "câu báo"); eq(await no(p, "xt"), 200000, "nợ không đổi");
  await p.run(async () => { T.set("#kpvc-amt", 120000); await T.sel("#sh [data-kpvcpaid]"); await T.sl(800); }); eq([await no(p, "xt"), (await so(p)).tq - a.tq], [80000, -120000], "sau khi trả 120.000");
  await p.run(async () => { await T.until(() => T.q("#sh [data-kpvcun]"), 4000, "nút Hủy lần trả"); await T.sel("#sh [data-kpvcun]"); await T.asks(3, 500); await T.sl(900); });
  eq([await no(p, "xt"), (await so(p)).tq - a.tq, s.list("carpay").map((x) => x.status)], [200000, 0, ["deleted"]], "sau khi hủy lần trả");
});
tc("VC-05", "CR-014 B điều 2, 4; C", "Vừa", "Phiếu trở hàng cho khách có ô phí shop trả và đơn vị vận chuyển; tên đơn vị vận chuyển trùng thì không lưu", { given: "Có Xe Tùng, khách Khách Một", steps: "Thêm đơn vị “xe  tùng”; thêm “Xe Tùng 2”. Lập phiếu trở hàng cho Khách Một, phí 30.000, chọn Xe Tùng, lưu", expect: "“xe  tùng” báo trùng, nút Lưu khóa; “Xe Tùng 2” lưu được. Phiếu trở hàng lưu phí 30.000, Xe Tùng, chưa trả", seed: SEED() }, async ({ s, p }) => {
  await ready(p);
  const t = await p.run(async () => { __ev("kpVc.open()"); await T.sl(200); await T.sel("#sh [data-kpvcadd]"); T.set("#vc-n", "xe  tùng"); await T.sl(150); return { off: T.q("#sh [data-kpvcsave]").disabled, txt: T.text("#sh") }; });
  eq(t.off, true, "nút Lưu khóa"); has(t.txt, /đã có/, "câu báo trùng");
  await p.run(async () => { T.set("#vc-n", "Xe Tùng 2"); await T.sl(150); await T.sel("#sh [data-kpvcsave]"); await T.sl(500); });
  eq(s.list("carriers").map((x) => x.name).sort(), ["Xe Hải", "Xe Tùng", "Xe Tùng 2"], "danh bạ");
  const r = await p.run(async () => {
    __ev("close()"); __ev("shEdit(null)"); await T.sl(400); __ev("SHIP.tp='k1';SHIP.tb=''"); await T.pickCode("#pq", "AO-01"); T.set(T.cell("#plines", "Đen", "S"), 3); await T.sel("#psave");
    await T.until(() => T.q("#sh-fee"), 3000, "ô phí cho khách"); T.set("#sh-fee", 30000); await T.until(() => T.q("#kpvc"), 3000, "ô đơn vị"); await T.vcPick("xt");
    const txt = T.text("#kpvc"); await T.sel("#sh [data-shok]"); await T.toast(/Đã lưu phiếu trở hàng/); return txt;
  });
  has(r, /Còn nợ\s*30\.000.*Xe Tùng/, "trạng thái phí");
  eq(s.list("ships").map((x) => [x.partner, x.fee, x.car, x.feePd]), [["k1", 30000, "xt", 0]], "phiếu trở hàng");
});
const PK = { k9: { partner: "k1", reason: "store", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 2, unit: 200000 }], fee: 30000, car: "xt", feePd: 0, feeM: "cash", status: "open", ship: "", by: "demo-owner", byName: "Demo", at: Date.now() - 60000 } };
tc("VC-06", "CR-014 B điều 7", "Cao", "Phiếu sắp hàng có phí trở hàng thành phiếu bán: phí vào chi phí, còn nợ Xe Tùng", { given: "Phiếu sắp hàng 2 cái cho Khách Một, phí 30.000 Xe Tùng chưa trả", steps: "Mở phiếu sắp hàng → chuyển thành phiếu bán → lưu", expect: "Có khoản chi 30.000 Vận chuyển trở hàng, chưa trả; nợ Xe Tùng 30.000; công nợ khách chỉ có tiền hàng", seed: SEED({ picks: PK }) }, async ({ s, p }) => {
  await ready(p); await p.run(() => T.until(() => __ev("PK.length===1"), 6000, "phiếu sắp hàng"));
  await p.run(async () => { await T.home(); __ev("viewPick(PK[0])"); await T.sl(200); await T.click(/phiếu bán|bán hàng/i); await T.until(() => T.q("#psave") || T.q("#sh [data-ok]")); await T.sl(200); if (!T.q("#sh [data-ok]")) await T.sel("#psave"); await T.slipMoney({ unit: 200000, paid: 0 }); return T.slipSave(); });
  await xong(p, 1);
  eq(s.list("capital").map((x) => [x.amount, x.paid, x.car, x.cat, x.move === s.list("moves")[0]?.id]), [[30000, false, "xt", "Vận chuyển trở hàng", true]], "khoản phí");
  eq([await no(p, "xt"), await p.ev("balance('k1')")], [30000, 400000], "nợ Xe Tùng, khách nợ");
});
for (const vp of ["pc", "phone"]) tc("VC-20" + (vp === "pc" ? "a" : "b"), "CR-082", "Cao", "Đơn vị vận chuyển: sửa phí từng chuyến, tiền đã trả ngay trên bảng (" + vp + ")", { vp, given: "Hai chuyến 200.000 và 100.000, đã trả 150.000", steps: "Mở Xe Tùng › Sửa phí, tiền đã trả; chuyến 100.000 thành 130.000, lần trả 150.000 thành 120.000; Lưu", expect: "Chi phí 330.000, Tồn quỹ trừ 120.000, nợ 210.000", seed: SEED({ capital: { a: { kind: "exp", cat: "Vận chuyển trở hàng", amount: 50000, paid: false, trip: "A", car: "xt", note: "chuyến một", at: 100 }, "a-P": { kind: "exp", cat: "Vận chuyển trở hàng", amount: 150000, paid: true, paidAt: 300, method: "cash", carpay: "P", trip: "A", car: "xt", note: "chuyến một", at: 100, splitOf: "a" }, b: { kind: "exp", cat: "Vận chuyển trở hàng", amount: 100000, paid: false, trip: "B", car: "xt", note: "chuyến hai", at: 200 } }, carpay: { P: { car: "xt", amount: 150000, method: "cash", note: "", at: 300, by: "demo-owner", byName: "Demo", parts: [{ id: "a-P", amt: 150000 }] } } }) }, async ({ s, p }) => {
  await p.run(() => T.until(() => Object.keys(kpRaw("carpay")).length && __ev("CAPS.length") >= 3, 8000, "dữ liệu")); const a = await so(p);
  await p.run(async () => { await T.home(); __ev("show('khach')"); await T.sl(400); await T.sel("#kpvcbtn"); await T.sel('[data-kpvcv="xt"]'); await T.sel("[data-kpvsua]"); await T.until(() => T.q("[data-kpvsok]"), 5000, "ô sửa"); T.set(T.q('[data-kpvf="B"]'), 130000); T.set(T.q('[data-kpvp="P"]'), 120000); await T.sl(100); });
  if (process.env.SHOT) await p.shot(`${process.env.SHOT}/vc-sua-${vp}.png`); has(await p.run(() => T.text("#kpvsx")), /Đổi 2 dòng\. Còn nợ 150\.000 → 210\.000/, "xem trước"); eq(await p.run(() => [document.documentElement.scrollWidth <= innerWidth, T.q("#sh").scrollWidth <= T.q("#sh").clientWidth + 1]), [true, true], "vừa màn");
  await p.run(async () => { await T.sel("[data-kpvsok]"); await T.sl(1200); }); const b = await so(p); eq([b.chi - a.chi, b.tq - a.tq, b.vc, await no(p, "xt"), s.list("carpay").filter((x) => x.status !== "deleted").map((x) => [x.amount, x.at])], [30000, 30000, 210000, 210000, [[120000, 300]]], "chi phí, tồn quỹ, nợ, lần trả");
});
