// App thật cho test tích hợp bot Zalo (zalo_bot/test_tich_hop.py): dữ liệu bịa, thư mục tạm, cổng trống.
// Khóa bot do bên gọi truyền qua KAMY_BOT_TOKEN. Lệnh qua stdin, mỗi lệnh trả một dòng JSON: "tat" tắt app, "bat" bật lại đúng cổng, dữ liệu cũ. Đóng stdin là dọn hết.
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { startServer, seedUsers, login, newPw, tmpDir, setPin } from "./helpers.mjs";

const PRODUCTS = {
  7732: { code: "7732", name: "Quần jean ống rộng", price: 185000, priceW: 165000, cost: 91234, colors: ["Đen", "Kem"], sizes: ["S", "M"], stock: { "Đen__S": 3, "Đen__M": 573, "Kem__M": 2 }, specs: "Dài: S 95cm" },
  A01: { code: "A01", name: "Áo thun", price: 120000, cost: 50000, colors: ["Trắng"], sizes: ["S", "M"], stock: { "Trắng__S": 4 } },
};
const dir = tmpDir("kamyhome-bot-"), pw = newPw(), env = { OWNER_EMAILS: "chu@t.vn", KAMY_BOT_TOKEN: process.env.KAMY_BOT_TOKEN };
fs.mkdirSync(path.join(dir, "db"), { recursive: true });
fs.writeFileSync(path.join(dir, "db", "products.json"), JSON.stringify(PRODUCTS));
seedUsers(dir, [{ email: "chu@t.vn", pw }]);
const bao = (x) => console.log(JSON.stringify(x));

let s = null;
try {
  s = await startServer({ dir, env });
  const { base, port } = s;
  const { cookie } = await login(base, "chu", pw), pin = "48213";
  await setPin(base, cookie, pin);
  bao({ base, cookie, pin });
  for await (const lenh of readline.createInterface({ input: process.stdin })) {
    if (lenh === "tat") { await s?.stop(); s = null; }
    if (lenh === "bat") s ||= await startServer({ dir, env, port });
    bao({ ok: true });
  }
} finally {
  await s?.stop();
  fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
}
