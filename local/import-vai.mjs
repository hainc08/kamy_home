/*
 * CR-037 đợt 4: chuyển dữ liệu, tài khoản, ảnh từ bản Kamy vải riêng vào phần Bán vải của Kamyhome.
 * Dùng:  node local/import-vai.mjs <kamy-YYYYMMDD.json.gz> [--anh=<thư mục assets>] [--gop=tenVai:tenKamyhome,...] [--ten=tenVai:tenMoi,...] [--ghi] [--ghi-de]
 *   Không có --ghi: chỉ xem trước, không ghi gì.
 *   --gop: hai tài khoản là cùng một người (giữ tên, mật khẩu, vai trò của Kamyhome, thêm quyền vào Bán vải). Cùng tên thì gõ --gop=ten.
 *   --ten: hai người khác nhau, đặt tên mới cho tài khoản bên vải.
 *   --ghi-de: phần Bán vải đã có dữ liệu thì thay toàn bộ (bản đang có được cất vào <KAMY_DATA_DIR>/vai/backup trước).
 * File nguồn lấy ở <KAMY_DATA_DIR>/backup của Kamy vải. Không đọc, không ghi gì ở bản Kamy vải đang chạy.
 * Đọc cùng cấu hình với server (local/.env, MYSQL_*, VAI_MYSQL_*, KAMY_DATA_DIR). TẮT SERVER trước khi ghi: server giữ dữ liệu trong bộ nhớ.
 * Ghi xong đọc lại từ nơi lưu, tính tồn, công nợ, quỹ, vốn, lãi lỗ, lương của từng nơi và so với file nguồn; lệch thì báo và thoát mã 1.
 */
import fs from "node:fs";
import path from "node:path";
import { isDeepStrictEqual } from "node:util";
import { fileURLToPath } from "node:url";
import { fileStore, mysqlStore, ACCOUNTS } from "./store.mjs";
import { WORKER, VAI_ROLES, ROLES, checkUser, normUser } from "./accounts.mjs";
import { vaiConfig } from "./vai.mjs";
import { openStore } from "../vai/server/cau-hinh.mjs";
import { readBackup, writeBackup } from "../vai/server/sao-luu.mjs";
import { loadCore } from "../vai/test/helpers/core.mjs";
import { snapshotNumbers } from "../vai/test/golden/so-lieu.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2), file = args.find((a) => !a.startsWith("--")), has = (k) => args.includes("--" + k);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) || "";
const pairs = (k) => new Map(opt(k).split(",").filter(Boolean).map((x) => { const [a, b] = x.split(":").map(normUser); return [a, b || a]; }));
const count = (docs) => Object.values(docs).reduce((n, t) => n + Object.keys(t).length, 0);
const stop = (m) => { throw new Error(m); };

/** Số liệu từng nơi: cửa hàng chính và mọi chi nhánh. */
function numbers(docs) {
  const out = {};
  for (const br of ["", ...(docs.settings?.branches?.list || []).map((b) => b?.id).filter(Boolean)]) { const c = loadCore(); c.set({ ...docs, br }); out[br || "chính"] = snapshotNumbers(c.k); }
  return out;
}
/** Mọi chỗ khác nhau giữa hai bộ số: "chính.fund.cash: 1 → 2". */
function diff(a, b, at = "") {
  if (isDeepStrictEqual(a, b)) return [];
  if (!a || !b || typeof a !== "object" || typeof b !== "object") return [`${at}: ${JSON.stringify(a)} → ${JSON.stringify(b)}`];
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => diff(a[k], b[k], at ? at + "." + k : k));
}

/** Xếp từng tài khoản bên vải: gộp, tạo mới, hay còn vướng (blocks). map: uid bên vải → uid Kamyhome. */
function plan(src, accs, gop, ten) {
  const rows = [], blocks = [], map = new Map(), byUser = new Map(Object.entries(accs).map(([uid, a]) => [a.user, uid])), taken = new Set(byUser.keys());
  for (const k of [...gop.keys(), ...ten.keys()]) if (!src.some((a) => a.username === k)) blocks.push(`Không có tài khoản ${k} bên Kamy vải`);
  for (const a of src) {
    const vai = a.role === "admin" ? "owner" : a.role, u = a.username;
    if (!VAI_ROLES.includes(vai)) { blocks.push(`${u}: vai trò lạ "${a.role}"`); continue; }
    const again = accs[a.uid]; // chạy lại lần hai: tài khoản đã chuyển
    if (again) { rows.push({ a, vai, uid: a.uid, how: "da-co", user: again.user }); continue; }
    if (gop.has(u)) {
      const uid = byUser.get(gop.get(u)), h = accs[uid];
      if (!h) blocks.push(`${u}: Kamyhome không có tài khoản ${gop.get(u)} để gộp`);
      else if (WORKER.includes(h.role)) blocks.push(`${u}: ${h.user} là ${ROLES[h.role]} của Kamyhome, không vào được Bán vải`);
      else if ([...map.values()].includes(uid)) blocks.push(`${u}: ${h.user} đã được gộp với một tài khoản khác`);
      else if (!/^[\w-]{12,}$/.test(a.uid)) blocks.push(`${u}: mã tài khoản quá ngắn, không đổi an toàn trong phiếu được`);
      else { map.set(a.uid, uid); rows.push({ a, vai, uid, how: "gop", user: h.user }); }
      continue;
    }
    const user = ten.get(u) || u, bad = checkUser(user), mail = a.email && Object.values(accs).find((x) => x.email && x.email.toLowerCase() === a.email.toLowerCase());
    if (bad) blocks.push(`${user}: ${bad}. Đặt tên khác bằng --ten=${u}:<tên mới>`);
    else if (taken.has(user)) blocks.push(`${user}: trùng tên với một tài khoản Kamyhome. Cùng một người thì --gop=${u}, khác người thì --ten=${u}:<tên mới>`);
    else if (mail && !ten.has(u)) blocks.push(`${u}: trùng email với tài khoản ${mail.user} của Kamyhome. Cùng một người thì --gop=${u}:${mail.user}, khác người thì --ten=${u}:${u}`);
    else { taken.add(user); rows.push({ a, vai, uid: a.uid, how: "moi", user }); }
  }
  return { rows, blocks, map };
}

let home, dest;
try {
  if (!file) stop("Dùng: node local/import-vai.mjs <kamy-YYYYMMDD.json.gz> [--anh=<thư mục>] [--gop=a:b] [--ten=a:b] [--ghi] [--ghi-de]");
  if (typeof process.loadEnvFile === "function" && fs.existsSync(path.join(HERE, ".env"))) process.loadEnvFile(path.join(HERE, ".env"));
  const config = (() => { try { return JSON.parse(fs.readFileSync(path.join(HERE, "config.json"), "utf8")); } catch { return {}; } })();
  const DATA = process.env.KAMY_DATA_DIR || path.join(HERE, "data"), conf = vaiConfig(process.env, DATA);
  if (!conf?.cfg) stop(conf?.error || "Chưa khai database của phần Bán vải (VAI_MYSQL_DATABASE, VAI_MYSQL_USER, VAI_MYSQL_PASSWORD)");
  const b = readBackup(file);
  if (!b.accounts) stop("File này không có tài khoản: lấy file trong thư mục backup của Kamy vải");
  home = (process.env.KAMY_DB || config.db || "mysql") === "mysql" ? await mysqlStore(process.env) : fileStore(DATA);
  const st = await home.init(), accs = (st.docs[ACCOUNTS] ||= {});
  if (!Object.keys(accs).length) stop("Kamyhome chưa có tài khoản nào: bật server và đăng nhập Admin một lần rồi mới chuyển");
  dest = await openStore(conf.cfg);
  const cur = await dest.init(), had = count(Object.fromEntries(Object.entries(cur.docs).filter(([c]) => c !== "staff"))); // staff do server tự đồng bộ

  const src = Object.entries(b.accounts).map(([uid, a]) => ({ ...a, uid })), { rows, blocks, map } = plan(src, accs, pairs("gop"), pairs("ten"));
  // Gộp người thì mã người bên vải trong mọi phiếu (người lập, người giao, quyền) đổi theo.
  let txt = JSON.stringify(b.docs);
  for (const [a, c] of map) txt = txt.split(a).join(c);
  const docs = JSON.parse(txt), want = numbers(b.docs);
  if (count(docs) !== count(b.docs)) stop("Đổi mã người làm mất bản ghi, không chuyển");

  console.log(`File sao lưu ngày ${new Date(b.at).toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}: ${count(b.docs)} bản ghi`);
  for (const [c, t] of Object.entries(b.docs).sort()) if (Object.keys(t).length) console.log("  " + c.padEnd(14) + String(Object.keys(t).length).padStart(7));
  console.log("Tài khoản:");
  for (const r of rows) {
    r.off = r.how === "gop" && r.a.locked;
    console.log(`  ${r.a.username} → ${r.user}: ${{ moi: "tạo mới, chỉ vào Bán vải, giữ mật khẩu cũ", gop: r.off ? "gộp phiếu, KHÔNG cho vào Bán vải vì đang khóa bên vải" : "gộp, giữ mật khẩu Kamyhome", "da-co": "đã chuyển lần trước" }[r.how]} (vai trò ${r.vai}${r.a.role === "admin" ? ", trước là Admin bên vải" : ""}${r.a.locked ? ", đang khóa" : ""})`);
  }
  const anh = opt("anh"), need = new Set([...txt.matchAll(/"local\/([\w.-]+)"/g)].map((m) => m[1])), at = path.join(conf.cfg.dataDir, "assets");
  if (anh && !fs.existsSync(anh)) stop("Không có thư mục ảnh " + anh);
  const miss = [...need].filter((f) => !(anh && fs.existsSync(path.join(anh, f))) && !fs.existsSync(path.join(at, f)));
  console.log(`Ảnh dùng trong dữ liệu: ${need.size}, thiếu ${miss.length}${miss.length && !anh ? " (thêm --anh=<thư mục assets của Kamy vải>)" : ""}`);
  if (had) console.log(`Phần Bán vải đang có ${had} bản ghi${has("ghi-de") ? ", sẽ bị thay toàn bộ" : ""}`);

  if (blocks.length) stop("Chưa chuyển được, cần quyết từng tài khoản sau:\n  " + blocks.join("\n  "));
  if (!has("ghi")) console.log("Mới xem trước, chưa ghi gì. Thêm --ghi để chuyển.");
  else {
    if (had && !has("ghi-de")) stop("Phần Bán vải đã có dữ liệu. Thêm --ghi-de để thay toàn bộ.");
    if (had) console.log("Đã cất bản đang có:", writeBackup(path.join(conf.cfg.dataDir, "backup"), cur, Date.now(), `truoc-khi-chuyen-${Date.now()}.json.gz`));
    if (anh) { fs.mkdirSync(at, { recursive: true }); for (const f of need) if (fs.existsSync(path.join(anh, f))) fs.copyFileSync(path.join(anh, f), path.join(at, f)); }
    await dest.replaceAll({ docs, accounts: null }); // tài khoản chỉ nằm bên Kamyhome
    for (const r of rows) {
      const { a, uid } = r;
      if (r.how === "moi") {
        const key = "u:" + uid;
        st.users[key] = { uid, name: a.name || r.user, salt: a.salt, hash: a.hash };
        await home.saveUser(key, st.users[key]);
        accs[uid] = { user: r.user, name: a.name || r.user, email: a.email || "", role: "fab", vai: r.vai, locked: !!a.locked, at: a.at || Date.now(), by: "" };
      } else if (r.how === "gop" && !r.off && accs[uid].role !== "admin") accs[uid] = { ...accs[uid], vai: r.vai };
      else continue;
      await home.saveDoc(ACCOUNTS, uid, accs[uid]);
    }
    await dest.close(); dest = await openStore(conf.cfg);
    const back = (await dest.init()).docs, bad = [...diff(want, numbers(back)), ...(count(back) === count(docs) ? [] : [`số bản ghi: ${count(docs)} → ${count(back)}`])];
    if (bad.length) stop(`ĐÃ GHI NHƯNG SỐ LIỆU LỆCH ở ${bad.length} chỗ, đừng cho dùng:\n  ` + bad.slice(0, 40).join("\n  "));
    console.log(`Đã chuyển ${count(docs)} bản ghi, ${rows.length} tài khoản. Tồn, công nợ, quỹ, vốn, lãi lỗ, lương của ${Object.keys(want).length} nơi khớp file nguồn.`);
  }
} catch (e) { console.error(e.message); process.exitCode = 1; } finally { await dest?.close(); await home?.close(); }
