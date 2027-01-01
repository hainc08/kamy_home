// Bàn phím số không nhảy về chữ cái khi đang gõ (CR-109). Chrome không có bàn phím iPhone nên ca soi đúng nguyên nhân: ô đang gõ bị thay bằng ô mới, hoặc ô số dùng bàn phím chữ.
import { tc, eq } from "./tc.mjs";
import { DB2, FULL } from "./t-tongthe.mjs";
const DT = { width: 375, height: 800, deviceScaleFactor: 2, mobile: true };
for (const gd of ["", "moi"]) {
  const G = gd ? { env: { KAMY_GD: "moi" }, gd: 1 } : {}, k = gd ? "b" : "a";
  tc("BPS-01" + k, "CR-109", "Cao", "Tồn đầu kỳ: gõ số ở ô tìm mã không bị thay ô, mọi ô số lượng dùng bàn phím số", { ...G, given: "Điện thoại 375px", steps: "Gõ từng số vào ô tìm ở từng thẻ; mở mã", expect: "Ô đang gõ giữ nguyên, danh sách vẫn lọc", seed: DB2() }, async ({ p }) => {
    await FULL(p).catch(() => {}); await p.vp(DT);
    eq(await p.run(async () => {
      const R = []; __ev("otView()"); await T.sl(200);
      for (const t of ["p", "b", "m", "f", "sx"]) {
        T.q(`#otw [data-ott="${t}"]`).click(); await T.sl(120); if (t === "sx") { T.q("#otw [data-kpou]")?.click(); await T.sl(100); }
        const i = T.q("#otq"), mot = T.q("#otw [data-otop]"); if (!i) { R.push(t + ": thiếu ô tìm"); continue; } i.focus();
        for (const s of ["0", "01", "019"]) { i.value = s; i.dispatchEvent(new Event("input", { bubbles: true })); await T.sl(40); if (!i.isConnected || document.activeElement !== i || T.qa("#otq").length !== 1) { R.push(`${t}: ô tìm bị thay sau “${s}”`); break; } }
        if (i.isConnected) { if (T.q("#otw [data-otop]")) R.push(t + ": không lọc"); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); await T.sl(40); if (mot && !T.q("#otw [data-otop]")) R.push(t + ": không hiện lại"); }
        T.q("#otw [data-otop]")?.click(); await T.sl(100);
        const O = T.qa("#otb input").filter((e) => e.id !== "otq"); if (!O.length) R.push(t + ": không có ô số"); for (const e of O) if (!/^(numeric|decimal)$/.test(e.inputMode)) R.push(`${t}: ${Object.keys(e.dataset)} dùng bàn phím ${e.inputMode || "chữ"}`);
      }
      return R;
    }), [], "ô nhập");
  });
  tc("BPS-02" + k, "CR-109", "Cao", "Nút + Cây: gõ nhiều cây bằng bàn phím số, không rời ô", { ...G, given: "Mã vải V1", steps: "Gõ 109, bấm + Cây, gõ 98,5; màn nhập vải làm tương tự", expect: "2 cây, 207,5 y; con trỏ vẫn ở ô", seed: DB2() }, async ({ p }) => {
    await FULL(p).catch(() => {}); await p.vp(DT);
    eq(await p.run(async () => {
      __ev("otView()"); await T.sl(200); T.q('#otw [data-ott="f"]').click(); await T.sl(120);
      const i = T.q("#otw [data-kpoyd]"), b = i.parentElement.querySelector("[data-kpcach]"), go = (v) => { i.value += v; i.dispatchEvent(new Event("input", { bubbles: true })); };
      i.focus(); b.click(); const rong = i.value; go("109"); const giu = !b.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true })); b.click(); b.click(); const v = i.value; go("98,5");
      const r = b.getBoundingClientRect(), sh = T.q("#sh").getBoundingClientRect(), o = [rong, giu, v, document.activeElement === i, /2 cây · 207,5 y/.test(T.n(i.closest("[data-kpoyb]"))), r.height >= 44, r.right <= sh.right];
      __ev("sheetDirty=false;close();fabForm('')"); await T.sl(300); const f = T.q("#sh [data-frp]"); f.focus(); f.value = "45"; f.parentElement.querySelector("[data-kpcach]").click(); f.value += "48,5"; f.dispatchEvent(new Event("change", { bubbles: true })); await T.sl(100);
      return [...o, f.inputMode, T.qa("#sh input").filter((e) => /^(45|48,5)$/.test(e.value)).length];
    }), ["", true, "109 ", true, true, true, true, "decimal", 2], "gõ nhiều cây");
  });
  tc("BPS-03" + k, "CR-109", "TB", "Chọn đơn vị vận chuyển: gõ số điện thoại không bị thay ô", { ...G, given: "Có đơn vị vận chuyển", steps: "Mở hộp chọn, gõ từng số", expect: "Ô giữ nguyên, danh sách lọc theo", seed: { ...DB2(), carriers: { c1: { name: "Xe Bắc", phone: "0912", at: 1 }, c2: { name: "Xe Nam", phone: "0888", at: 1 } } } }, async ({ p }) => {
    await FULL(p).catch(() => {}); await p.vp(DT);
    eq(await p.run(async () => { await T.until(() => window.kpVc?.pick || window.kpVc, 4000); window.kpVc.pick(""); await T.sl(150); const i = T.q("#kpvcq"); i.focus(); for (const v of ["0", "09", "091"]) { i.value = v; i.dispatchEvent(new Event("input", { bubbles: true })); await T.sl(40); } const r = [i.isConnected && document.activeElement === i, T.qa("#kpvcov [data-kpvcto]").filter((b) => b.dataset.kpvcto).length]; T.q("#kpvcov [data-kpvcx]").click(); return r; }), [true, 1], "ô tìm");
  });
}
