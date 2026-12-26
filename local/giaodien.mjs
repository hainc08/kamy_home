/*
 * Giao diện mới (CR-062). Bật bằng KAMY_GD=moi; không bật thì trang giống từng byte bản cũ.
 * Không sửa index.html: đổi màu gốc bằng GD_FIXES, phần còn lại là CSS (local/giaodien/*.css, nằm thẳng trong trang) và script kamy-khung.js, kamy-trangchu.js.
 * Mọi luật CSS mở đầu bằng .gd (lớp ở thẻ html). Hình và giá trị chuẩn: design/DESIGN.md, design/mockups.
 */
import fs from "node:fs";
import path from "node:path";

export const gdOn = (env) => env.KAMY_GD === "moi";
export const GD_DIR = path.join(import.meta.dirname, "giaodien");
const CSS = ["nen.css", "khung.css", "trangchu.css", "kho.css", "man.css", "phieu.css"].map((f) => path.join(GD_DIR, f));
export const GD_FILES = [...CSS, path.join(GD_DIR, "icons.json")]; // tệp đổi thì trang dựng lại

const BO = [
  ["vietnamese", "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB"],
  ["latin-ext", "U+0100-02BA,U+02BD-02C5,U+02C7-02CC,U+02CE-02D7,U+02DD-02FF,U+0304,U+0308,U+0329,U+1D00-1DBF,U+1E00-1E9F,U+1EF2-1EFF,U+2020,U+20A0-20AB,U+20AD-20C4,U+2113,U+2C60-2C7F,U+A720-A7FF"],
  ["latin", "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"],
];
const DAM = [400, 500, 600, 700];
export const GD_FONTS = new Set(DAM.flatMap((w) => BO.map(([b]) => `bvp-${w}-${b}.woff2`)));
const font = () => DAM.flatMap((w) => BO.map(([b, r]) => `@font-face{font-family:"Be Vietnam Pro";font-style:normal;font-weight:${w === 700 ? "700 900" : w};font-display:swap;src:url(/gd/font/bvp-${w}-${b}.woff2) format("woff2");unicode-range:${r}}`)).join("\n");

export const gdCss = () => font() + "\n" + CSS.filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n")).join("\n");

// Icon Lucide, ghép vào đầu script; script chèn sau mọi script khác của trang
export const gdIcon = () => `const ICON = ${fs.readFileSync(path.join(GD_DIR, "icons.json"), "utf8")};\n`;
export const GD_SCRIPT = '<script src="/kamy-khung.js"></script>\n<script src="/kamy-trangchu.js"></script>\n<script src="/kamy-man.js"></script>\n';
// Doanh thu trong khoảng thời gian, đúng cách tính biến rev của renderReport trong app (kể cả bán thanh lý). server.mjs ghép vào đầu kamy-trangchu.js nên không dùng gì bên ngoài.
export function revOf(moves, from, to, mprod = []) {
  let r = 0; const trong = (x) => (x.at || 0) >= from && (x.at || 0) <= to;
  for (const m of moves) {
    const d = m.type === "out" && m.reason !== "other" ? 1 : m.type === "ret" ? -1 : 0; if (!d || !trong(m)) continue;
    for (const l of m.lines || []) r += d * (+l.qty || 0) * (+l.unit || 0);
  }
  for (const d of mprod) if (d.op === "dmg" && trong(d)) r += +d.total || 0;
  return r;
}

// Thay chuỗi trên trang đã qua HTML_FIXES, splitEdit. Mỗi chuỗi phải khớp đúng một lần.
export const GD_FIXES = {
  // Màu gốc của app trỏ sang bộ màu mới; bỏ light-dark() vì iOS 16 không hiểu
  mau_nen: [
    ['<html lang="vi"><head>', '<html lang="vi" class="gd"><head>'],
    ['<meta name="theme-color" content="#ffffff">', '<meta name="theme-color" content="#12233d">'],
    [":root{color-scheme:light;--bg:light-dark(#ffffff,#121212);--ink:light-dark(#161616,#f1f1f1);--mut:light-dark(#6b6b6b,#a5a5a5);--soft:light-dark(#f4f1ef,#1d1d1d);--line:light-dark(#e4dfdb,#2e2e2e);--ac:#d81b60;--acs:light-dark(#fde7ef,#3a1424);--ok:light-dark(#1b7a45,#4cc283);--bad:light-dark(#c62828,#ff6b6b);--warn:light-dark(#fff3cd,#3b3216)}",
      ":root{color-scheme:light;--bg:#ffffff;--ink:#14181f;--mut:#525b68;--soft:#f3f5f8;--line:#dbe0e7;--ac:#1a56b8;--acs:#e9f0fc;--ok:#176637;--bad:#b3261e;--warn:#fdf0d7}"],
    [".ln.err{border-color:var(--bad);background:light-dark(#fdecea,#3a1818)}", ".ln.err{border-color:var(--bad);background:#fce8e6}"],
    [".ct tr.err td{background:light-dark(#fdecea,#3a1818)}", ".ct tr.err td{background:#fce8e6}"],
  ],
  // Font tự phục vụ, không gọi ra ngoài
  phong_chu: [
    ['<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n', ""],
    ['<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;700;800&display=swap" rel="stylesheet" media="print" onload="this.media=\'all\'">\n', ""],
  ],
  // Cài đặt, Màu giao diện: đổi màu mặc định; shop đã chọn màu riêng thì giữ
  mau_mac_dinh: [
    ["const THEMES=[['','Hồng (mặc định)','#d81b60'],", "const THEMES=[['','Xanh chàm (mặc định)','#1a56b8'],['#d81b60','Hồng'],"],
    ["setProperty('--ac',d.theme||'#d81b60')", "setProperty('--ac',d.theme||'#1a56b8')"],
  ],
  // Cửa đọc cho kamy-khung.js, kamy-trangchu.js: toàn bộ script app nằm trong một khối { }. Số liệu gọi đúng hàm của app, không tính lại.
  cua_doc: [
    ["window.salAI=salAI;window.KPTN=", `window.KPGD={navs:()=>NAVS.length,kf:()=>KF,xoaTim:()=>{KF='';$('#q').value='';renderKho()},boLoc:()=>{KF='';renderKho()},cmd:t=>isCmd(t),get pv(){return pv},get MV(){return MV},get P(){return P},get PK(){return PK},get MP(){return MP},hong:()=>canType('out')||R('m_edit')?Object.values(dmgPool()).reduce((a,q)=>a+Math.max(0,q),0):0,soKhachNo:()=>pv.partners?rcvRows().filter(r=>r.parts.some(x=>x[1]>0)).length:0,fabLow:()=>fabLow(),get loaded(){return loaded},R:k=>R(k),total:p=>total(p),money:v=>money(v),mTot:()=>mTot(),cut:()=>mSum(MH.CUT),fabL:()=>fabL(),fabCan:()=>fabCan(),
quy:()=>R('y_fund')&&R('i_view')&&R('r_profit')&&pv.reports&&pv.partners?tqData(Date.now()).all:null,moQuy:()=>tqView(),
khachNo:()=>!pv.partners?null:Object.values(BRS).some(b=>b.status!=='deleted')?rcvTotal():Object.keys(PA).reduce((a,id)=>a+(PA[id].kind==='customer'?Math.max(0,balance(id)):0),0),moKhachNo:()=>recvAll(),
shopNo:()=>R('m_pay')||INV_FULL&&R('i_view')?debtTotal():null,moShopNo:()=>debtAll()};window.salAI=salAI;window.KPTN=`],
    ["function renderKho(){try{$('#tov').hidden=", "function renderKho(){try{window.kpGd?.veKho()}catch{}try{$('#tov').hidden="],
  ],
  // Dòng đơn hàng: tách từng phần để máy tính xếp thành cột, điện thoại xếp hai dòng (phieu.css). Chữ và số giữ nguyên.
  don_hang: [
    ["$('#dlist').innerHTML=L.slice(0,300)", `$('#dlist').innerHTML=(L.length?'<div class="gddh nopdf" aria-hidden="true"><span>Ngày giờ</span><span>Loại</span><span>Khách / NCC</span><span>Sản phẩm</span><span>'+(money_?'Tiền hàng':'')+'</span><span>'+(money_?'Thanh toán':'')+'</span></div>':'')+L.slice(0,300)`],
    ['return `<div class="pr" data-ord="${esc(m.id)}"><div><div class="nm"><span class="${m.type===\'in\'||m.type===\'ret\'?\'in-t\':m.type===\'adj\'?\'\':\'out-t\'}">${TYPES[m.type]||m.type}</span>${m.partner?\' · \'+esc(PA[m.partner]?.name||\'(đã xóa)\'):m.type===\'out\'?\' · khách lẻ\':\'\'}</div>',
     'return `<div class="pr gddon${m.partner||m.type===\'out\'?\'\':\' kt\'}" data-ord="${esc(m.id)}"><div><div class="nm"><span class="gdl ${m.type===\'in\'||m.type===\'ret\'?\'in-t\':m.type===\'adj\'?\'\':\'out-t\'}">${TYPES[m.type]||m.type}</span>${m.partner||m.type===\'out\'?\'<span class="gdph"> · </span><span class="gdn">\'+(m.partner?esc(PA[m.partner]?.name||\'(đã xóa)\'):\'khách lẻ\')+\'</span>\':\'\'}</div>'],
    ['<div class="sb">${when(m.at)} · ${n} sp</div></div>\n  <div class="bl">${money_&&a?', '<div class="sb"><span class="gdt">${when(m.at)}</span><span class="gdph"> · </span><span class="gds">${n}<i> sp</i></span></div></div>\n  <div class="bl">${money_&&a?'],
    ["${owe>0?'<span class=\"pos\">còn nợ '+money(owe)+'</span>'+(owe<a-pd?' (đã trả thêm sau)':''):(pd||a-pd>0)?'đã trả đủ':''}</small>`:''}</div></div>`}).join('')||'<div class=\"empty\">Không có đơn nào.</div>'",
     "${owe>0?'<span class=\"gdtt no\"><span class=\"pos\">còn nợ '+money(owe)+'</span></span>'+(owe<a-pd?'<span class=\"gdts\"> (đã trả thêm sau)</span>':''):(pd||a-pd>0)?'<span class=\"gdtt\"><span>đã trả đủ</span></span>':''}</small>`:''}</div></div>`}).join('')||'<div class=\"empty\">Không có đơn nào.</div>'"],
  ],
  // Chỉ đường từng bước, lệnh AI: phần đang ở chế độ kia thì chuyển sang trước
  chi_duong: [
    ["const e=await waitVis(g,4000);if(!e)return false;e.click();", "const e=window.kpGd?.reveal(g)||await waitVis(g,4000);if(!e)return false;e.click();"],
    ["const e=pickAny(s);if(e)return e;await W(120)", "const e=pickAny(s)||window.kpGd?.coc?.(s,1);if(e)return e;await W(120)"],
    ["if(vis(e)&&!covered(e))return e}catch{}return null};", "if(vis(e)&&!covered(e))return e}catch{}const o=window.kpGd?.coc?.(s);return o&&!covered(o)?o:null};"],
    ["SCR.tq.apply(r.filter||{});$('#tonw').scrollIntoView", "SCR.tq.apply(r.filter||{});window.kpGd?.reveal('#tonw');$('#tonw').scrollIntoView"],
    ["SCR.tq.apply(fl);return {el:$('#tonw')", "SCR.tq.apply(fl);window.kpGd?.reveal('#tonw');return {el:$('#tonw')"],
  ],
};
export function gdFixed(html) {
  for (const [nhom, pairs] of Object.entries(GD_FIXES)) for (const [a, b] of pairs) {
    const n = html.split(a).length - 1;
    if (n !== 1) throw new Error(`Giao diện mới, nhóm ${nhom}: chuỗi "${a.slice(0, 60)}" khớp ${n} lần, cần đúng 1`);
    html = html.replace(a, () => b);
  }
  return html;
}
