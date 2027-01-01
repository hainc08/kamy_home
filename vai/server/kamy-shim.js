/*
 * kamy-shim.js – bản chạy trên máy (server.mjs), tạo window.claude cho app Kamy vải.
 * db: giống Firestore (collection/doc/set/get/delete/orderBy/onSnapshot), đồng bộ qua /api/events.
 * user: đăng nhập tên tài khoản + mật khẩu; accounts: quản lý tài khoản (admin, chủ shop).
 * sample (AI): tắt (trả null) – app tự ẩn/báo chức năng AI.
 */
(function () {
  "use strict";
  const BASE = window.VAI_BASE || ""; // "/vai" khi gắn vào Kamyhome (CR-037): đăng nhập bằng tài khoản Kamyhome
  const ORIGIN = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const err = (code, msg) => Object.assign(new Error(msg || code), { code });
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const newId = () => {
    const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    const b = crypto.getRandomValues(new Uint8Array(20));
    return Array.from(b, (x) => a[x % a.length]).join("");
  };

  /* ---------- đăng nhập ---------- */
  /** again: phiên vừa hết lúc đang làm (CR-023): khung nằm chồng lên app, phần đang gõ giữ nguyên */
  function loginForm(again) {
    return new Promise((resolve) => {
      const show = () => {
        const w = document.createElement("div");
        w.style.cssText = "position:fixed;inset:0;z-index:99999;background:" + (again ? "#0008" : "#f4f1ec") + ";display:flex;align-items:center;justify-content:center;font:16px system-ui,sans-serif";
        w.innerHTML =
          '<form style="background:#fff;padding:28px;border-radius:14px;box-shadow:0 6px 30px #0002;width:min(360px,92vw);display:grid;gap:12px">' +
          (again ? '<h2 style="margin:0 0 4px">Phiên đăng nhập đã hết</h2><p style="margin:0;color:#444">Đăng nhập lại để lưu tiếp. Phần đang làm vẫn giữ nguyên.</p>' : '<h2 style="margin:0 0 4px">Kamy vải – đăng nhập</h2>') +
          '<input name="username" placeholder="Tên tài khoản" aria-label="Tên tài khoản" required autocomplete="username" autocapitalize="none" spellcheck="false" style="padding:10px;font-size:16px;min-height:46px;box-sizing:border-box">' +
          '<input name="password" type="password" placeholder="Mật khẩu" aria-label="Mật khẩu" required autocomplete="current-password" style="padding:10px;font-size:16px;min-height:46px;box-sizing:border-box">' +
          '<button style="padding:11px;font-size:16px;min-height:46px;background:#2d6a4f;color:#fff;border:0;border-radius:8px">Đăng nhập</button>' +
          '<small style="color:#666">Quên mật khẩu thì báo chủ shop hoặc admin.</small>' +
          '<div class="e" style="color:#b00020"></div></form>';
        const f = w.querySelector("form");
        f.onsubmit = async (ev) => {
          ev.preventDefault();
          const fd = Object.fromEntries(new FormData(f));
          const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(BASE ? { user: fd.username, password: fd.password } : fd) }).catch(() => null);
          const b = r ? await r.json().catch(() => ({})) : { error: "Mất kết nối, thử lại" };
          if (!r || !r.ok) { w.querySelector(".e").textContent = b.error || "Không đăng nhập được"; return; }
          w.remove(); resolve();
        };
        document.body.appendChild(w);
      };
      if (document.body) show(); else document.addEventListener("DOMContentLoaded", show);
    });
  }
  async function getMe() {
    for (;;) {
      const r = await fetch(BASE + "/api/me", { cache: "no-store" });
      if (r.ok) return (window.VAI_ME = await r.json());
      if (BASE && r.status === 403) { location.href = "/"; await new Promise(() => {}); } // không được vào Bán vải
      await loginForm();
    }
  }
  const ready = getMe();
  let meUid = "", relog = null;
  ready.then((u) => { meUid = u.uid; });
  /** Phiên hết khi đang làm: hiện khung đăng nhập, không tải lại trang. Đăng nhập tài khoản khác thì tải lại. */
  function relogin() {
    return relog || (relog = (async () => {
      for (;;) {
        await loginForm(true);
        const r = await fetch(BASE + "/api/me", { cache: "no-store" }).catch(() => null);
        if (r && r.ok) { const u = await r.json(); if (u.uid !== meUid) { location.reload(); await new Promise(() => {}); } return; }
      }
    })().finally(() => { relog = null; }));
  }
  /* Kết nối máy chủ (CR-023): báo app bằng sự kiện "kamy-net"; mất quá 1,5 giây mới báo, tránh nháy. Mất rồi thì cứ 4 giây hỏi lại. */
  let netOn = true, netT = null, ping = null;
  const netEmit = () => dispatchEvent(new CustomEvent("kamy-net", { detail: { on: netOn } }));
  function setNet(on) {
    if (on) { clearTimeout(netT); netT = null; if (ping) { clearInterval(ping); ping = null; } if (!netOn) { netOn = true; netEmit(); } return; }
    if (!netOn || netT) return;
    netT = setTimeout(() => {
      netT = null; netOn = false; netEmit();
      ping = ping || setInterval(async () => { const r = await fetch(BASE + "/api/me", { cache: "no-store" }).catch(() => null); if (r && r.ok) { setNet(true); connect(); } }, 4000);
    }, 1500);
  }
  /** fetch có xử lý hết phiên: đăng nhập lại rồi gửi lại một lần */
  async function fetch401(go) {
    let r = await go().catch(() => null);
    if (r && r.status === 401) { await relogin(); r = await go().catch(() => null); }
    setNet(!!r);
    return r;
  }

  /* ---------- bộ nhớ đệm + realtime ---------- */
  let cache = {}; // bảng -> { id: data }
  let loaded = false;
  let loadedResolve;
  const loadedP = new Promise((r) => (loadedResolve = r));
  const listeners = new Set(); // { c, id?, order?, cb }
  const pending = new Set();
  let flushQ = false;
  function notify(c) {
    pending.add(c);
    if (flushQ) return;
    flushQ = true;
    setTimeout(() => {
      flushQ = false;
      const cs = new Set(pending); pending.clear();
      for (const l of [...listeners]) if (cs.has("*") || cs.has(l.c)) fire(l);
    }, 0);
  }
  const docSnap = (c, id) => {
    const d = cache[c] && cache[c][id];
    return { id, exists: d !== undefined, ref: docRef(c, id), data: () => clone(d), metadata: { fromCache: false, hasPendingWrites: false } };
  };
  function colSnap(c, order) {
    let ids = Object.keys(cache[c] || {});
    let docs = ids.map((id) => docSnap(c, id));
    if (order) {
      const [f, dir] = order, k = dir === "desc" ? -1 : 1;
      const v = (id) => (cache[c][id] || {})[f];
      docs.sort((a, b) => {
        const x = v(a.id), y = v(b.id);
        return x === y ? 0 : x === undefined ? 1 : y === undefined ? -1 : x < y ? -k : k;
      });
    }
    return { docs, size: docs.length, empty: !docs.length, forEach: (fn) => docs.forEach(fn), metadata: { fromCache: false, hasPendingWrites: false } };
  }
  function fire(l) {
    try { l.cb(l.id !== undefined ? docSnap(l.c, l.id) : colSnap(l.c, l.order)); } catch (e) { console.error(e); }
  }
  function listen(l) {
    listeners.add(l);
    if (loaded) setTimeout(() => listeners.has(l) && fire(l), 0);
    return () => listeners.delete(l);
  }

  /* Phiên bản từng bản ghi do server cấp. Máy khác đổi bản ghi trước mình thì server trả "conflict", không ghi đè. */
  let start = 0, vers = new Map(); // "bảng/id" -> phiên bản
  const verOf = (key) => vers.get(key) ?? start;
  const last = new Map(); // "bảng/id" -> lệnh ghi mới nhất chưa có trả lời
  const real = new Map(); // "bảng/id" -> bản đúng của server, trong lúc cache đang hiện bản vừa ghi
  const keyOf = (o) => o.c + "/" + o.id;
  const view = (o, data) => { const t = (cache[o.c] ||= {}); if (data === undefined) delete t[o.id]; else t[o.id] = data; };
  /** Nhận một thay đổi từ server (của máy khác hoặc của chính mình); bỏ qua nếu cũ hơn bản đang có. */
  function take(o) {
    const key = keyOf(o);
    if (!(o.v > verOf(key))) return;
    vers.set(key, o.v);
    const data = o.type === "set" ? o.data : undefined;
    if (last.has(key)) real.set(key, data); else { view(o, data); notify(o.c); }
  }

  let es = null, paused = false;
  function connect() {
    if (es) es.close();
    if (paused) return;
    es = new EventSource(BASE + "/api/events");
    es.addEventListener("snapshot", (e) => {
      const { $v, ...docs } = JSON.parse(e.data);
      cache = docs; start = $v.start; vers = new Map(Object.entries($v.docs));
      for (const [key, o] of last) { real.set(key, cache[o.c] && cache[o.c][o.id]); view(o, o.data); }
      if (!loaded) { loaded = true; loadedResolve(); }
      setNet(true);
      notify("*");
    });
    es.addEventListener("op", (e) => take(JSON.parse(e.data)));
    es.addEventListener("ops", (e) => JSON.parse(e.data).forEach(take));
    es.onerror = async () => {
      setNet(false);
      if (es.readyState !== EventSource.CLOSED) return; // trình duyệt tự kết nối lại
      const r = await fetch(BASE + "/api/me").catch(() => null);
      if (BASE && r && r.status === 403) location.href = "/";
      else if (r && r.status === 401) { setNet(true); await relogin(); connect(); }
      else setTimeout(connect, 3000);
    };
  }

  /* Các lệnh ghi gọi liền nhau (một lần bấm Lưu) đi chung một gói /api/batch: server ghi tất cả hoặc không ghi gì.
     Các gói gửi lần lượt. */
  const MSG = { "closed-day": "Ngày này đã chốt sổ, bấm Lưu lại rồi nhập mật mã", "held-stock": "Hàng này đang giữ cho khách khác, bấm Lưu lại rồi nhập mật mã", "giao-cut": "Vải chưa cắt xong, chưa giao được", "cat-real": "Số cắt thật phải lớn hơn 0", "cat-stock": "Cây vải không còn đủ số mét này, xem lại số cắt thật", "cat-who": "Người cắt này không còn dùng được, chọn người khác", "giao-to": "Chọn lại nơi nhận hàng của đơn", "giao-stock": "Cây vải không còn đủ số mét của đơn", "giao-chon": "Chọn người giao, hoặc Shop tự giao", "giao-who": "Người giao này không còn dùng được, chọn người khác", "giao-ship": "Chọn đơn vị vận chuyển cho cước", "giao-why": "Cần ghi lý do", "giao-zero": "Chưa giao cây nào. Không giao được thì xin hủy đơn", "fab-lock": "Mã vải đã có phiếu hoặc cây vải, không đổi được mã", "fab-del": "Không xóa được mẫu vải, chỉ dừng kinh doanh", "fab-stock": "Mã này còn hàng, đang chuyển hoặc khách đang giữ", "fab-off": "Mã vải này đã dừng kinh doanh, mở lại trước khi nhập", "dup-name": "Tên này đã có", "dup-code": "Mã vải này đã có", incomplete: "Phiếu chưa đủ tên hoặc giá", "sent-before": "Lần lưu trước đã vào sổ rồi. Xem lại danh sách trước khi lưu thêm", conflict: "Máy khác vừa thay đổi dữ liệu này. Mở lại rồi làm lại", "pin-required": "Cần nhập lại mật mã", "permission-denied": "Không có quyền ghi" };
  let group = null, sending = Promise.resolve();
  async function write(type, c, id, data, raw) {
    if (!loaded) await loadedP;
    const o = { type, c, id, data: type === "set" ? clone(data) : undefined, raw }, key = keyOf(o);
    o.after = last.get(key); // ghi nối tiếp lệnh trước của chính máy này
    o.fresh = !o.after && !(cache[c] && cache[c][id] !== undefined);
    if (!o.after) { o.base = verOf(key); real.set(key, cache[c] && cache[c][id]); }
    last.set(key, o);
    view(o, o.data);
    notify(c);
    if (!group) {
      const g = (group = { ops: [] });
      g.done = new Promise((r) => setTimeout(r, 0)).then(() => { group = null; return (sending = sending.then(() => send(g.ops))); });
    }
    group.ops.push(o);
    const e = await group.done;
    if (e) throw err(e, MSG[e] || "Không lưu được, kiểm tra server");
  }
  /* Không có trả lời chưa chắc là chưa ghi (LT-009). Mỗi gói có mã riêng: gửi lại đúng gói đó, server chỉ ghi một lần.
     Vẫn không được thì nhớ gói (lost), lần ghi sau hỏi server trước; gói đã vào sổ mà người dùng bấm Lưu lại y hệt thì báo, không ghi đôi. */
  const LOST = "kv_goi_treo", WAIT = [300, 700, 1500, 3000];
  let lost = null, twice = "";
  try { lost = JSON.parse(sessionStorage.getItem(LOST) || "null"); } catch {}
  const setLost = (x) => { lost = x; try { x ? sessionStorage.setItem(LOST, JSON.stringify(x)) : sessionStorage.removeItem(LOST); } catch {} };
  /* Dấu của một gói để nhận ra "lưu lại y hệt". Phiếu mới: loại, người, tiền, từng dòng hàng (không kể cây nào, vì lần sau máy có thể cắt cây khác);
     không có phiếu thì các khoản tiền, phần giữ hàng mới; còn lại so cả nội dung, bản ghi có sẵn thì kèm mã. */
  const sigOf = (ops) => {
    const all = ops.filter((o) => o.c !== "logs"), add = (...t) => all.filter((o) => o.fresh && o.data && t.includes(o.c));
    const pick = (x, ks) => ks.map((k) => x?.[k] ?? "");
    const slips = add("moves", "deliv"), money = add("payments", "expenses", "holds", "funds");
    if (slips.length) return JSON.stringify(slips.map((o) => [o.c, ...pick(o.data, ["type", "partner", "to", "total"]), (o.data.lines || []).map((l) => pick(l, ["fab", "color", "qty", "price", "roll", "from"]))]));
    if (money.length) return JSON.stringify(money.map((o) => [o.c, ...pick(o.data, ["partner", "dir", "cat", "kind", "acc", "method", "amount", "note", "lines"])]));
    return JSON.stringify(all.map((o) => { const { at, no, ...d } = o.data || {}; return [o.type, o.c, o.fresh ? "" : o.id, d]; }));
  };
  /** Gửi một yêu cầu tới khi có trả lời của server; null khi mất mạng. */
  async function post(body, waits) {
    for (let i = 0; ; i++) {
      const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000); // server không trả lời: coi như mất mạng, gửi lại
      const r = await fetch(BASE + "/api/batch", { signal: stop.signal, method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(i ? { ...body, again: 1 } : body) }).catch(() => null);
      const b = r ? await r.json().catch(() => null) : null;
      clearTimeout(t);
      if (r && r.status === 401) { setNet(true); await relogin(); i--; continue; } // hết phiên: đăng nhập lại rồi gửi đúng gói đó
      if (b && typeof b === "object") { setNet(true); return { ok: r.ok, b }; }
      setNet(false);
      if (i >= waits.length) return null;
      await new Promise((ok) => setTimeout(ok, waits[i]));
    }
  }
  /** Gửi một gói; trả mã lỗi hoặc "" khi xong. */
  async function send(ops) {
    let code = ops.some((o) => o.after && (o.after.failed || o.after.blind)) ? "conflict" : "", v = [], again = false;
    if (!code && lost) {
      const r = await post({ rid: lost.rid, check: 1, probe: lost.probe }, WAIT.slice(0, 2));
      if (!r) code = "unavailable";
      else if (r.ok) { if (!r.b.none) { twice = lost.sig; connect(); } setLost(null); }
      else if (r.b.error === "session_expired") code = r.b.error;
      else setLost(null); // server trả lời dứt khoát: không giữ gói treo, kẻo chặn mọi lần lưu sau
    }
    if (!code && twice) { if (twice === sigOf(ops)) code = "sent-before"; if (code || ops.some((o) => o.c !== "logs")) twice = ""; }
    if (!code) {
      const isNew = ops.find((o) => o.type === "set" && o.fresh), rid = newId();
      const r = await post({ rid, probe: isNew ? [isNew.c, isNew.id] : undefined, ops: ops.map((o) => ({ type: o.type, c: o.c, id: o.id, data: o.data, raw: o.raw, base: !o.after ? o.base : ops.includes(o.after) ? undefined : o.after.v })), origin: ORIGIN }, WAIT);
      if (!r) { code = "unavailable"; setLost({ rid, probe: isNew ? [isNew.c, isNew.id] : undefined, sig: sigOf(ops) }); }
      else if (r.ok) { again = !r.b.v; v = r.b.v || []; for (const [i, x] of Object.entries(r.b.d || {})) ops[i].data = x; }
      else code = r.b.error || "unavailable";
    }
    ops.forEach((o, i) => { o.failed = !!code; o.blind = again; o.v = v[i]; if (!code) take(o); });
    for (const o of ops) {
      const key = keyOf(o);
      if (last.get(key) !== o) continue; // còn lệnh ghi sau, chờ lệnh đó
      const now = real.get(key);
      last.delete(key); real.delete(key);
      if (now !== o.data) { view(o, now); notify(o.c); }
    }
    if (code) for (const o of ops) notify(o.c); // app đã sửa tạm biến của nó: vẽ lại theo bản đúng
    if (code === "conflict" || again) connect(); // có thể đã lỡ sự kiện: tải lại toàn bộ
    return code;
  }

  function docRef(c, id) {
    return {
      id, path: c + "/" + id,
      set: (data, opt) => write("set", c, id, data, opt && opt.raw ? true : undefined), // raw: khôi phục sao lưu, không kiểm trùng (chỉ admin)
      delete: (opt) => write("del", c, id, undefined, opt && opt.raw ? true : undefined), // raw: xóa toàn bộ dữ liệu (chỉ admin)
      get: async () => { await loadedP; return docSnap(c, id); },
      onSnapshot: (cb, ecb) => listen({ c, id, cb, ecb }),
    };
  }
  function query(c, order) {
    return {
      id: c,
      orderBy: (f, dir) => query(c, [f, dir || "asc"]),
      onSnapshot: (cb, ecb) => listen({ c, order, cb, ecb }),
      get: async () => { await loadedP; return colSnap(c, order); },
    };
  }
  const db = {
    collection: (c) => Object.assign(query(c), { doc: (id) => docRef(c, id == null ? newId() : String(id)) }),
    doc: (p) => { const i = String(p).indexOf("/"); return docRef(String(p).slice(0, i), String(p).slice(i + 1)); },
  };

  /** Một bước của đơn bàn giao (what = "deliv") hoặc của việc cắt ("cut"). Kết quả về qua /api/events; lỗi có thể kèm `lack`: các cây thiếu. */
  async function step(what, id, act, args) {
    const r = await fetch401(() => fetch(BASE + "/api/" + what + "/" + id, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...args, act }) }));
    const b = r ? await r.json().catch(() => ({})) : {};
    if (r && r.ok) return;
    throw Object.assign(err(b.error || "unavailable", MSG[b.error] || "Không lưu được, kiểm tra mạng rồi thử lại"), { lack: b.lack });
  }

  /** Danh sách khách, cây còn hàng cho người giao lập đơn (không giá). */
  const delivForm = async () => {
    const r = await fetch401(() => fetch(BASE + "/api/deliv-form"));
    if (r && r.ok) return r.json();
    throw err("unavailable", "Chưa tải được danh sách, kiểm tra mạng rồi thử lại");
  };
  /** Số mét mới nhất trên server của các cây: { id: số | null }. Lỗi mạng thì ném lỗi, app cứ gửi phiếu, server kiểm lần cuối. */
  const left = async (ids) => {
    const r = await fetch401(() => fetch(BASE + "/api/left", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) }));
    if (r && r.ok) return (await r.json()).left;
    throw err("unavailable");
  };
  /** Dọn tin nhắn nhóm: act 'all' xóa hết, 'keep' đặt số ngày giữ. */
  const chatClean = async (act, args) => {
    const r = await fetch401(() => fetch(BASE + "/api/chat-clean", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...args, act }) }));
    const b = r ? await r.json().catch(() => ({})) : {};
    if (r && r.ok) return;
    throw err(b.error || "unavailable", MSG[b.error] || "Không lưu được, kiểm tra mạng rồi thử lại");
  };
  /** Sửa giá phiếu nhập đã có cây bán (CR-117). thu: chỉ hỏi thay đổi, chưa lưu. Trả { no, phieu, gia, lai?, ton? }. */
  const giaNhap = async (args) => {
    const r = await fetch401(() => fetch(BASE + "/api/gianhap", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(args) }));
    const b = r ? await r.json().catch(() => ({})) : {};
    if (r && r.ok) return b.tom;
    throw err(b.error || "unavailable", MSG[b.error] || "Không lưu được, kiểm tra mạng rồi thử lại");
  };
  const deliv = (id, act, args) => step("deliv", id, act, args), cut = (id, act, args) => step("cut", id, act, args);

  /* ---------- user ---------- */
  const user = {
    id: async () => (await ready).uid,
    me: async () => { const u = await ready; return { name: u.name, username: u.username, role: u.role }; },
    isOwner: async () => !!(await ready).admin, // app: chủ phần mềm, đổi PIN, khôi phục, xóa hết
    canEdit: async () => !!(await ready).owner,
    can: async (perm) => {
      if (perm !== "data.write") return false;
      return !!(await ready).member;
    },
  };

  /* ---------- tài khoản (server kiểm quyền) ---------- */
  async function accApi(path, data) {
    const r = await fetch401(() => fetch(BASE + "/api/accounts" + path, data ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) } : { cache: "no-store" }));
    const b = r ? await r.json().catch(() => ({})) : {};
    if (!r || r.status >= 500) throw err("unavailable", b.error && b.error !== "unavailable" ? b.error : "Không lưu được, kiểm tra mạng rồi thử lại");
    if (!r.ok) throw err("failed", b.error === "permission-denied" ? "Bạn không có quyền làm việc này" : b.error === "session_expired" ? "Phiên đăng nhập đã hết, tải lại trang" : b.error === "pin-required" ? "Cần nhập lại mật mã chung" : b.error);
    return b;
  }
  const accounts = {
    list: async () => (await accApi("")).list,
    create: (data) => accApi("", data),
    update: (uid, data) => accApi("/" + uid, data),
    password: (uid, data) => accApi("/" + uid + "/password", data),
    remove: (uid) => accApi("/" + uid + "/delete", {}),
  };

  /* ---------- ảnh ---------- */
  const assets = {
    upload: async (blob) => {
      const r = await fetch401(() => fetch(BASE + "/api/assets", { method: "POST", headers: { "Content-Type": blob.type || "image/jpeg" }, body: blob }));
      if (!r) throw err("unavailable", "Mất kết nối máy chủ, thử lại");
      const b = await r.json().catch(() => ({}));
      if (!r.ok) throw err(b.error || "upstream_error");
      return { id: b.id };
    },
  };

  /* ---------- tải file ---------- */
  const downloads = {
    save: async ({ filename, data }) => {
      const url = URL.createObjectURL(new Blob([data]));
      const a = Object.assign(document.createElement("a"), { href: url, download: filename });
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      return { status: "saved" };
    },
  };

  /* ---------- đọc giọng nói (Web Speech API) ---------- */
  function makeDictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) return null;
    const h = { partial: () => {}, final: () => {}, state: () => {} };
    let rec = null;
    return {
      onPartial: (cb) => { h.partial = cb; },
      onFinal: (cb) => { h.final = cb; },
      onState: (cb) => { h.state = cb; },
      start: () => new Promise((resolve, reject) => {
        rec = new SR(); rec.lang = "vi-VN"; rec.interimResults = true; rec.continuous = false;
        rec.onresult = (e) => { const r = e.results[e.results.length - 1]; (r.isFinal ? h.final : h.partial)({ text: r[0].transcript }); };
        rec.onstart = () => { h.state({ state: "listening" }); resolve(); };
        rec.onend = () => h.state({ state: "idle" });
        rec.onerror = (e) => { h.state({ state: "idle" }); if (e.error === "not-allowed") reject(err("not_granted")); };
        try { rec.start(); } catch (e) { reject(e); }
      }),
      stop: async () => { if (rec) rec.stop(); },
    };
  }

  const services = { db, user, sample: null, assets, downloads, dictation: makeDictation() };
  ready.then(connect);
  /** Ngắt kết nối nhận dữ liệu (trang bị ẩn), hoặc nối lại và nhận toàn bộ bản mới. */
  const live = (on) => { if (paused === !on) return; paused = !on; connect(); };
  window.claude = {
    accounts, deliv, delivForm, chatClean, cut, live, left, giaNhap, sync: connect,
    use: async (name) => {
      if (name === "db" || name === "user" || name === "assets") await ready;
      return services[name] ?? null;
    },
    // PIN kiểm ở server (POST /api/pin); trình duyệt không giữ mã băm. Trả true khi đúng.
    pin: async (v) => {
      try {
        const r = await fetch(BASE + "/api/pin", { method: "POST", credentials: "same-origin", headers: { "content-type": "application/json" }, body: JSON.stringify({ pin: String(v ?? "") }) });
        const b = await r.json().catch(() => ({}));
        if (r.status === 429 && b.error) alert(b.error);
        return b.ok === true;
      } catch { return false; }
    },
  };
})();
