// Giao diện mới (CR-062): KAMY_GD=moi. Nền, menu, Trang chủ, Kho; hình chuẩn ở design/mockups.
import fs from "node:fs";
import { tc, eq, yes, has, base, prod, units, move } from "./tc.mjs";

const DO = fs.readFileSync(new URL("./do-giaodien.js", import.meta.url), "utf8");
const GD = { env: { KAMY_GD: "moi" }, gd: 1 }; // gd: ca của giao diện mới, --gd=moi không đụng tới
export const RONG = [320, 375, 640, 768, 1024, 1440, 1920];
const doi = (p, w, h = 900) => p.vp({ width: w, height: h, deviceScaleFactor: 1, mobile: w < 1024 });
// Shop nhỏ có đủ tên dài, số tiền lớn, mã nhiều size, tồn âm
const now = Date.now(), DAI = "Công ty TNHH Sản xuất và Thương mại Dệt may Xuất nhập khẩu Hoàng Phát Biên Hòa";
export const SEED = () => {
  const b = base();
  return { ...b, ...units,
    products: { ...b.products,
      "AT-2601": prod("AT-2601", { name: "Áo thun cổ tròn tay lỡ vải cotton hai chiều dày dặn form rộng", stock: { "Đen__S": 3, "Đen__M": 0, "Trắng__S": 40, "Trắng__M": 80 }, createdAt: 5 }),
      "QJ-12": prod("QJ-12", { name: "Quần jean", colors: ["Xanh đậm", "Xanh nhạt wash loang"], sizes: ["26", "27", "28", "29", "30", "31", "32", "33", "34", "35", "36", "38"], stock: { "Xanh đậm__26": 1250, "Xanh đậm__27": -4 }, createdAt: 4 }),
      "HET-01": prod("HET-01", { stock: {}, createdAt: 3 }) },
    partners: { ...b.partners, kd: { kind: "customer", name: DAI, phone: "0903", createdAt: 4 } },
    moves: {
      b1: move("out", [["Đen", "S", 2, 200000]], { partner: "k1", at: now - 1000 }),
      b2: move("out", [["Trắng", "M", 9988, 125000, 60000, "AT-2601"]], { partner: "kd", at: now - 2000 }),
      n1: move("in", [["Đen", "S", 10, 100000]], { partner: "n1", at: now - 3000 }) } };
};
const nap = (p) => p.run(DO);
const san = (p) => p.run(() => T.until(() => __ev("permReady&&loaded&&MV.length>=3&&Object.keys(P).length>=4"), 8000, "dữ liệu"));

tc("GDM-01", "CR-062", "Cao", "Giao diện mới: mọi màn không tràn ngang, chữ trong ô nhập từ 16px", { ...GD, seed: SEED(), ms: 110000, given: "Shop có tên dài, số tiền hàng tỷ", steps: "Mở 9 màn, 6 loại phiếu, 5 bảng trượt ở 7 bề rộng", expect: "Không cuộn ngang, ô nhập từ 16px" }, async ({ p }) => {
  await san(p); await nap(p); const bad = [];
  const mo = [...["kho", "khach", "don", "tien", "baocao", "chat", "nhanvien"].map((v) => `show('${v}')`), ...["in", "out", "ret", "rets", "pick", "prod"].map((t) => `show('phieu');setType('${t}')`), "openSettings()", "openProduct('QJ-12')", "viewOrder('b2')", "openPartner('kd')", "tqView()"];
  for (const m of mo) {
    await p.ev("sheetDirty=false;close()"); await p.ev(m + ";0"); await p.run(() => T.sl(250));
    for (const w of RONG) { await doi(p, w); const o = await p.run(async () => { await T.sl(30); const sh = document.querySelector("#ov.on #sh"); return { ...gdDo(sh || document.body), sh: sh ? sh.scrollWidth - sh.clientWidth : 0 }; }); if (o.tran || o.sh > 1) bad.push(`${m} @${w} tràn ${o.tran}/${o.sh} ${o.cat.slice(0, 2)}`); const c = o.chu.filter((x) => x.startsWith("ô ")); if (c.length) bad.push(`${m} @${w} ${c.slice(0, 3)}`); }
  }
  yes(!bad.length, bad.length + " lỗi: " + bad.slice(0, 14).join(" | "));
});
tc("GDM-02", "CR-062", "Thường", "Hàm đo bắt được nút nhỏ, chữ nhạt, tràn ngang, emoji", { ...GD, given: "Trang có một nút hỏng cố ý", steps: "Đo", expect: "Đủ các lỗi" }, async ({ p }) => {
  await nap(p); const o = await p.run(() => { document.querySelector("#v-kho").insertAdjacentHTML("beforeend", '<div id="hong" style="width:3000px;position:relative"><button style="width:20px;height:20px;padding:0;color:#bbb;background:#fff;border-radius:12px">🧵 a</button><span style="font-size:11px">nhỏ</span></div>'); document.documentElement.style.overflow = "auto"; document.body.style.overflowX = "visible"; return gdDo(document.querySelector("#hong")); });
  yes(o.tran > 1000, "tràn " + o.tran); for (const k of ["nho", "chu", "tp", "cat", "bo", "emoji"]) yes(o[k].length, k + " phải bắt được");
});
