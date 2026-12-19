// Sinh docs/kiem-thu/testcase.md từ khai báo trong các file test: node test/ui/tai-lieu.mjs
import fs from "node:fs";
import path from "node:path";
import { CASES } from "./tc.mjs";

const files = fs.readdirSync(import.meta.dirname).filter((f) => /^[a-z]-.*\.mjs$/.test(f)).sort(), by = [];
for (const f of files) { const n = CASES.length; await import("./" + f); by.push([fs.readFileSync(path.join(import.meta.dirname, f), "utf8").split("\n")[0].replace(/^\/\/ /, ""), f, CASES.slice(n)]); }
const c = (s) => String(s ?? "").replace(/\|/g, "\\|").replace(/\n/g, " ");
const out = path.resolve(import.meta.dirname, "../../docs/kiem-thu/testcase.md");
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, `# Bộ testcase Kamyhome

File này sinh tự động từ \`test/ui/*.mjs\` (lệnh \`node test/ui/tai-lieu.mjs\`). Sửa testcase ở file test, đừng sửa ở đây.

- ${CASES.length} ca giao diện, chạy bằng Chrome thật với máy chủ và dữ liệu tạm: \`node test/ui/run.mjs\`
- Chạy một nhóm: \`node test/ui/run.mjs PH-,CN-12\`; cỡ máy tính: thêm \`--vp=pc\`. Kết quả và ảnh lỗi ở \`test/ui/ket-qua/\` (không lên git).
- Phần máy chủ (đăng nhập, lưu trữ, sao lưu, nạp dữ liệu, lịch sử) có test riêng: \`npm test\`.
- Mã “Yêu cầu” trỏ về \`docs/spec/\`; G-xx, E4, E6, F5 là lỗi ghi ở đợt rà soát trước. Dữ liệu trong mọi ca đều là dữ liệu bịa.

${by.map(([t, f, L]) => `## ${t}\n\nFile \`test/ui/${f}\`, ${L.length} ca.\n\n| Mã | Yêu cầu | Ưu tiên | Tên ca | Cho trước | Các bước | Kết quả mong đợi |\n| --- | --- | --- | --- | --- | --- | --- |\n${L.map((x) => `| ${[x.id, x.ref, x.pri, x.title, x.given, x.steps, x.expect].map(c).join(" | ")} |`).join("\n")}\n`).join("\n")}`);
console.log(`${CASES.length} ca → ${out}`);
