// Hai giao diện trong một app: Sản xuất quần áo / bán hàng và Bán vải (CR-037)
import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { tc, eq, has, yes, base } from "./tc.mjs";
import { mkAcc } from "../helpers.mjs";
import { ON, shop } from "./c-quyen.mjs";
import { FIXTURE_DIR, CN1 } from "../../vai/test/fixtures/shop-basic/index.mjs";
import { snapshotNumbers } from "../../vai/test/golden/so-lieu.mjs";

const O = { ...ON, env: { ...ON.env, VAI_DB: "file" }, raw: true };
const sl = (ms) => new Promise((r) => setTimeout(r, ms));
// Chờ điều kiện trên trang, kể cả lúc trang đang chuyển (trang cũ mất thì hỏi lại).
const cho = async (p, code, what, ms = 15000) => { for (const t = Date.now(); ;) { const v = await p.run(`Promise.resolve(${code})`).catch(() => false); if (v) return v; if (Date.now() - t > ms) throw new Error("Đợi quá lâu: " + what); await sl(100); } };
const VAI = "location.pathname==='/vai/'&&document.querySelector('#who')?.textContent.includes('·')&&document.querySelectorAll('#nav button').length", HOME = "location.pathname==='/'&&!!window.__ev&&__ev('!!db&&permReady&&loaded')";
const bam = (p, sel) => p.run(`(()=>{const b=document.querySelector(${JSON.stringify(sel)});if(!b)throw new Error('không có nút '+${JSON.stringify(sel)});setTimeout(()=>b.click(),0)})()`);
const vaiOn = async (s) => { for (let i = 0; i < 80; i++) { if ((await (await fetch(s.base + "/healthz")).json()).vai === "on") return; await sl(100); } throw new Error("Bán vải không chạy"); };
const tran = (p) => p.run(() => document.documentElement.scrollWidth <= innerWidth);

tc("GD-01", "CR-037", "Cao", "Dòng Giao diện nằm trên Ngôn ngữ ở Cài đặt; chuyển qua lại không đăng nhập lại; máy nhớ phần chọn cuối", { ...O, vp: "360", given: "Admin mở Cài đặt trên điện thoại", steps: "Chọn Bán vải; mở lại app; ở Bán vải bấm tên mình, chọn Sản xuất quần áo / bán hàng; mở lại app", expect: "Vào đúng phần, không hỏi đăng nhập; mở lại vẫn ở phần vừa chọn; không tràn ngang" }, async ({ s, page }) => {
  const { own } = await shop(s, null, base()); await vaiOn(s); const p = await page({ cookie: own, vp: "360" }); await cho(p, HOME, "Kamyhome");
  await p.run(() => { __ev("openSettings()"); }); await cho(p, "!!document.querySelector('#setw [data-kpgd]')", "dòng Giao diện");
  eq(await p.run(() => { const L = [...document.querySelectorAll("#setw h3")].map((x) => x.textContent), i = L.indexOf("Giao diện (máy này)"); return L.slice(i, i + 2); }), ["Giao diện (máy này)", "Ngôn ngữ (máy này)"], "thứ tự");
  eq(await p.run(() => [document.querySelectorAll("[data-kpgd]").length, document.querySelector("[data-kpvai]").offsetHeight >= 40, document.documentElement.scrollWidth <= innerWidth]), [1, true, true], "một dòng, nút đủ cao, không tràn");
  if (process.env.SHOT) await p.shot(process.env.SHOT + "/gd-home.png");
  await bam(p, "[data-kpvai]"); await cho(p, VAI, "Bán vải"); yes(await tran(p), "Bán vải tràn ngang");
  await p.S("Page.navigate", { url: s.base + "/" }); await cho(p, VAI, "mở lại app vẫn ở Bán vải");
  await bam(p, "#who"); await cho(p, "!!document.querySelector('#sh [data-gd]')", "dòng Giao diện ở Bán vải"); await sl(300); if (process.env.SHOT) await p.shot(process.env.SHOT + "/gd-vai.png");
  await bam(p, "#sh [data-gd]"); await cho(p, HOME, "về Kamyhome");
  await p.S("Page.navigate", { url: s.base + "/" }); await cho(p, HOME, "mở lại app vẫn ở Kamyhome");
});
tc("GD-02", "CR-037", "Cao", "Đang làm dở thì hỏi trước khi chuyển giao diện; bấm Hủy thì ở lại", { ...O, given: "Admin đang gõ dở ở Cài đặt", steps: "Gõ tên mục; chọn Bán vải; Hủy; chọn lại rồi đồng ý", expect: "Hủy thì ở lại, chữ còn nguyên; đồng ý thì sang Bán vải" }, async ({ s, page }) => {
  const { own } = await shop(s, null, base()); await vaiOn(s); const p = await page({ cookie: own }); await cho(p, HOME, "Kamyhome");
  await p.run(() => { __ev("openSettings()"); }); await cho(p, "!!document.querySelector('[data-kpvai]')", "nút");
  await p.run(() => { T.set("#setw [data-nm]", "Gõ dở"); });
  await bam(p, "[data-kpvai]"); has(await p.run(async () => { await T.until(() => document.querySelector("#ov2").classList.contains("on"), 3000, "hộp hỏi"); return T.text("#sh2"); }), /chưa lưu/, "câu hỏi");
  await p.run(() => { document.querySelector("#sh2 [data-n]").click(); }); await sl(400); eq(await p.run(() => [location.pathname, document.querySelector("#setw [data-nm]").value]), ["/", "Gõ dở"], "ở lại");
  await bam(p, "[data-kpvai]"); await cho(p, "document.querySelector('#ov2').classList.contains('on')", "hộp hỏi lần hai"); await p.run(() => { setTimeout(() => document.querySelector("#sh2 [data-y]").click(), 0); }); await cho(p, VAI, "Bán vải");
});
tc("GD-03", "CR-037", "Cao", "Người không được vào Bán vải không thấy dòng Giao diện; người chỉ có Bán vải mở app là vào thẳng, không có nút chuyển", { ...O, given: "Một Bán hàng, một Chỉ Bán vải", steps: "Mỗi người mở app", expect: "Đúng phần, không có nút chuyển" }, async ({ s, page }) => {
  const { own } = await shop(s, null, base()); await vaiOn(s);
  const a = await mkAcc(s.base, own, { user: "banhang", role: "sales" }), b = await mkAcc(s.base, own, { user: "banvai", role: "fab", vai: "sales" });
  const p = await page({ cookie: a.cookie }); await cho(p, HOME, "Kamyhome"); await p.run(() => { __ev("openSettings()"); }); await cho(p, "!!document.querySelector('#setw [data-kpout]')", "Cài đặt"); eq(await p.run(() => !!document.querySelector("[data-kpgd]")), false, "dòng Giao diện");
  const q = await page({ cookie: b.cookie, raw: true }); await q.S("Page.navigate", { url: s.base + "/" }); await cho(q, VAI, "vào thẳng Bán vải"); await bam(q, "#who"); await cho(q, "!!document.querySelector('#sh [data-out]')", "khung tài khoản"); eq(await q.run(() => !!document.querySelector("#sh [data-gd]")), false, "nút chuyển");
});
tc("GD-04", "CR-037", "Cao", "Admin cho một người vào Bán vải ở màn Nhân viên; tạo tài khoản Chỉ Bán vải; bên Bán vải chỉ sửa quyền", { ...O, vp: "360", given: "Admin ở màn Nhân viên", steps: "Chọn vai trò ở khối Phần Bán vải rồi lưu; tạo tài khoản Chỉ Bán vải; sang mục Tài khoản của Bán vải", expect: "Lưu đúng; danh sách ghi vai trò Bán vải; bên Bán vải không có nút tạo, khóa, đặt mật khẩu" }, async ({ s, page }) => {
  const { own } = await shop(s, null, base()); await vaiOn(s); const a = await mkAcc(s.base, own, { user: "banhang", role: "sales" });
  const p = await page({ cookie: own, vp: "360" }); await cho(p, HOME, "Kamyhome");
  await p.run(async (u) => { __ev("show('nhanvien')"); await T.acc(u); T.set('[data-blk="vai"] [name=vai]', "stock"); await T.blk("vai"); await T.toast(/vào được Bán vải: Thủ kho/); }, a.uid);
  eq([s.all("accounts")[a.uid].vai, await tran(p)], ["stock", true], "đã lưu, không tràn"); if (process.env.SHOT) await p.shot(process.env.SHOT + "/gd-nv.png");
  await p.run(async () => { await T.sel('[data-kpa="list"]'); await T.until(() => /Bán vải: Thủ kho/.test(T.text("#nv")), 4000, "danh sách ghi vai trò Bán vải"); await T.sel('[data-kpa="new"]');
    const f = await T.until(() => T.q("form.kpbox"), 4000, "hộp tạo"); T.set(f.user, "banvai"); T.set(f.pw, "matkhau99"); f.role.value = "fab"; f.role.dispatchEvent(new Event("change")); if (f.vai.closest("[data-rvai]").hidden) throw new Error("ô vai trò Bán vải chưa hiện"); f.vai.value = "accountant"; f.querySelector(".btn:not([type])").click(); await T.toast(/Đã tạo banvai/); });
  eq(s.list("accounts").filter((x) => x.user === "banvai").map((x) => [x.role, x.vai]), [["fab", "accountant"]], "tài khoản mới");
  await p.S("Page.navigate", { url: s.base + "/vai/" }); await cho(p, VAI, "Bán vải"); await bam(p, "#nav [data-v=nhanvien]"); await cho(p, "[...document.querySelectorAll('#tkb [data-tk]')].length>=3", "danh sách tài khoản");
  await bam(p, `#tkb [data-tk="${a.uid}"]`); await cho(p, "!!document.querySelector('#tkb [data-blk=quyen] [data-rk]')", "ô quyền");
  eq(await p.run(() => [["[data-new]", "[data-blk=info]", "[data-blk=mk]", "[data-blk=khoa]", "#tk-role"].filter((x) => document.querySelector("#tkb " + x)), document.documentElement.scrollWidth <= innerWidth]), [[], true], "chỉ có khối quyền, không tràn"); if (process.env.SHOT) await p.shot(process.env.SHOT + "/gd-tk.png");
  await p.run(() => { const i = document.querySelector('#tkb [data-rk="b_out"]'); if (i.checked) throw new Error("quyền mẫu Thủ kho không có bán"); i.click(); document.querySelector("#tkb [data-blk=quyen] [data-ok]").click(); });
  const get = async () => (await (await fetch(s.base + "/vai/api/accounts", { headers: { Cookie: own } })).json()).list.find((x) => x.uid === a.uid).rights.b_out;
  for (let i = 0; i < 40 && !(await get()); i++) await sl(100); eq(await get(), true, "quyền đã lưu");
});
tc("GD-05", "CR-037", "Cao", "Số liệu Bán vải chạy trong Kamyhome bằng đúng bản Kamy vải gốc; bên Kamyhome không đổi", { ...O, given: "Bộ dữ liệu mẫu của Kamy vải nạp vào phần Bán vải", steps: "Mở Bán vải ở cửa hàng chính rồi chi nhánh; so với bộ số chuẩn", expect: "Tồn, công nợ, quỹ, vốn, lãi lỗ, lương khớp từng số; dữ liệu Kamyhome giữ nguyên" }, async ({ s, page }) => {
  const { own } = await shop(s, null, base()); await vaiOn(s); const before = JSON.stringify([s.all("moves"), s.all("partners")]);
  const db = path.join(s.dir, "vai", "db"); for (const f of fs.readdirSync(FIXTURE_DIR)) fs.copyFileSync(path.join(FIXTURE_DIR, f), path.join(db, f));
  await s.restart(); await vaiOn(s);
  const want = JSON.parse(fs.readFileSync(new URL("../../vai/test/golden/shop-basic.snapshot.json", import.meta.url), "utf8"));
  for (const br of ["", CN1]) {
    const p = await page({ cookie: own, raw: true }); await p.S("Page.addScriptToEvaluateOnNewDocument", { source: `try{localStorage.setItem("kv_br",${JSON.stringify(br)})}catch{}` });
    await p.S("Page.navigate", { url: s.base + "/vai/" }); await cho(p, VAI + "&&!!window.__kamy&&window.__kamy.loaded===true", "dữ liệu Bán vải");
    const got = await p.run(`(${snapshotNumbers})(window.__kamy)`), { errors, ...w } = want[br || "chinh"]; assert.deepEqual(got, w);
  }
  eq(JSON.stringify([s.all("moves"), s.all("partners")]) === before, true, "dữ liệu Kamyhome");
});
