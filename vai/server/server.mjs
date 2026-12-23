// Chạy riêng app Kamy vải (đối chiếu số liệu, bộ test). Bản dùng thật gắn vào Kamyhome ở đường dẫn /vai/ (CR-037).
import http from "node:http";
import { loadConfig, prodProblems, ENVS } from "./cau-hinh.mjs";
import { taoApp } from "./app.mjs";

const CFG = loadConfig();
if (!ENVS.includes(CFG.env)) { console.error(`KAMY_ENV=${CFG.env} không hợp lệ (bản thật: prod), server không chạy.`); process.exit(1); }
if (CFG.prod) {
  const bad = prodProblems(CFG);
  if (bad.length) { console.error("KAMY_ENV=prod: cấu hình chưa an toàn, server không chạy.\n- " + bad.join("\n- ")); process.exit(1); }
}
let app;
try { app = await taoApp(CFG); } catch (e) { console.error(e.message); process.exit(1); }
const stop = async () => { try { await app.close(); } finally { process.exit(0); } };
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
const server = http.createServer(app.handle);
// Trên hosting (Hostinger) cổng/socket do biến PORT cấp: lắng nghe đúng giá trị đó, không gắn host từ config.json.
const listenArgs = process.env.PORT ? (process.env.HOST ? [process.env.PORT, process.env.HOST] : [process.env.PORT]) : [CFG.port, CFG.host];
server.listen(...listenArgs, () => {
  console.log(`Kamy vải đang chạy: ${listenArgs.join(" ")}`);
  console.log(`Dữ liệu lưu ở: ${app.dataDir}`);
});
