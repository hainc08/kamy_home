// API chỉ đọc cho bot Zalo tra mã hàng (CR-078): đúng trường được phép, khóa riêng, không mở quyền cho API khác.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { startServer, tmpDir } from "./helpers.mjs";
import { traHang, laQuan } from "../local/bot.mjs";

const KEY = crypto.randomBytes(32).toString("hex"); // khóa thử, chỉ trong bộ nhớ
const PRODUCTS = {
  7732: { code: "7732", name: "Quần jean ống rộng", price: 185000, priceW: 165000, cost: 90000, costPrev: 88000, costLock: true, colors: ["Đen", "Kem"], sizes: ["S", "M"], stock: { "Đen__S": 0, "Đen__M": 5, "Kem__": 7 }, specs: " Dài: S 95cm\nVải: cotton " },
  L7670: { code: "L7670", name: "Quần dài", price: 0, priceW: 50000, cost: 40000, colors: ["Nhạt"], stock: { "Nhạt__": 0 } },
  9999: { code: "9999", name: "Quần cũ", price: 1000, stop: { at: 1 }, stock: { "Đen__": 3 } },
  // Màu chỉ có trong stock, tên màu có "__", tồn âm, giá lẻ đồng
  LA1: { code: "LA1", name: "Váy xòe", price: 99999.6, colors: ["Đỏ"], sizes: ["S", "M", "L"], stock: { "Đỏ__S": -2, "Xanh__L": 1, "Xanh__S": 3, "Kẻ__to__M": 2 } },
};
for (let i = 1; i <= 11; i++) { const code = "AO" + String(i).padStart(2, "0"); PRODUCTS[code] = { code, name: "Áo đỏ " + i, price: 1000 * i }; }

function mkDir() {
  const dir = tmpDir(); fs.mkdirSync(path.join(dir, "db"), { recursive: true });
  fs.writeFileSync(path.join(dir, "db", "products.json"), JSON.stringify(PRODUCTS));
  return dir;
}
const goi = (base, q, o = {}) => fetch(base + "/api/bot/hang" + q, { headers: { Authorization: "Bearer " + KEY }, ...o });
let s;
const hang = async (q) => { const r = await goi(s.base, q); assert.equal(r.status, 200); return r.json(); };
const mas = (j) => j.items.map((x) => x.ma);
before(async () => { s = await startServer({ dir: mkDir(), env: { KAMY_BOT_TOKEN: KEY } }); });
after(() => s?.stop());

test("tra theo mã: đúng nguyên mẫu, không thừa trường nào, không lưu bộ nhớ đệm", async () => {
  const r = await goi(s.base, "?ma=%207732%20");
  assert.equal(r.status, 200); assert.equal(r.headers.get("cache-control"), "no-store"); assert.equal(r.headers.get("set-cookie"), null);
  const chu = await r.text(); for (const x of ["165000", "90000", "88000"]) assert.ok(!chu.includes(x), "lộ " + x);
  assert.deepEqual(JSON.parse(chu), {
    items: [{ ma: "7732", ten: "Quần jean ống rộng", gia: 185000, soMau: 2,
      mau: [{ mau: "Đen", con: true, size: ["M"] }, { mau: "Kem", con: true, size: [], chuaRoSize: true }],
      soSize: 2, size: ["S", "M"], thongSo: "Dài: S 95cm\nVải: cotton",
      soDo: [{ size: "S", bungNgang: "31-32", bungCaVong: "62-64" }, { size: "M", bungNgang: "33-34", bungCaVong: "66-68" }] }],
    them: false,
  });
});
test("mã không phân biệt hoa thường, khoảng trắng; chưa có giá lẻ thì gia là null, không thay bằng giá khác", async () => {
  const want = { items: [{ ma: "L7670", ten: "Quần dài", gia: null, soMau: 1, mau: [{ mau: "Nhạt", con: false, size: [] }], soSize: null, size: null, thongSo: null }], them: false };
  assert.deepEqual(await hang("?ma=l7670"), want); assert.deepEqual(await hang("?ma=l%2076%2070"), want);
});
test("màu chỉ có trong tồn vẫn hiện, tồn âm không tính là còn, size theo thứ tự khai", async () => {
  assert.deepEqual((await hang("?ma=la1")).items[0], { ma: "LA1", ten: "Váy xòe", gia: 100000, soMau: 3, soSize: 3, size: ["S", "M", "L"], thongSo: null, mau: [
    { mau: "Đỏ", con: false, size: [] }, { mau: "Xanh", con: true, size: ["S", "L"] }, { mau: "Kẻ__to", con: true, size: ["M"] }] });
});
test("màu, size: bỏ tên rỗng, màu lạ hết hàng; màu có cả size lẫn SL tổng vẫn là chưa rõ size", () => {
  const x = traHang({ products: { A: { code: "A", name: "Quần", colors: ["Đen"], sizes: ["S"], stock: { "Đen__S": 1, "Đen__": 4, "Lạ__M": 0, "__S": 2, "Đỏ__XL": 1 } } } }, { ma: "A" }).items[0];
  assert.deepEqual([x.soMau, x.mau, x.soSize, x.size], [2, [{ mau: "Đen", con: true, size: ["S"], chuaRoSize: true }, { mau: "Đỏ", con: true, size: ["XL"] }], 2, ["S", "XL"]]);
  const y = traHang({ products: { A: { code: "A", colors: [], stock: {}, specs: 5 } } }, { ma: "A" }).items[0];
  assert.deepEqual(y, { ma: "A", ten: "", gia: null, soMau: null, mau: [], soSize: null, size: null, thongSo: null });
});
test("chỉ quần, chân váy mới có số đo; so size bỏ khoảng trắng, hoa thường", () => {
  for (const n of ["Quần bò", "Quần jean đậm", "quan jean", "CHÂN VÁY xòe", "Quần".normalize("NFD") + " dài"]) assert.equal(laQuan(n), true, n);
  for (const n of ["", "Áo thun", "Quần áo bộ", "Bộ quần thun", "Đầm", "Váy xòe", "7732"]) assert.equal(laQuan(n), false, n);
  const x = traHang({ products: { A: { code: "A", name: "Quần", sizes: ["s ", "XXL"] } } }, { ma: "A" }, [{ size: "S", bungNgang: "31", bungCaVong: "62" }]).items[0];
  assert.deepEqual(x.soDo, [{ size: "s ", bungNgang: "31", bungCaVong: "62" }]);
});
test("tìm bỏ dấu, đủ mọi từ, bỏ mã đã dừng kinh doanh", async () => {
  assert.deepEqual(mas(await hang("?tim=quan")), ["7732", "L7670"]);
  assert.deepEqual(mas(await hang("?tim=" + encodeURIComponent("RỘNG 7732"))), ["7732"]);
  assert.deepEqual(mas(await hang("?tim=" + encodeURIComponent("đỏ 11"))), ["AO11"]); assert.deepEqual(mas(await hang("?tim=do%2011")), ["AO11"]);
  assert.deepEqual(await hang("?tim=quan%20khongco"), { items: [], them: false });
  assert.deepEqual(await hang("?ma=9999"), { items: [], them: false });
});
test("có cả ma và tim thì dùng ma; ma chỉ có khoảng trắng thì dùng tim", async () => {
  assert.deepEqual(mas(await hang("?ma=7732&tim=ao")), ["7732"]); assert.deepEqual(mas(await hang("?ma=%20&tim=quan")), ["7732", "L7670"]);
});
test("11 mã khớp: trả 10 mã đầu, them = true; đúng 10 mã thì them = false", async () => {
  const j = await hang("?tim=ao"); assert.equal(j.them, true);
  assert.deepEqual(mas(j), ["AO01", "AO02", "AO03", "AO04", "AO05", "AO06", "AO07", "AO08", "AO09", "AO10"]);
  const { AO11, ...muoi } = PRODUCTS;
  const k = traHang({ products: muoi }, { tim: "ao" }); assert.equal(k.items.length, 10); assert.equal(k.them, false);
});
test("sai khóa, thiếu khóa 401; thiếu tham số 400; khác GET 404", async () => {
  const st = async (q, o) => (await goi(s.base, q, o)).status;
  for (const a of ["Bearer sai", "Bearer " + KEY.slice(1) + "x", "Bearer " + KEY + "x", "Bearer ", KEY, "Basic " + KEY]) assert.equal(await st("?ma=7732", { headers: { Authorization: a } }), 401, "phải từ chối");
  assert.equal(await st("?ma=7732", { headers: {} }), 401); assert.equal(await st("", { headers: {} }), 401, "kiểm khóa trước tham số");
  for (const q of ["", "?ma=&tim=", "?ma=%20&tim=%20%20"]) assert.equal(await st(q), 400, q);
  assert.equal(await st("?ma=7732", { method: "POST", headers: { Authorization: "Bearer " + KEY } }), 404); assert.equal(await st("?ma=7732", { method: "POST", headers: {} }), 404, "kiểm method trước khóa");
});
test("khóa bot không mở được API khác", async () => {
  for (const p of ["/api/snapshot", "/api/me", "/api/viec/kho"]) assert.equal((await fetch(s.base + p, { headers: { Authorization: "Bearer " + KEY } })).status, 401, p);
});
test("chưa khai khóa, hoặc khóa ngắn hơn 32 ký tự: 404", async () => {
  await Promise.all([{}, { KAMY_BOT_TOKEN: "a".repeat(31) }].map(async (env) => {
    const x = await startServer({ dir: mkDir(), env });
    try { for (const k of [KEY, "a".repeat(31), ""]) assert.equal((await goi(x.base, "?ma=7732", { headers: { Authorization: "Bearer " + k } })).status, 404); } finally { await x.stop(); }
  }));
});
