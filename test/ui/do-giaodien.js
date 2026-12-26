// Đo bố cục trên app thật (CR-062), chạy trong trang. Theo hàm đo của design/src/chup.mjs.
// gdDo(gốc, bề rộng) → tran: số px tràn ngang trang; nho: vùng chạm dưới 44px; chu: chữ quá nhỏ; tp: tương phản kém; cat: thò ra ngoài; bo: bo góc quá 8px; emoji
window.gdDo = (root, W = document.documentElement.clientWidth) => {
  const Z = parseFloat(document.body.style.zoom) || 1; // cỡ chữ To, Rất to phóng cả trang
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 1 && r.height > 1 && !e.closest("[inert]") && e.checkVisibility({ visibilityProperty: true, contentVisibilityAuto: true }); };
  const pc = (s) => (s.match(/[\d.]+/g) || []).map(Number), lum = (c) => { const a = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2]; };
  const bg = (e) => { for (; e; e = e.parentElement) { const c = pc(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] > 0.9) return c; } return [255, 255, 255]; };
  const k = (f, e) => { const L = lum(pc(f)), K = lum(bg(e)); return (Math.max(L, K) + 0.05) / (Math.min(L, K) + 0.05); };
  const t = (e) => (e.textContent.replace(/\s+/g, " ").trim().slice(0, 30) || e.getAttribute("aria-label") || e.id || e.tagName);
  const cuon = (e) => { for (let x = e.parentElement; x && x !== document.body; x = x.parentElement) { const o = getComputedStyle(x).overflowX; if (o === "auto" || o === "scroll") return true; } return false; };
  const o = { tran: Math.max(0, document.documentElement.scrollWidth - W), nho: [], chu: [], tp: [], cat: [], bo: [], emoji: [] };
  for (const e of [root, ...root.querySelectorAll("*")].filter(vis)) {
    const r = e.getBoundingClientRect(), c = getComputedStyle(e);
    if (e.matches("svg.ic") && !e.closest(":disabled") && k(c.stroke, e) < 3) o.tp.push("icon trong " + t(e.parentElement));
    if (e.closest("svg")) continue;
    if (e.matches("a,button,summary,select,input,textarea,[role=button]") && !e.matches("input[type=checkbox],input[type=radio]") && (r.height < 43.9 * Math.min(Z, 1) || r.width < 43.9 * Math.min(Z, 1))) o.nho.push(`${t(e)} ${Math.round(r.width)}x${Math.round(r.height)}`);
    if (e.matches("input:not([type=checkbox]):not([type=radio]):not([type=file]),select,textarea") && parseFloat(c.fontSize) < 16) o.chu.push(`ô ${e.id || JSON.stringify({ ...e.dataset })} ${c.fontSize}`);
    const own = [...e.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join("").trim();
    if (own) {
      if (parseFloat(c.fontSize) < 13) o.chu.push(`${t(e)} ${c.fontSize}`);
      if (!e.closest(":disabled") && k(c.color, e) < 4.45) o.tp.push(`${t(e)} ${k(c.color, e).toFixed(1)}`);
      if (/\p{Extended_Pictographic}/u.test(own) && !e.closest("[data-nguoidung]")) o.emoji.push(own.slice(0, 30));
    }
    if (r.right > W + 1 && !cuon(e)) o.cat.push(`${t(e)} phải ${Math.round(r.right)}`);
    if (parseFloat(c.borderTopLeftRadius) > 8.1 && !c.borderTopLeftRadius.includes("%")) o.bo.push(`${t(e)} ${c.borderTopLeftRadius}`);
  }
  for (const x in o) if (Array.isArray(o[x])) o[x] = [...new Set(o[x])].slice(0, 12);
  return o;
};
