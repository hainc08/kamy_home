// Dùng chung cho ca chấm công, lương (CR-077)
export const HN = new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), YM = HN.slice(0, 7);
export const lui = (n) => { const d = new Date(Date.UTC(+YM.slice(0, 4), +YM.slice(5) - 1 - n, 1)); return d.toISOString().slice(0, 7); }; // lùi n tháng
export const nv = (name, v, o = {}) => ({ name, br: "", base: [{ f: "", v }], per: [{ s: "", e: "" }], from: YM, createdAt: 1, at: 1, ...o });
export const luong = (ot = 50000, wd = 26) => ({ wd: [{ f: "", v: wd }], ot: ot ? [{ f: "", v: ot }] : [], at: 1 });
export const mo = (p, br = "", tab = "luong", ym = YM) => p.run(async (br, tab, ym) => { await T.until(() => window.kpLg && Object.keys(kpRaw("emps")).length && __ev("permReady&&loaded"), 9000, "danh sách nhân viên"); __ev("close()"); kpLg.mo(br, tab, ym); await T.until(() => T.q("#kplgw .lge,#kplgw .lgx"), 4000, "màn lương"); }, br, tab, ym);
// Các số trên thẻ của một người: { "Lương tháng": "…", …, st, chu, do: số cuối màu đỏ }
export const the = (p, ten) => p.run((ten) => { const w = T.qa("#kplgw .lge").find((x) => T.n(x.querySelector(".lgt b")) === ten); if (!w) return null; const o = {}; for (const d of w.querySelectorAll(".lgo div")) o[T.n(d.querySelector("span"))] = T.n(d.querySelector("b")); return { ...o, st: T.n(w.querySelector(".st")), chu: T.n(w), do: w.querySelector(".tong").classList.contains("do") && getComputedStyle(w.querySelector(".tong")).color === "rgb(179, 38, 30)" }; }, ten);
// Bấm nút của một người: khóa khung (pay, adv, edit, off, back) hoặc việc (tru, botru, huy, xoa, cu)
export const bam = (p, ten, k) => p.run(async (ten, k) => { const w = T.qa("#kplgw .lge").find((x) => T.n(x.querySelector(".lgt b")) === ten), b = w.querySelector(`[data-lg="mo"][data-k="${k}"],[data-lg="${k}"]`); if (!b) throw new Error("không có nút " + k + ": " + T.n(w)); b.closest("details")?.setAttribute("open", ""); b.click(); await T.sl(150); }, ten, k);
export const xong = (p, ms = 600) => p.run(async (ms) => { await T.sel('#kplgw .lgp [data-lg="ok"]'); await T.sl(ms); }, ms);
// Chấm công: mở ô (ngày, buổi) chọn người rồi xác nhận
export const cham = (p, d, k, L) => p.run(async (d, k, L) => { await T.sel(`#kplgw [data-lg="o"][data-d="${d}"][data-k="${k}"]`); await T.until(() => T.q("#lgpop"), 3000, "khung chọn"); if (L === "all") T.q('#lgpop [data-lp="all"]').click(); else for (const t of L) T.qa("#lgpop .d").find((x) => T.n(x).startsWith(t)).querySelector("input").click(); await T.sl(60); await T.sel('#lgpop [data-lp="ok"]'); await T.sl(500); }, d, k, L);
