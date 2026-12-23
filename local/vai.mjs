/*
 * Gắn app Kamy vải (thư mục vai/) vào Kamyhome ở đường dẫn /vai/ (CR-037). Dữ liệu, ảnh, sao lưu của hai bên tách hẳn;
 * chỉ dùng chung tài khoản và phiên đăng nhập của Kamyhome. Bán vải hỏng hoặc chưa bật thì Kamyhome vẫn chạy.
 * Bật bằng biến môi trường: VAI_MYSQL_DATABASE (kèm VAI_MYSQL_USER, VAI_MYSQL_PASSWORD, tùy chọn VAI_MYSQL_HOST, VAI_MYSQL_PORT),
 * hoặc VAI_DB=file khi chạy trên máy.
 */
import path from "node:path";

export const BASE = "/vai";
const v = (env, k) => String(env[k] ?? "").trim();

/** Cấu hình phần Bán vải: null khi chưa bật, { error } khi khai sai, không thì { cfg }. */
export function vaiConfig(env, dataDir) {
  const file = v(env, "VAI_DB") === "file", name = v(env, "VAI_MYSQL_DATABASE");
  if (!file && !name) return null;
  const dir = path.join(dataDir, "vai"), base = { auth: "password", prod: v(env, "KAMY_ENV") === "production", noindex: v(env, "KAMY_NOINDEX") === "1", dataDir: dir, admin: {} };
  if (file) return base.prod ? { error: "Production không dùng được VAI_DB=file" } : { cfg: { ...base, db: "file" } };
  const host = v(env, "VAI_MYSQL_HOST") || v(env, "MYSQL_HOST") || v(env, "DB_HOST") || "127.0.0.1", port = v(env, "VAI_MYSQL_PORT") || v(env, "MYSQL_PORT") || v(env, "DB_PORT") || "3306";
  if (!v(env, "VAI_MYSQL_USER") || !v(env, "VAI_MYSQL_PASSWORD")) return { error: "Thiếu VAI_MYSQL_USER hoặc VAI_MYSQL_PASSWORD" };
  // Hai app cùng có bảng docs, sessions: chung database là lẫn dữ liệu, chỉ xét tên để không lọt khi máy chủ khai hai kiểu.
  if (name.toLowerCase() === (v(env, "MYSQL_DATABASE") || v(env, "DB_NAME")).toLowerCase()) return { error: "VAI_MYSQL_DATABASE phải khác database của Kamyhome" };
  return { cfg: { ...base, db: "mysql", mysql: { MYSQL_HOST: host, MYSQL_PORT: port, MYSQL_DATABASE: name, MYSQL_USER: v(env, "VAI_MYSQL_USER"), MYSQL_PASSWORD: env.VAI_MYSQL_PASSWORD } } };
}

const page = (t) => `<!DOCTYPE html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bán vải</title>
<body style="font:17px system-ui,sans-serif;max-width:460px;margin:15vh auto;padding:0 20px;line-height:1.5"><p>${t}</p><p><a href="/logout">Đăng xuất</a></p>`;

/**
 * @param {object|null} conf kết quả vaiConfig
 * @param {object} host { who(req), get(uid), list(), sid(req), home(uid) }; xem taoApp trong vai/server/app.mjs
 */
export function moVai(conf, host) {
  let app = null, state = conf?.cfg ? "connecting" : "off";
  if (conf?.error) console.error("Phần Bán vải không bật:", conf.error);
  const start = async () => {
    try {
      const { taoApp } = await import("../vai/server/app.mjs");
      app = await taoApp(conf.cfg, { ...host, base: BASE });
      state = "on";
      console.log("Phần Bán vải đang chạy ở " + BASE + "/");
    } catch (e) { state = "error"; console.error("Phần Bán vải không chạy được:", e.message); }
  };
  if (conf?.cfg) setImmediate(start);
  const api = (p) => p.startsWith("/api/") || p.startsWith("/_blob/");
  return {
    get state() { return state; },
    get on() { return state === "on"; },
    /** Yêu cầu có đường dẫn bắt đầu bằng /vai. hasSession: đang đăng nhập Kamyhome, dù có được vào Bán vải hay không. */
    async route(req, res, url, hasSession) {
      const json = (s, error) => { res.writeHead(s, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }); res.end(JSON.stringify({ error })); };
      const go = (to) => { res.writeHead(302, { Location: to, "Cache-Control": "no-store" }); res.end(); };
      const html = (s, t) => { res.writeHead(s, { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }); res.end(page(t)); };
      if (url.pathname === BASE) return go(BASE + "/");
      const p = url.pathname.slice(BASE.length), a = host.who(req);
      if (!a) return api(p) ? json(hasSession ? 403 : 401, hasSession ? "permission-denied" : "session_expired") : go("/");
      if (!app) {
        const t = state === "off" ? "Phần Bán vải chưa được bật." : state === "error" ? "Phần Bán vải đang gặp lỗi, báo quản trị." : "Phần Bán vải đang kết nối dữ liệu, tải lại trang sau ít phút.";
        return api(p) ? json(503, "unavailable") : html(503, t + (host.home(a.uid) ? ' <a href="/">Về Sản xuất quần áo / bán hàng</a>' : ""));
      }
      req.url = p + url.search;
      return app.handle(req, res);
    },
    sync: (by) => (app ? app.syncStaff(by).catch((e) => console.error("Chưa đồng bộ được tài khoản sang Bán vải:", e.message)) : undefined),
    kick: (uid) => app?.kick(uid),
    kickToken: (t) => app?.kickToken(t),
    close: async () => { await app?.close(); },
  };
}
