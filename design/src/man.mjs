// Dựng một màn từ mô tả ngắn (src/man/*.txt). Cú pháp ở cuối DESIGN.md.
import { ic, so, trang, lenh, dauFile } from "./khung.mjs";
import { MA, tong } from "./dulieu.mjs";
let n = 0; const id = () => "i" + ++n;
const thoat = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const chu = (s) => thoat(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(\d) (đ|cái|tệ)(?![\p{L}])/gu, "$1 $2");
const attr = (s) => thoat(s).replace(/"/g, "&quot;");
const link = (s) => { const m = s.match(/^(.*?)>([a-z0-9-]+(?:#[a-z-]+)?)$/s); return m ? [m[1], m[2].includes("#") ? m[2].replace("#", ".html#") : m[2] + ".html", m[2]] : [s, "", ""]; };
export const DUNG = new Set(); // slug được link tới, để kiểm link hỏng
const nut = (raw, them = "") => {
  let [t, h, sl] = link(raw), l = ""; if (sl) DUNG.add(sl.split("#")[0]);
  if (t[0] === "*") { l += " chinh"; t = t.slice(1); } else if (t[0] === "-" && /^-\p{L}/u.test(t)) { l += " nguy"; t = t.slice(1); } else if (t[0] === "~") { l += " chu"; t = t.slice(1); }
  let i = ""; const m = t.match(/^i:([a-z0-9-]+)(=| )(.*)$/s), kh = /disabled$/.test(t); if (kh) t = t.replace(/ ?disabled$/, "");
  if (m) { i = ic(m[1]); t = m[3]; if (m[2] === "=") return h ? `<a class="nut vuong${l}${them}" href="${h}" aria-label="${attr(t)}" title="${attr(t)}">${i}</a>` : `<button type="button" class="nut vuong${l}${them}" aria-label="${attr(t)}" title="${attr(t)}">${i}</button>`; }
  else if (/^\+ /.test(t)) { i = ic("plus"); t = t.slice(2); } else if (/^Xuất PDF/.test(t)) i = ic("file-down"); else if (/^In tem/.test(t)) i = ic("printer");
  return h ? `<a class="nut${l}${them}" href="${h}">${i}${chu(t)}</a>` : `<button type="button" class="nut${l}${them}"${kh ? " disabled" : ""}>${i}${chu(t)}</button>`;
};
const cacNut = (s) => [...s.matchAll(/\[([^\]]+)\]/g)].map((m) => nut(m[1])).join("");
// Nút đầu trang trên điện thoại: nút chính trước, quá 2 nút phụ thì gom vào "Việc khác"
const nutDt = (s, them = "") => { const L = [...s.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]), C = L.filter((x) => x[0] === "*"), P = L.filter((x) => x[0] !== "*"); if (!L.length) return "";
  const phu = P.length > 2 ? `<details class="xo"><summary class="nut">Việc khác${ic("chevron-down")}</summary><div>${P.map((x) => { const [t, h] = link(x.replace(/^i:[a-z0-9-]+ |^\+ /, "")); return h ? `<a class="muc" href="${h}"><span>${chu(t.replace(/^-/, ""))}</span></a>` : `<a class="muc" href="#"><span>${chu(t.replace(/^-/, ""))}</span></a>`; }).join("")}</div></details>` : P.map((x) => nut(x)).join("");
  return `<div class="dong mb dau-dt"${them}>${C.map((x) => nut(x)).join("")}${phu}</div>`; };
const TT = { "t:": "tot", "c:": "canh", "l:": "loi", "x:": "phu" };
const trangThai = (s) => (TT[s.slice(0, 2)] ? `<span class="tt ${TT[s.slice(0, 2)]}">${chu(s.slice(2))}</span>` : `<span class="phu">${chu(s)}</span>`);
const oNhap = (nh, v, o = {}) => {
  const i = id(); let kem = "", loi = "", goi = "", m;
  if ((m = v.match(/^(.*)~~(.*)$/s))) { v = m[1]; goi = m[2]; } if ((m = v.match(/^(.*)!!(.*)$/s))) { v = m[1]; loi = m[2]; } if ((m = v.match(/^(.*?)((?:\[[^\]]+\])+)$/s))) { v = m[1]; kem = cacNut(m[2]); }
  const a = `id="${i}"${o.trongBang ? ` aria-label="${attr(nh)}"` : ""}${loi ? ` aria-invalid="true" aria-describedby="${i}l"` : ""}`; let e;
  if (v[0] === "▾") e = `<select class="o" ${a}>${v.slice(1).split("/").map((x) => `<option>${chu(x.replace(/∕/g, "/"))}</option>`).join("")}</select>`;
  else if (v[0] === "¶") e = `<textarea class="o" ${a} placeholder="${attr(v.slice(1))}"></textarea>`;
  else { const ph = v.match(/^\((.*)\)$/s), num = !ph && /^#/.test(v); if (num) v = v.slice(1); e = `<input class="o${num ? " r" : ""}" ${a}${num ? ' inputmode="decimal"' : ""}${/mật (khẩu|mã)/i.test(nh) ? ' type="password"' : ""}${ph ? ` placeholder="${attr(ph[1])}"` : ` value="${attr(v)}"`} autocomplete="off">`; }
  if (o.trongBang) return e;
  return `<label class="nhan" for="${i}">${chu(nh)}</label>${kem ? `<div class="o-kem">${e}${kem}</div>` : e}${loi ? `<span class="o-loi" id="${i}l">${chu(loi)}</span>` : ""}${goi ? `<span class="o-goi">${chu(goi)}</span>` : ""}`;
};
// Ô bảng: <giá trị> là ô nhập, [..] là nút, "a//b" là chữ phụ, "t:/c:/l:" là trạng thái
const oBang = (c, nh) => { c = c.trim(); let m; if ((m = c.match(/^<(.*)>$/s))) return oNhap(nh, m[1], { trongBang: 1 }); if ((m = c.match(/^<(.*?)>((?:\[[^\]]+\])+)$/s))) return `<span class="o-kem">${oNhap(nh, m[1], { trongBang: 1 })}${cacNut(m[2])}</span>`; if ((m = c.match(/^<(.*?)>\/\/(.*)$/s))) return oNhap(nh, m[1], { trongBang: 1 }) + `<small>${chu(m[2])}</small>`; if (/^\[/.test(c)) return cacNut(c); if (TT[c.slice(0, 2)]) return trangThai(c); const [a, b] = c.split("//"); return chu(a) + (b ? `<small>${chu(b)}</small>` : ""); };
export function luoiMa(code, { chon, gia = "", mode = "ban", v } = {}) {
  const p = MA.find((x) => x.code === code), mau = mode === "mau", size = mau ? ["Số lượng"] : p.size, Q = chon || p.mau.map((_, i) => size.map((_, j) => ((i + j) % 3 === 1 ? 6 + i * 2 : 0)));
  const S = Q.flat().reduce((a, x) => a + x, 0), con = mode === "ban", g = id();
  const cot = (d, t) => `<button type="button" class="nut" aria-label="${d < 0 ? "Bớt" : "Thêm"} 1 ${t}">${d < 0 ? "−1" : "+1"}</button>`;
  return `<section class="hang" aria-label="${p.code}"><div class="hang-dau"><span class="anh" role="img" aria-label="Chưa có ảnh">${ic("image")}</span><div class="hang-ten"><b>${p.code}</b><p>${p.name}</p><p class="phu">${mau ? "" : `Còn ${so(tong(p))} · `}đã chọn <b class="so">${S} cái</b></p></div>
${gia ? `<div class="gia"><label class="nhan" for="${g}">${gia}</label><input class="o so" id="${g}" inputmode="numeric" value="${v || so(p.gia)}"></div>` : ""}<button type="button" class="nut bo">Bỏ</button></div>
<div class="luoi" style="--n:${size.length}"><div class="h dau-l"><div class="mau"><span>${mau ? "Màu" : "Tất cả"}</span>${mau ? "" : `<span class="cap">${cot(-1, "tất cả")}${cot(1, "tất cả")}</span>`}</div>${size.map((z) => `<span class="z">${z}</span>`).join("")}</div>
${p.mau.map((c, i) => { const t = Q[i].reduce((a, x) => a + x, 0); return `<div class="h"><div class="mau"><span>${c}<small>${t ? t + " cái" : "&nbsp;"}</small></span>${mau ? "" : `<span class="cap">${cot(1, `mỗi size màu ${c}`)}${cot(-1, `mỗi size màu ${c}`)}</span>`}</div>${size.map((z, j) => { const q = Q[i][j], h = p.ton[i][j], vuot = con && q > h; return `<div class="oo${vuot ? " vuot" : q ? " co" : ""}"><button type="button" class="nut cong" aria-label="Thêm ${c} ${z}">${ic("plus")}</button><input class="o" inputmode="numeric" value="${q || ""}" aria-label="${c} ${z}"${vuot ? ' aria-invalid="true"' : ""}><button type="button" class="nut tru" aria-label="Bớt ${c} ${z}">${ic("minus")}</button>${mau ? "" : `<small>${vuot ? `còn ${so(h)}, vượt ${q - h}` : `còn ${so(h)}`}</small>`}</div>`; }).join("")}</div>`; }).join("")}</div></section>`;
}
const tabs = (s) => {
  const L = s.split("|").map((x) => { let [t, h, sl] = link(x.trim()); if (sl) DUNG.add(sl.split("#")[0]); const d = t.endsWith("*"); return { t: d ? t.slice(0, -1) : t, h, d }; }), i = id(), ngan = L.map((x) => x.t).join("").length <= 30 && L.length <= 4;
  const nav = `<nav class="tab${ngan ? "" : " pc"}" aria-label="Mục">${L.map((x) => `<a href="${x.h || "#"}"${x.d ? ' class="dang" aria-current="true"' : ""}>${chu(x.t)}</a>`).join("")}</nav>`;
  return ngan ? nav : nav + `<div class="mb chon-n"><label class="an" for="${i}">Mục</label><select class="o" id="${i}" onchange="if(this.value)location.href=this.value+location.search">${L.map((x) => `<option value="${x.h}"${x.d ? " selected" : ""}>${chu(x.t)}</option>`).join("")}</select></div>`;
};
const chon = (nh, s) => `<div class="chon-n">${nh ? `<span class="nhan">${chu(nh)}</span>` : ""}<div class="chon" role="group" aria-label="${attr(nh || "Chọn")}">${s.split("|").map((x) => { x = x.trim(); const d = x.endsWith("*"); return `<a href="#"${d ? ' class="dang" aria-current="true"' : ""}>${chu(d ? x.slice(0, -1) : x)}</a>`; }).join("")}</div></div>`;
const KY = ["Hôm nay", "Hôm qua", "7 ngày", "Tháng này", "Tháng trước", "Năm nay", "Tất cả", "Chọn ngày…"];
export function than(src) {
  const D = src.split("\n"), out = [], mo = []; let ds = 0, bang = null, muc = 0, muc3 = 0;
  const dong = (k = 0) => { if (ds) { out.push("</ul>"); ds = 0; } if (bang) { out.push("</tbody></table>"); bang = null; } if (k && muc3) { out.push("</section>"); muc3 = 0; } if (k > 1 && muc) { out.push("</section>"); muc = 0; } };
  for (let i = 0; i < D.length; i++) {
    const l = D[i].trimEnd(); if (!l) continue; const m = l.match(/^(\S+)\s?(.*)$/s), k = m[1], v = m[2];
    if (k === "-") { if (!ds) { out.push('<ul class="ds2">'); ds = 1; } let [x, h, sl] = link(v); if (sl) DUNG.add(sl.split("#")[0]); const [t0, p = "", r = "", st = "", nn = ""] = x.split("|"); let t = t0, dau = ""; const mm = t.match(/^i:([a-z0-9-]+) (.*)$/s); if (mm) { dau = ic(mm[1]); t = mm[2]; }
      const ti = t.match(/^\[(x| )\] (.*)$/s); if (ti) { t = ti[2]; const j = id(); out.push(`<li><label class="tich" style="width:100%" for="${j}"><input type="checkbox" id="${j}"${ti[1] === "x" ? " checked" : ""}><span class="c d" style="flex:1;grid-template-columns:1fr auto"><span style="grid-column:1"><b style="display:block;font-weight:600">${chu(t)}</b>${p ? `<span class="phu">${chu(p)}</span>` : ""}</span>${r ? `<b class="so">${chu(r)}</b>` : ""}</span></label></li>`); continue; }
      const ruot = `${dau}<span class="c"><b>${chu(t)}</b>${p ? `<span>${chu(p)}</span>` : ""}</span>${r || st ? `<span class="p">${r ? `<b>${chu(r)}</b>` : ""}${st ? trangThai(st) : ""}</span>` : ""}`, dai = (r + st).length > 11 ? " dai" : "";
      out.push(`<li>${h ? `<a class="d${dai}" href="${h}">${ruot}${ic("chevron-right")}</a>` : `<div class="d${dai}">${ruot}</div>`}${nn ? `<div class="nn">${cacNut(nn)}</div>` : ""}</li>`); continue; }
    if (k === "|" || k === "|=") { const C = v.split("|"); out.push(`<tr${k === "|=" ? ' class="tong"' : ""}>${C.map((c, j) => `<td${bang.r[j] ? ' class="r"' : ""}${bang.h[j] ? ` data-l="${attr(bang.h[j])}"` : ""}>${oBang(c, (j ? bang.h[j] + " " : "") + C[0].split("//")[0].replace(/^<[▾#]*([^/>]*).*$/s, "$1").replace(/\[.*$/s, ""))}</td>`).join("")}</tr>`); continue; }
    dong();
    if (k === "#" || k === "##") { const [t, b] = [v.replace(/\s*\[.*$/s, ""), v.match(/\[.*$/s)?.[0] || ""]; dong(k === "#" ? 2 : 1); if (k === "#") { out.push(`<section class="khoi"><div class="tieu"><h2>${chu(t)}</h2>${cacNut(b)}</div>`); muc = 1; } else { out.push(`<section class="muc3"><div class="tieu"><h3>${chu(t)}</h3>${cacNut(b)}</div>`); muc3 = 1; } }
    else if (k === "p") out.push(`<p class="vb phu">${chu(v)}</p>`);
    else if (k === "P") out.push(`<p class="vb">${chu(v)}</p>`);
    else if (k === "p!" || k === "p?" || k === "p+") out.push(`<div class="luu-y${k === "p?" ? " loi" : k === "p+" ? " tot" : ""}">${ic(k === "p+" ? "circle-check" : "circle-alert")}<span>${chu(v)}</span></div>`);
    else if (k === "nut") out.push(`<div class="dong">${cacNut(v)}</div>`);
    else if (k === "chan") { dong(2); out.push(`<div class="chan">${cacNut(v)}</div>`); }
    else if (k === "tab") out.push(tabs(v));
    else if (k === "chon") { const j = v.indexOf(":"), c = j > 0 && j < v.indexOf("|"); out.push(chon(c ? v.slice(0, j) : "", c ? v.slice(j + 1) : v)); }
    else if (k === "ky") { const [d, L] = v.includes(":") ? [v.split(":")[0], v.split(":")[1].split("|")] : [v || "Tất cả", KY], j = id(); out.push(`<div class="ky"><div class="mb"><label class="nhan" for="${j}">Thời gian</label><select class="o" id="${j}">${L.map((x) => `<option${x === d ? " selected" : ""}>${x}</option>`).join("")}</select></div><div class="chon pc" role="group" aria-label="Thời gian">${L.map((x) => `<a href="#"${x === d ? ' class="dang" aria-current="true"' : ""}>${x}</a>`).join("")}</div></div>`); }
    else if (k === "lenh") { const [p, b] = v.split("|"); out.push(`<div class="chon-n">${lenh(p, id(), b || "Thực hiện")}</div>`); }
    else if (k === "so") out.push(`<div class="sl">${v.split("|").map((x) => { let [y, h, sl] = link(x); if (sl) DUNG.add(sl.split("#")[0]); const t = y[0] === "*"; if (t) y = y.slice(1); const e = y.lastIndexOf("="), z = `<span>${chu(y.slice(0, e))}</span><b>${chu(y.slice(e + 1))}</b>`; return h ? `<a href="${h}"${t ? ' class="to"' : ""}>${z}</a>` : `<div${t ? ' class="to"' : ""}>${z}</div>`; }).join("")}</div>`);
    else if (k === "b" || k === "b=") { const H = v.split("|"), r = H.map((x) => x.endsWith(">")), h = H.map((x) => x.replace(/>$/, "").trim()); bang = { h, r }; out.push(`<table class="b2${k === "b=" ? " nhap" : h.length > 3 ? " nhieu" : ""}"><thead><tr>${h.map((x, j) => `<th scope="col"${r[j] ? ' class="r"' : ""}>${x ? chu(x) : '<span class="an">Thao tác</span>'}</th>`).join("")}</tr></thead><tbody>`); }
    else if (k === "o" || k === "o1") out.push(`<div class="o-nhom${k === "o1" ? " mot" : ""}">${v.split(";;").map((x) => { const het = x[0] === "^"; if (het) x = x.slice(1); const e = x.indexOf("="); return `<div${het || /^¶/.test(x.slice(e + 1)) ? ' class="het"' : ""}>${oNhap(x.slice(0, e), x.slice(e + 1))}</div>`; }).join("")}</div>`);
    else if (k === "tich") { const L = v.split(";;"); out.push(`<div class="tich-ds${L.length > 3 ? " nhieu" : ""}">${L.map((x) => { const q = x.match(/^\[(x| )\] (.*)$/s), [t, p] = q[2].split("|"), j = id(); return `<label class="tich" for="${j}"><input type="checkbox" id="${j}"${q[1] === "x" ? " checked" : ""}><span>${chu(t)}${p ? `<small>${chu(p)}</small>` : ""}</span></label>`; }).join("")}</div>`); }
    else if (k === "kv") out.push(`<dl class="kv">${v.split("|").map((x) => { const t = x[0] === "*"; if (t) x = x.slice(1); const e = x.indexOf("="); return `<div${t ? ' class="to"' : ""}><dt>${chu(x.slice(0, e))}</dt><dd>${chu(x.slice(e + 1))}</dd></div>`; }).join("")}</dl>`);
    else if (k === "anh") out.push(`<div class="them-anh"><span class="anh" aria-hidden="true">${ic("image")}</span><div style="flex:1"><p>${chu(v.split("|")[0])}</p><p class="phu">${chu(v.split("|")[1] || "Chưa có ảnh.")}</p></div>${nut("+ Thêm ảnh")}</div>`);
    else if (k === "trong") { const [i2, t, b = ""] = v.split("|"); out.push(`<div class="trong">${ic(i2)}<p>${chu(t)}</p>${cacNut(b)}</div>`); }
    else if (k === "luoi") { const [c, mode = "ban", gia = "", gv = ""] = v.split("|"); out.push(luoiMa(c, { mode, gia, v: gv })); }
    else if (k === "ton") { const p = MA.find((x) => x.code === v); out.push(`<table class="ton"><thead><tr><th>Màu / Size</th>${p.size.map((z) => `<th>${z}</th>`).join("")}</tr></thead><tbody>${p.mau.map((c, a) => `<tr><th scope="row">${c}</th>${p.ton[a].map((q) => `<td${q <= 0 ? ' class="het"' : q <= 10 ? ' class="it"' : ""}>${so(q)}</td>`).join("")}</tr>`).join("")}</tbody></table>`); }
    else if (k === "tin" || k === "minh") { const [a, b, c] = v.split("|"); out.push(`<div class="tin${k === "minh" ? " minh" : ""}"><p><b>${chu(a)}</b></p><p>${chu(b)}</p><div>${c}${nut("~Xóa")}</div></div>`); }
    else if (k === "xep") { const [t, mo2] = v.split("|"); out.push(`<details class="xep"${mo2 ? " open" : ""}><summary><span>${chu(t)}</span>${ic("chevron-down")}</summary><div>`); mo.push(muc3); muc3 = 0; }
    else if (k === "/xep") { dong(1); muc3 = mo.pop(); out.push("</div></details>"); }
    else if (k === "{") { dong(2); out.push('<div class="hai-cot"><div>'); }
    else if (k === "}{") { dong(2); out.push("</div><div>"); }
    else if (k === "}") { dong(2); out.push("</div></div>"); }
    else if (k === "html") out.push(v);
    else throw new Error("không hiểu dòng: " + l);
  }
  dong(2); if (mo.length) throw new Error("xep chưa đóng"); return out.join("\n");
}
// Một màn: { slug, ten, on, kieu, lui, app, src }
export function dung(m) {
  n = 0; const D = m.src.split("\n"), dau = D.filter((l) => l.startsWith("dau ")).map((l) => l.slice(4)).join(""), src = D.filter((l) => !l.startsWith("dau ")).join("\n"), x = than(src), K = m.kieu.split(" ");
  if (m.lui) DUNG.add(m.lui);
  if (K[0] === "tron") return `${dauFile(m.ten)}<body><main class="tron"><div>${x}</div></main></body></html>`;
  if (K[0] === "viec") return `${dauFile(m.ten)}<body class="viec"><header class="dau">${m.lui ? `<a class="nut vuong tron" href="${m.lui}.html" aria-label="Quay lại">${ic("arrow-left")}</a>` : ""}<div class="ten">${m.ten}<small>${m.on}</small></div><a class="nut" href="dang-nhap.html">Đăng xuất</a></header><main class="than">${x}</main></body></html>`;
  if (K[0] === "hop") { const dong = m.lui ? m.lui + ".html" : "#", nho = K.includes("nho"); return trang({ ten: m.ten, cha: m.cha, on: m.on, app: m.app, hop: `<div class="hop ${K.slice(1).join(" ")}" role="dialog" aria-label="${attr(m.ten)}"><div class="dau-hop"><h1>${chu(m.ten)}</h1>${dau ? `<span class="pc" style="display:flex;gap:8px">${cacNut(dau)}</span>` : ""}<a class="nut vuong tron" href="${dong}" aria-label="Đóng">${ic("x")}</a></div>${nutDt(dau)}${x}</div>` }); }
  return trang({ ten: m.ten, on: m.on, lui: m.lui, app: m.app, than: `<div class="dau-trang"><h1>${chu(m.ten)}</h1>${cacNut(dau)}</div>${nutDt(dau, ' style="margin:0 0 12px"')}${x}` });
}
