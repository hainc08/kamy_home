// Kết sổ đếm tiền mặt (CR-034): nhập tiền mặt đếm được, app hiện thừa thiếu so với sổ, chốt sổ ngày lưu bản đối chiếu; không sửa Tồn quỹ
import { tc, eq, has, yes, base } from "./tc.mjs";

const day = (t) => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const NOW = Date.now(), AT = Math.max(new Date(NOW).setHours(0, 0, 0, 0) + 1000, NOW - 600e3), HOM = day(NOW);
const SEED = (o = {}) => ({ ...base(), settings: { fundopen: { rows: [{ id: "o1", at: AT, cash: 1200000, bank: 0, note: "" }], at: AT, by: "demo-owner" } }, ...o });
const G = { env: { KAMY_GUARD: "on" }, init: "window.__pinTay=1" };
const ks = (p, d) => p.run(async (d) => { __ev("close()"); if (d != null) __ev(`RG.ks.d=${d}`); __ev("ksView()"); await T.sl(400); return { box: !!T.q("#kpksc"), txt: T.n(document.querySelector("#kpks") || document.body) }; }, d);
const ready = (p) => p.run(() => T.until(() => __ev("(FO.rows||[]).length===1&&!!P['AO-01']"), 8000, "dữ liệu"));

tc("KD-01", "CR-034", "Cao", "Kết sổ hôm nay: nhập tiền mặt đếm được thì hiện thừa thiếu; Chốt sổ ngày lưu bản chốt", { given: "Tiền mặt trên sổ hôm nay 1.200.000", steps: "Kết sổ → Tiền mặt đếm được 1.150.000 → Chốt sổ ngày", expect: "Hiện tiền trên sổ 1.200.000, Thiếu 50.000; lưu bản chốt ngày hôm nay: sổ 1.200.000, đếm 1.150.000, chênh −50.000; Tồn quỹ giữ nguyên", seed: SEED() }, async ({ s, p }) => {
  await ready(p); const r = await ks(p, 1); yes(r.box, "không có ô đếm tiền: " + r.txt.slice(0, 300)); has(r.txt, /1\.200\.000/, "tiền mặt trên sổ");
  const t = await p.run(async () => { T.set("#kpksc", 1150000); await T.sl(150); const d = T.n(T.q("#kpksd")); await T.sel("#kpks [data-kpksok]"); await T.asks(2); await T.sl(600); return d; });
  has(t, /Thiếu 50\.000/, "số chênh");
  const c = s.all("ksclose")[HOM] || {};
  eq([c.day, c.book, c.counted, c.diff, !!c.at, !!c.by], [HOM, 1200000, 1150000, -50000, true, true], "bản chốt đã lưu");
  eq(await p.ev("tqData(Date.now()+1e6).cash"), 1200000, "Tồn quỹ tiền mặt không đổi");
});
tc("KD-02", "CR-034", "Vừa", "Kết sổ nhiều ngày không có ô đếm tiền", { given: "Có tiền mặt", steps: "Kết sổ → chọn Tháng này", expect: "Không có ô Tiền mặt đếm được, có nút xem các ngày đã chốt", seed: SEED() }, async ({ p }) => {
  await ready(p); const r = await ks(p, -2); eq(r.box, false, "ô đếm tiền"); has(r.txt, /ngày đã chốt/i, "nút xem các ngày đã chốt");
});
tc("KD-03", "CR-034", "Cao", "Sửa bản chốt cần mật mã và lý do", { ...G, given: "Hôm nay đã chốt: đếm 1.150.000; đã đặt mật mã", steps: "Kết sổ → sửa tiền đếm thành 1.200.000 → Lưu bản chốt; gọi thẳng server không có vé", expect: "Hỏi mật mã và lý do; điền đúng thì lưu đếm 1.200.000, chênh 0; server không có vé trả 428", seed: SEED({ ksclose: { [HOM]: { day: HOM, book: 1200000, counted: 1150000, diff: -50000, note: "", at: AT, by: "demo-owner", byName: "Chủ" } } }) }, async ({ s, p }) => {
  await ready(p); eq((await s.raw("/api/update", { c: "ksclose", id: HOM, data: { counted: 1 } })).status, 428, "server không có vé");
  const r = await ks(p, 1); has(r.txt, /Đã chốt/, "báo đã chốt");
  await p.run(async () => { T.set("#kpksc", 1200000); await T.sl(100); await T.sel("#kpks [data-kpksok]"); await T.until(() => T.q("#kppin"), 3000, "hộp mật mã"); T.pin(); await T.until(() => !T.q("#kppin"), 3000, "hộp đóng"); await T.sl(600); });
  const c = s.all("ksclose")[HOM]; eq([c.counted, c.diff], [1200000, 0], "bản chốt sau khi sửa");
});
tc("KD-04", "CR-034", "Vừa", "Danh sách các ngày đã chốt kèm thừa thiếu", { given: "Đã chốt 2 ngày: một ngày thiếu 20.000, một ngày thừa 10.000", steps: "Kết sổ → Các ngày đã chốt", expect: "Hai dòng, mới nhất trước, ghi Thiếu 20.000 và Thừa 10.000", seed: SEED({ ksclose: { "2026-01-02": { day: "2026-01-02", book: 500000, counted: 480000, diff: -20000, at: 2, by: "demo-owner", byName: "Chủ" }, "2026-01-01": { day: "2026-01-01", book: 300000, counted: 310000, diff: 10000, at: 1, by: "demo-owner", byName: "Chủ" } } }) }, async ({ p }) => {
  await ready(p); await ks(p, 1);
  const t = await p.run(async () => { await T.sel("#kpks [data-kpkslist]"); await T.sl(300); return T.n(T.q("#kpksl")); });
  yes(/02\/01\/2026.*Thiếu 20\.000.*01\/01\/2026.*Thừa 10\.000/.test(t), "danh sách: " + t);
});
tc("KD-05", "CR-034", "Vừa", "Bản PDF Kết sổ có phần tiền mặt đếm được", { given: "Tiền mặt trên sổ 1.200.000", steps: "Kết sổ hôm nay → nhập 1.150.000 → lấy nội dung PDF", expect: "Nội dung PDF có tiền trên sổ 1.200.000, đếm được 1.150.000, Thiếu 50.000", seed: SEED() }, async ({ p }) => {
  await ready(p); await ks(p, 1);
  const t = await p.run(async () => { T.set("#kpksc", 1150000); await T.sl(150); const d = document.createElement("div"); d.innerHTML = __ev("window.kpKS&&kpKS.pdf?kpKS.pdf():''"); return T.n(d); });
  has(t, /1\.200\.000/, "tiền trên sổ"); has(t, /1\.150\.000/, "tiền đếm"); has(t, /Thiếu 50\.000/, "chênh");
  has(await p.ev("String(ksView)"), /kpKS\.pdf/, "nút PDF lấy cả phần đếm tiền");
});
