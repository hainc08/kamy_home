// Chạy: node test/ui/run.mjs [lọc mã ca, ví dụ PH- hoặc KHO-01,PH-02] [--jobs=4] [--vp=pc] [--gd=moi] [--out=thư mục]
import fs from "node:fs";
import path from "node:path";
import { env, openChrome, PC, PHONE } from "./lib.mjs";
import { CASES, Unsure } from "./tc.mjs";

for (const f of fs.readdirSync(import.meta.dirname).filter((f) => /^[a-z]-.*\.mjs$/.test(f)).sort()) await import("./" + f);
const arg = (k, d) => process.argv.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const want = (process.argv[2] || "").startsWith("--") ? [] : (process.argv[2] || "").split(",").filter(Boolean);
const list = CASES.filter((c) => !(c.cu && arg("gd") === "moi")).filter((c) => !want.length || want.some((w) => c.id.startsWith(w)));
const dup = CASES.map((c) => c.id).filter((x, i, a) => a.indexOf(x) !== i);
if (dup.length) throw new Error("Trùng mã ca: " + dup);
const GUARD = process.argv.includes("--guard"); // bắt buộc mật mã và lý do như bản thật; ca nào bị hỏi giữa chừng (lưới đỡ của shim) là lỗi
// --gd=moi: chạy mọi ca cũ trên giao diện mới (CR-062). Ca cũ tìm nút theo chỗ của bản cũ nên trang mở thêm: bỏ data-gd (Trang chủ và Kho cùng hiện),
// hiện lại các nút đã ẩn trên thẻ mã (CR-066), hiện đủ nút gốc của #nav ở điện thoại, hiện lại nhóm nút lọc đã thành ô chọn (GDM-61 kiểm ô chọn). Câu kiểm giữ nguyên. Ca có cu:1 kiểm vị trí, màu nút mà CR-062 đã đổi: bỏ qua, GDM-51 kiểm thay. Ca có gd:1 tự lo giao diện mới nên không đụng tới.
const GD = arg("gd") === "moi", GD_CU = `addEventListener("DOMContentLoaded", () => {
  document.head.insertAdjacentHTML("afterbegin", "<style>#nav button[data-v]{display:flex!important}.gd .seg.gdcoc.gdcoc:not([hidden]),.gd #v-phieu #gtab.gdcoc.gdcoc{display:flex!important}.gd #v-kho #list#list .kgm,.gd #v-kho #list#list .kq>button{display:flex!important}.gd .gdgom.gdgom.gdgom>.btn:not(.gdvk){display:inline-flex!important}</style>");
  const mo = () => { const k = document.querySelector("#v-kho"); if (!window.kpGd || !k) return; if (k.dataset.gd) delete k.dataset.gd; document.querySelectorAll("#nav .gdan").forEach((b) => b.classList.remove("gdan")); };
  new MutationObserver(mo).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-gd", "open"] }); mo();
});`;
const OUT = path.resolve(arg("out", path.join(import.meta.dirname, "ket-qua")));
fs.mkdirSync(OUT, { recursive: true });
const limit = (pr, ms) => { let t; return Promise.race([pr, new Promise((_, j) => (t = setTimeout(() => j(new Error(`quá ${ms / 1000} giây`)), ms)))]).finally(() => clearTimeout(t)); };

const C = await openChrome(), res = [];
async function one(c) {
  const t0 = Date.now(), { fn, solo, seed, files, raw, env: extra0, auth, init, okErr, ms, noPin, lost, gd, cu, ...r } = c, pages = [], moi = GD && !gd;
  const extra = { ...(GUARD ? { KAMY_GUARD: "on" } : {}), ...(moi ? { KAMY_GD: "moi" } : {}), ...extra0 };
  let s;
  try {
    s = await env({ auth, extra, files: files?.(), noPin });
    if (seed) await s.seed(seed);
    const page = async (o = {}) => {
      const p = await C.page(s.base, { init: moi ? `${init || ""};${GD_CU}` : init, cookie: o.cookie, vp: { pc: PC, 360: { ...PHONE, width: 360 } }[arg("vp") || o.vp || c.vp] || PHONE });
      pages.push(p); if (!o.raw) await p.open(); return p;
    };
    const p = raw ? null : await page();
    await limit(fn({ s, p, page, C, r }), ms || 60000);
    const err = pages.flatMap((p) => p.errors).filter((e) => !okErr?.test(e));
    if (err.length) throw new Error("lỗi console: " + err[0]);
    if (!lost) for (const p of pages) { const L = await p.run(() => window.kpTicketLost || []).catch(() => []); if (L.length) throw new Error("hỏi mật mã giữa chừng: " + JSON.stringify(L)); }
    r.kq = "Đạt";
  } catch (e) {
    r.kq = e instanceof Unsure ? "Chưa kết luận" : "Lỗi"; r.why = e.message;
    const p = pages.at(-1);
    if (p && r.kq === "Lỗi") try { await p.shot(path.join(OUT, c.id + ".png")); r.toasts = await p.run(() => T.toasts.slice(-4).map((x) => x.s)); } catch {}
  }
  for (const p of pages) await p.close();
  await s?.stop(); r.ms = Date.now() - t0; res.push(r);
  console.log(`${r.kq === "Đạt" ? "✔" : r.kq === "Lỗi" ? "✖" : "?"} ${r.id} ${r.title} (${r.ms} ms)${r.why ? "\n    " + r.why.slice(0, 900) : ""}${r.toasts?.length ? "\n    thông báo: " + r.toasts.join(" / ") : ""}`);
}
const q = list.filter((c) => !c.solo), t0 = Date.now();
await Promise.all(Array.from({ length: +arg("jobs", 4) }, async () => { for (let c; (c = q.shift()); ) await one(c); }));
for (const c of list.filter((c) => c.solo)) await one(c); // ca đo tốc độ chạy một mình
await C.close();
res.sort((a, b) => list.findIndex((c) => c.id === a.id) - list.findIndex((c) => c.id === b.id));
fs.writeFileSync(path.join(OUT, "ket-qua.json"), JSON.stringify(res, null, 1));
const n = (k) => res.filter((r) => r.kq === k).length;
console.log(`\n${res.length} ca: ${n("Đạt")} đạt, ${n("Lỗi")} lỗi, ${n("Chưa kết luận")} chưa kết luận — ${Math.round((Date.now() - t0) / 1000)} giây`);
process.exit(n("Lỗi") ? 1 : 0);
