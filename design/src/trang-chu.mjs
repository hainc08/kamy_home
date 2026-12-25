// Màn Trang chủ : việc cần xử lý, bốn số chính, lưới mọi module. Chữ và link lấy từ menu của khung.
import { ic, trang, lenh, noi } from "./khung.mjs";
// [icon, tên, số hoặc trạng thái, màn, c: cần xử lý]
const NHOM = [
  ["Bán hàng", [["shopping-cart", "Bán / Xuất", "2 phiếu hôm nay", "03-ban-xuat"], ["clipboard-list", "Phiếu sắp hàng", "2 chờ duyệt", "phieu-sap-hang", 1], ["receipt", "Đơn hàng", "3 phiếu hôm nay", "02-don-hang"], ["users", "Khách, nhà cung cấp", "4 khách còn nợ", "khach-xuong"], ["undo-2", "Khách trả hàng", "", "khach-tra-hang"], ["tag", "Bán thanh lý", "2 cái hỏng còn lại", "ban-thanh-ly"]]],
  ["Kho", [["warehouse", "Kho, mã hàng", "6 mã · 7.756 cái", "01-kho"], ["package", "Chi tiết hàng tồn kho", "1 mã hết, 1 sắp hết", "01-kho#ton", 1], ["package-plus", "Nhập hàng", "1 phiếu hôm nay", "nhap-hang"], ["corner-up-left", "Trả hàng NCC", "", "tra-hang-ncc"], ["inbox", "Nhập tồn đầu kỳ", "", "ton-dau-ky-hang"]]],
  ["Sản xuất, vải, nguyên vật liệu", [["factory", "Khu vực sản xuất", "180 cái đang làm", "sx-tong-quan"], ["scissors", "Hàng cắt giao đi", "120 cái chờ giao", "hang-cat-giao", 1], ["ruler", "Nhập vải · tồn vải", "420 m, thiếu 54 m", "ton-vai", 1], ["layers", "Nhập NVL", "", "mua-nvl"], ["wallet", "Nguyên vật liệu / chi phí / lương công nhân", "", "chi-phi-tong-quan"]]],
  ["Tiền, sổ sách", [["banknote", "Thu chi", "", "thu-chi"], ["chart-column", "Báo cáo", "", "bao-cao"], ["landmark", "Tổng quan kinh doanh", "", "chi-phi-tong-quan"], ["book-open", "Kết sổ cuối ngày", "Hôm nay chưa chốt", "ket-so", 1]]],
  ["Chi nhánh, nhân viên", [["store", "Chi nhánh cửa hàng", "2 chi nhánh · 38 cái", "chi-nhanh"], ["message-square", "Bàn giao", "1 tin mới", "ban-giao", 1], ["user-cog", "Nhân viên", "6 tài khoản", "nhan-vien"], ["history", "Lịch sử chỉnh sửa", "", "lich-su-chinh-sua"]]],
  ["Trợ giúp, cài đặt", [["circle-help", "Hướng dẫn sử dụng", "", "huong-dan"], ["map-pin", "Chỉ đường từng bước", "", "chi-duong"], ["music", "Tiện ích, nghe nhạc", "", "tien-ich"], ["settings", "Cài đặt", "", "cai-dat"]]],
];
const lk = (s) => s.replace(/^([^#]+)/, "$1.html");
const css = `
.ghim{display:flex;flex-wrap:wrap;gap:0 12px;margin:4px -8px 0}.ghim .nut{font-size:14px;justify-content:flex-start}.ghim .nut:first-child{flex:1 1 100%;text-align:left}.ghim .nut:first-child span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}@media(min-width:1024px){.ghim .nut:first-child{flex:0 1 auto;max-width:560px}}
.noi-mb{margin-bottom:12px}.nhanh{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}.nhanh .chinh{grid-column:1/-1;min-height:48px}
.mod{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;margin-top:4px}
.mod a{display:flex;flex-direction:column;gap:8px;min-height:104px;padding:12px;border:1px solid var(--vien);border-radius:var(--bo-lon);background:var(--nen)}
.mod a:hover{border-color:var(--ac);background:var(--ac-nhat)}
.mod i{display:grid;place-items:center;width:36px;height:36px;flex:none;border-radius:var(--bo);background:var(--ac-nhat);color:var(--ac)}
.mod span{min-width:0}.mod b{display:block;font-weight:600;font-size:15px;line-height:1.35;overflow-wrap:anywhere}.mod small{display:block;font-size:14px;line-height:1.4;color:var(--chu-2);margin-top:2px}.mod small.c{color:var(--canh);font-weight:600}
@media(min-width:640px){.mod{grid-template-columns:repeat(3,minmax(0,1fr));gap:12px}.mod a{flex-direction:row;gap:12px;min-height:72px;align-items:center}}
@media(min-width:1240px){.mod{grid-template-columns:repeat(4,minmax(0,1fr))}}`;
const than = `<div class="dau-trang"><h1>Trang chủ</h1><a class="nut" href="tao-ma.html">${ic("plus")}Tạo mã</a><a class="nut" href="nhap-hang.html">${ic("package-plus")}Nhập hàng</a><a class="nut chinh" href="03-ban-xuat.html">${ic("shopping-cart")}Bán / Xuất</a></div>
<div class="mb noi-mb">${noi.replace(/noi"/g, 'noi-mb"')}</div>
${lenh("Gõ mã hàng hoặc lệnh", "q")}
<div class="ghim"><a class="nut chu" href="#">${ic("pin")}<span>Tạo mã theo ảnh: 2 màu đậm, nhạt · size S, M, L · chèn ảnh vào đúng mã</span></a><a class="nut chu" href="lenh-ghim.html">Chỉnh lệnh ghim</a><a class="nut chu" href="vi-du-lenh.html">Ví dụ lệnh AI</a></div>
<div class="nhanh mb"><a class="nut chinh" href="03-ban-xuat.html">${ic("shopping-cart")}Bán / Xuất</a><a class="nut" href="nhap-hang.html">${ic("package-plus")}Nhập hàng</a><a class="nut" href="tao-ma.html">${ic("plus")}Tạo mã</a></div>
<div class="bao"><a href="phieu-thieu.html">${ic("triangle-alert")}<span>2 phiếu còn thiếu giá hoặc thông tin</span>${ic("chevron-right")}</a><a href="phieu-sap-hang.html">${ic("clipboard-list")}<span>2 phiếu sắp hàng chờ duyệt</span>${ic("chevron-right")}</a></div>
<div class="sl" style="margin-top:20px">${[["Doanh thu hôm nay", "3.310.000 đ", "bao-cao"], ["Tồn quỹ, tiền đang có", "256.776.000 đ", "ton-quy"], ["Khách đang nợ", "20.154.000 đ", "khach-dang-no"], ["Shop đang nợ", "12.980.000 đ", "shop-dang-no"]].map(([t, v, h]) => `<a href="${h}.html"><span>${t}</span><b>${v}</b></a>`).join("")}</div>
${NHOM.map(([t, L]) => `<section class="khoi"><div class="tieu"><h2>${t}</h2></div><div class="mod">${L.map(([i, n, s, h, c]) => `<a href="${lk(h)}"><i>${ic(i)}</i><span><b>${n}</b>${s ? `<small${c ? ' class="c"' : ""}>${s}</small>` : ""}</span></a>`).join("")}</div></section>`).join("\n")}`;
export const trangChu = () => trang({ ten: "Trang chủ", on: "home", css, than });
