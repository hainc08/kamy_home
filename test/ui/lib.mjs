// Bộ chạy test giao diện: server tạm (file, thư mục tạm) + Chrome headless qua CDP. Không phụ thuộc gói ngoài.
// Chỉ khi test, trang được chèn window.__ev để đọc biến và hàm bên trong khối script của app; server không đổi.
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { startServer, tmpDir, seedUsers, newPw, setPin } from "../helpers.mjs";
import { injectHook } from "../../vai/test/helpers/moc.mjs";
export const PW = newPw(); // mật khẩu Admin của lần chạy này
export const PIN = "2468"; // mật mã thử, page.js tự điền khi hộp hỏi hiện (trừ khi ca đặt window.__pinTay)

const CHROME = process.env.CHROME || ["C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"].find((f) => fs.existsSync(f));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
export const PHONE = { width: 390, height: 844, deviceScaleFactor: 1, mobile: true };
export const PC = { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false };
const HELPERS = ["./page.js", "./flows.js"].map((f) => fs.readFileSync(new URL(f, import.meta.url), "utf8")).join("\n");

export async function openChrome() {
  const dir = tmpDir("kh-ui-chrome-");
  const ch = spawn(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", "--remote-debugging-port=0", `--user-data-dir=${dir}`, "about:blank"], { stdio: "ignore" });
  const pf = path.join(dir, "DevToolsActivePort");
  for (let i = 0; i < 150 && !(fs.existsSync(pf) && fs.readFileSync(pf, "utf8").includes("\n")); i++) await sleep(100);
  const [port, wsPath] = fs.readFileSync(pf, "utf8").split("\n");
  const ws = new WebSocket(`ws://127.0.0.1:${port}${wsPath}`);
  await new Promise((r, j) => { ws.onopen = r; ws.onerror = j; });
  let n = 0; const wait = new Map(), subs = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id) { const w = wait.get(m.id); wait.delete(m.id); m.error ? w.j(new Error(m.error.message)) : w.r(m.result); }
    else subs.get(m.sessionId)?.(m);
  };
  const send = (method, params = {}, sessionId) => new Promise((r, j) => { const id = ++n; wait.set(id, { r, j }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  return {
    // Mỗi trang một hồ sơ riêng (cookie, localStorage riêng) như một máy khác.
    async page(base, { vp = PHONE, hash = "", init = "", cookie = "" } = {}) {
      const { browserContextId } = await send("Target.createBrowserContext");
      const { targetId } = await send("Target.createTarget", { url: "about:blank", browserContextId });
      const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
      const S = (m, p) => send(m, p, sessionId);
      const pg = { errors: [], dialogs: [], S, base };
      subs.set(sessionId, (m) => {
        if (m.method === "Runtime.exceptionThrown") { const d = m.params.exceptionDetails; pg.errors.push((d.exception?.description || d.text).slice(0, 300)); }
        if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") pg.errors.push(m.params.args.map((a) => a.value ?? a.description).join(" ").slice(0, 300));
        if (m.method === "Page.javascriptDialogOpening") { pg.dialogs.push(m.params.message); S("Page.handleJavaScriptDialog", { accept: true }); }
        if (m.method === "Fetch.requestPaused") (async () => {
          const { requestId, request } = m.params;
          try {
            const { body } = await S("Fetch.getResponseBody", { requestId });
            if (request.url === base + "/vai/app.js") return await S("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: [{ name: "Content-Type", value: "text/javascript; charset=utf-8" }], body: Buffer.from(injectHook(Buffer.from(body, "base64").toString("utf8"))).toString("base64") }); // móc window.__kamy của phần Bán vải
            const html = Buffer.from(body, "base64").toString("utf8").replace("<script>\n{\n", "<script>\n{\nwindow.__ev=c=>eval(c);");
            await S("Fetch.fulfillRequest", { requestId, responseCode: 200, responseHeaders: [{ name: "Content-Type", value: "text/html; charset=utf-8" }], body: Buffer.from(html).toString("base64") });
          } catch { S("Fetch.continueRequest", { requestId }).catch(() => {}); }
        })();
      });
      await Promise.all([S("Runtime.enable"), S("Page.enable"), S("Fetch.enable", { patterns: ["/", "/viec/cat*", "/vai/app.js"].map((x) => ({ urlPattern: base + x, requestStage: "Response" })) }),
        S("Emulation.setDeviceMetricsOverride", vp), S("Page.addScriptToEvaluateOnNewDocument", { source: init + ";\n" + HELPERS })]);
      await S("Network.enable"); await S("Network.setCacheDisabled", { cacheDisabled: true }); await S("Network.setBlockedURLs", { urls: ["*fonts.googleapis.com*", "*fonts.gstatic.com*"] }); // phông chữ ngoài làm trang chờ mạng
      if (cookie) await S("Network.setCookie", { name: cookie.split("=")[0], value: cookie.split("=").slice(1).join("="), url: base });
      pg.run = async (fn, ...args) => {
        const src = typeof fn === "function" ? `(${fn})(${args.map((a) => JSON.stringify(a)).join(",")})` : fn;
        const r = await S("Runtime.evaluate", { expression: src, awaitPromise: true, returnByValue: true });
        if (r.exceptionDetails) throw new Error("[trang] " + (r.exceptionDetails.exception?.description || r.exceptionDetails.exception?.value || r.exceptionDetails.text).toString().slice(0, 2500));
        return r.result.value;
      };
      pg.ev = (code) => pg.run(`Promise.resolve(__ev(${JSON.stringify(code)}))`);
      pg.goto = async (url = "/" + hash) => { await S("Page.navigate", { url: base + url }); for (let i = 0; i < 150; i++) { if (await pg.run("!!window.T&&document.readyState!=='loading'&&location.origin!=='null'&&(!!window.__ev||!!document.documentElement.dataset.kpPage)").catch(() => false)) return; await sleep(60); } throw new Error("trang không nạp"); };
      pg.ready = () => pg.run(async () => { await T.until(() => { try { return __ev("!!db") && (T.vis(document.querySelector("#nav")) || (document.body.classList.contains("bronly") && document.querySelector("#ov").classList.contains("on"))); } catch { return false; } }, 15000, "app sẵn sàng"); await T.sl(250); });
      pg.open = async () => { await pg.goto(); await pg.ready(); return pg; };
      pg.shot = async (file) => { const r = await S("Page.captureScreenshot", { format: "png" }); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(r.data, "base64")); };
      pg.vp = (v) => S("Emulation.setDeviceMetricsOverride", v);
      pg.close = () => send("Target.closeTarget", { targetId }).catch(() => {});
      return pg;
    },
    async close() { try { await send("Browser.close"); } catch {} ch.kill(); },
  };
}

// Server tạm + cách đọc dữ liệu thật server đã lưu (file JSON), không qua bộ nhớ của trang.
// files {coll:{id:data}}: ghi sẵn vào thư mục dữ liệu trước khi server chạy (dùng khi dữ liệu lớn).
export async function env({ auth = "none", extra = {}, files, noPin } = {}) {
  const dir = tmpDir();
  if (files) { fs.mkdirSync(path.join(dir, "db"), { recursive: true }); for (const [c, m] of Object.entries(files)) fs.writeFileSync(path.join(dir, "db", c + ".json"), JSON.stringify(m)); }
  if (extra.OWNER_EMAILS) seedUsers(dir, extra.OWNER_EMAILS.split(",").map((email) => ({ email, pw: PW })));
  const o = { dir, env: { KAMY_AUTH: auth, KAMY_NOINDEX: "1", ...extra } };
  const srv = await startServer(o).catch(() => startServer(o)); // trùng cổng ngẫu nhiên thì thử lại một lần
  let cur = srv;
  const s = {
    ...srv,
    raw: async (p, body, cookie) => { const r = await fetch(srv.base + p, { method: "POST", headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body) }); return { status: r.status, body: await r.json().catch(() => ({})) }; },
    // Cần mật mã và lý do thì tự xin vé rồi gửi lại: ca nào kiểm chính việc chặn thì dùng s.raw.
    post: async (p, body, cookie) => {
      const r = await s.raw(p, body, cookie); if (r.status !== 428) return r;
      const t = await s.raw("/api/pin/ticket", { pin: PIN, reason: "Test" }, cookie); if (t.status !== 200) throw new Error("xin vé: " + t.body.error);
      return s.raw(p, { ...body, act: { ...body.act, tk: t.body.ticket } }, cookie);
    },
    restart: async () => { await cur.stop(); cur = await startServer({ ...o, port: srv.port }); }, // cùng cổng, cùng dữ liệu
    stop: () => cur.stop(),
    all: (c) => { try { return JSON.parse(fs.readFileSync(path.join(srv.dir, "db", c + ".json"), "utf8")); } catch { return {}; } },
    list: (c) => Object.entries(s.all(c)).map(([id, d]) => ({ id, ...d })),
    // Dữ liệu mẫu là dữ liệu có từ trước: nạp như Admin nạp sao lưu (bulk), luật chỉ áp cho lần lập phiếu mới (CR-033)
    seed: async (cols) => { for (const [c, m] of Object.entries(cols)) for (const [id, data] of Object.entries(m)) { const r = await s.post("/api/set", { c, id, data, bulk: true }); if (r.status !== 200) throw new Error(`seed ${c}/${id}: ${r.status}`); } },
  };
  if (extra.KAMY_GUARD === "on" && auth === "none" && !noPin) await setPin(srv.base, "", PIN);
  return s;
}
