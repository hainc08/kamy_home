// Ô Tìm kiếm gõ ngay trên thanh, Ứng dụng hay dùng trên thanh xanh (CR-073)
import { tc, eq, yes, has } from "./tc.mjs";
import { ON, shop, only } from "./c-quyen.mjs";
import { D } from "./z-socai.mjs";
const GD = { env: { KAMY_GD: "moi" }, gd: 1, ms: 90000 };
const san = (p) => p.run(() => T.until(() => __ev("permReady&&loaded&&!!P['AO-01']") && window.kpTim && T.q("#gdtim"), 9000, "dữ liệu"));
const mo = (p) => p.run(async () => { T.q("#gdtim").click(); await T.until(() => T.q("#gdti"), 3000, "ô tìm"); });
const go = (p, t) => p.run(async (t) => { T.set("#gdti", t); await T.sl(120); return T.qa("#gdtkq .kptn b").map(T.n); }, t);
for (const vp of ["phone", "pc"]) tc("TIM-01" + (vp === "pc" ? "b" : "a"), "CR-073", "Cao", "Bấm Tìm kiếm là gõ được ngay trên thanh, kết quả hiện bên dưới, không sang trò chuyện AI (" + vp + ")", { ...GD, vp, seed: D(), given: "Trang chủ", steps: "Bấm Tìm kiếm; gõ AO-01; bấm kết quả", expect: "Ô gõ ở sát mép trên, con trỏ trong ô; bấm mở mã AO-01" }, async ({ p }) => {
  await san(p); await mo(p);
  eq(await p.run(() => { const r = T.q("#gdti").getBoundingClientRect(); return [document.activeElement.id, r.top < 24, r.height >= 43, !!T.q("#v-nhac.musov"), document.documentElement.scrollWidth <= innerWidth, parseFloat(getComputedStyle(T.q("#gdti")).fontSize) >= 16]; }), ["gdti", true, true, false, true, true], "khung tìm");
  if (process.env.SHOT) await p.shot(process.env.SHOT + `/tk-trong-${vp}.png`);
  const L = await go(p, "ao-01"); yes(/^AO-01/.test(L[0]), "kết quả " + L); if (process.env.SHOT) await p.shot(process.env.SHOT + `/tk-ao-${vp}.png`);
  const r = await p.run(async () => { T.q("#gdtkq .kptn").click(); await T.sl(900); return [!!T.q("#gdtk"), !!T.q("#ov.on") && /AO-01/.test(T.text("#sh"))]; }); eq(r, [false, true], "mở mã, đóng khung tìm");
});
tc("TIM-02", "CR-073", "Cao", "Ô trống liệt kê mọi mục mở được; “tồn kho đầu kỳ” và các mục mới đều tìm thấy, bấm mở đúng", { ...GD, ms: 180000, seed: D(), given: "Admin", steps: "Gõ từng tên, bấm", expect: "Có nút, mở đúng chỗ, không báo lỗi" }, async ({ p }) => {
  await san(p); await mo(p); const n = (await go(p, "")).length; yes(n > 50, "số mục khi ô trống: " + n);
  const bad = [];
  for (const [t, ten, thay] of [["tồn kho đầu kỳ", "Nhập tồn đầu kỳ", /đầu kỳ/i], ["ton kho dau ki", "Nhập tồn đầu kỳ", /đầu kỳ/i], ["nợ cũ", "Nhập nợ cũ", /nợ cũ/i], ["tồn quỹ", "Tồn quỹ, tiền đang có", /quỹ/i], ["hàng hỏng", "Hàng hỏng, lỗi", /hỏng/i], ["hàng cắt giao đi", "Hàng cắt giao đi", /cắt/i], ["từng cây vải", "Từng cây vải", /cây/i], ["lịch sử nvl", "Lịch sử dùng nguyên vật liệu", /nguyên vật liệu|NVL/i], ["sao lưu", "Sao lưu, khôi phục dữ liệu", /Sao lưu/i], ["cần kiểm tra", "Cần kiểm tra số liệu", /kiểm tra/i], ["lịch sử chỉnh sửa", "Lịch sử chỉnh sửa", null], ["ứng dụng", "Ứng dụng hay dùng, máy tính", null], ["nghe nhạc", "Nghe nhạc", null], ["quét qr", "Quét mã QR", null]]) {
    await p.run(async () => { __ev("sheetDirty=false;close();show('kho')"); kpGd.mode("home"); await T.sl(150); if (!T.q("#gdtk")) T.q("#gdtim").click(); await T.sl(80); });
    const L = await go(p, t); if (!L.includes(ten)) { bad.push(t + ": " + L); continue; }
    const r = await p.run(async (ten) => { T.qa("#gdtkq .kptn").find((b) => T.n(b.querySelector("b")) === ten).click(); await T.sl(1100); const o = { tk: !!T.q("#gdtk"), sh: T.q("#ov.on") ? T.text("#sh") : "", khac: !!(T.q("#v-nhac.musov") || T.q("#gdqrv") || T.q(".kpov.on") || T.q("#kphov")) || [...document.body.children].some((x) => x.id !== "ov" && getComputedStyle(x).position === "fixed" && T.vis(x) && x.getBoundingClientRect().height > innerHeight * .6), toast: T.toasts.at(-1)?.s || "" }; if (T.q("#v-nhac.musov")) { musClose(false); await T.sl(500); } T.q("[data-qrdong]")?.click(); T.qa(".kpov.on").forEach((x) => x.remove()); return o; }, ten);
    if (r.tk || (thay ? !thay.test(r.sh) : !r.khac && !r.sh)) bad.push(t + ": mở sai " + JSON.stringify(r).slice(0, 160));
  }
  eq(bad, [], "mục lỗi");
});
tc("TIM-03", "CR-073", "Cao", "Đóng bằng nút, Esc, phím Quay lại của điện thoại; Hỏi AI chuyển câu đang gõ sang trò chuyện; đang làm phiếu dở thì hỏi trước", { ...GD, seed: D(), given: "Trang chủ, rồi phiếu bán đang soạn", steps: "Mở, đóng bằng từng cách; gõ câu lạ rồi Enter; soạn phiếu, tìm màn khác", expect: "Không mất phiếu khi chọn ở lại" }, async ({ p }) => {
  await san(p);
  eq(await p.run(async () => { const o = [], mo = async () => { T.q("#gdtim").click(); await T.sl(80); return !!T.q("#gdtk"); };
    await mo(); T.q("[data-tkdong]").click(); await T.sl(200); o.push(!!T.q("#gdtk"), __ev("cur()"));
    await mo(); document.activeElement.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); await T.sl(200); o.push(!!T.q("#gdtk"));
    await mo(); history.back(); await T.sl(300); o.push(!!T.q("#gdtk"), __ev("cur()"), kpGd.mode()); return o; }), [false, "kho", false, false, "kho", "home"], "đóng");
  await mo(p); await go(p, "làm sao để zzqq"); eq(await p.run(async () => { T.q("#gdti").dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })); await T.sl(900); const r = [!!T.q("#gdtk"), !!T.q("#v-nhac.musov"), /zzqq/.test(T.text("#mchat"))]; musClose(false); await T.sl(500); return r; }), [false, true, true], "hỏi AI");
  eq(await p.run(async () => { __ev("show('phieu');setType('out');addLine('AO-01')"); await T.sl(200); const i = T.qa("#plines input").find((x) => !x.disabled); T.set(i, "2"); await T.sl(100); document.querySelector("#gdtim").click(); await T.sl(80); T.set("#gdti", "báo cáo"); await T.sl(120); T.qa("#gdtkq .kptn").find((b) => /^Báo cáo$/.test(T.n(b.querySelector("b")))).click(); await T.sl(400); const a = !!T.q("#ov2.on"); document.querySelector("#sh2 [data-n]").click(); await T.sl(200); return [a, i.value, __ev("cur()")]; }), [true, "2", "phieu"], "ở lại");
});
tc("TIM-04", "CR-073", "Cao", "Nhân viên chỉ tìm thấy mục trong quyền của mình", { ...ON, raw: true, env: { ...ON.env, KAMY_GD: "moi" }, gd: 1, ms: 90000, given: "Nhân viên chỉ bán hàng", steps: "Mở tìm kiếm, xem danh sách; gõ tồn quỹ, sao lưu, tồn đầu kỳ", expect: "Không ra mục ngoài quyền" }, async ({ s, page }) => {
  const { nv } = await shop(s, only("s_out", "k_view"), D()), p = await page({ cookie: nv }); await san(p); await mo(p);
  const L = await go(p, ""); has(L.join("|"), /Bán hàng/, "bán hàng"); for (const t of ["", "tồn quỹ", "sao lưu", "tồn kho đầu kỳ", "nợ cũ", "hàng hỏng", "cần kiểm tra", "lịch sử nvl", "từng cây vải"]) { const K = await go(p, t); yes(!K.some((x) => /quỹ|Sao lưu|đầu kỳ|nợ cũ|hỏng|kiểm tra|Lịch sử (dùng|chỉnh)|cây vải|Báo cáo|Nhân viên(?! sale)|Lương/i.test(x)), t + ": " + K); }
});
tc("TIM-05", "CR-073", "Cao", "Ứng dụng hay dùng nằm trên thanh xanh cạnh Cài đặt, bấm mở đúng khối", { ...GD, vp: "phone", seed: D(), given: "Điện thoại", steps: "Bấm nút lưới cạnh Cài đặt", expect: "Thấy Zalo, Gmail, Máy tính ngay đầu màn" }, async ({ p }) => {
  await san(p); eq(await p.run(async () => { const g = T.q("#gear").getBoundingClientRect(), m = T.q("header #mus").getBoundingClientRect(); const o = [Math.abs(m.left - g.right) < 2, T.q("#mus").getAttribute("aria-label")]; T.q("#mus").click(); await T.sl(400); const a = T.q("#appgo").getBoundingClientRect(); o.push(a.top < 160, /Zalo.*Máy tính/.test(T.text("#appgo"))); return o; }), [true, "Ứng dụng hay dùng, nghe nhạc", true, true], "nút, khối ứng dụng");
});
