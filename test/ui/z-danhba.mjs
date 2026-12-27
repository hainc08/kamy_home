// Danh bạ dưới Trang chủ, số đỏ giao dịch mới (CR-071)
import { tc, eq, has } from "./tc.mjs";
import { ON, shop, only } from "./c-quyen.mjs";
import { D } from "./z-socai.mjs";
const GD = { env: { KAMY_GD: "moi" }, gd: 1, ms: 60000 };
const san = (p, s = 'pa:k1') => p.run((s) => T.until(() => T.q(`#gddb [data-db="${s}"]`), 9000, "danh bạ"), s);
const dong = (p, k) => p.run((k) => { const b = T.q(`#gddb [data-db="${k}"]`); return b && [T.n(b.querySelector("b")), [...b.querySelectorAll("small")].map((x) => T.n(x)).join(" | "), T.n(b.querySelector("em") || document.createElement("i"))]; }, k);
for (const vp of ["pc", "phone"]) tc("DB-01" + (vp === "pc" ? "a" : "b"), "CR-071", "Cao", "Danh bạ: đủ khách, chi nhánh, NCC, nhà gia công; có giao dịch mới thì hiện số đỏ và lên đầu, mở xem thì hết (" + vp + ")", { ...GD, vp, seed: D(), given: "Đã dùng app từ trước", steps: "Bán hai đơn cho Khách Một từ máy khác; bấm vào Khách Một; quay lại", expect: "Hiện số 2, đứng đầu; mở xem xong hết số; tải lại trang vẫn hết" }, async ({ s, p }) => {
  await san(p); await p.run(() => T.until(() => T.q('#gddb [data-db="br:b1"]'), 6000, "chi nhánh")); eq(await p.run(() => T.qa("#gddb em").length), 0, "lần đầu không báo đỏ cả loạt");
  eq([(await dong(p, "pa:k1"))[1], (await dong(p, "sup:v1"))[1], (await dong(p, "mu:m1"))[1]], ["Thu tiền | Còn nợ", "Trả tiền | Shop nợ", "Trừ đền | Đang cầm 68 cái · Shop nợ"], "dòng phụ");
  for (const i of [1, 2]) await s.post("/api/set", { c: "moves", id: "moi" + i, data: { type: "out", reason: "store", partner: "k1", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: i, unit: 200000, cost: 90000 }], at: Date.now() + i, by: "demo-owner" }, bulk: true });
  await p.run(() => T.until(() => T.q('#gddb [data-db="pa:k1"] em')?.textContent === "2", 9000, "số đỏ")); eq(await p.run(() => [T.q("#gddb .gddbl>button").dataset.db, T.text("#gddb [data-dbn=kh] em")]), ["pa:k1", "1"], "đứng đầu, nhóm Khách có 1 người");
  if (process.env.SHOT) { await p.run(() => T.q("#gddb").scrollIntoView()); await p.shot(`${process.env.SHOT}/db-${vp}.png`); }
  eq(await p.run(() => [document.documentElement.scrollWidth <= innerWidth, T.qa("#gddb button").every((b) => b.getBoundingClientRect().height >= 44)]), [true, true], "vừa màn, đủ chạm");
  await p.run(async () => { await T.sel('#gddb [data-db="pa:k1"]'); await T.until(() => T.q("#sh .sotb"), 4000, "bảng"); __ev("close()"); await T.sl(400); }); eq((await dong(p, "pa:k1"))[2], "", "xem xong hết số");
  await p.run(() => location.reload()).catch(() => {}); await new Promise((r) => setTimeout(r, 1500)); await san(p); eq((await dong(p, "pa:k1"))[2], "", "tải lại vẫn hết");
  await p.run(() => T.sel("#gddb [data-dbn=gc]")); eq(await p.run(() => T.qa("#gddb h3").map((x) => T.n(x))), await p.ev("SORD.filter(s=>Object.values(MU).some(x=>x.stage===s)).map(s=>STG[s])"), "nhà gia công theo thứ tự công đoạn");
  await p.run(async () => { await T.sel('#gddb [data-db="mu:m1"]'); await T.sl(300); }); has(await p.run(() => T.text("#sh")), /Đang cầm 68 cái/, "mở nhà gia công"); await p.run(async () => { __ev("close()"); await T.sel("#gddb [data-dbn='']"); await T.sel('#gddb [data-db="br:b1"]'); await T.sl(400); }); has(await p.run(() => T.text("#sh")), /Q1|Chi nhánh/, "mở chi nhánh");
});
tc("DB-02", "CR-071", "Cao", "Danh bạ theo quyền: không xem khách thì không có khách; không có quyền tiền công thì không hiện tiền", { ...ON, env: { ...ON.env, KAMY_GD: "moi" }, gd: 1, raw: true, ms: 60000, given: "Nhân viên chỉ xem sản xuất", steps: "Mở Trang chủ", expect: "Chỉ có nhà gia công, không có số tiền" }, async ({ s, page }) => {
  const { nv } = await shop(s, only("m_view"), D()), p = await page({ cookie: nv }); await san(p, "mu:m1"); eq(await p.run(() => [T.qa("#gddb [data-db]").every((b) => b.dataset.db.startsWith("mu:")), / đ|nợ/i.test(T.text("#gddb .gddbl"))]), [true, false], "nhóm, tiền");
});
tc("DB-03", "CR-071", "Vừa", "Danh bạ dài: kéo xuống thì hiện tiếp, thanh xanh vẫn đứng yên trên đầu", { ...GD, vp: "phone", seed: (() => { const d = D(); for (let i = 0; i < 130; i++) d.partners["z" + i] = { kind: "customer", name: "Khách số " + i }; return d; })(), given: "130 khách", steps: "Kéo xuống cuối", expect: "Đủ mọi người, thanh xanh ở mép trên" }, async ({ p }) => {
  await san(p); const n = await p.ev("Object.keys(PA).length"); await p.run(async () => { for (let i = 0; i < 12; i++) { scrollTo(0, 1e6); await T.sl(200); } }); eq(await p.run((n) => [T.qa('#gddb [data-db^="pa:"]').length === n, Math.round(T.q("header.gdhome").getBoundingClientRect().top)], n), [true, 0], "đủ dòng, thanh xanh cố định");
});
