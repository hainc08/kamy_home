// Quét mọi màn ở 3 cỡ: không tràn ngang, không lỗi console
import fs from "node:fs";
import { tc, yes, Unsure } from "./tc.mjs";
import { shop, ON } from "./c-quyen.mjs";

const SEED = new URL("../../local/data/seed-demo.json", import.meta.url); // dữ liệu demo trên máy, không có trên git
const demo = () => { if (!fs.existsSync(SEED)) return {}; const { cols } = JSON.parse(fs.readFileSync(SEED, "utf8")); return Object.fromEntries(Object.entries(cols).map(([c, L]) => [c, Object.fromEntries(L.map((x) => [x.id, x.data]))])); };
const VP = { "360": { width: 360, height: 740, deviceScaleFactor: 1, mobile: true }, "390": { width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, "1440": { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false } };
const SHEETS = ["openProduct(Object.keys(P)[0])", "viewOrder(MV[0].id)", "openPartner(Object.keys(PA)[0])", "openSettings()", "ksView()", "brHome()", "brView(Object.keys(BRS)[0])", "capForm('exp')", "otView()", "foForm()", "tqView()", "voView()", "vtView()", "hotView()", "matForm('')", "fabForm('')", "matMove('buy')", "bomForm(Object.keys(P)[0])"];
for (const w of Object.keys(VP)) tc("BCUC-" + w, "Bố cục, NFR điện thoại trước", "Cao", `Mọi màn và bảng ở bề rộng ${w} px`, { files: demo, ms: 120000, given: "Bản sao dữ liệu demo", steps: "Mở lần lượt 8 màn, 5 tab phiếu, 18 bảng chi tiết", expect: "Không tràn ngang, không lỗi" }, async ({ p, r }) => {
  if (!fs.existsSync(SEED)) throw new Unsure("máy này không có dữ liệu demo"); await p.vp(VP[w]); const bad = await p.run(async (SHEETS) => {
    await T.until(() => __ev("MV.length>0&&Object.keys(P).length>0")); const bad = [], over = () => { const W = document.documentElement.clientWidth, o = document.documentElement.scrollWidth - W; const sh = document.querySelector("#ov.on #sh"), os = sh ? sh.scrollWidth - sh.clientWidth : 0; if (o <= 1 && os <= 1) return ""; const e = [...document.querySelectorAll(sh ? "#sh *" : "body *")].filter((x) => T.vis(x) && x.getBoundingClientRect().right > (sh ? sh.getBoundingClientRect().right : W) + 1).slice(0, 2).map((x) => x.tagName + "#" + x.id + "." + x.className + "“" + T.n(x).slice(0, 30) + "”"); return `trang +${o}px, bảng +${os}px: ${e.join("; ")}`; };
    const chk = async (n, f) => { try { f(); } catch (e) { bad.push(n + ": " + e.message); return; } await T.sl(260); const o = over(); if (o) bad.push(n + ": " + o); };
    for (const v of [...document.querySelectorAll("section[id^=v-],div[id^=v-]")].map((x) => x.id.slice(2))) await chk("màn " + v, () => show(v)); show("phieu"); for (const t of ["in", "out", "ret", "rets", "pick", "prod"]) await chk("phiếu " + t, () => setType(t));
    for (const s of SHEETS) { __ev("sheetDirty=false;close()"); await T.sl(60); await chk(s, () => __ev(s)); } return bad;
  }, SHEETS); yes(!bad.length, bad.join(" || "));
});
