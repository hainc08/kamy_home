/*
 * Luật tài khoản và vai trò (docs/spec/00 mục 3, docs/spec/06 mục 6.1–6.2). Hàm thuần, server và lệnh reset-password dùng chung.
 * Bản ghi accounts/{uid}: { user, name, email, role, locked, at, by, pwAt? }. Mật khẩu nằm ở bảng users, không bao giờ ở đây.
 * Bảng users: khóa là email với Admin và tài khoản cũ, là "u:<uid>" với tài khoản tạo mới. Chỉ khóa email mới so với OWNER_EMAILS,
 * nên khai email nào khi tạo tài khoản cũng không thành Admin được.
 */
export const ROLES = { admin: "Admin", shop: "Chủ shop", sales: "Bán hàng", stock: "Thủ kho", prod: "Quản lý sản xuất", acct: "Kế toán", branch: "Cửa hàng chi nhánh", cut: "Nhân viên cắt", ship: "Nhân viên giao", fab: "Chỉ Bán vải" };
export const MEMBER = ["sales", "stock", "prod", "acct", "branch", "cut", "ship"];
export const WORKER = ["cut", "ship"]; // chỉ dùng trang việc của mình, không vào app
// CR-037: "fab" chỉ vào phần Bán vải (/vai/), không là thành viên của Kamyhome. accounts/{uid}.vai: vai trò bên Bán vải, trống là không được vào.
export const NO_STAFF = [...WORKER, "fab"]; // vai trò không có dòng quyền staff/{uid}
export const VAI_ROLES = ["owner", "manager", "accountant", "stock", "sales", "viewer", "cutter", "shipper"];

export const RIGHT_KEYS = ["p_view", "p_add", "p_edit", "p_del", "p_cost", "s_in", "s_ret", "s_out", "s_rets", "s_pick", "m_view", "m_edit", "m_done", "m_pay",
  "i_view", "i_edit", "k_view", "k_edit", "k_del", "k_pay", "o_view", "o_edit", "o_cancel", "y_del", "r_view", "r_profit", "c_view", "c_send", "x_pdf", "x_tem", "x_ai", "a_staff", "h_view", "t_ok", "b_price", "b_in", // b_price: đổi giá bán ở chi nhánh (CR-008); b_in: chi nhánh nhập hàng nhà cung cấp (CR-009), mặc định chỉ Chủ shop
  "f_edit", "j_give", "s_count", "s_price", "s_pickok", "y_fund", "y_draw", "d_del", "l_cong"]; // l_cong: chấm công (CR-077); tách từ quyền cũ (CR-031), xem SPLIT
// Giống vai trò mẫu trong app (ROLE_R, index.html).
const COMMON = ["p_view", "s_out", "s_rets", "s_pick", "b_price", "s_price", "s_pickok", "o_view", "o_edit", "c_view", "c_send", "x_pdf", "x_tem", "x_ai"];
const TEMPLATE = {
  shop: RIGHT_KEYS,
  sales: [...COMMON, "p_cost", "k_view"],
  stock: [...COMMON, "p_add", "p_edit", "p_del", "s_in", "s_ret", "m_view", "m_edit", "m_done", "j_give", "s_count", "d_del", "l_cong"],
  branch: [...COMMON, "s_ret", "o_cancel", "y_del", "k_view", "k_edit", "k_pay", "r_view", "r_profit"], // CR-009: đủ việc của một shop ở chi nhánh mình
  prod: ["p_view", "m_view", "m_edit", "m_done", "m_pay", "f_edit", "j_give", "d_del", "c_view", "c_send", "x_pdf", "x_tem", "x_ai"],
  acct: ["p_view", "p_cost", "m_view", "m_pay", "i_view", "i_edit", "k_view", "k_edit", "k_pay", "o_view", "r_view", "r_profit", "y_fund", "c_view", "c_send", "x_pdf", "x_ai", "l_cong"],
};
// Quyền tách ra ở CR-031. Bản ghi chưa có khóa thì theo quyền cũ, để không ai mất hay thêm việc. App có bảng y hệt ở HTML_FIXES quyen_tach.
export const SPLIT = {
  f_edit: (r) => r.i_edit, s_count: (r) => r.p_edit, s_price: (r) => r.s_out, s_pickok: (r) => r.s_out || r.s_in, y_fund: (r) => r.r_view, d_del: (r) => r.i_edit || r.m_edit,
  j_give: (r, role) => role === "shop" || role === "stock", y_draw: (r, role) => role === "shop" && r.i_edit, b_in: (r, role) => role === "shop" && r.s_in, l_cong: (r, role) => r.i_edit || role === "stock",
};
export const fillRights = (r, role) => ({ ...r, ...Object.fromEntries(Object.entries(SPLIT).filter(([k]) => !Object.hasOwn(r, k)).map(([k, f]) => [k, !!f(r, role)])) });
// Bộ quyền hợp lệ của một vai trò. Không truyền rights: lấy vai trò mẫu. a_staff do vai trò quyết định, không ai tích được.
export function cleanRights(role, rights) {
  if (rights) rights = fillRights(rights, role);
  const r = Object.fromEntries(RIGHT_KEYS.map((k) => [k, rights ? Object.hasOwn(rights, k) && !!rights[k] : (TEMPLATE[role] || []).includes(k)]));
  if (rights && !Object.hasOwn(rights, "b_price")) r.b_price = !!rights.s_out; // bản ghi trước CR-008: theo quyền bán hàng
  r.p_view = true;
  r.a_staff = role === "shop";
  if (role !== "shop") r.y_draw = false; // rút tiền chỉ Admin, Chủ shop (CR-025)
  return r;
}
// Bản ghi staff/{uid} như app tự ghi (recSet): rights kèm levels, perms của đời cũ. rv: quyền của Chủ shop đã đặt theo CR-023;
// bản ghi Chủ shop chưa có rv là từ trước, có thể thiếu khóa, nên được coi là đủ quyền (server đặt lại lúc khởi động).
export function staffDoc(r, now = Date.now()) {
  const lv = {
    products: r.p_add || r.p_edit || r.p_del ? "edit" : "view", stockin: r.s_in || r.s_ret ? "edit" : "none", stockout: r.s_out || r.s_rets ? "edit" : "none",
    partners: r.k_edit || r.k_del || r.k_pay ? "edit" : r.k_view ? "view" : "none", orders: r.o_view ? "view" : "none",
    reports: r.r_view ? "view" : "none", chat: r.c_send ? "edit" : r.c_view ? "view" : "none",
  };
  const perms = Object.fromEntries(["products", "stockin", "stockout", "partners"].map((k) => [k, lv[k] === "edit"]));
  return { rights: r, levels: lv, perms, updatedAt: now, ...(r.a_staff ? { rv: 1 } : {}) };
}
// Người sửa (has: quyền họ đang có) chỉ cấp được quyền của chính mình, trừ quyền người kia đã có sẵn. Trả quyền đầu tiên vượt quá, "" nếu không.
export const overGrant = (rights, old, has) => RIGHT_KEYS.find((k) => k !== "p_view" && k !== "a_staff" && rights[k] && !old?.[k] && !has(k)) || "";

export const normUser = (s) => String(s ?? "").trim().toLowerCase();
const USER_RE = /^[a-z0-9][a-z0-9._]{1,31}$/;
// Trả "" nếu hợp lệ, không thì trả câu báo lỗi.
export const checkUser = (s) => (USER_RE.test(s) ? "" : "Tài khoản gồm 2–32 ký tự: chữ thường không dấu, số, dấu _ hoặc dấu chấm");
export const checkEmail = (s) => (s.length <= 180 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) ? "" : "Email không hợp lệ");
export function checkPw(pw, user) {
  if (typeof pw !== "string" || pw.length < 6) return "Mật khẩu cần ít nhất 6 ký tự";
  if (pw.length > 200) return "Mật khẩu quá dài";
  return pw.toLowerCase() === user ? "Mật khẩu không được trùng tên tài khoản" : "";
}

/* Tài khoản đăng nhập bằng email từ trước: đặt tên bằng phần trước @, giữ uid, mật khẩu, quyền. Chỉ trả về phần cần ghi thêm. */
export function migrateAccounts({ users, docs, ownerEmails, now = Date.now() }) {
  const have = docs.accounts || {}, accounts = {}, staff = {}, dropInvites = [];
  const taken = new Set(Object.values(have).map((a) => a.user));
  const isOwner = (e) => ownerEmails.includes(e);
  const todo = Object.entries(users).filter(([key, x]) => key.includes("@") && !have[x.uid]).sort((a, b) => isOwner(b[0]) - isOwner(a[0]));
  for (const [email, x] of todo) {
    const base = (email.split("@")[0].toLowerCase().replace(/[^a-z0-9._]/g, "").replace(/^[._]+/, "").slice(0, 28) || "tk").padEnd(2, "0");
    let user = base;
    for (let n = 2; taken.has(user); n++) user = base + n;
    taken.add(user);
    let st = docs.staff?.[x.uid];
    const iv = docs.invites?.[email];
    if (iv && !isOwner(email)) {
      if (!st) st = staff[x.uid] = { rights: iv.rights || {}, ...(iv.levels ? { levels: iv.levels } : {}), ...(iv.perms ? { perms: iv.perms } : {}), updatedAt: now };
      dropInvites.push(email);
    }
    const r = st?.rights || {};
    const role = isOwner(email) ? "admin" : r.a_staff ? "shop" : r.s_in ? "stock" : "sales";
    accounts[x.uid] = { user, name: x.name || docs.members?.[x.uid]?.name || user, email, role, locked: role !== "admin" && !st, at: now, by: "" };
  }
  return { accounts, staff, dropInvites };
}
