// Ô vị trí để hàng trên mã hàng, mỗi nơi một ô, sửa không cần mật mã (CR-019)
import { tc, eq, has, yes, base } from "./tc.mjs";
import { shop, SALES, ON } from "./c-quyen.mjs";

const G = { env: { KAMY_GUARD: "on" }, init: "window.__pinTay=1" }; // hộp mật mã hiện là không ai điền, ca sẽ treo
const SEED = (lm) => { const d = base(); d.products["AO-01"] = { ...d.products["AO-01"], ...(lm ? { loc_main: lm } : {}) }; d.branches = { b1: { name: "Q1", createdAt: 1 } }; return d; };
const ready = (p) => p.run(() => T.until(() => __ev("!!P['AO-01']"), 8000, "dữ liệu"));
const openA = (p) => p.run(async () => { __ev("openProduct('AO-01')"); await T.until(() => T.q("#kplocin"), 4000, "ô vị trí"); });
// Gõ rồi bấm ra ngoài
const write = (p, v) => p.run(async (v) => { const i = T.q("#kplocin"); i.focus(); T.set(i, v); i.blur(); await T.sl(50); }, v);
const loc = (s, k) => s.all("products")["AO-01"][k];
const net = (p, off) => p.S("Network.emulateNetworkConditions", { offline: off, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });

tc("VT-01", "CR-019 điều 1, 2; nghiệm thu 1", "Cao", "Cửa hàng chính ghi vị trí cho mã, bấm ra ngoài là lưu, không hỏi mật mã; tải lại vẫn còn", { ...G, given: "AO-01 chưa có vị trí", steps: "Mở AO-01, bấm ô “Ghi vị trí”, gõ “Kệ 3”, bấm ra ngoài; tải lại trang, mở lại AO-01", expect: "Không hỏi mật mã, lý do; ô ghi “Kệ 3”", seed: SEED() }, async ({ s, p }) => {
  await ready(p); await openA(p);
  const ph = await p.run(() => T.q("#kplocin").placeholder);
  has(ph, /Ghi vị trí/, "chữ mờ khi chưa ghi");
  await write(p, "Kệ 3");
  await p.run(() => T.until(() => kpRaw("products")["AO-01"]?.loc_main === "Kệ 3", 5000, "đã lưu"));
  eq(await p.run(() => !!T.q("#kppin")), false, "hộp mật mã");
  eq(loc(s, "loc_main"), "Kệ 3", "server");
  await p.open(); await ready(p); await openA(p);
  eq(await p.run(() => T.q("#kplocin").value), "Kệ 3", "sau khi tải lại");
});

tc("VT-02", "CR-019 điều 3, 4; nghiệm thu 2", "Cao", "Chi nhánh có ô vị trí riêng: Q1 ghi “Tủ kính”, cửa hàng chính vẫn là “Kệ 3”", { ...ON, given: "AO-01 ở cửa hàng chính để “Kệ 3”; nhân viên thuộc Q1", steps: "Nhân viên Q1 mở AO-01, gõ “Tủ kính”, bấm ra ngoài", expect: "Ô của Q1 lúc đầu trống; lưu vào vị trí Q1; vị trí cửa hàng chính không đổi", raw: true }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, SALES, SEED("Kệ 3"));
  await s.post("/api/update", { c: "branches", id: "b1", data: { staff: [uid] } }, own);
  const p = await page({ cookie: nv }); await ready(p);
  await p.run(() => T.until(() => __ev("myBr()==='b1'"), 6000, "nhân viên được gán Q1"));
  await openA(p);
  eq(await p.run(() => T.q("#kplocin").value), "", "ô của Q1 lúc đầu");
  await write(p, "Tủ kính");
  await p.run(() => T.until(() => kpRaw("products")["AO-01"]?.loc_b1 === "Tủ kính", 5000, "đã lưu"));
  eq([loc(s, "loc_main"), loc(s, "loc_b1")], ["Kệ 3", "Tủ kính"], "server");
});

tc("VT-03", "CR-019 điều 5", "Cao", "Hai máy: máy kia tự cập nhật; máy đang gõ dở không bị đè chữ", { given: "Máy A, B cùng mở AO-01", steps: "A ghi “Kệ 5”; B bắt đầu gõ “đang gõ”; A ghi “Kệ 6”", expect: "B thấy “Kệ 5” không cần tải lại; lúc B đang gõ, chữ của B giữ nguyên", seed: SEED() }, async ({ p, page }) => {
  await ready(p); await openA(p);
  const b = await page(); await ready(b); await openA(b);
  await write(p, "Kệ 5");
  await b.run(() => T.until(() => T.q("#kplocin").value === "Kệ 5", 4000, "máy B tự cập nhật"));
  await b.run(() => { const i = T.q("#kplocin"); i.focus(); T.set(i, "đang gõ"); });
  await write(p, "Kệ 6");
  await b.run(() => T.until(() => kpRaw("products")["AO-01"]?.loc_main === "Kệ 6", 4000, "máy B nhận dữ liệu"));
  await b.run(() => T.sl(1500));
  eq(await b.run(() => T.q("#kplocin").value), "đang gõ", "chữ máy B đang gõ");
});

tc("VT-04", "CR-019 nghiệm thu 5", "Cao", "Mất mạng lúc lưu: báo chưa lưu, chữ vừa gõ còn nguyên", { okErr: /Failed to fetch|ERR_|network|writeErr/i, given: "Đang mở AO-01", steps: "Ngắt mạng, gõ “Kệ 7”, bấm ra ngoài", expect: "Báo chưa lưu được vị trí; ô vẫn ghi “Kệ 7”", seed: SEED() }, async ({ s, p }) => {
  await ready(p); await openA(p);
  await net(p, true);
  await write(p, "Kệ 7");
  const r = await p.run(async () => { await T.until(() => T.toasts.some((x) => /Chưa lưu được vị trí/.test(x.s)), 8000, "câu báo"); return T.q("#kplocin").value; });
  await net(p, false);
  eq(r, "Kệ 7", "chữ trong ô");
  eq(loc(s, "loc_main"), undefined, "server chưa có");
});

tc("VT-05", "CR-019 nghiệm thu 4", "Vừa", "Màn rộng 360: ô vị trí nằm dưới ảnh, không che ảnh, không tràn ngang", { given: "AO-01 có ảnh, vị trí dài 200 chữ", steps: "Mở AO-01 trên màn rộng 360", expect: "Ô vị trí nằm dưới ảnh; trang không cuộn ngang", seed: (() => { const d = SEED("Kệ ".repeat(66) + "xx"); d.products["AO-01"].imageId = "x1"; d.products["AO-01"].images = ["x1"]; return d; })() }, async ({ p }) => {
  await p.vp({ width: 360, height: 780, deviceScaleFactor: 1, mobile: true });
  await ready(p); await openA(p);
  const r = await p.run(() => { const i = T.q("#kplocin"), im = T.q("#sh img.big"), a = i.getBoundingClientRect(), b = im ? im.getBoundingClientRect() : null; return { img: !!im, below: b ? a.top >= b.bottom - 1 : true, sw: document.documentElement.scrollWidth, sh: T.q("#sh").scrollWidth <= T.q("#sh").clientWidth + 1, w: innerWidth }; });
  yes(r.img, "không có ảnh để thử");
  yes(r.below, "ô vị trí che ảnh");
  yes(r.sw <= r.w && r.sh, `tràn ngang: ${r.sw} > ${r.w}`);
});

tc("VT-06", "CR-019 điều 2 (soát lại)", "Vừa", "Đang gõ dở thì đóng thẻ: vẫn lưu; chữ có dấu cách cuối vẫn nhận cập nhật từ máy khác", { given: "Máy A, B cùng mở AO-01", steps: "A gõ “Kệ 8 ” (dấu cách cuối), bấm ra ngoài; B ghi “Kệ 9”; A gõ “Kệ 10” rồi đóng thẻ ngay", expect: "A thấy “Kệ 9”; sau khi đóng thẻ, server có “Kệ 10”", seed: SEED() }, async ({ s, p, page }) => {
  await ready(p); await openA(p);
  const b = await page(); await ready(b); await openA(b);
  await write(p, "Kệ 8 ");
  await p.run(() => T.until(() => kpRaw("products")["AO-01"]?.loc_main === "Kệ 8", 4000, "đã lưu Kệ 8"));
  await b.run(() => T.until(() => T.q("#kplocin").value === "Kệ 8", 4000, "B nhận Kệ 8"));
  await write(b, "Kệ 9");
  await p.run(() => T.until(() => T.q("#kplocin").value === "Kệ 9", 4000, "A nhận Kệ 9"));
  await p.run(async () => { const i = T.q("#kplocin"); i.focus(); T.set(i, "Kệ 10"); __ev("close()"); await T.until(() => kpRaw("products")["AO-01"]?.loc_main === "Kệ 10", 4000, "lưu khi đóng thẻ"); });
  eq(loc(s, "loc_main"), "Kệ 10", "server");
});

/* ---------- CR-089: ô thông số cạnh ô vị trí, hiện trên góc trái ảnh ---------- */
const PNG = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="600" height="800"><rect width="600" height="800" fill="#b45309"/></svg>');
const IMG = (v) => { const d = SEED("Kệ 3"); Object.assign(d.products["AO-01"], { imageId: "x1", images: ["x1"], ...(v ? { specs: v } : {}) }); return d; };
const writeTs = (p, v) => p.run(async (v) => { const i = T.q("#kptsin"); i.focus(); T.set(i, v); i.blur(); await T.sl(50); }, v);
const photo = (p) => p.run(async (u) => { const im = T.q("#sh > img.big"); im.src = u; await T.until(() => im.naturalWidth === 600, 4000, "ảnh"); await T.sl(200); }, PNG);
const fitTs = () => { const im = T.q("#sh > img.big"), a = im.getBoundingClientRect(), l = T.q("#kptsa .kptsl").getBoundingClientRect(), k = Math.min(a.width / 600, a.height / 800), w = 600 * k, h = 800 * k, x = a.left + (a.width - w) / 2, y = a.top + (a.height - h) / 2; return { dx: Math.round(l.left - x), dy: Math.round(l.top - y), in: l.right <= x + w && l.bottom <= y + h, sw: document.documentElement.scrollWidth <= innerWidth, sh: T.q("#sh").scrollWidth <= T.q("#sh").clientWidth + 1, hit: document.elementFromPoint(l.left + 5, l.top + 5) === im }; };

tc("VT-07", "CR-089", "Cao", "Ghi thông số cạnh ô vị trí: không hỏi mật mã, hiện ngay ở góc trái trên ảnh, tải lại vẫn còn; xóa chữ thì hết", { ...G, given: "AO-01 có ảnh, chưa có thông số", steps: "Mở AO-01, gõ “Vải: cotton”, “Form rộng” vào ô Thông số, bấm ra ngoài; tải lại; xóa trắng ô", expect: "Hai dòng nằm gọn trong ảnh ở góc trái trên, bấm vào vẫn mở ảnh; ô vị trí không đổi; xóa trắng thì ảnh sạch", seed: IMG() }, async ({ s, p }) => {
  await ready(p); await openA(p); await photo(p);
  eq(await p.run(() => !!T.q("#kptsa")), false, "chưa ghi thì ảnh sạch");
  await writeTs(p, "Vải: cotton\nForm rộng");
  await p.run(() => T.until(() => kpRaw("products")["AO-01"]?.specs, 5000, "đã lưu"));
  eq(await p.run(() => !!T.q("#kppin")), false, "hộp mật mã");
  eq([loc(s, "specs"), loc(s, "loc_main")], ["Vải: cotton\nForm rộng", "Kệ 3"], "server");
  eq(await p.run(fitTs), { dx: 8, dy: 8, in: true, sw: true, sh: true, hit: true }, "chỗ đặt");
  await p.open(); await ready(p); await openA(p);
  eq(await p.run(() => [...T.qa("#kptsa .kptsl div")].map((x) => x.textContent)), ["Vải: cotton", "Form rộng"], "sau khi tải lại");
  await writeTs(p, "");
  eq(await p.run(() => !!T.q("#kptsa")), false, "xóa trắng");
});

tc("VT-08", "CR-089", "Cao", "Mã chưa có ảnh: có thông số thì hiện khung bìa mang mã hàng; nhân viên chi nhánh sửa được, cửa hàng chính thấy ngay", { ...ON, given: "AO-01 chưa có ảnh; nhân viên thuộc Q1", steps: "Nhân viên Q1 ghi thông số; Chủ shop đang mở AO-01", expect: "Hai máy cùng thấy khung bìa có mã AO-01 và thông số", raw: true }, async ({ s, page }) => {
  const { own, nv, uid } = await shop(s, SALES, SEED());
  await s.post("/api/update", { c: "branches", id: "b1", data: { staff: [uid] } }, own);
  const a = await page({ cookie: own }), p = await page({ cookie: nv }); await ready(a); await ready(p);
  await p.run(() => T.until(() => __ev("myBr()==='b1'"), 6000, "nhân viên được gán Q1"));
  await openA(a); await openA(p);
  await writeTs(p, "Vải: <b>lụa</b>");
  for (const [x, w] of [[p, "Q1"], [a, "chủ shop"]]) eq(await x.run(async () => { await T.until(() => T.q("#kptsc"), 5000, "khung bìa"); return [T.q("#kptsc .kptsm b").textContent, T.q("#kptsc .kptsl").textContent]; }), ["AO-01", "Vải: <b>lụa</b>"], w);
  eq(loc(s, "specs"), "Vải: <b>lụa</b>", "server");
});

tc("VT-09", "CR-089", "Vừa", "Màn rộng 360, thông số dài 300 chữ: chữ không tràn khỏi ảnh, trang không cuộn ngang", { given: "AO-01 có ảnh, thông số 300 chữ", steps: "Mở AO-01 trên màn rộng 360", expect: "Nhãn nằm gọn trong ảnh", seed: IMG("Chất liệu dày dặn ".repeat(16) + "x".repeat(12)) }, async ({ p }) => {
  await p.vp({ width: 360, height: 780, deviceScaleFactor: 1, mobile: true });
  await ready(p); await openA(p); await photo(p);
  eq(await p.run(fitTs), { dx: 8, dy: 8, in: true, sw: true, sh: true, hit: true }, "chỗ đặt");
});
