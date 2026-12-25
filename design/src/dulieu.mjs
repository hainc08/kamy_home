// Dữ liệu mẫu tự đặt ra, không lấy từ dữ liệu của khách. Mọi tổng đều tính từ đây.
const m = (code, name, gia, mau, size, ton, o = {}) => ({ code, name, gia, mau, size, ton, cn: 0, lam: 0, cat: 0, ...o });
export const MA = [
  m("AT-2601", "Áo thun cổ tròn cotton 2 chiều", 185000, ["Đen", "Trắng", "Be"], ["S", "M", "L", "XL"], [[142, 165, 138, 112], [112, 155, 120, 142], [142, 165, 138, 112]], { cn: 26 }),
  m("QS-1140", "Quần short kaki túi hộp nam", 245000, ["Rêu", "Đen"], ["29", "30", "31", "32", "33"], [[8, 14, 3, 0, 6], [0, 6, 8, 14, 3]]),
  m("DM-0893", "Đầm maxi voan hoa nhí tay phồng dáng dài phối bèo chân váy", 420000, ["Hồng phấn", "Xanh ngọc"], ["S", "M", "L"], [[0, 2, 4], [1, 0, 2]], { nhap: 95 }),
  m("SM-3012", "Sơ mi lụa công sở tay dài", 320000, ["Trắng", "Xanh nhạt", "Hồng"], ["S", "M", "L"], [[18, 25, 30], [9, 18, 25], [30, 9, 18]], { cn: 12 }),
  m("AK-7701", "Áo khoác gió 2 lớp unisex", 390000, ["Đen", "Xám"], ["M", "L", "XL"], [[1120, 1096, 864], [1120, 896, 764]]),
  m("QJ-5528", "Quần jean ống rộng lưng cao", 365000, ["Xanh đậm", "Xanh nhạt"], ["26", "27", "28", "29", "30"], [[0, 0, 0, 0, 0], [0, 0, 0, 0, 0]], { lam: 300, cat: 240, chua: 120 }),
];
export const tong = (p) => p.ton.flat().reduce((a, x) => a + x, 0);
export const DON = [
  ["13:31 25/12/26", "Bán / Xuất", "Anh Tuấn chợ An Đông", 12, 2940000, 2940000],
  ["11:31 25/12/26", "Bán / Xuất", "Khách lẻ", 2, 370000, 0],
  ["09:05 25/12/26", "Nhập", "Xưởng may Minh Phát", 5860, 1248500000, 748500000],
  ["14:31 24/12/26", "Khách trả hàng", "Chị Lan – Shop thời trang Lan Anh", 3, 471000, 0],
  ["14:31 23/12/26", "Bán / Xuất", "Công ty TNHH Thương mại Dịch vụ Thời trang Hoàng Phương Nam", 75, 24825000, 14825000, 1],
  ["10:12 22/12/26", "Bán / Xuất", "Chị Hạnh Biên Hòa", 40, 7400000, 0],
  ["14:31 21/12/26", "Trả hàng NCC", "Kho sỉ Hồng Hạnh", 2, 430000, 430000],
  ["14:31 20/12/26", "Bán / Xuất", "Chị Lan – Shop thời trang Lan Anh", 30, 5860000, 2389000, 1],
  ["08:40 19/12/26", "Sửa số tồn", "", -2, null, 0],
  ["16:20 18/12/26", "Bán / Xuất", "Shop Mẹ Bắp – Quần áo trẻ em và đồ bộ mặc nhà", 118, 18762000, 0],
];
export const KHOAN = { khachNo: 20154000, shopNo: 761480000, von: 1986987000 };
