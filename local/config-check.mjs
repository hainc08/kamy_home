/*
 * Kiểm biến môi trường lúc server khởi động. Lỗi (errors) thì server không chạy; cảnh báo (warnings) chỉ in ra.
 * Production (KAMY_ENV=production): bắt buộc đăng nhập thật, chỉ người được mời đăng ký, có email chủ shop,
 * dùng MySQL và thư mục dữ liệu ngoài thư mục code (BR-AU-04, BR-AU-07, docs/spec/00-tong-quan.md mục 7).
 */
// Giá trị server thật sự dùng: biến môi trường, thiếu thì lấy từ local/config.json (auth, signup, db).
export function effectiveEnv(env, config = {}) {
  return { ...env, KAMY_AUTH: env.KAMY_AUTH || config.auth || "", KAMY_SIGNUP: env.KAMY_SIGNUP || config.signup || "", KAMY_DB: env.KAMY_DB || config.db || "mysql" };
}

export function checkConfig(env) {
  const errors = [], warnings = [];
  const v = (k) => String(env[k] ?? "").trim();
  if (v("KAMY_ENV") === "production") {
    if (v("KAMY_AUTH") === "none") errors.push("Production không được đặt KAMY_AUTH=none (ai vào cũng là chủ shop)");
    if (v("KAMY_SIGNUP") !== "invite") errors.push("Production phải đặt KAMY_SIGNUP=invite (chỉ người được mời mới đăng ký)");
    if (!v("OWNER_EMAILS")) errors.push("Production phải đặt OWNER_EMAILS (email chủ shop)");
    if (v("KAMY_DB") !== "mysql") errors.push("Production phải đặt KAMY_DB=mysql");
    if (!v("KAMY_DATA_DIR")) errors.push("Production phải đặt KAMY_DATA_DIR (thư mục ảnh, sao lưu ngoài thư mục code)");
  }
  if (v("KAMY_AUTH") === "none" && v("KAMY_NOINDEX") !== "1")
    warnings.push("KAMY_AUTH=none mà chưa đặt KAMY_NOINDEX=1: bản demo không đăng nhập có thể bị Google index");
  return { errors, warnings };
}
