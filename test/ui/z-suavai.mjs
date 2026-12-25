// CR-046: mã sai định dạng báo đúng ký tự sai; mã vải chưa có số lượng sửa được đủ ô như lúc tạo
import { tc, eq, has, yes, base } from "./tc.mjs";

const V = (code, o = {}) => ({ code, name: "Vải " + code, unit: "m", buyUnit: "m", per: 1, price: 40000, stock: 0, fab: true, colors: ["Đen"], at: 1, ...o });
const DB = (o = {}) => ({ ...base({}), mats: { V1: V("V1"), V2: V("V2", { stock: 10 }), V3: V("V3") }, msup: { v2: { name: "NCC Vải", fab: true, createdAt: 1 } }, bom: { "AO-01": { mats: [{ mat: "V3", qty: 1.5 }] } }, ...o });
const sua = (p, id) => p.run(async (id) => { await T.until(() => __ev(`!!MATS['${id}']`)); __ev(`fabView('${id}')`); await T.sel("#sh [data-fvinfo]"); await T.asks(1, 300); await T.until(() => T.q("#fin")); await T.sl(100); }, id);
const luu = (p) => p.run(async () => { await T.sel("#sh [data-fiok]"); await T.asks(2, 300); await T.sl(700); return T.toasts.map((x) => x.s).join("|"); });

tc("SVM-01", "CR-046", "Cao", "Tạo mã vải có dấu, khoảng trắng: chỉ rõ ký tự sai, gợi ý mã đúng", { given: "", steps: "Màn Vải, + Tạo mã vải, gõ VẢI ĐỎ; bấm gợi ý; Tạo mã vải", expect: "Báo khoảng trắng, Ả, Đ, Ỏ và khóa nút; gợi ý VAI-DO; lưu được; không báo mất mạng", seed: DB() }, async ({ s, p }) => {
  const r = await p.run(async () => { await T.until(() => __ev("!!MATS.V1")); __ev("fabForm(null,null,1)"); await T.until(() => T.q("#fbc")); T.set("#fbc", "vải đỏ"); await T.sl(200); return [T.text("#sh .kpdup"), document.querySelector("#sh [data-fbok]").disabled]; });
  has(r[0], /không dùng được: Ả {1,2}khoảng trắng {1,2}Đ {1,2}Ỏ/, "báo"); eq(r[1], true, "khóa nút");
  const t = await p.run(async () => { await T.sel('#sh [data-kpsug="VAI-DO"]'); await T.sl(200); await T.sel("#sh [data-fbok]"); await T.sl(800); return T.toasts.map((x) => x.s).join("|"); }); yes(s.all("mats")["VAI-DO"], "chưa lưu " + t); yes(!/mạng/.test(t), t);
});
tc("SVM-02", "CR-046", "Cao", "Mã hàng có dấu cũng báo đúng nguyên nhân", { given: "", steps: "Form tạo mã, gõ ÁO/1", expect: "Báo Á và /, gợi ý AO-1", seed: DB() }, async ({ p }) => {
  has(await p.run(async () => { __ev("show('them')"); await T.sl(300); T.set("#fcode", "áo/1"); await T.sl(200); return T.text("#v-them .kpdup"); }), /Á {1,2}\/.*AO-1/, "báo");
});
tc("SVM-03", "CR-046", "Cao", "Mã vải chưa có số lượng: sửa mã, màu, khổ, gam, giá", { given: "V1 tồn 0, chưa có phiếu", steps: "Sửa mã vải: V1 → V9, màu Đen, Be, khổ 1,5, gam 200, giá 45.500; Lưu", expect: "Có V9 đúng số, V1 hết; tên giữ nguyên", seed: DB() }, async ({ s, p }) => {
  await sua(p, "V1"); await p.run(() => { T.set("#fic", "v9"); T.set("#ficol", "Đen, Be"); T.set("#fifw", "1,5"); T.set("#figsm", "200"); T.set("#fipr", "45.500"); }); const t = await luu(p), m = s.all("mats");
  yes(m.V9 && !m.V1, "đổi mã: " + t); eq([m.V9.code, m.V9.name, m.V9.colors, m.V9.fw, m.V9.gsm, m.V9.price, m.V9.stock, "id" in m.V9], ["V9", "Vải V1", ["Đen", "Be"], 1.5, 200, 45500, 0, false], "V9");
});
tc("SVM-04", "CR-046", "Cao", "Mã vải đã có số lượng, hoặc nằm trong định mức", { given: "V2 còn 10 m; V3 nằm trong định mức AO-01", steps: "Mở Sửa mã vải của V2, V3; sửa màu V3", expect: "V2 chỉ có các ô cũ và lời giải thích; V3 khóa ô mã, đổi màu lưu được, định mức giữ nguyên", seed: DB() }, async ({ s, p }) => {
  await sua(p, "V2"); eq(await p.run(() => [!!document.querySelector("#kpff"), /đã có số lượng/.test(T.text("#sh"))]), [false, true], "V2");
  await sua(p, "V3"); eq(await p.run(() => [document.querySelector("#fic").disabled, /AO-01/.test(T.text("#kpff"))]), [true, true], "V3"); await p.run(() => T.set("#ficol", "Đỏ")); await luu(p);
  eq([s.all("mats").V3.colors, s.all("bom")["AO-01"].mats[0].mat], [["Đỏ"], "V3"], "lưu");
});
tc("SVM-05", "CR-046", "TB", "Đổi sang mã đã có hoặc mã sai định dạng thì không lưu", { given: "", steps: "V1 → V2; V1 → V Ả", expect: "Báo đúng lý do, dữ liệu giữ nguyên", seed: DB() }, async ({ s, p }) => {
  for (const [c, re] of [["V2", /V2 đã có/], ["V ả", /không dùng được/]]) { await sua(p, "V1"); await p.run((c) => T.set("#fic", c), c); has(await luu(p), re, c); }
  eq(Object.keys(s.all("mats")).sort(), ["V1", "V2", "V3"], "mã vải");
});
