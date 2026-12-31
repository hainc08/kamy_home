// In tem (CR-097): In ngay mở bảng in đúng khổ giấy; Ảnh, PDF trên điện thoại mở bảng Chia sẻ
import { tc, eq, has, yes, base } from "./tc.mjs";

const phone = { width: 390, height: 844, deviceScaleFactor: 2, mobile: true };
const DU = { ...base({ "Đen__S": 10 }), partners: { k1: { name: "Chị Lan", kind: "customer", phone: "0900000001", address: "12 Phố Huế", at: 1 } },
  branches: { b1: { name: "Cửa hàng Q1", staff: [], at: 1 } }, bmoves: { q1: { br: "b1", type: "out", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 1, unit: 250000, cost: 1 }], at: 6, hist: [] } },
  moves: { m1: { type: "out", partner: "k1", at: 5, by: "demo-owner", byName: "Demo", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 2, unit: 200000 }] } } };
const mo = (p, id = "m1") => p.run(async (id) => { await T.until(() => __ev(`permReady&&(MV.some(m=>m.id==='${id}')||BM.some(m=>m.id==='${id}'))`), 8000, "phiếu"); window.__in = 0; window.print = () => { window.__in++; }; if (id === "q1") { __ev("brDoc('q1')"); await T.sel("[data-bdtem]"); } else __ev(`printSheet('${id}')`); await T.sl(200); }, id);
// Khổ giấy thật khi in: [số trang, rộng mm]
const giay = async (p) => { const r = await p.S("Page.printToPDF", { preferCSSPageSize: true, printBackground: true }), t = Buffer.from(r.data, "base64").toString("latin1"), B = [...t.matchAll(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/g)]; if (process.env.SHOT) (await import("node:fs")).writeFileSync(`${process.env.SHOT}/tem-${Math.round((B[0][1] * 25.4) / 72)}.pdf`, Buffer.from(r.data, "base64")); return [B.length, Math.round((B[0][1] * 25.4) / 72)]; };
const thay = (p) => p.run(() => { const b = document.getElementById("kpin"); return b ? T.n(b) : ""; });

tc("TEM-01", "CR-097", "Cao", "In ngay mở bảng in, một trang đúng khổ K80, K58, tem gói hàng 100 mm; máy từng chọn Ảnh PNG vẫn thấy In ngay", { vp: "phone", seed: DU, given: "Phiếu bán 2 cái cho Chị Lan; máy đã nhớ kiểu Ảnh PNG từ bản cũ", steps: "Mở In tem; bấm In tem hóa đơn; đổi K58, in lại; in tem dán gói hàng", expect: "Mỗi lần bấm mở bảng in đúng một lần; giấy 80, 58, 100 mm, một trang, chỉ có tem; chạm lại màn hình thì tem được dọn" }, async ({ p }) => {
  await p.vp(phone); await p.run(() => __ev("LS.set('tem',{sz:'k80',fmt:'png'})")); await mo(p);
  eq(await p.run(() => [T.qa("#temfm button").map(T.n), T.n(T.q("#temfm .on")), T.vis(T.q("#kptemn"))]), [["In ngay", "Ảnh PNG", "PDF"], "In ngay", true], "cách in"); if (process.env.SHOT) await p.shot(`${process.env.SHOT}/in-tem.png`);
  yes(await p.run(() => { const s = T.q("#sh"); return s.scrollWidth <= s.clientWidth + 1 && T.qa("#temfm button").every((b) => b.getBoundingClientRect().height >= 36); }), "không tràn, nút đủ cao");
  await p.run(() => T.sel('#sh [data-tem="bill"]')); eq(await p.ev("window.__in"), 1, "mở bảng in"); has(await thay(p), /Chị Lan.*AO-01.*400\.000/, "nội dung"); eq(await giay(p), [1, 80], "giấy K80");
  yes(await p.run(() => { const b = document.getElementById("kpin"); return b.scrollWidth <= b.clientWidth + 1; }), "chữ không tràn giấy");
  await p.run(() => { dispatchEvent(new Event("afterprint")); }); yes(await thay(p), "iPhone báo in xong sớm: tem vẫn còn"); await p.run(() => T.q("#sh h2").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }))); eq([await thay(p), await p.run(() => document.documentElement.classList.contains("kpin"))], ["", false], "dọn");
  await p.run(async () => { await T.sel('#sh [data-sz="k58"]'); await T.sel('#sh [data-tem="bill"]'); }); eq([await p.ev("window.__in"), ...(await giay(p))], [2, 1, 58], "giấy K58");
  await p.run(() => T.sel('#sh [data-tem="gl"]')); eq([await p.ev("window.__in"), ...(await giay(p))], [3, 1, 100], "tem gói hàng"); has(await thay(p), /Người nhận\s*Chị Lan.*0900000001.*12 Phố Huế/, "người nhận");
});
const GIA = (loi) => { window.__gui = []; window.__tai = 0; window.html2canvas = async () => { const c = document.createElement("canvas"); c.width = 288; c.height = 400; return c; }; __ev("pdfLib=Promise.resolve();downloads={save:async()=>{window.__tai++}}"); let n = 0;
  Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true }); Object.defineProperty(navigator, "share", { configurable: true, value: async ({ files }) => { if (n++ === 0 && loi) throw new DOMException("x", loi); window.__gui.push([files[0].name.replace(/\d+/, "N"), files[0].type]); } }); const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (/pointer:\s*coarse/.test(q) ? { matches: window.__cham } : mm(q)); window.__cham = true; };
tc("TEM-02", "CR-097", "Cao", "Ảnh PNG: điện thoại mở bảng Chia sẻ, máy tính tải file về; máy đòi bấm lại thì có nút gửi", { vp: "phone", seed: DU, given: "Điện thoại chia sẻ được file", steps: "Chọn Ảnh PNG, in; lần đầu máy chặn; bấm nút gửi; rồi thử như máy tính", expect: "Gửi đúng ảnh .png, không tải file; máy tính thì tải file" }, async ({ p }) => {
  await p.vp(phone); await mo(p); await p.run(GIA, "NotAllowedError"); await p.run(async () => { await T.sel('#sh [data-w="png"]'); await T.sel('#sh [data-tem="bill"]'); await T.until(() => T.q("[data-temgui]"), 4000, "nút gửi"); });
  eq(await p.run(() => [window.__gui, window.__tai, window.__in]), [[], 0, 0], "chưa gửi"); await p.run(async () => { await T.sel("[data-temgui]"); await T.until(() => window.__gui.length, 3000, "đã gửi"); }); eq(await p.run(() => [window.__gui, window.__tai]), [[["Tem-hoa-don-N-K80.png", "image/png"]], 0], "gửi ảnh");
  await p.run(async () => { await T.sel('#sh [data-tem="bill"]'); await T.until(() => window.__gui.length > 1, 4000, "gửi thẳng"); window.__cham = false; await T.sel('#sh [data-tem="bill"]'); await T.until(() => window.__tai, 4000, "tải file"); }); eq(await p.run(() => [window.__gui.length, window.__tai]), [2, 1], "máy tính tải file");
  await p.run(async () => { __ev("printSheet('m1')"); await T.sl(150); }); eq(await p.run(() => T.n(T.q("#temfm .on"))), "Ảnh PNG", "nhớ cách in");
});
tc("TEM-03", "CR-097", "Vừa", "Người dùng đóng bảng Chia sẻ thì không báo lỗi, không tải file; phiếu chi nhánh in ngay có tên chi nhánh", { vp: "phone", seed: DU, given: "Phiếu bán của Cửa hàng Q1", steps: "In ngay; rồi chọn Ảnh PNG và đóng bảng Chia sẻ", expect: "Tem ghi Cửa hàng Q1; đóng bảng thì thôi" }, async ({ p }) => {
  await p.vp(phone); await mo(p, "q1"); await p.run(() => T.sel('#sh [data-tem="bill"]')); eq(await p.ev("window.__in"), 1, "bảng in"); has(await thay(p), /Cửa hàng Q1/, "tên chi nhánh");
  await p.run(GIA, "AbortError"); await p.run(async () => { await T.sel('#sh [data-w="png"]'); await T.sel('#sh [data-tem="bill"]'); await T.sl(700); }); eq(await p.run(() => [window.__gui.length, window.__tai, !!T.q("[data-temgui]")]), [0, 0, false], "đóng bảng Chia sẻ");
});
