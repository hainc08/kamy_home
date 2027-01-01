// Khung trượt không được kéo sang trái, phải (CR-108). Ô ngày trên iPhone rộng hơn khung: Chrome không có bề rộng đó nên ca này ép ô ngày rộng ra để soi.
import { tc, eq } from "./tc.mjs";
import { DB2, FULL } from "./t-tongthe.mjs";
const MAN = [["bán NVL", "matMove('use')", "[data-mxk=sell]"], ["mua NVL", "matMove('buy')"], ["bán vải", "fabXOut('V1')", "[data-fxk=sell]"], ["nhập vải", "fabForm('')"], ["mã vải", "fabView('V1')"], ["mã NVL", "matView('CHI')"], ["tạo NVL", "matForm(null)"], ["NCC NVL", "supView('v1')"], ["chi phí", "capForm('exp')"], ["góp vốn", "capForm('cap')"],
  ["mã hàng", "openProduct('AO-01')"], ["sửa số tồn", "adjust('AO-01')"], ["đơn", "viewOrder('i')"], ["sửa đơn", "editOrder('i')"], ["khách", "openPartner('k1')"], ["NCC hàng", "openPartner('n1')"], ["thu tiền", "payForm('k1','in')"], ["thêm khách", "partnerFull('customer','')"],
  ["chi nhánh", "brView('b1')"], ["khách chi nhánh", "brPartner('b1','k3')"], ["mã ở chi nhánh", "brCode('b1','AO-01')"], ["bán chi nhánh", "brNew('out','b1')"], ["nhà gia công", "mUnitView('h1')"], ["cài đặt", "openSettings()"]];
for (const gd of ["", "moi"]) tc("TNG-0" + (gd ? 2 : 1), "CR-108", "Cao", "Mọi khung trượt đứng yên khi kéo ngang, " + (gd ? "giao diện mới" : "giao diện cũ"), { ...(gd ? { env: { KAMY_GD: "moi" }, gd: 1 } : {}), given: "Điện thoại 320, 375px", steps: "Mở " + MAN.length + " khung: bán và mua NVL, vải, đơn, khách, chi nhánh, chi phí…", expect: "Không khung nào kéo ngang được, không có phần nào thò ra ngoài khung", seed: DB2(), vp: "phone", ms: 120000 }, async ({ p }) => {
  await FULL(p).catch(() => {}); const bad = [];
  for (const w of [320, 375]) {
    await p.vp({ width: w, height: 800, deviceScaleFactor: 1, mobile: true });
    bad.push(...(await p.run(async (MAN, w) => {
      const R = [];
      for (const [n, f, b] of MAN) {
        try { __ev("sheetDirty=false;close()"); document.querySelector("#ov2").classList.remove("on"); __ev(f); } catch (e) { R.push(`${n}: ${e.message}`); continue; }
        await T.sl(260); if (b) { const e = document.querySelector("#sh " + b); if (!e) { R.push(`${n}: thiếu ${b}`); continue; } e.click(); await T.sl(120); }
        const sh = document.querySelector(document.querySelector("#ov2").classList.contains("on") ? "#sh2" : "#sh"); if (!sh.innerText.trim()) { R.push(`${n}: khung trống`); continue; }
        sh.scrollLeft = 60; if (sh.scrollLeft) R.push(`${w} ${n}: kéo ngang được ${sh.scrollLeft}`);
        if (getComputedStyle(sh).overflowX !== "hidden") R.push(`${n}: overflow-x ${getComputedStyle(sh).overflowX}`);
        const r0 = sh.getBoundingClientRect(), tr = (e) => { for (let x = e.parentElement; x && x !== sh; x = x.parentElement) if (getComputedStyle(x).overflowX !== "visible") return true; return false; };
        const thua = [...sh.querySelectorAll("*")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && r.right > r0.left + sh.clientWidth + 1 && getComputedStyle(e).position !== "absolute" && !tr(e); });
        if (thua.length) R.push(`${w} ${n}: thò ra ${thua.slice(0, 2).map((e) => `${e.tagName}.${e.className}#${e.id} ${Math.round(e.getBoundingClientRect().right - r0.left - sh.clientWidth)}px “${T.n(e).slice(0, 30)}”`).join("; ")}`);
      }
      return R;
    }, MAN, w)));
  }
  eq([...new Set(bad)], [], "khung bị trượt");
});
