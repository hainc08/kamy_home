// Quy tắc tài khoản (CR-004): dạng dữ liệu, ai quản được ai, băm mật khẩu. Không đọc ghi kho dữ liệu.
import crypto from "node:crypto";
import { RIGHT_KEYS } from "./quyen.mjs";

export const USERNAME = /^[a-z0-9][a-z0-9._-]{2,29}$/;
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PW_MIN = 6, PW_MAX = 200;

/** Quyền mẫu của từng vai nhân viên, giống ROLES trong web/js/00-nen.js. */
const MEMBER = { sales: ["b_out", "p_view", "d_view"], stock: ["k_edit", "n_in", "n_ret", "d_view"], accountant: ["k_cost", "p_view", "p_edit", "p_pay", "d_view", "e_edit", "r_view"], manager: [], viewer: [], cutter: [], shipper: [] };
export const isMemberRole = (role) => Object.hasOwn(MEMBER, role);
/** Vai chỉ nhận việc được giao (CR-004, CR-019): không có quyền nào, chỉ thấy việc của mình. */
export const isWorker = (role) => role === "shipper" || role === "cutter";
/** Vai có quyền cố định, không tích thêm bớt được: việc được giao, Quản lý (như chủ shop trừ tài khoản), Chỉ xem kho (CR-034). */
const isFixed = (role) => isWorker(role) || role === "manager" || role === "viewer";
/** Được vào phần tài khoản. Quản lý thì không, dù `owner` là true. */
export const hasAccounts = (role) => role === "admin" || role === "owner";
const KNOWN = ["admin", "owner", ...Object.keys(MEMBER)];

/** Admin quản mọi vai trừ admin (admin chỉ tạo từ biến môi trường); chủ shop chỉ quản nhân viên. */
export const canManage = (u, role) => !!u && role !== "admin" && (!!u.admin || (!!u.accounts && isMemberRole(role)));

/** Chủ shop và admin phải có email; nhân viên để trống được (CR-005). */
export const needsEmail = (role) => !isMemberRole(role);

export const cleanUsername = (s) => (typeof s === "string" ? s.trim().toLowerCase() : "");
/** Chỉ giữ các quyền app biết; không gửi quyền thì lấy quyền mẫu của vai. */
export const cleanRights = (role, rights) => Object.fromEntries(RIGHT_KEYS.map((k) => [k, isFixed(role) ? false : rights ? rights[k] === true : !!MEMBER[role]?.includes(k)]));

const text = (v, max) => (typeof v === "string" ? v.trim().slice(0, max) : "");
/** Câu báo lỗi, rỗng = mật khẩu dùng được. */
export function checkPassword(pw) {
  if (typeof pw !== "string" || pw.length < PW_MIN) return `Mật khẩu cần ít nhất ${PW_MIN} ký tự`;
  return pw.length > PW_MAX ? "Mật khẩu quá dài" : "";
}
/** Kiểm các trường có trong `b` và các trường bắt buộc `need`. Trả { error } hoặc { data } đã làm sạch (không gồm mật khẩu). */
export function checkInput(b, need = []) {
  const has = (k) => need.includes(k) || b[k] !== undefined, data = {};
  if (has("username")) {
    data.username = cleanUsername(b.username);
    if (!USERNAME.test(data.username)) return { error: "Tên tài khoản gồm 3 đến 30 ký tự: chữ không dấu, số, dấu chấm, gạch ngang, gạch dưới" };
  }
  if (has("name") && !(data.name = text(b.name, 80))) return { error: "Chưa có tên hiển thị" };
  if (has("email")) {
    if (b.email !== undefined && typeof b.email !== "string") return { error: "Email chưa đúng" };
    data.email = text(b.email, 190).toLowerCase();
    if (data.email && !EMAIL.test(data.email)) return { error: "Email chưa đúng" };
  }
  if (has("role")) {
    if (!KNOWN.includes(b.role)) return { error: "Vai không hợp lệ" };
    data.role = b.role;
  }
  if (has("password")) {
    const error = checkPassword(b.password);
    if (error) return { error };
  }
  if (b.rights !== undefined && (!b.rights || typeof b.rights !== "object" || Array.isArray(b.rights))) return { error: "Quyền không hợp lệ" };
  if (b.locked !== undefined && typeof b.locked !== "boolean") return { error: "Trạng thái khóa không hợp lệ" };
  return { data };
}

const hashPw = (pw, salt) => crypto.scryptSync(String(pw), salt, 32).toString("hex");
export function newPassword(pw) {
  const salt = crypto.randomBytes(16).toString("hex");
  return { salt, hash: hashPw(pw, salt) };
}
export function samePassword(pw, a) {
  const x = Buffer.from(hashPw(pw, a.salt)), y = Buffer.from(String(a.hash));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

/**
 * Admin từ biến môi trường: { account, reset } cần lưu, {} khi không phải làm gì, { error } hoặc { warn }.
 * Admin đã có thì không đè mật khẩu, trừ khi reset.
 */
export function adminFromEnv(accounts, { user, password, email, reset }, newUid) {
  const all = Object.values(accounts), admins = all.filter((a) => a.role === "admin");
  const username = cleanUsername(user);
  if (admins.length && !reset) return {};
  if (!username) {
    if (admins.length) return { error: "KAMY_ADMIN_RESET=1 nhưng chưa đặt KAMY_ADMIN_USER" };
    return { warn: "Chưa có tài khoản admin: đặt KAMY_ADMIN_USER, KAMY_ADMIN_PASSWORD, KAMY_ADMIN_EMAIL rồi chạy lại server." };
  }
  if (!USERNAME.test(username)) return { error: "KAMY_ADMIN_USER không đúng dạng tên tài khoản" };
  const bad = checkPassword(password);
  if (bad) return { error: "KAMY_ADMIN_PASSWORD: " + bad };
  if (!EMAIL.test(email)) return { error: "KAMY_ADMIN_EMAIL chưa đúng" };
  const same = all.find((a) => a.username === username);
  if (same && same.role !== "admin") return { error: `KAMY_ADMIN_USER=${username} đang là tài khoản thường, chọn tên khác` };
  const old = same || admins[0];
  return { reset: !!old, account: { uid: old?.uid || newUid(), name: old?.name || "Admin", at: old?.at || Date.now(), by: old?.by || "", username, email, role: "admin", locked: false, ...newPassword(password) } };
}
