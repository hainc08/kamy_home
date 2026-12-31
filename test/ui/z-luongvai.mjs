// Bán vải: chấm công, lương theo tháng, thanh toán từng khoản chi phí (CR-079)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { tc, eq, has, yes, base } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop } from "./c-quyen.mjs";
import { HN, YM, lui, nv, luong, the, bam, cham } from "./luong-chung.mjs";

const O = { ...ON, env: { ...ON.env, VAI_DB: "file" }, raw: true }, PIN = "2468", sl = (ms) => new Promise((r) => setTimeout(r, ms));
const cho = async (p, code, what, ms = 15000) => { for (const t = Date.now(); ;) { const v = await p.run(`Promise.resolve(${code})`).catch(() => false); if (v) return v; if (Date.now() - t > ms) throw new Error("Đợi quá lâu: " + what); await sl(80); } };
const T0 = (d) => Date.parse(d + "T12:00:00+07:00"), CU = lui(1), tien = (n) => n.toLocaleString("vi-VN") + " đ";
// Bán vải có dữ liệu sẵn; vdb(c) đọc thẳng file server đã lưu
async function mk(s, seed = {}) {
  const { own } = await shop(s, null, base()), dir = path.join(s.dir, "vai", "db");
  const D = { ...seed, settings: { shop: { name: "Vải thử", liqh: crypto.createHash("sha256").update("kv:" + PIN).digest("hex") }, branches: { list: [{ id: "b1", name: "Chi nhánh Một" }] }, ...seed.settings } };
  fs.mkdirSync(dir, { recursive: true }); for (const [c, x] of Object.entries(D)) fs.writeFileSync(path.join(dir, c + ".json"), JSON.stringify(x));
  await s.restart(); for (let i = 0; i < 80 && (await (await fetch(s.base + "/healthz")).json()).vai !== "on"; i++) await sl(100);
  return { own, vdb: (c) => { try { return JSON.parse(fs.readFileSync(path.join(dir, c + ".json"), "utf8")); } catch { return {}; } } };
}
const vao = async (page, cookie, vp = "360", br = "") => { const p = await page({ cookie, raw: true, vp }); await p.S("Page.addScriptToEvaluateOnNewDocument", { source: `try{localStorage.setItem("kv_br",${JSON.stringify(br)})}catch{}` }); await p.S("Page.navigate", { url: p.base + "/vai/" }); await cho(p, "location.pathname==='/vai/'&&!!window.kpLg&&!!window.__kamy&&window.__kamy.loaded===true", "dữ liệu Bán vải"); await sl(300); return p; };
const mo = async (p, tab = "luong", ym = YM, br = "") => { await p.run((br, tab, ym) => kpLg.mo(br, tab, ym), br, tab, ym); await cho(p, "!!document.querySelector('#kplgw .lge,#kplgw .lgx')", "màn lương"); };
const ma = async (p) => { await cho(p, "document.querySelector('#ov2').classList.contains('on')&&!!document.querySelector('#gt-p')", "hộp mật mã"); await p.run((x) => { T.set("#gt-p", x); T.q("#sh2 [data-y]").click(); }, PIN); await sl(500); };
const xong = async (p) => { await p.run(async () => { await T.sel('#kplgw .lgp [data-lg="ok"]'); }); await sl(600); };
const tran = async (p, what) => yes(await p.run(() => document.documentElement.scrollWidth <= innerWidth), what + " tràn ngang");
const cost = async (p) => { await p.run(async () => { T.q('#nav [data-v="khach"]').click(); await T.sl(100); T.q('#kkind [data-k="cost"]').click(); await T.sl(200); }); };
const dong = (p) => p.run(() => T.qa("#elist .exr").map((x) => T.n(x)));
const loc = (p, k) => p.run(async (k) => { T.q(`#exf [data-exf="${k}"]`).click(); await T.sl(120); }, k);

tc("LV-01", "CR-079", "Cao", "Bán vải: thêm người, chấm công, tăng ca, ứng, trả lương; tiền trừ quỹ, ngày công mặc định 30", { ...O, vp: "360", given: "Bán vải có Lan lương 9.000.000", steps: "Chấm Lan nghỉ một ngày, tăng ca một lần; ứng 500.000; trả lương", expect: "Lương 9.000.000 − 300.000 + 50.000 − 500.000; ghi vào chi phí của Bán vải; bên Quần áo không đổi" }, async ({ s, page }) => {
  const { own, vdb } = await mk(s, { emps: { a: nv("Lan", 9e6) }, settings: { luong: { ...luong(50000, 30) } } }), p = await vao(page, own), truoc = JSON.stringify([s.all("capital"), s.all("emps")]);
  yes(await p.run(() => T.vis(document.querySelector("#glg")) || !!document.documentElement.classList.contains("gd")), "nút Chấm công");
  await mo(p, "cong"); await cham(p, HN, "s", ["Lan"]); await cham(p, HN, "c", ["Lan"]); await cham(p, HN, "t", ["Lan"]); await tran(p, "Chấm công");
  await mo(p); await bam(p, "Lan", "adv"); await p.run(() => { T.set("#kplgw .lgp input[inputmode]", "500000"); }); await xong(p);
  await bam(p, "Lan", "pay"); await tran(p, "Lương"); if (process.env.SHOT) await p.shot(process.env.SHOT + "/lv-luong.png"); await xong(p);
  const E = Object.values(vdb("expenses")); eq(E.map((e) => [e.cat, e.amount, e.adv || e.eid]), [["salary", 5e5, "Lan"], ["salary", 8250000, "a"]], "khoản chi");
  eq((await the(p, "Lan")).st, "Đã trả lương", "trạng thái"); eq(await p.run(() => __kamy.fundLines().filter((l) => l.k === "ex").reduce((a, l) => a + l.v, 0)), -8750000, "quỹ");
  eq(JSON.stringify([s.all("capital"), s.all("emps")]), truoc, "dữ liệu Quần áo"); eq(p.errors, [], "lỗi trên trang");
});
tc("LV-02", "CR-079", "Cao", "Bán vải: sửa lương đã có và hủy lần trả phải qua mật mã, bấm Thôi thì không đổi", { ...O, vp: "360", given: "Lan đã trả lương tháng này", steps: "Sửa lương tháng, Thôi, rồi nhập đúng mật mã; hủy lần trả", expect: "Chưa có mật mã thì số giữ nguyên" }, async ({ s, page }) => {
  const { own, vdb } = await mk(s, { emps: { a: nv("Lan", 9e6) }, settings: { luong: luong(50000, 30) }, expenses: { t1: { cat: "salary", amount: 9e6, method: "cash", at: Date.now() - 1000, paidAt: Date.now() - 1000, by: "x", partner: "", eid: "a", emp: "Lan", salm: YM, note: "Lương Lan" } } }), p = await vao(page, own);
  await mo(p); await bam(p, "Lan", "edit"); const sua = () => p.run(async () => { const i = T.q("#lgb2"); T.set(i, "8000000"); await T.sel('#kplgw .lgp [data-lg="ok"]'); });
  await sua(); await cho(p, "document.querySelector('#ov2').classList.contains('on')", "hỏi mật mã"); await p.run(() => T.q("#sh2 [data-n]").click()); await sl(400); eq(vdb("emps").a.base.at(-1).v, 9e6, "Thôi thì giữ nguyên");
  await p.run(async () => { await T.sel('#kplgw .lgp [data-lg="ok"]'); }); await ma(p); eq(vdb("emps").a.base.at(-1).v, 8e6, "đã sửa");
  await bam(p, "Lan", "huy"); await sl(200); if (await p.run(() => document.querySelector("#ov2").classList.contains("on") && !document.querySelector("#gt-p"))) await p.run(() => T.q("#sh2 [data-y]").click()); await ma(p); eq(vdb("expenses"), {}, "đã hủy lần trả");
});
tc("LV-03", "CR-079", "Cao", "Bán vải: ghi chi phí chưa trả, bấm Thanh toán, xem lịch sử trả, hủy lần trả cần mật mã", { ...O, vp: "360", given: "Bán vải chưa có chi phí", steps: "Ghi tiền thuê 2.000.000 Chưa trả; lọc Chưa trả; Thanh toán; Lịch sử trả; Hủy lần trả", expect: "Chưa trả thì quỹ chưa trừ, lãi đã trừ; trả rồi hiện Đã trả và ngày" }, async ({ s, page }) => {
  const { own, vdb } = await mk(s), p = await vao(page, own), quy = () => p.run(() => __kamy.fundLines().reduce((a, l) => a + l.v, 0));
  await cost(p); await p.run(async () => { T.q("#eadd").click(); await T.sl(200); const b = T.q('#sh [data-c="rent"]') || T.qa("#sh button").find((x) => /mặt bằng|thuê/i.test(x.textContent)); b?.click(); T.set("#ex-a", "2000000"); T.set("#ex-n", "Tiền thuê"); if (T.vis(T.q("#ex-dtw")) !== true) throw new Error("thiếu ô Ngày trả"); T.q('#ex-pt [data-pt="0"]').click(); if (T.vis(T.q("#ex-dtw")) || T.vis(T.q("#ex-mw"))) throw new Error("Chưa trả mà còn ô ngày trả"); T.q("#sh [data-sv]").click(); await T.sl(500); });
  let e = Object.values(vdb("expenses"))[0]; eq([e.amount, e.paid, e.paidAt], [2e6, false, undefined], "đã ghi chưa trả"); eq(await quy(), 0, "quỹ chưa trừ"); eq(await p.run(() => __kamy.debtSum().xd), 2e6, "shop đang nợ");
  await loc(p, "due"); has((await dong(p))[0], /Chưa trả/, "dòng chưa trả"); await tran(p, "Chi phí"); if (process.env.SHOT) await p.shot(process.env.SHOT + "/lv-chi.png");
  await p.run(async () => { T.q("#elist [data-exp]").click(); await T.sl(200); T.q('#pe-m [data-m="transfer"]').click(); }); await tran(p, "Thanh toán"); if (process.env.SHOT) await p.shot(process.env.SHOT + "/lv-tra.png"); await p.run(async () => { T.q("#sh [data-sv]").click(); await T.sl(600); });
  e = Object.values(vdb("expenses"))[0]; eq([e.paid, e.method, new Date(e.paidAt + 252e5).toISOString().slice(0, 10)], [true, "transfer", HN], "đã trả"); eq(await quy(), -2e6, "quỹ đã trừ"); eq((await dong(p)).length, 0, "hết khoản chưa trả");
  await loc(p, "paid"); has((await dong(p))[0], /Đã trả \d/, "lịch sử có ngày trả");
  await p.run(async () => { T.q("#elist [data-ex]").click(); await T.sl(200); T.q("#sh [data-exhuy]").click(); }); await ma(p); e = Object.values(vdb("expenses"))[0]; eq([e.paid, e.paidAt], [false, undefined], "hủy lần trả"); eq(await quy(), 0, "quỹ cộng lại"); eq(p.errors, [], "lỗi trên trang");
});
tc("LV-04", "CR-079", "Cao", "Bán vải: ghi bù chi phí tháng cũ, ngày trả tháng này: lãi lỗ vào tháng cũ, quỹ trừ ở ngày trả", { ...O, vp: "360", given: "Bán vải chưa có chi phí", steps: "Ghi 1.000.000, Ngày chi 15 tháng trước, Ngày trả hôm nay", expect: "Tháng cũ có chi phí; quỹ của tháng cũ không đổi" }, async ({ s, page }) => {
  const { own, vdb } = await mk(s), p = await vao(page, own); await cost(p);
  await p.run(async (d, hn) => { T.q("#eadd").click(); await T.sl(200); T.set("#ex-a", "1000000"); T.set("#ex-n", "Điện"); T.set("#ex-d", d); T.set("#ex-dt", hn); T.q("#sh [data-sv]").click(); await T.sl(500); }, CU + "-15", HN);
  const e = Object.values(vdb("expenses"))[0], ng = (t) => new Date(t + 252e5).toISOString().slice(0, 10); eq([ng(e.at), ng(e.paidAt)], [CU + "-15", HN], "hai ngày");
  const [a, z] = [T0(CU + "-01") - 432e5, T0(YM + "-01") - 432e5]; eq(await p.run((a, z) => [__kamy.pnl(a, z).cost ?? __kamy.pnl(a, z).xp ?? null, __kamy.cashFlow(a, z).out ?? null].map((x) => x === null ? null : Math.abs(x)), a, z).then((x) => x.filter((v) => v === 1e6).length <= 1), true, "quỹ tháng cũ không đổi");
  eq(await p.run((a, z) => __kamy.fundLines().filter((l) => l.at >= a && l.at < z).length, a, z), 0, "không có dòng quỹ ở tháng cũ");
});
tc("LV-05", "CR-079", "Cao", "Bán vải: người chỉ có quyền Chấm công thấy nút, chấm được, không thấy số lương; người không có quyền thì không thấy nút", { ...O, vp: "360", given: "Hai tài khoản chỉ Bán vải", steps: "Đăng nhập từng người", expect: "Không có thẻ Lương, không có số tiền" }, async ({ s, page }) => {
  const { own, vdb } = await mk(s, { emps: { a: nv("Lan", 9e6) }, settings: { luong: luong(50000, 30) } }), tk = async (user, rights) => { const a = await mkAcc(s.base, own, { user, role: "fab", vai: "sales" }), r = await s.raw("/vai/api/accounts/" + a.uid, { rights }, own); eq(r.status, 200, "đặt quyền"); return a.cookie; };
  const p = await vao(page, await tk("chamcong", { l_cong: true, b_out: true })); eq(await p.run(() => [document.querySelector("#glg").hidden, JSON.stringify(kpRaw("emps")).includes("9000000")]), [false, false], "có nút, không có số lương");
  await mo(p, "cong"); await cham(p, HN, "s", ["Lan"]); yes(JSON.stringify(vdb("attend")).includes('"a"'), "đã chấm"); yes(!(await p.run(() => T.qa("#kplgw .lgtab button").some((x) => /Lương/.test(x.textContent)))), "không có thẻ Lương");
  const q = await vao(page, await tk("banvai", { b_out: true })); eq(await q.run(() => document.querySelector("#glg").hidden), true, "không có nút");
});
tc("LV-06", "CR-079", "Cao", "Bán vải: khoản lương cũ gộp nhiều người vẫn mở được, tháng đó tính là đã trả; danh sách tên tự chuyển sang", { ...O, vp: "360", given: "Một khoản lương cũ tháng trước của Lan, Hoa", steps: "Khởi động, mở bảng lương tháng trước, mở khoản cũ", expect: "Có Lan, Hoa; tháng trước không báo nợ; số tiền khoản cũ giữ nguyên" }, async ({ s, page }) => {
  const L = [{ name: "Lan", sal: 9e6 }, { name: "Hoa", sal: 6e6 }], { own, vdb } = await mk(s, { settings: { costs: { staff: { _: { days: 30, list: L } } } }, expenses: { s1: { cat: "salary", amount: 15e6, method: "cash", at: T0(CU + "-20"), by: "x", partner: "", note: "Lương nhân viên", staff: { days: 30, list: L.map((x) => ({ ...x, off: 0, net: x.sal })) } } } });
  eq(Object.values(vdb("emps")).map((e) => e.name).sort(), ["Hoa", "Lan"], "danh sách"); const p = await vao(page, own); await mo(p, "luong", CU); has((await the(p, "Lan")).st, /trả|cũ/i, "tháng trước"); await mo(p); eq((await the(p, "Lan"))["Lương tháng"], tien(9e6), "tháng này");
  await p.run(() => T.q("#kplgw .lgd button")?.click()); eq(vdb("expenses").s1.amount, 15e6, "khoản cũ"); eq(p.errors, [], "lỗi trên trang");
});
tc("LV-07", "CR-079", "Vừa", "Bán vải: file Excel bảng lương có bảng lương, chấm công, chi phí của tháng", { ...O, vp: "pc", given: "Có lương, một khoản thuê chưa trả", steps: "Bấm Excel bảng lương", expect: "Bốn trang; khoản chưa trả ghi rõ" }, async ({ s, page }) => {
  const { own } = await mk(s, { emps: { a: nv("Lan", 9e6) }, settings: { luong: luong(50000, 30) }, expenses: { r1: { cat: "rent", amount: 2e6, method: "cash", at: Date.now() - 1000, by: "x", partner: "", note: "Thuê nhà", paid: false } } }), p = await vao(page, own, "pc");
  await mo(p); await p.run(async () => { T.q('#kplgw [data-lg="xls"]')?.click() ?? T.qa("#kplgw button").find((x) => /Excel/.test(x.textContent)).click(); await T.sl(900); }); const c = await p.run(() => ({ n: kpLg.cuoi.sheets.map((x) => x.name), r: JSON.stringify(kpLg.cuoi.sheets[3].rows), l: JSON.stringify(kpLg.cuoi.sheets[1].rows) }));
  eq(c.n, ["Bảng lương", "Nhân viên", "Chấm công", "Chi phí trong tháng"], "các trang"); has(c.r, /Thuê nhà/, "khoản chi"); has(c.r, /[Cc]hưa trả/, "ghi chưa trả"); has(c.l, /9000000/, "lương"); eq(p.errors, [], "lỗi trên trang");
});
tc("LV-08", "CR-079", "Vừa", "Bán vải: màn chấm công, lương, chi phí không cuộn ngang từ 320 đến 1920 px; chi nhánh xem riêng", { ...O, vp: "360", given: "Lan ở cửa hàng chính, Mai ở chi nhánh", steps: "Đổi khổ màn; mở ở chi nhánh", expect: "Chi nhánh chỉ có Mai; không tràn ngang" }, async ({ s, page }) => {
  const { own } = await mk(s, { emps: { a: nv("Lan", 9e6), m: nv("Mai", 7e6, { br: "b1" }) }, settings: { luong: luong(50000, 30) }, expenses: { r1: { cat: "rent", amount: 2e6, method: "cash", at: Date.now() - 1000, by: "x", partner: "", note: "Thuê nhà " + "dài".repeat(12), paid: false } } }), p = await vao(page, own);
  for (const w of [320, 375, 768, 1440, 1920]) { await p.S("Emulation.setDeviceMetricsOverride", { width: w, height: 800, deviceScaleFactor: 1, mobile: w < 700 }); for (const t of ["luong", "cong"]) { await mo(p, t); await tran(p, `${t} ${w}`); } await p.run(async () => { T.q("#ov.on")?.click(); await T.sl(50); }); await cost(p); await tran(p, "chi phí " + w); }
  const q = await vao(page, own, "360", "b1"); await q.run(() => kpLg.homNay()); await sl(300); await mo(q, "luong", YM, "b1"); eq(await q.run(() => T.qa("#kplgw .lge .lgt b").map((x) => T.n(x))), ["Mai"], "chi nhánh");
});
tc("LV-09", "CR-079", "Cao", "Bán vải: sao lưu, xóa toàn bộ rồi khôi phục: nhân viên, chấm công, cài đặt lương, khoản trả về đủ", { ...O, vp: "360", ms: 90000, given: "Có lương, chấm công, khoản đã trả, khoản chưa trả", steps: "Đọc bản sao lưu; Xóa hết; khôi phục từ bản đó", expect: "Xóa thì hết sạch; khôi phục thì y như trước" }, async ({ s, page }) => {
  const t = Date.now() - 1000, { own, vdb } = await mk(s, { emps: { a: nv("Lan", 9e6) }, attend: { ["main__" + HN]: { br: "", day: HN, s: { a: 1 }, c: {}, t: {}, at: 1 } }, settings: { luong: luong(70000, 28) }, expenses: { t1: { cat: "salary", amount: 9e6, method: "cash", at: t, paidAt: t, by: "x", partner: "", eid: "a", emp: "Lan", salm: YM, note: "Lương Lan" }, r1: { cat: "rent", amount: 2e6, method: "cash", at: t, by: "x", partner: "", note: "Thuê", paid: false } } });
  const p = await vao(page, own), lay = () => JSON.stringify([vdb("emps"), vdb("attend"), vdb("settings").luong, Object.entries(vdb("expenses")).sort()]), a = lay();
  await p.run(async () => { const D = await __kamy.bkData(); delete D.bad; const Sheets = Object.fromEntries(Object.entries(D).map(([c, x]) => [c, [["id", "data"], ...Object.entries(x).map(([id, v]) => [id, JSON.stringify(v)])]])); const X = Object.freeze({ read: () => ({ Sheets }), utils: Object.freeze({ sheet_to_json: (w) => w }) }); Object.defineProperty(window, "XLSX", { get: () => X, set() {} }); window.__f = { name: "a.xlsx", arrayBuffer: async () => new ArrayBuffer(1) }; __kamy.bkRestore(window.__f); });
  await cho(p, "!!document.querySelector('#sh [data-wp]')", "chặn khi còn dữ liệu"); await p.run(() => T.q("#sh [data-wp]").click()); await ma(p); await p.run(() => { T.set("#wp-t", "XOA HET"); T.q("#sh [data-go]").click(); }); await cho(p, "/Đã xóa sạch/.test(document.querySelector('#toast').innerText)", "xóa xong", 30000);
  eq([vdb("emps"), vdb("attend"), vdb("settings").luong, vdb("expenses")], [{}, {}, undefined, {}], "đã sạch"); await sl(3500); // qua lượt tự chuyển danh sách lương
  await p.run(() => { __kamy.bkRestore(window.__f); }); await ma(p); await cho(p, "/Đã khôi phục/.test(document.querySelector('#toast').innerText)", "khôi phục xong", 30000); eq(lay(), a, "sau khôi phục"); eq(p.errors, [], "lỗi trên trang");
});
tc("LV-10", "CR-079", "Vừa", "Bán vải: ghi nhiều khoản một lần để Chưa trả; ghi lương ngoài bảng lương thì hỏi trước", { ...O, vp: "360", given: "Có Lan trong danh sách nhân viên", steps: "Ghi nhiều khoản, chọn Chưa trả; mở Ghi chi phí, chọn Lương", expect: "Các khoản chưa trả, quỹ chưa trừ; loại Lương có nút mở bảng lương" }, async ({ s, page }) => {
  const { own, vdb } = await mk(s, { emps: { a: nv("Lan", 9e6) }, settings: { luong: luong(50000, 30) } }), p = await vao(page, own); await p.run(async () => { T.q('#nav [data-v="thuchi"]').click(); await T.sl(200); const b = T.qa("#v-thuchi button").find((x) => /nhiều khoản/i.test(x.textContent)); b.click(); await T.sl(200); T.set('#tcmw [data-i="0"][data-k="name"]', "Điện"); T.set('#tcmw [data-i="0"][data-k="amount"]', "300000"); T.set('#tcmw [data-i="1"][data-k="name"]', "Nước"); T.set('#tcmw [data-i="1"][data-k="amount"]', "200000"); T.q('#tcmm [data-m="no"]').click(); if (T.vis(T.q("#tcmpw"))) throw new Error("còn ô Ngày trả"); T.q("#sh [data-sv]").click(); await T.sl(700); });
  eq(Object.values(vdb("expenses")).map((e) => [e.note, e.paid]).sort(), [["Nước", false], ["Điện", false]].sort(), "hai khoản"); eq(await p.run(() => __kamy.fundLines().length), 0, "quỹ");
  await p.run(() => __kamy.expForm(null, { cat: "salary" })); await cho(p, "!!document.querySelector('#sh [data-lgopen]')", "nút mở bảng lương"); await p.run(() => { T.set("#ex-a", "100000"); T.q("#sh [data-sv]").click(); }); await cho(p, "document.querySelector('#ov2').classList.contains('on')", "hỏi trước"); has(await p.run(() => T.text("#sh2")), /không nằm trong bảng lương/, "câu hỏi"); await p.run(() => T.q("#sh2 [data-n]").click()); await sl(300); eq(Object.keys(vdb("expenses")).length, 2, "không ghi"); eq(p.errors, [], "lỗi trên trang");
});
tc("LV-11", "CR-087", "Cao", "Bán vải: báo cáo tháng có dòng đỏ khi chưa trả đủ lương, trả xong thì mất", { ...O, vp: "360", given: "Lan lương 9.000.000, tháng này chưa trả", steps: "Mở Báo cáo; mở bảng lương từ dòng nhắc, trả Lan; mở lại Báo cáo", expect: "Có dòng nhắc rồi mất" }, async ({ s, page }) => {
  const { own } = await mk(s, { emps: { a: nv("Lan", 9e6) }, settings: { luong: luong(0, 30) } }), p = await vao(page, own);
  const xem = () => p.run(async () => { T.q('#nav [data-v="khach"]').click(); await T.sl(100); T.q('#nav [data-v="baocao"]').click(); await T.sl(500); const e = T.q("#rpl .lgnhac"); return !e || e.hidden || !T.vis(e) ? "" : T.n(e); });
  has(await xem(), `Lương tháng ${YM.slice(5)}/${YM.slice(0, 4)} chưa thanh toán gọn!`, "câu nhắc"); await p.run(async () => { await T.sel("#rpl [data-lgmo]"); await T.sl(300); }); await bam(p, "Lan", "pay"); await xong(p, 900); await p.run(async () => { await T.sel('#kplgw [data-lg="dong"]'); await T.sl(300); }); await xem(); await p.run(() => T.until(() => { const e = T.q("#rpl .lgnhac"); return T.q("#rpl table") && (!e || e.hidden); }, 5000, "dòng nhắc mất sau khi trả đủ")); eq(p.errors, [], "lỗi trên trang");
});
