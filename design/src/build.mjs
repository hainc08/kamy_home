import { trangChu } from "./trang-chu.mjs";
import { than as thanMan } from "./man.mjs";
import fs from "node:fs";
import { trang, ic, so, tien, lenh, noi } from "./khung.mjs";
import { MA, DON, KHOAN, tong } from "./dulieu.mjs";
import { luoiMa } from "./man.mjs";
import { dungTatCa } from "./tat-ca.mjs";
const OUT = new URL("../mockups/", import.meta.url), ghi = (f, h) => fs.writeFileSync(new URL(f, OUT), h.replace(/(\d) đ(?![\p{L}])/gu, "$1\u00a0đ").replace(/<table class="b2">(?:(?!<\/table>)[\s\S])*<\/table>/g, (t) => (/<td[^>]*><select/.test(t) ? t.replace('class="b2"', 'class="b2 nhieu"') : t)));
const sum = (f) => MA.reduce((a, p) => a + f(p), 0);
const o = (q) => (q <= 0 ? ` class="het"` : q <= 10 ? ` class="it"` : "");
const bang = (p) => `<table class="ton"><thead><tr><th>Màu / Size</th>${p.size.map((z) => `<th>${z}</th>`).join("")}</tr></thead><tbody>${p.mau.map((c, i) => `<tr><th scope="row">${c}</th>${p.ton[i].map((q) => `<td${o(q)}>${so(q)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const anh = `<span class="anh" role="img" aria-label="Chưa có ảnh">${ic("image")}</span>`;

// Ba màn đầu viết tay: nối nút, dòng tới màn tương ứng theo chữ trên nút.
const DEN = { "Bán / Xuất": "03-ban-xuat", "Nhập hàng": "nhap-hang", "Phiếu sắp hàng": "phieu-sap-hang", "Sửa": "sua-ma", "Tạo mã": "tao-ma", "Chỉnh lệnh ghim": "lenh-ghim", "Ví dụ lệnh AI": "vi-du-lenh", "2 phiếu còn thiếu giá hoặc thông tin": "phieu-thieu", "2 phiếu sắp hàng chờ duyệt": "phieu-sap-hang", "Khách đang nợ (kho tổng, chi nhánh)": "khach-dang-no", "Shop đang nợ (NCC, tiền công)": "shop-dang-no", "Tiền vốn trong kho, chi nhánh": "von-trong-kho", "Ở 2 chi nhánh": "chi-nhanh", "Tạo công đoạn": "tao-cong-doan", "Theo dõi": "theo-doi-cong-doan", "120 cái đã cắt chờ giao · 1 mã": "hang-cat-giao", "Cắt hàng": "sx-cat", "In thêu": "sx-in-theu", "Nhà may": "sx-nha-may", "Giặt": "sx-giat", "Hoàn thiện": "sx-hoan-thien", "Xem mã sắp hết, gợi ý nhập": "ban-chay-sap-het", "Báo cắt hàng": "sx-cat", "Giao in, thêu": "sx-in-theu", "Giao hàng bên may": "sx-nha-may", "Hàng cắt giao đi": "sx-cat-giao", "In, thêu trả hàng": "sx-in-theu", "Nhà may trả hàng": "sx-nhan-ve", "Giặt trả hàng": "sx-giat", "Hoàn thiện xuất về kho": "sx-hoan-thien", "Lịch sử thanh toán": "thu-chi", "Khách trả hàng": "khach-tra-hang", "Trả hàng NCC": "tra-hang-ncc", "Mới": "them-khach", "Tiếp tục: kiểm tra, tính tiền": "kiem-tra-phieu" };
const noi3 = (h) => h.replace(/<(button|a)((?: [^>]*)?)>((?:(?!<\/\1>)[\s\S])*)<\/\1>/g, (m, the, a, ruot) => {
  if (the === "a" && !/href="#"/.test(a)) return m; const t = ruot.replace(/<b class="so">.*?<\/b>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
  const d = DEN[t] || (/class="ma-tt"/.test(a) || /^<b>[A-Z]{2}-\d+/.test(ruot) ? "chi-tiet-ma" : /chon-k/.test(a) ? "chon-khach" : /sản phẩm · \d+ dòng/.test(t) ? "chi-tiet-phieu-sap" : ""); if (!d) return m;
  return `<a${a.replace(/ href="#"| type="button"/g, "")} href="${d}.html">${ruot}</a>`; }).replace(/(<td class="ten"><a) href="#"/g, '$1 href="chi-tiet-don.html"');

ghi("trang-chu.html", trangChu());
/* ---------- 01 Kho ---------- */
{
  const CD = [["scissors", "Cắt hàng", 0], ["palette", "In thêu", 0], ["shirt", "Nhà may", 90], ["droplets", "Giặt", 90], ["sparkles", "Hoàn thiện", 0]];
  const viec = [["Giao hàng đi", ["Báo cắt hàng", "Giao in, thêu", "Giao hàng bên may"]], ["Nhận hàng về", ["Hàng cắt giao đi", "In, thêu trả hàng", "Nhà may trả hàng", "Giặt trả hàng", "Hoàn thiện xuất về kho"]]];
  const the = (p, i) => {
    const t = tong(p), tt = t === 0 ? `<span class="tt loi">Hết hàng</span>` : t <= 50 ? `<span class="tt canh">Sắp hết</span>` : "";
    const noi = [p.cn && `Chi nhánh ${so(p.cn)}`, p.lam && `Đang làm ${so(p.lam)}`, p.cat && `Chờ cắt ${so(p.cat)}`].filter(Boolean);
    return `<li class="ma"><a class="ma-tt" href="#">${anh}<span><b>${p.code}</b> ${tt}<span class="ma-ten">${p.name}</span><span class="phu">${tien(p.gia)}</span></span></a>
<div class="ma-con"><b class="so">${so(t)}</b> <span class="phu">còn trong kho</span>${noi.length ? `<p class="phu">${noi.join(" · ")} · Tổng thực tế ${so(t + p.cn + p.lam)}</p>` : ""}${p.chua ? `<p class="phu canh">${so(p.chua)} cái đã cắt chưa giao</p>` : ""}${p.nhap ? `<p class="phu">Bán 30 ngày: 0 · nên nhập thêm khoảng ${p.nhap}</p>` : ""}</div>
<div class="ma-bang">${bang(p)}</div>
<div class="ma-nut"><button class="nut">Bán / Xuất</button><button class="nut">Nhập hàng</button><button class="nut rong">Phiếu sắp hàng</button><details class="xo"><summary class="nut">Sản xuất${ic("chevron-down")}</summary><div>${viec.map(([t, L]) => `<div class="nhom">${t}</div>${L.map((x) => `<a class="muc" href="#"><span>${x}</span></a>`).join("")}`).join("")}</div></details><button class="nut">Sửa</button></div></li>`;
  };
  const loc = [["Tất cả", MA.length, 1], ["Hết hàng", MA.filter((p) => !tong(p)).length], ["Sắp hết", MA.filter((p) => tong(p) > 0 && tong(p) <= 50).length], ["Dưới 50 cái", MA.filter((p) => tong(p) > 0 && tong(p) < 50).length], ["Dưới 100 cái", MA.filter((p) => tong(p) > 0 && tong(p) < 100).length]];
  const dong = MA.flatMap((p) => p.mau.map((c, i) => ({ p, c, L: p.ton[i], t: p.ton[i].reduce((a, x) => a + x, 0) }))).sort((a, b) => a.t - b.t);
  const than = `
<div class="dau-trang"><h1>Kho</h1><button class="nut">${ic("file-down")}Xuất PDF</button><button class="nut">${ic("plus")}Tạo mã</button><a class="nut chinh" href="03-ban-xuat.html">${ic("shopping-cart")}Bán / Xuất</a></div>
<div class="mb noi-mb">${noi.replace(/noi"/g, 'noi-mb"')}</div>
${lenh("Gõ mã hàng hoặc lệnh", "q")}
<div class="ghim"><a class="nut chu" href="#">${ic("pin")}<span>Tạo mã theo ảnh: 2 màu đậm, nhạt · size S, M, L · chèn ảnh vào đúng mã</span></a><a class="nut chu" href="#">Chỉnh lệnh ghim</a><a class="nut chu" href="#">Ví dụ lệnh AI</a></div>
<div class="nhanh mb"><a class="nut chinh" href="03-ban-xuat.html">${ic("shopping-cart")}Bán / Xuất</a><button class="nut">${ic("package-plus")}Nhập hàng</button><button class="nut">${ic("plus")}Tạo mã</button></div>
<div class="bao"><a href="#">${ic("triangle-alert")}<span>2 phiếu còn thiếu giá hoặc thông tin</span>${ic("chevron-right")}</a><a href="#">${ic("clipboard-list")}<span>2 phiếu sắp hàng chờ duyệt</span>${ic("chevron-right")}</a></div>
<section class="khoi"><div class="tieu"><h2>Tổng quan</h2></div><div class="so-lieu">
${[["Mã hàng", so(MA.length)], ["Sản phẩm trong kho (chính phẩm)", so(sum(tong))], ["Ở 2 chi nhánh", so(sum((p) => p.cn))], ["Khách đang nợ (kho tổng, chi nhánh)", tien(KHOAN.khachNo)], ["Shop đang nợ (NCC, tiền công)", tien(KHOAN.shopNo)], ["Tiền vốn trong kho, chi nhánh", tien(KHOAN.von)]].map(([t, v]) => `<a href="#"><span class="t">${t}</span><b class="so">${v}</b></a>`).join("")}</div></section>
<section class="khoi"><div class="tieu"><h2>Đang sản xuất 180 cái</h2><button class="nut chu">${ic("plus")}Tạo công đoạn</button></div><ul class="cd">
${CD.map(([i, t, n]) => `<li><a class="cd-ten" href="#">${ic(i)}<span>${t}</span></a><span class="cd-so"><b class="so">${n}</b> cái</span><a class="nut chu" href="#" aria-label="Theo dõi ${t}">Theo dõi</a>${t === "Cắt hàng" ? `<a class="cd-phu canh" href="#">120 cái đã cắt chờ giao · 1 mã</a>` : ""}</li>`).join("")}</ul></section>
<section class="khoi"><div class="tieu"><h2>Mã hàng</h2><a class="nut chu" href="#">Xem mã sắp hết, gợi ý nhập</a></div>
<nav class="tab pc" aria-label="Lọc mã hàng">${loc.map(([t, n, d]) => `<a href="#"${d ? ' class="dang" aria-current="true"' : ""}>${t} <span class="so">${n}</span></a>`).join("")}</nav>
<div class="mb"><label class="an" for="loc">Lọc mã hàng</label><select class="o" id="loc">${loc.map(([t, n]) => `<option>${t} (${n})</option>`).join("")}</select></div>
<ul class="ds-ma">${MA.map(the).join("")}</ul></section>
<section class="khoi" id="ton"><div class="tieu"><h2>Chi tiết hàng tồn kho</h2><button class="nut">${ic("file-down")}Xuất PDF</button></div>
${lenh("Tìm mã, màu, size, hoặc hỏi AI", "tq", "Tìm bằng AI")}
<div class="loc-ton"><div class="chon" role="group" aria-label="Xếp theo"><a class="dang" href="#ton">Tồn ít → nhiều</a><a href="#ton">Tồn nhiều → ít</a></div><div class="chon" role="group" aria-label="Lọc tồn"><a class="dang" href="#ton">Tất cả</a><a href="#ton">Còn hàng</a><a href="#ton">Hết hàng</a></div><label class="tich"><input type="checkbox">Theo mã</label></div>
<ul class="ds-ton">${dong.map((d) => `<li><a href="#"><b>${d.p.code}</b> <span>${d.c}</span></a><span class="cac-size">${d.p.size.map((z, j) => `<span><i>${z}</i> <b${o(d.L[j])}>${so(d.L[j])}</b></span>`).join("")}</span><b class="so tong">${so(d.t)}</b></li>`).join("")}</ul></section>`;
  const css = `
.noi-mb{margin-bottom:12px}
.ghim{display:flex;flex-wrap:wrap;gap:0 12px;margin:4px -8px 0}.ghim .nut{font-size:14px;justify-content:flex-start}.ghim .nut:first-child{flex:1 1 100%;text-align:left}.ghim .nut:first-child span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.nhanh{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px}.nhanh .chinh{grid-column:1/-1;min-height:48px}
.cd{border-top:1px solid var(--vien)}.cd li{display:grid;grid-template-columns:1fr auto auto;align-items:center;gap:0 8px;border-bottom:1px solid var(--vien);min-height:52px}.cd-ten{display:flex;align-items:center;gap:12px;min-height:44px}.cd-ten .ic{color:var(--chu-2)}.cd-so b{font-weight:600}.cd-phu{grid-column:1/-1;display:flex;align-items:center;min-height:44px;padding-left:32px;margin-top:-8px;font-size:14px}
.ds-ma{border-top:1px solid var(--vien);margin-top:12px}
.ma{padding:16px 0;border-bottom:1px solid var(--vien);display:grid;gap:12px}
.ma-tt{display:flex;gap:12px}.ma-tt>span:last-child{flex:1}.ma-tt b{font-weight:600}.ma-tt .tt{margin-left:8px}.ma-ten{display:block;line-height:1.4;overflow-wrap:anywhere}.ma-tt .phu{display:block}
.ma-con>b{font-size:20px;font-weight:600}
.ma-nut{display:grid;grid-template-columns:repeat(6,1fr);gap:8px}.ma-nut>*{grid-column:span 2;padding-inline:4px}.ma-nut>:nth-child(-n+2){grid-column:span 3}.ma-nut .nut{padding-inline:4px;font-size:15px;width:100%}.ma-nut .xo{padding:0}.xo summary .ic{width:18px}
.ma-nut .xo[open]>div{left:50%;right:auto;transform:translateX(-50%)}
.loc-ton{display:flex;flex-wrap:wrap;gap:8px 16px;margin:12px 0}
.ds-ton{border-top:1px solid var(--vien)}.ds-ton li{display:grid;grid-template-columns:1fr auto;gap:0 12px;padding:4px 0 10px;border-bottom:1px solid var(--vien)}.ds-ton a{display:flex;align-items:center;gap:8px;min-height:44px}.ds-ton b{font-weight:600}.ds-ton .tong{align-self:center;grid-column:2;grid-row:1}.cac-size{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:2px 18px;font-size:14px;font-variant-numeric:tabular-nums}.cac-size i{font-style:normal;color:var(--chu-2)}.cac-size b{font-weight:500}.cac-size .het{color:var(--loi);font-weight:600}.cac-size .it{color:var(--canh);font-weight:600}
@media(min-width:640px) and (max-width:1023px){.so-lieu,.cd{display:grid;grid-template-columns:1fr 1fr;column-gap:32px}.ma{grid-template-columns:1fr 1fr;gap:12px 24px}.ma-bang{grid-column:2;grid-row:1/3}.ma-nut{grid-column:1/-1;display:flex}.ma-nut>*{flex:1}}
@media(min-width:1024px){
.ghim .nut:first-child{flex:0 1 auto;max-width:560px}.cd{display:grid;grid-template-columns:repeat(5,1fr);border-bottom:1px solid var(--vien)}.cd li{display:grid;grid-template-columns:1fr auto;align-content:start;border-bottom:0;padding:4px 16px 8px}.cd li+li{border-left:1px solid var(--vien)}.cd li:first-child{padding-left:0}.cd-ten{grid-column:1/-1}.cd li .nut.chu{margin-right:-8px}.cd-phu{padding:0;margin:0}
.ds-ma{border-top:0;margin-top:0}
.ma{grid-template-columns:minmax(0,1.1fr) minmax(0,.85fr) minmax(0,1.15fr);gap:12px 32px;align-items:start}.ma-nut{grid-column:1/3;grid-row:2;display:flex;flex-wrap:wrap;padding-left:68px}.ma-nut .nut{width:auto;padding-inline:14px}.ma-bang{grid-row:1/3;grid-column:3}
.ds-ton li{grid-template-columns:240px 1fr 90px;align-items:center;padding:0;min-height:48px}.ds-ton .tong{grid-column:3;text-align:right}.cac-size{grid-column:2;grid-row:1;gap:4px 0}.cac-size>span{width:104px}}`;
  const vai = thanMan(`# Theo dõi vải [Mở màn Vải>ton-vai]
so Mã vải=1|Tổng vải còn=420 m (459 yard)|Giá trị tồn=28.560.000 đ|Màu sắp hết=0
o Tìm mã vải=(Mã, tên, màu, nhà cung cấp);;Sắp xếp=▾Sắp hết trước/Tồn nhiều/Tồn ít/Giá trị cao/Theo mã
chon Tất cả (1)*|Còn (1)|Sắp hết (0)|Hết (0)
- i:ruler VK-KAKI · Kaki thun 2 da|Rêu 210 m · Đen 210 m · Giá trị 28.560.000 đ · Phiếu chờ cắt cần 264 m|420 m|l:Thiếu 54 m màu Đen>chi-tiet-vai`);
  ghi("01-kho.html", noi3(trang({ ten: "Kho", on: "kho", css, than: than + vai + (/^<section[\s\S]*<\/section>\s*$/.test(vai) ? "" : "</ul></section>") })));
}

/* ---------- 02 Đơn hàng ---------- */
{
  const tt = ([, , , , t, no, sau]) => (t == null ? "" : no ? `<span class="tt loi">Còn nợ ${tien(no)}</span>${sau ? ` <span class="phu">đã trả thêm sau</span>` : ""}` : `<span class="tt tot">Đã trả đủ</span>`);
  const LOAI = ["Tất cả", "Nhập", "Bán / Xuất", "Khách trả", "Trả NCC", "Sửa tồn"], KY = ["Hôm nay", "7 ngày", "30 ngày", "Tất cả", "Chọn ngày…"];
  const than = `
<div class="dau-trang"><h1>Đơn hàng nhập, xuất</h1><button class="nut">Lịch sử thanh toán</button><button class="nut">${ic("file-down")}Xuất PDF</button></div>
<div class="mb hai-loc"><button class="nut">Lịch sử thanh toán</button><button class="nut">${ic("file-down")}Xuất PDF</button></div>
<nav class="tab pc" aria-label="Loại phiếu">${LOAI.map((t, i) => `<a href="#"${i ? "" : ' class="dang" aria-current="true"'}>${t}</a>`).join("")}</nav>
<div class="loc">${lenh("Tìm đơn hoặc hỏi AI", "dq", "Tìm bằng AI")}
<div class="mb hai-loc"><div><label class="nhan" for="lo">Loại phiếu</label><select class="o" id="lo">${LOAI.map((t) => `<option>${t}</option>`).join("")}</select></div><div><label class="nhan" for="ky">Thời gian</label><select class="o" id="ky">${KY.map((t, i) => `<option${i === 3 ? " selected" : ""}>${t}</option>`).join("")}</select></div></div>
<div class="chon pc" role="group" aria-label="Thời gian">${KY.map((t, i) => `<a href="#"${i === 3 ? ' class="dang"' : ""}>${t}</a>`).join("")}</div></div>
<div class="tom"><p class="phu">${DON.length} đơn · tổng tiền hàng ${tien(DON.reduce((a, d) => a + (d[4] || 0), 0))}</p><label class="tich"><input type="checkbox">Chỉ đơn còn nợ</label></div>
<table class="ds"><thead><tr><th>Ngày giờ</th><th>Loại</th><th>Khách / NCC</th><th class="r">Sản phẩm</th><th class="r">Tiền hàng</th><th>Thanh toán</th><th><span class="an">Mở</span></th></tr></thead><tbody>
${DON.map((d) => `<tr><td class="gio so">${d[0]}</td><td class="loai">${d[1]}</td><td class="ten"><a href="#">${d[2] || "Kiểm kê, sửa số tồn"}</a></td><td class="r sl so">${so(d[3])}<span class="mb"> sp</span></td><td class="r tien">${d[4] == null ? "" : tien(d[4])}</td><td class="no">${tt(d)}</td><td class="mo pc-o">${ic("chevron-right")}</td></tr>`).join("")}</tbody></table>`;
  const css = `
.loc{display:grid;gap:12px;margin-top:12px}.tom{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:0 16px;margin-top:8px}
.ds{display:block;border-top:1px solid var(--vien)}.ds thead{display:none}.ds tbody{display:block}
.ds tr{position:relative;display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"ten ten ten" "loai sl tien" "gio gio no";gap:2px 6px;padding:12px 0;border-bottom:1px solid var(--vien)}
.ds td{display:block;padding:0}.ds .ten{grid-area:ten;font-weight:500;line-height:1.4}.ds .ten a::after{content:"";position:absolute;inset:0}.ds .tien{grid-area:tien;font-weight:600;text-align:right}.ds .loai{grid-area:loai;font-size:14px;color:var(--chu-2)}.ds .gio{grid-area:gio;font-size:14px;color:var(--chu-2)}.ds .sl{grid-area:sl;font-size:14px;color:var(--chu-2)}.ds .sl::before{content:"· "}.ds .no{grid-area:no;text-align:right}.ds .mo{display:none}
.ds .no .phu{display:block}
@media(min-width:640px) and (max-width:1279px){.ds tr{grid-template-columns:auto auto minmax(0,1fr) 150px 210px;grid-template-areas:"ten ten ten tien no" "gio sl loai tien no";column-gap:8px}.ds .loai::before{content:"· "}.ds .no{text-align:right}}
@media(min-width:1280px){
.ds{display:table;width:100%;border-collapse:collapse;border:0;font-size:15px}.ds thead{display:table-header-group}.ds tbody{display:table-row-group}.ds tr{display:table-row}.ds th,.ds td{display:table-cell;padding:12px 12px;border-bottom:1px solid var(--vien);vertical-align:top;text-align:left}.ds th{font-size:14px;font-weight:500;color:var(--chu-2);white-space:nowrap;padding-block:8px}.ds .r{text-align:right}.ds th:first-child,.ds td:first-child{padding-left:0}.ds td.gio,.ds td.sl,.ds td.loai{font-size:14px;color:var(--chu-2)}.ds td.loai{color:var(--chu);white-space:nowrap}.ds .sl::before{content:none}.ds .sl .mb{display:none}.ds .no{text-align:left}.ds tbody tr:hover{background:var(--nen-2)}}
@media(min-width:1280px){.loc{grid-template-columns:minmax(0,1fr) auto;align-items:center}.ds .mo{display:table-cell;color:var(--chu-2);padding-right:0;width:32px}.ds .ten{width:32%}}

`;
  ghi("02-don-hang.html", noi3(trang({ ten: "Đơn hàng", on: "don", css, than })));
}

/* ---------- 03 Bán / Xuất (bước 1: chọn mã, số lượng) ---------- */
{
  const LOAI = ["Nhập hàng", "Bán / Xuất", "Khách trả hàng", "Trả hàng NCC", "Phiếu sắp hàng"];
  const CHON = { "AT-2601": [[0, 20, 10, 0], [0, 12, 0, 6], [0, 0, 0, 0]], "QS-1140": [[2, 6, 5, 0, 0], [0, 0, 4, 0, 0]] };
  const SAP = [["Chị Lan – Shop thời trang Lan Anh", 6, 1, "12:35 25/12/26"], ["Anh Tuấn chợ An Đông", 4, 1, "12:35 24/12/26"]];
  const than = `
<div class="dau-trang"><h1>Bán / Xuất</h1></div>
<nav class="tab pc" aria-label="Loại phiếu">${LOAI.map((t, i) => `<a href="#"${i === 1 ? ' class="dang" aria-current="true"' : ""}>${t}</a>`).join("")}</nav>
<div class="tt-phieu"><div class="mb"><label class="nhan" for="lp">Loại phiếu</label><select class="o" id="lp">${LOAI.map((t, i) => `<option${i === 1 ? " selected" : ""}>${t}</option>`).join("")}</select></div>
<div><label class="nhan" for="kb">Kênh bán</label><select class="o" id="kb"><option>Bán tại cửa hàng</option><option>Bán online</option><option>Xuất khác (hỏng, tặng…)</option><option>Chuyển hàng đi chi nhánh</option></select></div>
<div class="khach"><span class="nhan" id="nk">Khách hàng</span><div class="lenh"><button type="button" class="nut chon-k" aria-labelledby="nk ck"><span id="ck">Công ty TNHH Thương mại Dịch vụ Thời trang Hoàng Phương Nam</span>${ic("chevron-down")}</button><button type="button" class="nut">${ic("plus")}Mới</button></div></div></div>
<div class="khoi go"><span class="nhan">Thêm mã hàng</span>${lenh("Gõ mã, tên hoặc lệnh", "pq")}<p class="phu">Gõ mã, tên, màu để tìm. Chọn được nhiều mã cho cùng một phiếu.</p></div>
${["AT-2601", "QS-1140"].map((k) => luoiMa(k, { chon: CHON[k], gia: "Giá bán chung (đ)" })).join("")}
<div class="dinh"><button class="nut">Làm lại</button><button class="nut chinh"><span>Tiếp tục<span class="dai">: kiểm tra, tính tiền</span></span></button></div>
<section class="khoi"><div class="tieu"><h2>Phiếu sắp hàng đã lưu</h2></div>
<nav class="tab pc" aria-label="Lọc phiếu sắp hàng"><a class="dang" href="#" aria-current="true">Chờ chuyển 2</a><a href="#">Đã chuyển thành phiếu bán</a><a href="#">Tất cả</a></nav>
<div class="mb"><label class="an" for="ps">Lọc phiếu sắp hàng</label><select class="o" id="ps"><option>Chờ chuyển (2)</option><option>Đã chuyển thành phiếu bán</option><option>Tất cả</option></select></div>
<ul class="sap">${SAP.map(([k, n, d, g]) => `<li><a href="#"><span><b>${k}</b><span class="phu">${n} sản phẩm · ${d} dòng · Nguyễn Thị Thanh Hương · ${g}</span></span><span class="tt canh">Chờ chuyển</span></a></li>`).join("")}</ul></section>`;
  const css = "";
  ghi("03-ban-xuat.html", noi3(trang({ ten: "Bán / Xuất", on: "ban", lui: "01-kho.html", css, than })));
}

dungTatCa(ghi);
