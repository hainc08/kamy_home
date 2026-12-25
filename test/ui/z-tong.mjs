// Tìm mã thì hiện đủ số hàng đang ở từng khâu sản xuất, Tổng thực tế, Chờ cắt để riêng (CR-007)
import { tc, eq, has, yes, base, units } from "./tc.mjs";

const mp = (op, stage, from, lines, o = {}) => ({ op, stage, from, lines: lines.map(([color, qty, to]) => ({ code: "AO-01", color, qty, to })), by: "demo-owner", byName: "Demo", at: Date.now() - 3600000, ...o });
// Kho chính 30; đã cắt 48 (phiếu cắt 50), đã giao May 20 → chưa giao 28; May giữ 20; phiếu cắt chờ 70
const SEED = () => ({
  ...base({ "Đen__S": 10, "Đen__M": 20 }), ...units, matskip: { "AO-01": { at: 1 } },
  mprod: { d1: mp("in", "cat", "", [["Đen", 48, "CUT"]], { at: Date.now() - 7200000 }), d2: mp("in", "may", "CUT", [["Đen", 20, "m1"]]) },
  cutords: {
    c1: { status: "open", lines: [{ code: "AO-01", color: "Đen", qty: 70 }], at: Date.now() - 600000, by: "demo-owner" },
    c2: { status: "done", lines: [{ code: "AO-01", color: "Đen", qty: 50 }], mdoc: "d1", doneAt: Date.now() - 7000000, at: Date.now() - 8000000, by: "demo-owner" },
    c3: { status: "deleted", lines: [{ code: "AO-01", color: "Đen", qty: 999 }], at: Date.now() - 500000, by: "demo-owner" },
  },
});
const N = { seed: SEED() };

tc("TG-01", "CR-007 quy tắc 1–8", "Cao", "Thẻ mã và chi tiết mã hiện Đang làm (đã cắt chưa giao + công đoạn), Tổng thực tế, Chờ cắt để riêng", { ...N, given: "Kho chính 30; phiếu cắt 50 đã cắt 48, giao May 20; phiếu cắt chờ 70; một phiếu cắt đã xóa 999", steps: "Gõ AO-01 ở trang chủ → xem thẻ → mở chi tiết mã", expect: "Thẻ: Kho 30 · Đang làm 48 · Chờ cắt 70 · Tổng thực tế 78, nhắc 28 đã cắt chưa giao; chi tiết có bảng theo màu cộng đúng, phiếu đã xóa không tính" }, async ({ p }) => {
  const r = await p.run(async () => {
    await T.until(() => __ev("!!P['AO-01']&&loaded&&MP.length===2&&CO.length>0"), 8000, "app");
    T.set("#q", "AO-01"); await T.sl(500);
    const card = await T.until(() => T.q("#list .kptg"), 5000, "dòng gọn trên thẻ");
    __ev("openProduct('AO-01')"); const t = await T.until(() => T.q("#sh #kptong"), 4000, "bảng chi tiết");
    const rows = [...t.querySelectorAll("table")[1].querySelectorAll("tbody tr")].map((tr) => [...tr.children].map((td) => td.textContent.trim()));
    return { card: card.textContent, det: t.textContent, rows, btn: [...document.querySelectorAll("#sh [data-kptco]")].map((b) => b.textContent) };
  });
  has(r.card, /Kho 30 · Đang làm 48 · Chờ cắt 70 · Tổng thực tế 78/, "dòng gọn");
  has(r.card, /28 đã cắt chưa giao/, "nhắc chưa giao");
  has(r.det, /Tổng thực tế 78/, "tổng");
  has(r.det, /Đã cắt, chưa giao \(!\)28/, "dòng chưa giao");
  has(r.det, /Xưởng May20/, "nhà may");
  has(r.det, /Chờ cắt \(chưa tính\)70/, "chờ cắt");
  yes(!/999/.test(r.det), "phiếu đã xóa không tính");
  has(r.btn.join("|"), /phiếu 50 · đã cắt 48 · chưa giao 28/, "số trên phiếu và số đã cắt");
  has(r.btn.join("|"), /Chờ cắt .*: 70 cái · /, "phiếu chờ cắt");
  const wip = r.rows.filter((x) => !/^Chờ cắt/.test(x[0])).reduce((a, x) => a + +x[2], 0);
  eq([wip, r.rows.filter((x) => /^Chờ cắt/.test(x[0])).reduce((a, x) => a + +x[2], 0)], [48, 70], "bảng theo màu cộng bằng thẻ");
});

tc("TG-02", "CR-007 nơi hiển thị", "Vừa", "Ô Gõ mã hàng ở khu sản xuất có dòng gọn; bấm số phiếu cắt mở phiếu", { ...N, given: "Như TT-01", steps: "Sản xuất → gõ AO-01 ở ô Gõ mã hàng; chi tiết mã → bấm phiếu chờ cắt", expect: "Gợi ý có dòng Đang làm 48 · Chờ cắt 70; mở được phiếu cắt" }, async ({ p }) => {
  const r = await p.run(async () => {
    await T.until(() => __ev("!!P['AO-01']&&loaded&&CO.length>0"), 8000, "app");
    show("phieu"); setType("prod"); await T.sl(200); await T.sel('#prodw [data-mt="may"]'); await T.sl(150);
    T.set("#gq", "AO-01"); await T.sl(400);
    const sg = await T.until(() => T.q("#msug .kptg"), 4000, "dòng gọn ở gợi ý");
    const s = sg.textContent;
    __ev("show('kho')"); await T.sl(150); __ev("openProduct('AO-01')");
    const b = await T.until(() => [...document.querySelectorAll("#sh [data-kptco]")].find((x) => /Chờ cắt/.test(x.textContent)), 4000, "nút phiếu");
    b.click(); await T.sl(500);
    return { s, sh: T.text("#sh") };
  });
  has(r.s, /Đang làm 48 · Chờ cắt 70/, "gợi ý");
  has(r.sh, /AO-01/, "mở phiếu cắt");
  has(r.sh, /70/, "số trên phiếu");
});
