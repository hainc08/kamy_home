// Khôi phục dữ liệu từ file sao lưu. DỪNG APP trước khi chạy (server giữ dữ liệu trong bộ nhớ).
//   node server/khoi-phuc.mjs <file.json.gz> [--ghi-de]
import path from "node:path";
import { loadConfig, dataDirOf, openStore } from "./cau-hinh.mjs";
import { readBackup, writeBackup } from "./sao-luu.mjs";

const args = process.argv.slice(2), file = args.find((a) => !a.startsWith("--"));
const count = (docs) => Object.values(docs).reduce((n, t) => n + Object.keys(t).length, 0);
let store;
try {
  if (!file) throw new Error("Cách dùng: node server/khoi-phuc.mjs <file.json.gz> [--ghi-de]");
  const b = readBackup(file);
  const cfg = loadConfig();
  store = await openStore(cfg);
  const cur = await store.init();
  const had = count(cur.docs);
  if (had && !args.includes("--ghi-de")) throw new Error(`Nơi lưu đang có ${had} bản ghi. Thêm --ghi-de để thay toàn bộ bằng bản sao lưu.`);
  if (had) console.log("Đã lưu bản hiện tại:", writeBackup(path.join(dataDirOf(cfg), "backup"), cur, Date.now(), `truoc-khoi-phuc-${Date.now()}.json.gz`));
  await store.replaceAll(b);
  console.log(`Đã khôi phục ${count(b.docs)} bản ghi, ${b.accounts ? Object.keys(b.accounts).length + " tài khoản" : "giữ tài khoản đang có"}. Bật lại app.`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally { await store?.close(); }
