// Tiện ích chạy trong trang (chỉ khi test): bấm như người dùng, đợi theo điều kiện, ghi lại mọi thông báo.
window.T = (() => {
  const sl = (ms) => new Promise((r) => setTimeout(r, ms));
  const vis = (e) => !!(e && e.getClientRects().length && e.getBoundingClientRect().width > 0 && getComputedStyle(e).visibility !== "hidden");
  const n = (e) => (e.textContent || "").replace(/\s+/g, " ").trim();
  const q = (s, r = document) => [...r.querySelectorAll(s)].find(vis) || null;
  const qa = (s, r = document) => [...r.querySelectorAll(s)].filter(vis);
  const until = async (f, ms = 6000, what = "") => { const t = Date.now(); let v; while (Date.now() - t < ms) { v = await f(); if (v) return v; await sl(40); } throw new Error("Đợi quá lâu: " + (what || f.toString().slice(0, 160))); };
  // Nút nằm trên cùng (không bị lớp khác che), như người dùng bấm được.
  const onTop = (b) => { b.scrollIntoView({ block: "center" }); const r = b.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return t && (t === b || b.contains(t) || t.contains(b)); };
  const root = () => (document.querySelector("#ov2")?.classList.contains("on") ? document.querySelector("#sh2") : document.querySelector("#ov")?.classList.contains("on") ? document.querySelector("#sh") : document);
  const SEL = "button,[role=button],a,.btn,[data-go],[data-open],.pr,.row2,summary,label,[onclick]";
  const btn = (lab, r) => { const L = qa(SEL, r || root()).filter((b) => !b.disabled); const m = lab instanceof RegExp ? (x) => lab.test(n(x)) : null; const c = m ? L.filter(m) : [...L.filter((x) => n(x) === lab), ...L.filter((x) => n(x).startsWith(lab)), ...L.filter((x) => n(x).includes(lab))]; return c.find(onTop) || null; };
  const click = async (lab, r) => { const b = typeof lab === "string" || lab instanceof RegExp ? await until(() => btn(lab, r), 4000, "nút " + lab).catch((e) => { throw new Error(e.message + " | đang có: " + qa("button", r || root()).map(n).filter(Boolean).slice(0, 40).join(" · ")); }) : lab; b.click(); await sl(120); return n(b); };
  const sel = async (s) => { const b = await until(() => q(s), 4000, s); b.scrollIntoView({ block: "center" }); b.click(); await sl(120); };
  const set = (e, v) => { if (typeof e === "string") { const s = e; e = q(s) || document.querySelector(s); if (!e) throw new Error("Không thấy ô " + s); } if (e.type === "checkbox" || e.type === "radio") { if (e.checked !== !!v) e.click(); return; } e.focus(); Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), "value").set.call(e, String(v)); e.dispatchEvent(new Event("input", { bubbles: true })); e.dispatchEvent(new Event("change", { bubbles: true })); };
  const ok2 = async (lab) => { await until(() => document.querySelector("#ov2").classList.contains("on"), 5000, "hộp hỏi"); const t = n(document.querySelector("#sh2")); if (lab) await click(lab); else { document.querySelector("#sh2 [data-y]").click(); await sl(120); } return t; };
  const toasts = []; let last = "";
  const watch = () => { const t = document.querySelector("#toast"); if (!t) return setTimeout(watch, 50); new MutationObserver(() => { const s = n(t); if (s && t.style.display !== "none") { if (s !== last || Date.now() - (toasts.at(-1)?.at || 0) > 400) toasts.push({ at: Date.now(), s }); last = s; } }).observe(t, { childList: true, subtree: true, characterData: true, attributes: true }); };
  addEventListener("DOMContentLoaded", watch);
  const toast = (re, ms = 6000) => until(() => toasts.map((x) => x.s).reverse().find((s) => re.test(s)), ms, "thông báo " + re).catch((e) => { throw new Error(e.message + " | đã hiện: " + toasts.slice(-4).map((x) => x.s).join(" / ")); });
  const dump = (r = root()) => ({ txt: (r.innerText || document.body.innerText).replace(/[ \t]+/g, " ").replace(/\n+/g, "\n").slice(0, 2500), btns: qa("button,[data-go],[data-open],.btn", r).map((b) => n(b).slice(0, 40) + JSON.stringify({ ...b.dataset, ...(b.id ? { id: b.id } : {}) })), ins: qa("input,select,textarea", r).map((i) => `${i.tagName}#${i.id}[${i.type}]${JSON.stringify(i.dataset)} ph=${i.placeholder || ""} v=${i.value}`) });
  return { sl, vis, n, q, qa, until, btn, click, sel, set, ok2, toasts, toast, dump, root, text: (s) => n(s ? document.querySelector(s) : document.body) };
})();
// Hộp lý do của phiếu chuyển hàng (kamy-chuyen.js): tự điền, trừ khi window.__pinTay
addEventListener("DOMContentLoaded", () => new MutationObserver(() => { const b = document.querySelector("#kpxwhy"); if (b && !window.__pinTay && !b.dataset.auto) { b.dataset.auto = 1; T.set("#kpxwhy textarea", "Nhập sai số lượng"); b.querySelector("[data-ok]").click(); } }).observe(document.body, { childList: true }));
// Đặt mật khẩu bảo mật như người dùng; gõ mật khẩu đủ 3 lần ở hộp khôi phục, xóa toàn bộ (CR-114).
T.datMk = async (mk = "baomat1") => { __ev("close();openSettings()"); await T.sl(400); await T.sel("#sh [data-pw=set]"); await T.sl(150); T.set("#pw1", mk); T.set("#pw2", mk); await T.sel("#sh [data-y]"); await T.toast(/Đã lưu mật khẩu bảo mật/); await T.sl(200); };
T.mk3 = async (mk = "baomat1") => { for (const n of [1, 2, 3]) { await T.until(() => T.q("#kpsl label") && T.text("#kpsl label").includes(`lần ${n}/3`), 8000, "ô mật khẩu lần " + n); T.set("#kpslp", mk); document.querySelector("#kpsl [data-ok]").click(); } };
// Hộp mật mã và lý do: tự điền như người dùng, trừ khi ca đặt window.__pinTay = 1.
T.pin = (pin = "2468", why = "Nhập sai số lượng") => {
  const b = document.querySelector("#kppin"); if (!b) return false;
  const i = b.querySelector("[name=pin]"); if (i) T.set(i, pin);
  if (why) [...b.querySelectorAll("[data-why]")].find((x) => T.n(x) === why).click();
  b.querySelector("[data-ok]").click(); return true;
};
addEventListener("DOMContentLoaded", () => new MutationObserver(() => { const b = document.querySelector("#kppin"); if (b && !window.__pinTay && !b.dataset.auto) { b.dataset.auto = 1; T.pin(); } }).observe(document.body, { childList: true }));
