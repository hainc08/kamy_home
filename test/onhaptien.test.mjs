// CR-113: mọi ô nhập số trong mã nguồn phải được xếp loại: ô tiền (O_TIEN trong kamy-sotien.js) hoặc ô số không phải tiền (KHAC dưới đây).
// Thêm ô mới mà test này báo: ô tiền đồng thì thêm vào O_TIEN, ô số lượng, mét, kg, tỷ giá, tệ thì thêm vào KHAC.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const R = new URL("../", import.meta.url), rd = (f) => fs.readFileSync(new URL(f, R), "utf8");
const src = rd("local/kamy-sotien.js"), TIEN = [...src.slice(src.indexOf("const O_TIEN = ["), src.indexOf("], SEL =")).replace(/\/\/.*/g, "").matchAll(/"((?:[^"\\]|\\.)*)"(?=,)|'([^']*)'(?=,)/g)].map((m) => m[1] ?? m[2]);
const KHAC = ["#fmin", "[data-code][data-c]", '[data-f="qty"]', '[data-f="cy"]', "[data-fmq]", "[data-mtt]", "[data-mlq]", "[data-mq]", "#imper1", "#imper", "#imst", "#imlow", "#imnorm", "#mmq", "[data-aq]", "#iadq", '[data-k^="${esc("]', "[data-c][data-s]", "[data-tlq]", "[data-mxq]", "[data-sdq]", "[data-bq]", "[data-mcq2]", "[data-mcv2]", "#mcN", "[data-mcn]", "[data-mcq]", "#fmq", "#fimc", "[data-fcmin]", "#fisc", "#fbk", "#fbr", "#fbkg", "[data-frl]", "[data-frp]", "[data-frrem]", "[data-fper]", "#frpL", "#frpK", "[data-fkm]", "#fktol", "[data-fxm]", "[data-sz]", "[data-exwd]", "[data-exeo]", "[data-otp]", "[data-otm]", "[data-otf]",
  '[data-f="up"]', "[data-rq]", "[data-kposx]", "[data-kpoyd]", "[data-kpoyk]", "[data-dq]", "[data-hq]", '[data-giam="p"]', '[data-f="tang"]', "[data-tg]", "#lgwd", '[data-kpnvc="${k}|kg"]', "[data-ssq]", "#fifw", "#figsm", "[data-kpuoc]", "[data-temt]", "#tgr", "#tpc", "#tpr", '[data-i][placeholder="m/cái"]', "#vc-hh", "#kpvc-cny", "#kpvc-rate",
  "#ff-min", "#ra-v", "#bk-q", "#bk-a", "#rm-v", "#pf-rt", '[data-bk="k"]', '[data-bk="cny"]', '[data-bk="rate"]', '[data-bk="kg"]', "[data-fr]", "[data-fp]", '[data-k="qty"]', "[data-act]", '[data-k="bq"]', "#py-c", "#py-r", "[data-qi]", "[data-stdays]", '[data-stk="off"]', "#st-dd", '[data-q][inputmode="decimal"]', "#oq-r", '[data-l="qty"]', "[data-cq]"];
// Thẻ mở của mọi ô nhập, kể cả có ${…} bên trong
function the(s) {
  const o = []; for (const m of s.matchAll(/<(input|textarea)\b/g)) { let j = m.index, d = 0; for (; j < s.length && j < m.index + 1200; j++) { if (s.startsWith("${", j)) { d++; j++; } else if (d && s[j] === "{") d++; else if (d && s[j] === "}") d--; else if (!d && s[j] === ">") break; } o.push([s.slice(m.index, j).replace(/\s+/g, " "), s.slice(0, m.index).split("\n").length]); }
  return o.filter(([t]) => /inputmode=\\?["']?(numeric|decimal)|type=\\?["']?number/.test(t) && !/type=\\?["']?(checkbox|radio|date|tel|password|search)/.test(t));
}
// Bộ chọn CSS có khớp thẻ viết trong mã nguồn không (giá trị chứa ${…} thì so phần chữ cố định)
function khop(t, sel) {
  const m = sel.match(/^(input|textarea)/); if (m && !t.startsWith("<" + m[1])) return false;
  return [...sel.matchAll(/#([\w-]+)|\[([\w-]+)(?:([*^$]?)="([^"]*)")?\]/g)].every(([, id, a, op, v]) => {
    if (id) return new RegExp(`\\sid="${id.replace(/[-]/g, "\\-")}"`).test(t); const x = t.match(new RegExp(`\\s${a}(?:="((?:\\$\\{[^}]*\\}|[^"])*)")?(?=[\\s$>/]|$)`)); if (!x) return false; if (v === undefined) return true; const g = x[1] ?? "";
    return op === "*" ? g.includes(v) : op === "^" ? g.startsWith(v) : op === "$" ? g.endsWith(v) : g === v;
  });
}
const dir = (d) => fs.readdirSync(new URL(d, R)).filter((f) => f.endsWith(".js") && !/jsqr/.test(f)).map((f) => d + f);
test("mọi ô nhập số đều được xếp là tiền hoặc không phải tiền", () => {
  assert.ok(TIEN.length > 100, "đọc được O_TIEN"); const sot = [], hai = [], NGOAI = [
    /data-bf="\$\{f\}"/, /data-kpof="\$\{k\}"/, /data-\$\{p\}s/, /data-\$\{k\}="\$\{esc\(id\)\}" data-was/, /id="\$\{id\}"/ /* năm ô của kamy-nhapvai: chỉ #kpnvp là tiền */, /id="kpbv\$\{p\}t"/, /data-qi=|data-bi="\$\{i\}" data-f="qty"/];
  for (const f of ["index.html", "local/server.mjs", "vai/web/index.html", ...dir("local/"), ...dir("vai/web/js/")]) for (const [t, ln] of the(rd(f).replaceAll('\\"', '"'))) {
    if (NGOAI.some((r) => r.test(t))) continue; const a = TIEN.filter((x) => khop(t, x)), b = KHAC.filter((x) => khop(t, x));
    if (!a.length && !b.length) sot.push(`${f}:${ln} ${t.slice(0, 170)}`); if (a.length && b.length) hai.push(`${f}:${ln} ${a} | ${b}`);
  }
  assert.deepEqual(sot, [], "ô chưa xếp loại"); assert.deepEqual(hai, [], "ô vừa là tiền vừa không");
});
test("ô số lượng, mét, kg, tỷ giá, tệ không nằm trong danh sách ô tiền", () => { for (const x of KHAC) assert.ok(!TIEN.includes(x), x); });
