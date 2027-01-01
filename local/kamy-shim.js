/*
 * kamy-shim.js – tạo window.claude cho app Kamyhome khi chạy trên local/server.mjs (dựng từ shim của Kamy vải).
 * db: giống Firestore (collection/doc/add/set{merge}/update/get/delete/orderBy/onSnapshot/acquire),
 *     đồng bộ qua /api/events. merge/update trộn ở server để hai máy không ghi đè nhau.
 * user: người đang đăng nhập (màn đăng nhập là login.html, server phục vụ khi chưa có phiên).
 * sample (AI, CR-035): gọi POST /api/ai khi server có khóa Cloudflare; chưa có thì trả null. sample_tay: thay thế khi AI tắt, app chỉ nhận nó khi nhóm HTML_FIXES
 *     ai_tat_van_hien khớp; mọi lần gọi báo 'rate_limited' để app mở bảng "Nhờ app AI khác".
 */
(function () {
  "use strict";
  // Tăng cùng CLIENT_VER ở server.mjs khi trang mở từ trước không được ghi tiếp: server từ chối lần ghi đầu, trang tự tải lại khi không có form mở.
  const VER = 17;
  const CUT = window.KPCUT; // trang cắt hàng của Nhân viên cắt (CR-011): dữ liệu đã lọc, lần ghi chỉ nằm trên máy, kamy-cat.js gửi cả gói
  const ORIGIN = Math.random().toString(36).slice(2) + Date.now().toString(36);
  const err = (code, msg) => Object.assign(new Error(msg || code), { code });
  const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
  // Sao chép dữ liệu đã là JSON (bộ nhớ đệm), nhanh hơn clone nhiều lần. Kết quả giống hệt.
  const copy = (v) => {
    if (v === null || typeof v !== "object") return v;
    if (Array.isArray(v)) { const a = new Array(v.length); for (let i = 0; i < v.length; i++) a[i] = copy(v[i]); return a; }
    const o = {}; for (const k in v) { if (k === "__proto__") return clone(v); o[k] = copy(v[k]); } return o;
  };
  const newId = () => {
    const a = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    const b = crypto.getRandomValues(new Uint8Array(20));
    return Array.from(b, (x) => a[x % a.length]).join("");
  };

  /* ---------- người đang đăng nhập ---------- */
  async function getMe() {
    if (CUT) return (window.KPME = { uid: CUT.uid, user: "", email: "", name: CUT.name, owner: false, role: "cut", member: true, guard: !!CUT.guard, vai: 0 });
    const r = await fetch("/api/me", { cache: "no-store" });
    if (r.ok) return (window.KPME = await r.json());
    if (r.status === 401 || r.status === 403) location.reload(); // hết phiên: server trả màn đăng nhập; chỉ còn được vào Bán vải: server chuyển sang /vai/
    return new Promise(() => {});
  }
  const ready = getMe();

  /* ---------- bộ nhớ đệm + realtime ---------- */
  let cache = {}; // bảng -> { id: data }
  let loaded = false;
  let loadedResolve;
  const loadedP = new Promise((r) => (loadedResolve = r));
  // Màn chờ lúc mở app (CR-059): bỏ khi đã biết người dùng, có dữ liệu và app đã nhận xong. App lỗi giữa chừng thì cũng không che quá 3 giây.
  Promise.all([ready, loadedP]).then(async () => {
    for (let i = 0; i < 60 && !window.KPAPP?.loaded; i++) await new Promise((r) => setTimeout(r, 50));
    window.kpTai?.xong();
  }, () => window.kpTai?.loi());
  const listeners = new Set(); // { c, id?, order?, cb }
  const sending = {}, dirty = new Set(); // "bảng/id" -> số lần ghi đang gửi; bản ghi bị máy khác ghi chen vào lúc đó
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
  window.kpRaw = (c) => cache[c] || {}; // đọc dữ liệu thô (kamy-xoa.js soi phiếu trước khi xóa)
  window.kpResnap = notify; // liveDb của app gọi khi server đã nhận một lần ghi (HTML_FIXES.hai_may_cung_luc)
  const docSnap = (c, id) => {
    const d = cache[c] && cache[c][id];
    return { id, exists: d !== undefined, ref: docRef(c, id), data: () => copy(d), metadata: { fromCache: false, hasPendingWrites: false } };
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

  // Mất mạng (CR-024 mục 6): hiện thanh báo ngay, có mạng lại thì tắt.
  const netBar = (off) => {
    let b = document.getElementById("kpnet");
    if (!off) { if (b) b.remove(); return; }
    if (b || !document.body) return;
    b = document.createElement("div"); b.id = "kpnet"; b.setAttribute("role", "alert");
    b.style.cssText = "position:fixed;left:0;right:0;top:0;z-index:99999;background:#b42318;color:#fff;padding:8px 12px;font:600 14px/1.4 system-ui,sans-serif;text-align:center";
    b.textContent = "Mất kết nối mạng. Số liệu trên màn hình có thể chưa mới, những gì vừa ghi có thể chưa lưu. App tự kết nối lại khi có mạng.";
    document.body.appendChild(b);
  };
  if (typeof addEventListener === "function") addEventListener("offline", () => netBar(true));
  if (typeof addEventListener === "function") addEventListener("online", () => { if (navigator.onLine) netBar(false); });
  if (CUT) {
    let base = "{}", wrote = new Set(), t = 0;
    CUT.write = (kind, c, id, data) => {
      const T = (cache[c] ||= {}), prev = T[id];
      if (kind === "update" && prev === undefined) throw err("not-found");
      if (kind === "del") delete T[id]; else T[id] = kind === "set" ? clone(data) : { ...(prev || {}), ...clone(data) };
      wrote.add(c + "/" + id); notify(c);
    };
    CUT.wrote = () => { const o = {}; for (const k of wrote) { const i = k.indexOf("/"), c = k.slice(0, i), id = k.slice(i + 1); if (cache[c]?.[id]) (o[c] ||= {})[id] = clone(cache[c][id]); } return o; };
    CUT.rollback = () => { cache = JSON.parse(base); wrote.clear(); notify("*"); };
    CUT.pull = async () => {
      const r = await fetch(CUT.sua ? "/api/suacat?id=" + encodeURIComponent(CUT.sua) : "/api/viec/cut?id=" + encodeURIComponent(CUT.id), { cache: "no-store" });
      if (r.status === 401) return location.reload();
      if (r.status === 403 || r.status === 404 || r.status === 409) return CUT.gone?.();
      if (!r.ok) throw err("unavailable");
      const b = await r.json();
      if (CUT.busy) return; // đang gửi: giữ nguyên, máy chủ tự báo nếu số đã đổi
      if (b.rev === CUT.rev) return;
      CUT.rev = b.rev; base = JSON.stringify(b.docs); wrote.clear(); cache = b.docs;
      if (!loaded) { loaded = true; loadedResolve(); }
      notify("*");
      setTimeout(() => CUT.fresh?.(), 0);
    };
    CUT.soon = () => { clearTimeout(t); t = setTimeout(() => CUT.pull().catch(() => CUT.soon()), loaded ? 300 : 0); };
  }
  let last = "", live = null; // mã lần nhận cuối; kết nối đang mở
  function whole(docs) {
    cache = docs;
    // App chép bảng lương vào máy để mở nhanh: người không được xem thì xóa bản chép cũ
    if (!cache.settings?.expmulti) try { for (const k of Object.keys(localStorage)) if (k.startsWith("expmulti:")) localStorage.removeItem(k); } catch { /* máy chặn bộ nhớ */ }
    if (!loaded) { loaded = true; loadedResolve(); }
    notify("*");
  }
  // Mở app: tải dữ liệu một lần có nén rồi mới nghe thay đổi. Không tải được (hoặc là chi nhánh: 204) thì nhận qua /api/events như cũ.
  async function start() {
    if (!CUT) try {
      const r = await fetch("/api/snapshot", { cache: "no-store" });
      if (r.status === 200) { const b = await r.json(); last = b.id; whole(b.docs); }
    } catch { /* nhận qua /api/events */ }
    connect();
  }
  // Không biết lần ghi vừa rồi đã tới server chưa: bỏ mã cũ, lấy lại toàn bộ khi có mạng.
  function resync() { if (CUT || !live) return; live.close(); last = ""; connect(); }
  function connect() {
    if (CUT?.sua) return CUT.soon(); // sửa phiếu cũ (CR-101): không nhận tin, server so lại số lúc lưu
    if (CUT) {
      const es = new EventSource("/api/viec/events?cat=1");
      es.onopen = () => { if (navigator.onLine !== false) netBar(false); };
      es.addEventListener("viec", CUT.soon); es.addEventListener("cat", CUT.soon);
      es.onerror = () => { netBar(true); if (es.readyState === EventSource.CLOSED) setTimeout(connect, 3000); };
      return CUT.soon();
    }
    // Có mã lần nhận cuối thì server chỉ gửi phần đã lỡ (CR-057). Trình duyệt tự nối lại thì nó tự gửi mã đó.
    const es = (live = new EventSource("/api/events" + (last ? "?last=" + encodeURIComponent(last) : "")));
    es.onopen = () => { if (navigator.onLine !== false) netBar(false); };
    es.addEventListener("du", (e) => { last = e.lastEventId; });
    es.addEventListener("snapshot", (e) => { last = e.lastEventId; whole(JSON.parse(e.data)); });
    es.addEventListener("ver", (e) => {
      if (+e.data === VER) return;
      const up = () => (formOpen() ? setTimeout(up, 5000) : location.reload());
      up();
    });
    es.addEventListener("op", (e) => {
      if (e.lastEventId) last = e.lastEventId;
      const op = JSON.parse(e.data);
      const k = op.c + "/" + op.id;
      // Bản của chính máy này đã có sẵn trong bộ nhớ, trừ khi máy khác vừa ghi chen vào lúc đang gửi: lấy lại bản server trả ở lần ghi cuối.
      if (op.origin === ORIGIN) { if (!dirty.has(k) || sending[k] > 1) return; dirty.delete(k); } else if (sending[k]) dirty.add(k);
      const t = (cache[op.c] ||= {});
      if (op.type === "set") t[op.id] = op.data; else delete t[op.id];
      notify(op.c);
    });
    es.onerror = async () => {
      netBar(true);
      if (es.readyState !== EventSource.CLOSED) return; // trình duyệt tự kết nối lại
      const r = await fetch("/api/me").catch(() => null);
      if (r && (r.status === 401 || r.status === 403)) location.reload();
      else setTimeout(connect, 3000);
    };
  }

  /* Thao tác người dùng vừa bấm: gửi kèm mỗi lần ghi để Lịch sử thay đổi ghi "bấm nút gì, ở màn nào".
     Các lần ghi trong 15 giây sau một lần bấm cùng một mã act (một thao tác có thể ghi nhiều bản). */
  let act = null, inflight = 0;
  const txt = (el) => (el ? String(el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80) : "");
  const formOpen = () => { try { return !!document.querySelector("#ov.on,#ov2.on,.kpov") || !!window.KPAPP?.editing || !!window.kpAccDirty?.(); } catch { return true; } };
  document.addEventListener("click", (e) => {
    const b = e.target && e.target.closest && e.target.closest("button,[role=button],a,label,.pr,[data-ord],[data-y]");
    if (!b || b.closest("#kppin,#pinov")) return; // bấm trong hộp mật mã không phải thao tác mới
    // Vé đã dùng cho thao tác trước: lần bấm sau là việc khác. Nút trong hộp hỏi lại (#sh2) vẫn thuộc thao tác đang làm.
    const k = window.kpTicket;
    // Vé chưa dùng: form của nó đã đóng thì bỏ, để việc khác phải ghi lý do mới. Form còn mở thì giữ cả vé quá hạn: server từ chối từ lần ghi đầu, không lưu nửa chừng.
    if (k && !inflight && (k.used ? Date.now() - k.used > 3000 && !b.closest("#sh2") : Date.now() - k.at > 1500 && !formOpen())) window.kpTicket = null;
    const box = b.closest("#sh,#sh2,.kpbox,.sheet,section");
    const h = box && box.querySelector("h2,h3");
    // Nút có tiêu đề in đậm + dòng mô tả: chỉ lấy tiêu đề.
    act = { id: newId().slice(0, 12), btn: txt(b.querySelector(":scope > b,:scope > strong")) || txt(b) || b.getAttribute("aria-label") || "", ctx: txt(h), t: Date.now() };
  }, true);
  const tk = () => (window.kpTicket ? { tk: window.kpTicket.id } : {}); // vé sau khi nhập mật mã và lý do (kamy-patch.js)
  const curAct = () => ({ ...(act && Date.now() - act.t < 15000 ? { id: act.id, btn: act.btn, ctx: act.ctx } : { id: "", btn: "", ctx: "" }), ...tk() });
  window.kpAct = curAct; // kamy-tai-khoan.js gửi kèm khi gọi API tài khoản, giao việc

  const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
  // Lưới đỡ: server báo cần mật mã mà chưa hỏi trước (vé hết hạn, server vừa khởi động lại, nút bị sót). Nhiều lần ghi cùng lúc chỉ hỏi một lần.
  window.kpTicketLost = [];
  let regate = null;
  const askAgain = (bad, info) => {
    if (window.kpTicket && window.kpTicket.id !== bad) return Promise.resolve(true); // lần ghi khác vừa hỏi xong
    window.kpTicketLost.push(info);
    if (!window.kpPinGate) return Promise.resolve(false);
    if (window.kpTicket) window.kpTicket.dead = true; // giữ lại vé chết: bấm Hủy rồi lưu lại thì server vẫn chặn từ lần ghi đầu
    return (regate ||= window.kpPinGate("lưu thay đổi này").finally(() => { regate = null; }));
  };
  // kind: "set" | "merge" | "update" | "del". Cập nhật bộ nhớ đệm ngay, server trả lỗi thì hoàn lại.
  async function write(kind, c, id, data) {
    await loadedP;
    if (kind !== "del" && !isObj(data)) throw err("invalid-argument", "Dữ liệu ghi phải là object");
    if (CUT) return CUT.write(kind, c, id, data);
    const idBad = (c === "products" || c === "mats") && !Object.hasOwn(cache[c] || {}, id) && window.kpDup?.codeBad?.(id); // CR-046: mã sai định dạng thì nói rõ, đừng để app báo mất mạng
    if (idBad) throw Object.assign(err("invalid-argument", idBad), { kpMsg: "Chưa lưu được: " + idBad + "." });
    const t = (cache[c] ||= {});
    const prev = t[id];
    if (kind === "update" && prev === undefined) throw err("not-found", "Không tìm thấy bản ghi " + c + "/" + id);
    if (kind === "set") t[id] = clone(data);
    else if (kind === "merge" || kind === "update") t[id] = { ...(isObj(prev) ? prev : {}), ...clone(data) };
    else delete t[id];
    notify(c);
    let r;
    const ren = kind === "set" && c === "products" && window.kpRen?.to === id ? window.kpRen : undefined; // kamy-chuyen.js: đổi mã, tên màu, size trong mọi phiếu
    if (ren) window.kpRen = null;
    const a = curAct(), post = () => fetch(kind === "del" ? "/api/delete" : kind === "update" ? "/api/update" : "/api/set", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ c, id, data: kind === "del" ? undefined : data, merge: kind === "merge" || undefined, origin: ORIGIN, v: VER, ren, bulk: window.kpBulk || undefined, act: a }),
      });
    const sk = c + "/" + id;
    inflight++; sending[sk] = (sending[sk] || 0) + 1;
    try {
      r = await post();
      if (r.status === 428 && (await askAgain(a.tk, { c, id, kind, f: Object.keys(data || {}).filter((k) => JSON.stringify(data[k]) !== JSON.stringify(prev?.[k])), btn: a.btn }))) { delete a.tk; Object.assign(a, tk()); r = await post(); }
      if (r.ok && (c === "picks" || c === "ships")) { const j = await r.clone().json(); if (j.thang) (window.kpDi ||= new Set()).add(id); if (j.thang || j.cho) setTimeout(() => window.kpXf?.diBao(j), 700); } // CR-123
      if (r.ok && window.kpTicket && window.kpTicket.id === a.tk && (await r.clone().json()).why) window.kpTicket.used = Date.now();
    } catch { r = null; }
    inflight--; if (!--sending[sk]) delete sending[sk];
    if (r?.ok && dirty.has(sk)) setTimeout(() => notify(c)); // bản của server (có số lô giặt, CR-068) về trước khi gửi xong: app vừa chép bản của máy này đè lên, đưa lại bản đúng
    if (!r || !r.ok) {
      if (dirty.has(sk)) dirty.delete(sk); // máy khác vừa ghi: bộ nhớ đang giữ đúng bản của server
      else if (prev === undefined) delete t[id]; else t[id] = prev;
      notify(c);
      if (!r) resync();
      const b = r ? await r.json().catch(() => ({})) : {};
      if (r && (r.status === 409 || r.status === 422)) throw Object.assign(err("busy", b.error), { kpMsg: "Chưa lưu được: " + b.error + "." });
      throw err(b.error || "unavailable", r && r.status === 403 ? "Không có quyền ghi" : r && r.status === 428 ? "Chưa nhập mật mã và lý do nên chưa lưu" : "Không lưu được, kiểm tra server");
    }
  }

  function docRef(c, id) {
    return {
      id, path: c + "/" + id,
      set: (data, opts) => write(opts && opts.merge ? "merge" : "set", c, id, data),
      update: (data) => write("update", c, id, data),
      delete: () => write("del", c, id),
      acquire: async ({ holder, ttlMs } = {}) => {
        if (CUT) return { acquired: true };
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
    // Chủ shop là "người chỉnh sửa": app cho quản lý nhân viên, quyền còn lại lấy theo staff/{uid}.
    canEdit: async () => { const u = await ready; return !!u.owner || u.role === "shop"; },
    can: async (perm) => {
      if (perm !== "data.write") return false;
      const u = await ready;
      return !!(u.owner || u.member);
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

  // AI qua server (CR-035). Lỗi có code như trên claude.ai để app tự mở bảng "Nhờ app AI khác"; text là câu báo cho người dùng.
  const b64 = (blob) => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = () => no(err("bad_image")); f.readAsDataURL(blob); });
  async function aiImg(blob) { // Cloudflare chỉ nhận ảnh thường, cỡ vừa phải
    if (typeof blob === "string") return blob;
    if (/^image\/(jpeg|png|webp)$/.test(blob.type) && blob.size < 2e6) return b64(blob);
    const bm = await createImageBitmap(blob), k = Math.min(1, 1600 / Math.max(bm.width, bm.height)), c = document.createElement("canvas");
    c.width = Math.round(bm.width * k); c.height = Math.round(bm.height * k); c.getContext("2d").drawImage(bm, 0, 0, c.width, c.height);
    return c.toDataURL("image/jpeg", 0.85);
  }
  async function aiCall(body, onText, signal) {
    const lost = () => Object.assign(err("unavailable"), { text: "Không gọi được AI. Kiểm tra mạng rồi thử lại." });
    let r; try { r = await fetch("/api/ai", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal }); } catch (e) { throw e.name === "AbortError" ? e : lost(); }
    if (r.status === 403) throw Object.assign(err("not_allowed"), { text: "Bạn chưa được cấp quyền dùng AI." });
    if (r.status === 413 || r.status === 400) throw Object.assign(err("too_large"), { text: "Tài liệu quá lớn hoặc ảnh không đọc được. Gửi ít hơn rồi thử lại." });
    if (!r.ok || !r.body) throw lost();
    const rd = r.body.getReader(), dec = new TextDecoder(); let buf = "", last = null;
    const line = (s) => { if (!s.trim()) return; const x = JSON.parse(s); if ("t" in x) onText?.({ text: x.t }); else last = x; };
    try { for (;;) { const { done, value } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); const L = buf.split("\n"); buf = L.pop(); L.forEach(line); } line(buf); } catch (e) { throw e.name === "AbortError" ? e : lost(); }
    if (!last) throw lost();
    if (last.error) throw Object.assign(err(last.error), { text: last.text });
    return last;
  }
  const aiMsgs = (m) => (typeof m === "string" ? [{ role: "user", content: m }] : m.map((x) => ({ role: x.role === "assistant" ? "assistant" : "user", content: String(x.content ?? "") })));
  async function aiChat(input, { onText, tools = [], images = [], signal } = {}) {
    const messages = aiMsgs(input), imgs = await Promise.all([...images].map(aiImg));
    const T = tools.map((t) => ({ name: t.name, description: t.description, parameters: t.inputSchema }));
    for (let i = 0; ; i++) {
      const r = await aiCall({ messages, images: imgs, tools: i < 4 ? T : [] }, onText, signal);
      if (!r.calls?.length || i >= 4) { if (T.length && r.text) onText?.({ text: r.text }); return { text: r.text }; }
      messages.push({ role: "assistant", content: r.text || "", tool_calls: r.calls.map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: c.arguments } })) });
      for (const c of r.calls) {
        let v; try { const t = tools.find((x) => x.name === c.name); v = t ? await t.execute(JSON.parse(c.arguments || "{}")) : "Không có công cụ này"; } catch { v = "Công cụ bị lỗi"; }
        messages.push({ role: "tool", tool_call_id: c.id, content: typeof v === "string" ? v : JSON.stringify(v ?? null) });
      }
    }
  }
  const sample = Object.assign(aiChat, {
    json: async (prompt, { images = [], signal } = {}) => (await aiCall({ messages: aiMsgs(prompt), images: await Promise.all([...images].map(aiImg)), json: true }, null, signal)).json,
    limits: async () => ({ images: true }),
  });

  const services = { db, user, sample: null, sample_tay: CUT ? null : sampleTay, assets: CUT ? null : assets, downloads, dictation: makeDictation() };
  if (CUT) ready.then(connect); else start(); // không chờ /api/me: chưa đăng nhập thì getMe tự tải lại trang
  // Quay lại bằng nút Back sau khi đăng xuất: trình duyệt dựng lại trang cũ từ bộ nhớ, phải tải lại
  if (typeof addEventListener === "function") addEventListener("pageshow", (e) => { if (e.persisted) location.reload(); });
  window.claude = {
    use: async (name) => {
      if (name === "db" || name === "user" || name === "assets") await ready;
      if (name === "sample") return (await ready).ai && !CUT ? sample : null;
      return services[name] ?? null;
    },
  };
})();
