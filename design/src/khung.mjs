// Khung chung của mọi mockup: menu trái (PC), thanh đáy và tấm menu (điện thoại), icon Lucide nhúng thẳng.
import fs from "node:fs";
const I = JSON.parse(fs.readFileSync(new URL("./icons.json", import.meta.url)));
export const ic = (n) => { if (!I[n]) throw new Error("thiếu icon " + n); return `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`; };
export const so = (n) => Math.round(n).toLocaleString("vi-VN");
export const tien = (n) => `<span class="so">${so(n)} đ</span>`;
const f = (s) => s + ".html";
// [khóa, icon, chữ, file, số đếm]
const KAMY = {
  ten: "kamyhome", them: ["tien", "bc", "bg", "nv"],
  dau: [["map-pin", "Chỉ đường từng bước", "chi-duong", 0], ["circle-help", "Hướng dẫn sử dụng", "huong-dan", 1], ["music", "Tiện ích, nghe nhạc", "tien-ich", 1], ["settings", "Cài đặt", "cai-dat", 0]],
  noi: ["Cửa hàng chính", "Chi nhánh Gò Vấp", "Chi nhánh Biên Hòa"],
  day: [["kho", "house", "Kho", "01-kho"], ["don", "receipt", "Đơn hàng", "02-don-hang"], ["phieu", "plus", "Lập phiếu", "#lap-phieu"], ["khach", "users", "Khách", "khach-xuong"], ["them", "menu", "Thêm", "#them"]],
  chinh: { kho: ["house", "Kho", "01-kho"], don: ["receipt", "Đơn hàng", "02-don-hang"], khach: ["users", "Khách, nhà cung cấp", "khach-xuong"], tien: ["banknote", "Thu chi", "thu-chi"], bc: ["chart-column", "Báo cáo", "bao-cao"], bg: ["message-square", "Bàn giao", "ban-giao", 1], nv: ["user-cog", "Nhân viên", "nhan-vien"] },
  nhom: {
    phieu: ["Bán, nhập hàng", "shopping-cart", [["ban", "shopping-cart", "Bán / Xuất", "03-ban-xuat"], ["nhap", "package-plus", "Nhập hàng", "nhap-hang"], ["sap", "clipboard-list", "Phiếu sắp hàng", "phieu-sap-hang", 2], ["ret", "undo-2", "Khách trả hàng", "khach-tra-hang"], ["rets", "corner-up-left", "Trả hàng NCC", "tra-hang-ncc"], ["tl", "tag", "Bán thanh lý", "ban-thanh-ly"], ["ton", "package", "Chi tiết hàng tồn kho", "01-kho#ton"]], 1],
    sx: ["Sản xuất, vải, NVL", "factory", [["sx", "factory", "Khu vực sản xuất", "sx-tong-quan"], ["nvl", "layers", "Nhập NVL", "mua-nvl"], ["vai", "ruler", "Nhập vải · tồn vải", "ton-vai"], ["cp", "wallet", "Nguyên vật liệu / chi phí / lương công nhân", "chi-phi-tong-quan"]]],
    so: ["Chi nhánh, sổ sách", "store", [["tq", "chart-column", "Tổng quan kinh doanh", "chi-phi-tong-quan"], ["ks", "book-open", "Kết sổ cuối ngày", "ket-so"], ["cn", "store", "Chi nhánh cửa hàng", "chi-nhanh"], ["dk", "inbox", "Nhập tồn đầu kỳ", "ton-dau-ky-hang"], ["ls", "history", "Lịch sử chỉnh sửa", "lich-su-chinh-sua"]]],
  },
  menu: ["kho", "phieu", "sx", "don", "khach", "tien", "bc", "so", "bg", "nv"],
};
// Phương án có Trang chủ riêng: chỉ màn trang-chu dùng, chờ duyệt rồi mới áp cho mọi màn.
const KAMY2 = { ...KAMY, them: ["khach", ...KAMY.them], menu: ["home", ...KAMY.menu], chinh: { ...KAMY.chinh, home: ["house", "Trang chủ", "trang-chu"], kho: ["warehouse", "Kho", "01-kho"] },
  day: [["home", "house", "Trang chủ", "trang-chu"], ["kho", "warehouse", "Kho", "01-kho"], KAMY.day[2], KAMY.day[1], KAMY.day[4]] };
const VAI = {
  ten: "Kamy vải", them: ["thuchi", "bg", "bc", "tk"],
  dau: [["user-cog", "Tài khoản của bạn", "vai-tai-khoan-toi", 0], ["grid-2x2", "Ứng dụng nhanh", "vai-ung-dung", 1], ["music", "Nghe nhạc, trò chuyện AI", "vai-tro-chuyen", 1], ["circle-help", "Hướng dẫn sử dụng", "vai-huong-dan", 1], ["settings", "Thông tin cửa hàng", "vai-cai-dat", 0]],
  noi: ["Cửa hàng chính", "Chi nhánh 1", "Tất cả các nơi"],
  day: [["kho", "house", "Kho vải", "vai-kho"], ["don", "receipt", "Phiếu", "vai-phieu"], ["phieu", "plus", "Lập phiếu", "#lap-phieu"], ["khach", "users", "Khách", "vai-khach"], ["them", "menu", "Thêm", "#them"]],
  chinh: { kho: ["house", "Kho vải", "vai-kho"], thuchi: ["banknote", "Thu chi", "vai-thu-chi"], bg: ["message-square", "Bàn giao", "vai-ban-giao"], khach: ["users", "Khách, công nợ", "vai-khach"], don: ["receipt", "Phiếu", "vai-phieu"], bc: ["chart-column", "Báo cáo", "vai-bao-cao"], tk: ["user-cog", "Tài khoản", "vai-tai-khoan"] },
  nhom: { phieu: ["Nhập, bán vải", "scissors", [["nhap", "download", "Nhập vải", "vai-nhap"], ["ban", "scissors", "Bán vải", "vai-ban"], ["ret", "undo-2", "Khách trả lại", "vai-khach-tra"], ["rets", "triangle-alert", "Trả vải lỗi NCC", "vai-tra-ncc"], ["dat", "clipboard-list", "Đơn đặt hàng NCC", "vai-don-dat"]], 1], so: ["Chi nhánh, sổ sách", "store", [["cn", "store", "Chi nhánh cửa hàng", "vai-chi-nhanh"], ["cs", "lock", "Chốt sổ", "vai-chot-so"], ["dk", "inbox", "Số dư kỳ trước", "vai-so-du"], ["kk", "ruler", "Kiểm kê", "vai-kiem-ke"]]] },
  menu: ["kho", "phieu", "don", "khach", "thuchi", "bc", "so", "bg", "tk"],
};
const lk = (h) => (!h ? "#" : h[0] === "#" ? h : h.includes("#") ? h.replace("#", ".html#") : f(h));
const dem = (n) => (n ? `<b class="dem">${n}</b>` : "");
const di = (k, i, t, h, n, on) => `<a class="di${on === k ? " dang" : ""}" href="${lk(h)}"${on === k ? ' aria-current="page"' : ""}>${i ? ic(i) : ""}<span>${t}</span>${dem(n)}</a>`;
const muc = ([, i, t, h, n]) => `<a class="muc" href="${lk(h)}">${ic(i)}<span>${t}</span>${dem(n)}</a>`;
const oNoi = (L) => `<label class="an" for="noi">Nơi làm việc</label><select class="o" id="noi">${L.map((x) => `<option>${x}</option>`).join("")}</select>`;
export const noi = oNoi(KAMY.noi);
// Chỉ phục vụ xem thử: nhận ?mau= rồi truyền tiếp qua các link.
export const MAU = `<script>(function(){var m=new URLSearchParams(location.search).get("mau");if(!m)return;document.documentElement.dataset.mau=m;addEventListener("DOMContentLoaded",function(){document.querySelectorAll('a[href*=".html"]').forEach(function(a){var p=a.getAttribute("href").split("#");a.setAttribute("href",p[0]+"?mau="+m+(p[1]?"#"+p[1]:""))})})})()</script>`;
export const dauFile = (ten, css = "") => `<!DOCTYPE html>
<html lang="vi"><head><meta charset="utf-8"><meta name="robots" content="noindex,nofollow"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${ten} – kamyhome</title><link rel="stylesheet" href="app.css">${css ? `<style>${css}</style>` : ""}${MAU}</head>`;

export function trang({ ten, on, lui, css = "", than, app = "kamy", hop = "", cha }) {
  const A = app === "vai" ? VAI : on === "home" ? KAMY2 : KAMY, trongPhieu = A.nhom.phieu[2].some(([k]) => k === on), onDay = trongPhieu && on !== "ton" ? "phieu" : on;
  const c = (k) => di(k, A.chinh[k][0], A.chinh[k][1], A.chinh[k][2], A.chinh[k][3], on);
  const nh = ([t, i, L, mo]) => `<details${mo || L.some(([k]) => k === on) ? " open" : ""}><summary>${ic(i)}<span>${t}</span>${ic("chevron-down").replace('class="ic"', 'class="ic xoay"')}</summary>${L.map(([k, , n, h, d]) => di(k, "", n, h, d, on)).join("")}</details>`;
  const nut = ([i, t, h, pc]) => `<a class="nut vuong tron${pc ? " pc" : ""}" href="${lk(h)}" aria-label="${t}" title="${t}">${ic(i)}</a>`;
  const tam = (id, t, x) => `<div class="tam" id="${id}" role="dialog" aria-label="${t}"><div><div class="tieu">${t}<a class="nut vuong tron" href="#" aria-label="Đóng">${ic("x")}</a></div>${x}</div></div>`;
  const khung = `<div class="khung-app"${hop ? ' inert aria-hidden="true"' : ""}>
<nav class="ben" aria-label="Menu chính"><div class="logo">${A.ten}</div>
${A.menu.map((k) => (A.nhom[k] ? nh(A.nhom[k]) : c(k))).join("")}
</nav>
<div><header class="dau">${lui ? `<a class="nut vuong tron lui mb" href="${lk(lui.replace(".html", ""))}" aria-label="Quay lại">${ic("arrow-left")}</a>` : ""}<div class="ten mb">${cha || ten}</div>
<div class="noi pc">${oNoi(A.noi)}</div>${A.dau.map(nut).join("")}</header>
<main class="than">${hop ? "" : than}</main></div></div>
<nav class="day" aria-label="Menu nhanh"${hop ? ' inert aria-hidden="true"' : ""}>${A.day.map(([k, i, t, h]) => `<a href="${lk(h)}" class="${k === "phieu" ? "giua" : ""}${k === onDay ? " dang" : ""}"${k === onDay ? ' aria-current="page"' : ""}>${ic(i)}${t}</a>`).join("")}</nav>`;
  if (hop) return `${dauFile(ten, css)}<body class="co-hop">${khung}<div class="man-hop">${hop}</div></body></html>`;
  return `${dauFile(ten, css)}<body>${khung}
${tam("lap-phieu", "Lập phiếu", A.nhom.phieu[2].map(muc).join(""))}
${tam("them", "Thêm", `${A.them.map((k) => muc([k, ...A.chinh[k]])).join("")}${Object.entries(A.nhom).filter(([k]) => k !== "phieu").map(([, [t, , L]]) => `<div class="nhom">${t}</div>${L.map(muc).join("")}`).join("")}<div class="nhom">Trợ giúp, tiện ích</div>${A.dau.filter((x) => x[3]).map(([i, t, h]) => muc(["", i, t, h])).join("")}`)}
</body></html>`;
}
export const lenh = (ph, id, nut = "Thực hiện lệnh") => `<form class="lenh" onsubmit="return false"><div class="khung"><button type="button" class="nut vuong tron" aria-label="Đính kèm ảnh, file cho AI">${ic("paperclip")}</button><label class="an" for="${id}">${ph}</label><input id="${id}" placeholder="${ph}" autocomplete="off"><button type="button" class="nut vuong tron" aria-label="Nói">${ic("mic")}</button></div><button class="nut chinh vuong" aria-label="${nut}">${ic("arrow-right")}</button></form>`;
