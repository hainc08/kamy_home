// Mỗi mã hàng chỉ hiện công đoạn của mã đó (CR-020)
import { tc, eq, has, yes, base, units } from "./tc.mjs";

const mp = (op, stage, from, lines, o = {}) => ({ op, stage, from, lines: lines.map(([color, qty, to]) => ({ code: "AO-01", color, qty, to })), by: "demo-owner", byName: "Demo", at: Date.now() - 3600000, ...o });
const SEED = (o = {}) => { const d = { ...base({}), ...units, matskip: { "AO-01": { at: 1 } }, mprod: { d1: mp("in", "cat", "", [["Đen", 40, "CUT"]]), ...(o.mprod || {}) } }; d.products["AO-01"].stages = o.stages ?? ["may"]; if (o.undecl) delete d.products["AO-01"].stages; return d; };
// Mở phiếu giao từ cắt, thêm mã AO-01, trả các công đoạn đang hiện ở phần Chuyển đến và nút công đoạn đã ẩn
const nhin = (p) => p.run(async () => {
  await T.until(() => __ev("!!P['AO-01']&&loaded&&MP.length>0"), 8000, "app");
  __ev("close()"); __ev("mReset()"); show("phieu"); setType("prod"); await T.sl(100);
  await T.sel('#prodw [data-mt="cat"]'); await T.sel('#prodw [data-mop="out"]'); await T.sl(100);
  if (!T.q("#mlines input")) { T.set("#gq", "AO-01"); await T.sel('#prodw [data-madd="AO-01"]'); } await T.sl(250);
  const st = () => T.qa("#mtop .stcol").map((x) => x.textContent.trim());
  const r = { st: st(), more: T.q("#mtop [data-kpcdall]")?.textContent || "" };
  if (r.more) { await T.sel("#mtop [data-kpcdall]"); await T.sl(200); r.all = st(); }
  return r;
});

tc("CGD-01", "CR-020 nghiệm thu 1", "Cao", "Mã chỉ tích Cắt, May, Hoàn thiện: giao từ cắt chỉ hiện nhà may; bấm “+ Công đoạn đã ẩn” thì hiện In, thêu", { seed: SEED(), given: "AO-01 tích công đoạn May; kho cắt nháp 40", steps: "Sản xuất → Cắt → Hàng cắt giao đi → thêm AO-01", expect: "Chuyển đến chỉ có Nhà may; có nút “+ Công đoạn đã ẩn (1)”; bấm vào thì có In, thêu" }, async ({ p }) => {
  const r = await nhin(p);
  eq(r.st.map((x) => /Nhà may/.test(x)), [true], "chỉ nhà may");
  has(r.more, /\+ Công đoạn đã ẩn \(1\)/, "nút công đoạn đã ẩn");
  yes(r.all.some((x) => /In, thêu/.test(x)) && r.all.some((x) => /Nhà may/.test(x)), "bấm vào hiện In, thêu: " + r.all.join(" | "));
});

tc("CGD-02", "CR-020 nghiệm thu 2, 5", "Cao", "Giao sang công đoạn đã ẩn rồi lưu: lần sau mã có công đoạn đó", { seed: SEED(), given: "Như CD-01", steps: "Hàng cắt giao đi → In Thêu A 10 cái → Lưu", expect: "AO-01 có thêm In, thêu; lần sau giao từ cắt hiện In, thêu" }, async ({ s, p }) => {
  await nhin(p); // đã bấm "+ Công đoạn đã ẩn"
  await p.run(async () => {
    await T.sel('#prodw [data-mdst="t1"]'); await T.sl(150);
    const i = [...document.querySelectorAll("#mlines input")].find((x) => x.dataset.k === "AO-01|Đen|t1"); if (!i) throw new Error("không có ô In Thêu A");
    T.set(i, 10); const r = T.q('#mlines [data-mrate="AO-01"]'); if (r) T.set(r, 2000);
    await T.sel("#msave"); await T.asks(2, 250); await T.until(() => T.q("#sh [data-mok]"), 4000, "màn kiểm tra"); await T.sel("#sh [data-mok]"); await T.asks(3, 400); await T.sl(500);
  });
  await p.run(() => T.until(() => __ev("(P['AO-01'].stages||[]).includes('theu')"), 4000, "mã có thêm công đoạn"));
  eq(s.all("products")["AO-01"].stages, ["may", "theu"], "công đoạn của mã trên máy chủ");
  const r = await nhin(p);
  yes(r.st.some((x) => /In, thêu/.test(x)), "lần sau hiện In, thêu: " + r.st.join(" | "));
});

tc("CGD-03", "CR-020 nghiệm thu 3, quy tắc 4", "Cao", "Đang cầm hàng ở công đoạn đã bỏ tích thì vẫn hiện; mã chưa khai, chưa từng sản xuất thì hiện đủ", { seed: SEED({ stages: ["may"], mprod: { d2: mp("in", "theu", "CUT", [["Đen", 20, "t1"]]) } }), given: "AO-01 chỉ tích May nhưng In Thêu A đang cầm 20", steps: "Hàng cắt giao đi → thêm AO-01", expect: "Vẫn hiện In, thêu" }, async ({ p }) => {
  const r = await nhin(p);
  yes(r.st.some((x) => /In, thêu/.test(x)), "đang cầm hàng thì hiện: " + r.st.join(" | "));
  eq(r.more, "", "không có công đoạn ẩn");
});

tc("CGD-04", "CR-020 quy tắc 1, 4", "Vừa", "Form mã hàng có hàng ô công đoạn; mã cũ chưa khai gợi ý theo công đoạn đã qua; bỏ tích thì ẩn ô giá, lưu thì nhớ", { seed: SEED({ undecl: true, mprod: { d2: mp("in", "may", "CUT", [["Đen", 20, "m1"]]) } }), given: "AO-01 chưa khai, đã từng giao nhà may", steps: "Sửa mã AO-01 → xem hàng Công đoạn của mã này → bỏ tích Giặt → Lưu", expect: "Chỉ May được tích sẵn; ô giá giặt ẩn; mã lưu công đoạn May" }, async ({ s, p }) => {
  const r = await p.run(async () => {
    await T.until(() => __ev("!!P['AO-01']&&loaded"), 8000, "app");
    __ev("editProduct('AO-01')"); await T.until(() => T.q("#kpcdw [data-kpcd]"), 4000, "hàng ô công đoạn");
    const on = [...document.querySelectorAll("#kpcdw [data-kpcd]")].filter((i) => i.checked).map((i) => i.dataset.kpcd);
    const giat = document.querySelector('#kpcdw [data-kpcd="giat"]'); giat.checked = true; giat.dispatchEvent(new Event("change", { bubbles: true })); giat.checked = false; giat.dispatchEvent(new Event("change", { bubbles: true }));
    await T.sl(100);
    const shown = (st) => getComputedStyle(document.querySelector(`#fratew [data-frt="${st}"]`).closest(".frg")).display !== "none";
    const an = !shown("giat") && !shown("theu") && shown("may");
    await T.sel("#fsave"); await T.asks(2); await T.sl(600);
    return { on, an };
  });
  eq(r.on, ["may"], "gợi ý theo công đoạn đã qua");
  yes(r.an, "ô giá In thêu, Giặt ẩn, May hiện");
  eq(s.all("products")["AO-01"].stages, ["may"], "lưu công đoạn của mã");
});
