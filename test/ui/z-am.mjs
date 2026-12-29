// Tồn âm hiện số âm, chữ đỏ ở ô màu × size và ở tổng của mã (CR-083 mục 65)
import { tc, eq } from "./tc.mjs";
import { DB2 } from "./t-tongthe.mjs";
const B = { by: "demo-owner", byName: "Demo" };
const SEED = () => { const d = DB2(); d.products["AO-01"].stock = { "Đen__S": -3, "Đen__M": 1, "Trắng__": -4 }; d.products["AO-01"].colors = ["Đen", "Trắng"];
  d.bmoves = { ...d.bmoves, am: { br: "b1", type: "out", partner: "k3", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 40, unit: 1000, cost: 1 }], at: Date.now() - 1000, ...B } }; return d; };
const DO = (e) => { const [r, g, b] = getComputedStyle(e).color.match(/\d+/g).map(Number); return r > 150 && g < 90 && b < 90; };
for (const gd of ["", "moi"]) for (const vp of ["pc", "phone"]) tc(`AM-01${gd ? "m" : "c"}${vp === "pc" ? "a" : "b"}`, "CR-083", "Cao", `Tồn âm: số âm màu đỏ ở kho, chi tiết mã, phiếu bán, chi nhánh (${gd ? "giao diện mới" : "giao diện cũ"}, ${vp})`, { vp, ...(gd ? { env: { KAMY_GD: "moi" }, gd: 1 } : {}), seed: SEED(), given: "AO-01: Đen S −3, Đen M 1, Trắng SL tổng −4; chi nhánh âm Đen S", steps: "Mở Kho, chi tiết mã, phiếu bán, mã ở chi nhánh", expect: "Ô âm hiện −3, −4 màu đỏ; tổng −6 màu đỏ" }, async ({ p }) => {
  const r = await p.run(async (src) => {
    const DO = eval(src), out = {}, tim = (s, re) => T.qa(s).filter((e) => e.offsetParent && re.test(e.textContent.replace(/\s/g, "")) && !e.children.length).map((e) => DO(e));
    await T.until(() => __ev("permReady&&loaded&&!!P['AO-01']&&BM.length>0"), 9000, "dữ liệu"); await T.home(); __ev("show('kho')"); window.kpGd?.mode?.("kho"); await T.sl(600);
    out.the = tim("#list .tt b", /^[-−]6$/); __ev("openProduct('AO-01')"); await T.sl(400); out.chiTiet = tim("#sh .mx td", /^[-−][34]$/); out.tong = tim("#sh p b", /^[-−]6$/); __ev("close()");
    __ev("setType('out')"); __ev("addLine('AO-01')"); __ev("show('phieu')"); await T.sl(500); out.phieuBan = tim("#plines small", /^còn[-−][34](,|$)/);
    __ev("close()"); __ev("brCode('b1','AO-01')"); await T.sl(500); out.tieuDe = tim("#sh h3 span, #sh .note b span", /^[-−]\d+$/); out.chiNhanh = tim("#sh td, #sh td *", /^[-−]\d+$/); return out;
  }, DO.toString());
  if (process.env.SHOT) await p.shot(`${process.env.SHOT}/am-${gd || "cu"}-${vp}.png`);
  eq([r.the, r.chiTiet, r.tong, r.phieuBan, r.chiNhanh.length > 0 && r.chiNhanh.every(Boolean), r.tieuDe], [[true], [true, true], [true], [true, true], true, [true, true, true]], "số âm, màu đỏ");
});
