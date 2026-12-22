// Xóa được khi chưa phát sinh (CR-029). Luật usedBy ở local/usecheck.mjs, server ghép vào đầu file này; server kiểm lại khi xóa (409).
(function () {
  const A = () => window.KPAPP || {};
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const toast = (s, ms) => g(() => A().toast(s, ms));
  const data = new Proxy({}, { get: (_, c) => (typeof c === "string" && window.kpRaw ? window.kpRaw(c) : {}) });
  const why = (c, id) => g(() => usedBy(data, c, id), []);
  window.kpXoa = {
    why,
    // Còn phát sinh thì báo lý do và trả true (người gọi dừng lại).
    no(c, id) { const L = why(c, id); if (!L.length) return false; toast(useText(L), 7000); return true; },
    // Mã hàng tạo nhầm: chưa có hàng, chưa có phiếu thì xóa hẳn; có rồi thì chỉ dừng kinh doanh (CR-016).
    canDelProduct: (code) => !!g(() => A().P[code]) && !why("products", code).length,
    async product(code) {
      const p = g(() => A().P[code]); if (!p) return;
      if (!(await A().ask(`Mã <b>${h(code)}</b>${p.name ? " (" + h(p.name) + ")" : ""} chưa có hàng, chưa có phiếu nào. Xóa hẳn mã này?`, "Xóa mã", "Xóa hẳn mã hàng?"))) return;
      if (window.kpPinGate && !(await window.kpPinGate("xóa mã " + code))) return;
      try {
        await A().db.doc("products/" + code).delete();
        if (g(() => A().BOM[code])) await A().db.doc("bom/" + code).delete();
        if (window.kpLogDel) await window.kpLogDel("product", `Mã ${code}${p.name ? " · " + p.name : ""}`, `Xóa khi chưa phát sinh · màu: ${(p.colors || []).join(", ")} · size: ${(p.sizes || []).join(", ")}`, p);
      } catch (e) { return toast(e.kpMsg || e.message || "Chưa xóa được", 6000); }
      g(() => A().close()); toast("Đã xóa mã " + code);
    },
  };
})();
