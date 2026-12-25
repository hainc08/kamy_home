// Đọc mô tả các màn ở src/man/*.txt, dựng HTML, mục lục và danh sách cho chup.mjs.
import fs from "node:fs";
import { dung, DUNG } from "./man.mjs";
import { MAU } from "./khung.mjs";
const TM = new URL("./man/", import.meta.url);
const NHOM = { A: "Dùng chung, trang việc", B: "Màn chính", C: "Hàng, phiếu bán nhập", D: "Khách, tiền", E: "Sản xuất, vải, nguyên vật liệu", F: "Chi nhánh, chuyển và giao hàng", G: "Hệ thống, trợ giúp", H: "Bán vải" };
export function dungTatCa(ghi) {
  const TEN = { "trang-chu": "Trang chủ", "01-kho": "Kho", "02-don-hang": "Đơn hàng", "03-ban-xuat": "Bán / Xuất" }; for (const f of fs.readdirSync(TM)) for (const [, a, b] of fs.readFileSync(new URL(f, TM), "utf8").matchAll(/^=== ([^|]+)\|([^|]+)/gm)) TEN[a] = b;
  const L = [{ nhom: "B", slug: "01-kho", ten: "Kho" }, { nhom: "B", slug: "02-don-hang", ten: "Đơn hàng" }, { nhom: "B", slug: "03-ban-xuat", ten: "Bán / Xuất" }];
  for (const f of fs.readdirSync(TM).filter((x) => x.endsWith(".txt")).sort()) {
    const nhom = f[0].toUpperCase();
    for (const k of fs.readFileSync(new URL(f, TM), "utf8").replace(/\r/g, "").split(/^=== /m).slice(1)) {
      const i = k.indexOf("\n"), [slug, ten, on = "", kieu = "hop", lui = "", ml = ""] = k.slice(0, i).split("|").map((x) => x.trim());
      if (L.some((x) => x.slug === slug)) throw new Error("trùng slug " + slug);
      const m = { nhom, slug, ten, on, kieu: kieu || "hop", lui, cha: TEN[lui], app: nhom === "H" ? "vai" : "kamy", src: k.slice(i + 1) };
      try { ghi(slug + ".html", dung(m)); } catch (e) { throw new Error(slug + ": " + e.message); }
      L.push({ nhom, slug, ten: ml || ten });
    }
  }
  L.push({ nhom: "B", slug: "trang-chu", ten: "Trang chủ" });
  const dem = {}; L.sort((a, b) => (a.nhom < b.nhom ? -1 : a.nhom > b.nhom ? 1 : 0)); for (const x of L) x.ma = x.nhom + (dem[x.nhom] = (dem[x.nhom] || 0) + 1);
  const co = new Set(L.map((x) => x.slug)), hong = [...DUNG].filter((x) => !co.has(x)); if (hong.length) console.log("LINK HỎNG:", hong.join(", "));
  fs.writeFileSync(new URL("./ds-man.json", import.meta.url), JSON.stringify(L, null, 1));
  ghi("index.html", mucLuc(L)); console.log(L.length + " màn: " + Object.entries(dem).map(([k, v]) => k + v).join(" "));
}
const mucLuc = (L) => `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Mockup kamyhome</title><link rel="stylesheet" href="app.css">${MAU}<style>
body{display:grid;grid-template-columns:320px minmax(0,1fr);height:100vh}aside{display:flex;flex-direction:column;height:100vh;border-right:1px solid var(--vien);background:var(--nen)}aside>div{padding:16px;border-bottom:1px solid var(--vien)}aside h1{font-size:20px;font-weight:700;margin-bottom:8px}aside nav{overflow-y:auto;flex:1;padding:0 8px 24px}aside h2{position:sticky;top:0;background:var(--nen);padding:14px 8px 6px;font-size:14px;font-weight:700}aside nav a{display:flex;gap:10px;align-items:center;min-height:44px;padding:4px 8px;border-radius:6px;font-size:15px;line-height:1.35}aside nav a:hover{background:var(--nen-2)}aside nav a.dang{background:var(--ac);color:#fff;font-weight:600}aside nav a i{font-style:normal;font-size:13px;width:34px;flex:none;opacity:.8}
.phai{display:flex;flex-direction:column;height:100vh;background:var(--nen-2)}.thanh{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding:8px 16px;background:var(--nen);border-bottom:1px solid var(--vien)}.thanh b{font-weight:700;flex:1 1 200px}.thanh .o{width:auto;min-width:200px}
.xem{flex:1;display:flex;gap:20px;padding:16px;overflow:auto;align-items:flex-start;min-height:0}.kh{flex:none;background:#fff;border:1px solid var(--vien-dam);overflow:hidden}iframe{border:0;display:block;transform-origin:0 0}
.mo{display:none}@media(max-width:899px){body{grid-template-columns:minmax(0,1fr)}aside{position:fixed;inset:0;z-index:5;display:none}aside.hien{display:flex}.mo{display:inline-flex}.thanh .o{min-width:0;flex:1}}
</style></head><body><aside id="ds"><div><h1>${L.length} màn mockup</h1><label class="an" for="tim">Tìm màn</label><input class="o" id="tim" placeholder="Tìm màn hoặc mã, ví dụ C5"></div><nav>${Object.entries(NHOM).map(([k, t]) => `<section><h2>${k}. ${t}</h2>${L.filter((x) => x.nhom === k).sort((a, b) => (b.slug === "trang-chu") - (a.slug === "trang-chu")).map((x) => `<a href="#${x.slug}" data-s="${x.slug}"><i>${x.ma}</i>${x.ten}</a>`).join("")}</section>`).join("")}</nav></aside>
<div class="phai"><div class="thanh"><button class="nut mo" id="mo">Danh sách</button><b id="ten"></b><button class="nut" id="lui">Màn trước</button><button class="nut" id="toi">Màn sau</button><label class="an" for="kt">Khung xem</label><select class="o" id="kt"><option value="ca">PC và điện thoại</option><option value="pc">Chỉ PC 1440</option><option value="dt">Chỉ điện thoại 375</option><option value="tb">Chỉ máy tính bảng 768</option></select><label class="an" for="mau">Bảng màu</label><select class="o" id="mau"><option value="">Màu 1: Xanh chàm</option><option value="hong">Màu 2: Hồng thương hiệu</option><option value="covit">Màu 3: Xanh cổ vịt</option><option value="than">Màu 4: Than chì</option></select><a class="nut" id="rieng" target="_blank">Mở riêng</a></div><div class="xem" id="xem"></div></div>
<script>
var $=function(i){return document.getElementById(i)},A=[].slice.call(document.querySelectorAll("aside nav a")),cu="";
function ve(){var s=location.hash.slice(1)||"trang-chu",a=A.filter(function(x){return x.dataset.s===s})[0]||A[0];s=a.dataset.s;A.forEach(function(x){x.classList.toggle("dang",x===a)});a.scrollIntoView({block:"nearest"});$("ds").classList.remove("hien");$("ten").textContent=a.textContent.replace(/^([A-H]\\d+)/,"$1 · ");
var m=$("mau").value,u=s+".html"+(m?"?mau="+m:"");document.documentElement.dataset.mau=m;$("rieng").href=u;var K={ca:[[1440,1],[375,0]],pc:[[1440,1]],dt:[[375,0]],tb:[[768,1]]}[$("kt").value],X=$("xem"),W=X.clientWidth-32,H=X.clientHeight-34,hep=innerWidth<900&&$("kt").value==="ca";if(hep)K=[[375,0]];
X.innerHTML="";K.forEach(function(k){var w=k[0],z=1;if(k[1]){var con=W-(K.length>1?397:0);z=Math.min(1,con/w)}else z=Math.min(1,W/w);var h=Math.max(H/z,600),d=document.createElement("div");d.className="kh";d.style.cssText="width:"+(w*z+2)+"px;height:"+(h*z+2)+"px";d.innerHTML='<iframe title="'+w+'px" src="'+u+'" style="width:'+w+'px;height:'+h+'px;transform:scale('+z+')"></iframe>';X.appendChild(d)})}
function nhay(d){var i=A.findIndex(function(x){return x.classList.contains("dang")});location.hash=A[(i+d+A.length)%A.length].dataset.s}
addEventListener("hashchange",ve);addEventListener("resize",function(){clearTimeout(cu);cu=setTimeout(ve,200)});$("mau").onchange=$("kt").onchange=ve;$("lui").onclick=function(){nhay(-1)};$("toi").onclick=function(){nhay(1)};$("mo").onclick=function(){$("ds").classList.add("hien")};
addEventListener("keydown",function(e){if(/INPUT|SELECT/.test(e.target.tagName))return;if(e.key==="ArrowRight")nhay(1);if(e.key==="ArrowLeft")nhay(-1)});
var bo=function(s){return s.toLowerCase().normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").replace(/đ/g,"d")};$("tim").oninput=function(){var q=bo(this.value.trim());A.forEach(function(x){x.hidden=q&&bo(x.textContent).indexOf(q)<0;x.style.display=x.hidden?"none":""});document.querySelectorAll("aside section").forEach(function(s){s.style.display=[].some.call(s.querySelectorAll("a"),function(x){return !x.hidden})?"":"none"})};ve();
</script></body></html>`;
