/*
 * kamy-shim.js – tạo window.claude cho app Kamyhome khi chạy trên local/server.mjs (dựng từ shim của Kamy vải).
 * db: giống Firestore (collection/doc/add/set{merge}/update/get/delete/orderBy/onSnapshot/acquire),
 *     đồng bộ qua /api/events. merge/update trộn ở server để hai máy không ghi đè nhau.
 * user: đăng nhập email + mật khẩu trên server máy này.
 * sample (AI): tắt (trả null). sample_tay: thay thế khi AI tắt, app chỉ nhận nó khi nhóm HTML_FIXES
 *     ai_tat_van_hien khớp; mọi lần gọi báo 'rate_limited' để app mở bảng "Nhờ app AI khác".
 */
(function () {
  "use strict";
  const ORIGIN = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const err = (code, msg) => Object.assign(new Error(msg || code), { code });
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  const newId = () => {
    const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    const b = crypto.getRandomValues(new Uint8Array(20));
    return Array.from(b, (x) => a[x % a.length]).join("");
  };

  /* ---------- đăng nhập ---------- */
  function loginForm() {
    return new Promise((resolve) => {
      const show = () => {
        const w = document.createElement("div");
        w.style.cssText = "position:fixed;inset:0;z-index:99999;background:#f4f1ec;display:flex;align-items:center;justify-content:center;font:16px system-ui,sans-serif";
        w.innerHTML =
          '<form style="background:#fff;padding:28px;border-radius:14px;box-shadow:0 6px 30px #0002;width:min(360px,92vw);display:grid;gap:12px">' +
          '<h2 style="margin:0 0 4px">Kamyhome – đăng nhập</h2>' +
          '<input name="email" type="email" placeholder="Email" required autocomplete="username" style="padding:10px;font-size:16px">' +
          '<input name="name" placeholder="Tên hiển thị (lần đầu)" autocomplete="name" style="padding:10px;font-size:16px">' +
          '<input name="password" type="password" placeholder="Mật khẩu (ít nhất 6 ký tự)" required autocomplete="current-password" style="padding:10px;font-size:16px">' +
          '<button style="padding:11px;font-size:16px;background:#d81b60;color:#fff;border:0;border-radius:8px">Đăng nhập</button>' +
          '<small style="color:#666">Email mới sẽ được tạo tài khoản với mật khẩu vừa nhập. Người đăng ký đầu tiên là chủ cửa hàng.</small>' +
          '<div class="e" style="color:#b00020"></div></form>';
        const f = w.querySelector("form");
        f.onsubmit = async (ev) => {
          ev.preventDefault();
          const fd = Object.fromEntries(new FormData(f));
          const r = await fetch("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(fd) });
          const b = await r.json().catch(() => ({}));
          if (!r.ok) { w.querySelector(".e").textContent = b.error || "Không đăng nhập được"; return; }
          w.remove(); resolve();
        };
        document.body.appendChild(w);
      };
      if (document.body) show(); else document.addEventListener("DOMContentLoaded", show);
    });
  }
  async function getMe() {
    for (;;) {
      const r = await fetch("/api/me", { cache: "no-store" });
      if (r.ok) return r.json();
      await loginForm();
    }
  }
  const ready = getMe();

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

  function connect() {
    const es = new EventSource("/api/events");
    es.addEventListener("snapshot", (e) => {
      cache = JSON.parse(e.data);
      if (!loaded) { loaded = true; loadedResolve(); }
      notify("*");
    });
    es.addEventListener("op", (e) => {
      const op = JSON.parse(e.data);
      if (op.origin === ORIGIN) return;
      const t = (cache[op.c] ||= {});
      if (op.type === "set") t[op.id] = op.data; else delete t[op.id];
      notify(op.c);
    });
    es.onerror = async () => {
      if (es.readyState !== EventSource.CLOSED) return; // trình duyệt tự kết nối lại
      const r = await fetch("/api/me").catch(() => null);
      if (r && r.status === 401) location.reload();
      else setTimeout(connect, 3000);
    };
  }

  /* Thao tác người dùng vừa bấm: gửi kèm mỗi lần ghi để Lịch sử thay đổi ghi "bấm nút gì, ở màn nào".
     Các lần ghi trong 15 giây sau một lần bấm cùng một mã act (một thao tác có thể ghi nhiều bản). */
  let act = null;
  const txt = (el) => (el ? String(el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80) : "");
  document.addEventListener("click", (e) => {
    const b = e.target && e.target.closest && e.target.closest("button,[role=button],a,label,.pr,[data-ord],[data-y]");
    if (!b) return;
    const box = b.closest("#sh,#sh2,.kpbox,.sheet,section");
    const h = box && box.querySelector("h2,h3");
    // Nút có tiêu đề in đậm + dòng mô tả: chỉ lấy tiêu đề.
    act = { id: newId().slice(0, 12), btn: txt(b.querySelector(":scope > b,:scope > strong")) || txt(b) || b.getAttribute("aria-label") || "", ctx: txt(h), t: Date.now() };
  }, true);
  const curAct = () => (act && Date.now() - act.t < 15000 ? { id: act.id, btn: act.btn, ctx: act.ctx } : { id: "", btn: "", ctx: "" });

  const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  // kind: "set" | "merge" | "update" | "del". Cập nhật bộ nhớ đệm ngay, server trả lỗi thì hoàn lại.
  async function write(kind, c, id, data) {
    await loadedP;
    if (kind !== "del" && !isObj(data)) throw err("invalid-argument", "Dữ liệu ghi phải là object");
    const t = (cache[c] ||= {});
    const prev = t[id];
    if (kind === "update" && prev === undefined) throw err("not-found", "Không tìm thấy bản ghi " + c + "/" + id);
    if (kind === "set") t[id] = clone(data);
    else if (kind === "merge" || kind === "update") t[id] = { ...(isObj(prev) ? prev : {}), ...clone(data) };
    else delete t[id];
    notify(c);
    let r;
    try {
      r = await fetch(kind === "del" ? "/api/delete" : kind === "update" ? "/api/update" : "/api/set", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ c, id, data: kind === "del" ? undefined : data, merge: kind === "merge" || undefined, origin: ORIGIN, act: curAct() }),
      });
    } catch { r = null; }
    if (!r || !r.ok) {
      if (prev === undefined) delete t[id]; else t[id] = prev;
      notify(c);
      const b = r ? await r.json().catch(() => ({})) : {};
      throw err(b.error || "unavailable", r && r.status === 403 ? "Không có quyền ghi" : "Không lưu được, kiểm tra server");
    }
  }

  function docRef(c, id) {
    return {
      id, path: c + "/" + id,
      set: (data, opts) => write(opts && opts.merge ? "merge" : "set", c, id, data),
      update: (data) => write("update", c, id, data),
      delete: () => write("del", c, id),
      acquire: async ({ holder, ttlMs } = {}) => {
        const r = await fetch("/api/acquire", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ c, id, holder, ttlMs }),
        });
        if (!r.ok) throw err("unavailable");
        return r.json();
      },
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
    collection: (c) => Object.assign(query(c), {
      doc: (id) => docRef(c, id == null ? newId() : String(id)),
      add: async (data) => { const r = docRef(c, newId()); await r.set(data); return r; },
    }),
    doc: (p) => { const i = String(p).indexOf("/"); return docRef(String(p).slice(0, i), String(p).slice(i + 1)); },
  };

  /* ---------- user ---------- */
  const user = {
    id: async () => (await ready).uid,
    me: async () => { const u = await ready; return { name: u.name, email: u.email }; },
    isOwner: async () => !!(await ready).owner,
    canEdit: async () => !!(await ready).owner,
    can: async (perm) => {
      if (perm !== "data.write") return false;
      const u = await ready;
      if (u.owner) return true;
      await loadedP;
      return !!((cache.staff || {})[u.uid] || (cache.invites || {})[u.email]);
    },
    // {uid: {name, email}} – chỉ chủ shop lấy được (danh sách nhân viên)
    profiles: async (ids) => {
      const r = await fetch("/api/profiles", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) });
      if (!r.ok) throw err("permission-denied");
      return r.json();
    },
  };

  /* ---------- ảnh ---------- */
  const assets = {
    upload: async (blob) => {
      const r = await fetch("/api/assets", { method: "POST", headers: { "Content-Type": blob.type || "image/jpeg" }, body: blob });
      const b = await r.json().catch(() => ({}));
      if (!r.ok) throw err(b.error || "upstream_error");
      return { id: b.id };
    },
    delete: async (id) => {
      const r = await fetch("/api/assets/delete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) });
      if (!r.ok) throw err("permission-denied");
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

  // Giữ lệnh ghim và nút đính kèm khi chưa có AI: nhận file, rồi để app mở bảng chép lệnh sang app AI khác.
  const aiOff = async () => {
    throw Object.assign(err("rate_limited", "AI chưa bật"), {
      text: "Bản web này chưa bật AI nên chưa trả lời được. Mở ❓ Hướng dẫn sử dụng để xem cách làm, hoặc nhờ app AI khác.",
    });
  };
  const sampleTay = Object.assign(() => aiOff(), { json: () => aiOff(), limits: async () => ({ images: true }) });

  const services = { db, user, sample: null, sample_tay: sampleTay, assets, downloads, dictation: makeDictation() };
  ready.then(connect);
  window.claude = {
    use: async (name) => {
      if (name === "db" || name === "user" || name === "assets") await ready;
      return services[name] ?? null;
    },
  };
})();
