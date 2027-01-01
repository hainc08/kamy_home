// Chặn mã trùng, tên trùng (CR-006 A, CR-014 C)
import { tc, eq, has, yes, base, prod, units, move } from "./tc.mjs";

const N = { steps: "", expect: "" };
const K = (name, o = {}) => ({ kind: "customer", name, createdAt: 1, ...o });
const DB = (o = {}) => ({ ...base(), branches: { b1: { name: "Cửa hàng Q1", staff: [], at: 1 }, b2: { name: "Cửa hàng Q2", staff: [], at: 1 } }, ...o });
const seedK = { ...DB(), ...units, partners: { h1: K("Chị Hoa", { phone: "0988777111" }), q: K("Bác Quý", { phone: "0933222444", branch: "b2" }), s1: { kind: "supplier", name: "Minh Phát", createdAt: 1 } }, msup: { v: { name: "Vải Tân", fab: true, at: 1 }, n: { name: "Cúc Sài Gòn", at: 1 } }, mats: { V1: { code: "V1", name: "Vải bò", unit: "m", buyUnit: "m", per: 1, price: 40000, stock: 5, fab: true, colors: ["Đen"], at: 1 }, NVL01: { code: "NVL01", name: "Cúc đồng", unit: "cái", buyUnit: "cái", per: 1, price: 500, stock: 100, at: 1 } } };
// Gõ vào ô rồi đọc dòng báo và nút
const type = (p, id, v, btn) => p.run(async (id, v, btn) => { T.set("#" + id, v); await T.sl(120); const e = document.getElementById(id), w = e.parentElement.classList.contains("row") ? e.parentElement : e, d = w.nextElementSibling; return { msg: d?.classList.contains("kpdup") ? T.n(d) : "", off: document.querySelector(btn).disabled }; }, id, v, btn);

tc("TR-01", "CR-006 A", "Cao", "Tạo mã trùng: báo ngay, khóa nút, đổi mã thì lưu được", { ...N, given: "Đã có AO-01", steps: "Tạo mã hàng, gõ ao-01, xem mã, đổi thành A02, lưu", expect: "Báo mã đã có kèm tên; các ô khác còn nguyên; A02 được tạo, AO-01 không đổi", seed: DB() }, async ({ s, p }) => {
  const old = JSON.stringify(s.all("products")["AO-01"]);
  await p.run(async () => { __ev("resetForm()"); show("them"); T.set("#fname", "Áo mới"); T.set("#fprice", 150000); await T.sl(50); });
  const a = await type(p, "fcode", " ao-01 ", "#fsave"); has(a.msg, "Mã AO-01 đã có (Hàng AO-01). Đổi mã khác để lưu.", "dòng báo"); yes(a.off, "nút Lưu chưa khóa"); has(a.msg, "Xem mã AO-01", "nút xem");
  has(await p.run(async () => { await T.sel(".kpdup [data-kpview]"); await T.sl(200); const t = T.text("#sh"); __ev("close()"); return t; }), "AO-01", "chi tiết mã");
  const b = await type(p, "fcode", "A02", "#fsave"); eq([b.msg, b.off, await p.ev("$('#fname').value")], ["", false, "Áo mới"], "sau khi đổi mã");
  await p.run(async () => { __ev("fCol=[{orig:null,name:'Đen'}];fSz=[{orig:null,name:'S'}];colorList();sizeChips()"); await T.sel("#fsave"); await T.toast(/Đã tạo mã A02/); });
  eq([s.all("products").A02.name, JSON.stringify(s.all("products")["AO-01"]) === old], ["Áo mới", true], "kho");
});
tc("TR-02", "CR-006 A", "Cao", "Mã NVL trùng (cả với mã vải)", { ...N, given: "Có NVL01, vải V1", steps: "Tạo NVL, gõ nvl01, v1", expect: "Báo và khóa", seed: seedK }, async ({ p }) => {
  await p.run(async () => { await T.until(() => __ev("!!MATS.V1")); __ev("matForm()"); await T.sl(100); });
  const a = await type(p, "imc", "nvl01", "#sh [data-imok]"), b = await type(p, "imc", "v1", "#sh [data-imok]"), c = await type(p, "imc", "NVL77", "#sh [data-imok]");
  has(a.msg, "Mã NVL01 đã có (Cúc đồng)", "NVL"); has(b.msg, "Mã V1 đã có", "vải"); eq([a.off, b.off, c.off, c.msg], [true, true, false, ""], "nút");
});
tc("TR-04", "CR-006 A", "Cao", "Tạo hàng loạt có dòng trùng", { ...N, given: "Có AO-01", steps: "Bảng 3 dòng: AO-01, B1, B1; sửa cho khác", expect: "Dòng trùng báo đỏ, nút khóa; sửa xong thì tạo được 3 mã", seed: DB() }, async ({ s, p }) => {
  const rd = () => p.run(() => ({ off: document.querySelector("#sh [data-bok]").disabled, t: T.text("#sh") }));
  await p.run(async () => { const x = (code) => ({ code, name: "", price: 1, cost: 1, colors: ["Đen"], sizes: ["S"], stock: [] }); window.__L = [x("AO-01"), x("B1"), x("B1")]; __ev("bulkProducts(window.__L)"); await T.sl(100); });
  let a = await rd(); has(a.t, "Mã AO-01 đã có", "trùng kho"); has(a.t, "Mã bị trùng trong danh sách", "trùng nhau"); yes(a.off, "nút chưa khóa");
  const put = (i, v) => p.run(async (i, v) => { const e = document.querySelector(`#sh [data-bi="${i}"] [data-bf=code]`); e.value = v; e.dispatchEvent(new Event("change", { bubbles: true })); await T.sl(60); }, i, v);
  await put(0, "a05"); yes((await rd()).off, "còn dòng trùng mà nút đã mở"); await put(2, "b2"); eq((await rd()).off, false, "nút sau khi sửa");
  await p.run(async () => { await T.sel("#sh [data-bok]"); await T.asks(1); await T.toast(/Đã tạo 3 mã/); }); eq(Object.keys(s.all("products")).sort(), ["A05", "AO-01", "B1", "B2"], "mã");
});
const F5 = {
  danhba: ["ep-n", "#sh [data-sv]", "editPartner(null,{kind:'customer'})", "chi  hoa"], phieuban: ["np-n", "#sh2 [data-y]", "void partnerFull('customer','',{})", "CHỊ HOA"], nhanh: ["np-n", "#sh2 [data-y]", "void newPartnerQuick('customer','b1')", "chị hoà"],
  ncchang: ["ep-n", "#sh [data-sv]", "editPartner(null,{kind:'supplier'})", "vải tân"], nccnpl: ["isn", "#sh [data-isok]", "supForm()", "minh phát"], nccvai: ["fsn", "#sh [data-fsok]", "fabSupNew()", "Vải Tân"], muanpl: ["mmsn", "#sh [data-mmsok]", "matMove('buy')", "cúc sài gòn"], muavai: ["fbsnn", "#sh [data-fbsok]", "fabForm(null)", "Vải Tân"], xuong: ["mu-n", "#sh2 [data-y]", "void mUnitForm(null,'may')", "xưởng may"],
};
for (const [k, [id, btn, open, name]] of Object.entries(F5)) tc("TR-05" + k, "CR-014 C", "Cao", "Tên trùng ở form " + k, { ...N, given: "Đã có người cùng tên", steps: "Mở form, gõ tên trùng, rồi thêm số vào tên", expect: "Báo và khóa nút; tên khác thì mở", seed: seedK }, async ({ p }) => {
  await p.run(async (o, id) => { await T.until(() => __ev("!!MSUP.v&&!!MU.m1&&!!PA.h1")); __ev(o); await T.until(() => document.getElementById(id), 3000, id); }, open, id);
  const a = await type(p, id, name, btn), b = await type(p, id, name + " 99", btn); has(a.msg, "Tên này đã có, thêm ký tự để phân biệt.", "dòng báo"); eq([a.off, b.msg, b.off], [true, "", false], "nút");
});
tc("TR-05goiy", "CR-014 C", "Cao", "Gợi ý thêm số điện thoại, nơi; Dùng người này", { ...N, given: "Khách xưởng Chị Hoa", steps: "Thêm khách trùng tên có SĐT ở Q1; bấm gợi ý; làm lại ở kho chính rồi bấm Dùng người này", expect: "Điền tên mới; dùng lại người cũ, không tạo thêm", seed: seedK }, async ({ s, p }) => {
  const r = await p.run(async () => { await T.until(() => __ev("!!PA.h1&&!!BRS.b1")); window.__r = null; __ev("newPartnerQuick('customer','b1').then(x=>window.__r=x)"); T.set("#np-n", "Chị Hoa"); T.set("#np-p", "0912340912"); await T.sl(120); const t = T.qa("#sh2 [data-kpsug]").map(T.n), use = T.qa("#sh2 [data-kpuse]").length; await T.sel("#sh2 [data-kpsug]"); await T.sl(100); const v = T.q("#np-n").value; await T.sel("#sh2 [data-y]"); await T.until(() => window.__r); return { t, use, v }; });
  eq(r, { t: ["Chị Hoa 0912", "Chị Hoa Cửa hàng Q1"], use: 0, v: "Chị Hoa 0912" }, "gợi ý ở chi nhánh"); eq(s.list("partners").filter((x) => x.name === "Chị Hoa 0912").map((x) => x.branch), ["b1"], "khách mới thuộc chi nhánh");
  const u = await p.run(async () => { window.__r = null; __ev("partnerFull('customer','Chị Hoa',{}).then(x=>window.__r=x)"); await T.until(() => T.q("#sh2 [data-kpuse]"), 3000, "nút dùng người này"); await T.sel("#sh2 [data-kpuse]"); await T.until(() => window.__r); return window.__r; });
  eq([u, s.list("partners").length], ["h1", 4], "dùng người cũ");
});
tc("TR-05nhieu", "CR-014 C", "Cao", "Thêm nhiều người một lúc", { ...N, given: "Có Chị Hoa", steps: "Bảng 2 dòng: Chị Hoa, Anh Nam; sửa tên dòng 1", expect: "Khóa tới khi hết trùng; không âm thầm bỏ qua", seed: seedK }, async ({ s, p }) => {
  const q = await p.run(async () => { await T.until(() => __ev("!!PA.h1")); const x = (name) => ({ kind: "customer", name, phone: "", address: "", bank: "", note: "" }); window.__L = [x("chị hoa"), x("Anh Nam")]; __ev("bulkPartners(window.__L)"); const b = () => document.querySelector("#sh [data-bok]").disabled, a = b(); T.set(T.q("#sh [data-bi='0'] [data-bf=name]"), "Anh  Nam"); const c = b(); T.set(T.q("#sh [data-bi='0'] [data-bf=name]"), "Chị Hoa Q3"); const d = b(); await T.sel("#sh [data-bok]"); await T.asks(1); await T.toast(/Đã thêm 2 người/); return [a, c, d]; });
  eq(q, [true, true, false], "nút"); yes(s.list("partners").some((x) => x.name === "Chị Hoa Q3"), "thiếu người");
});
tc("TR-03", "CR-006 A", "Vừa", "Mua vải bằng mã đang có vẫn là mua thêm; chọn lại NCC đang có", { ...N, given: "Vải V1, NCC Vải Tân", steps: "Nhập vải, thêm NCC gõ Vải Tân → Dùng người này; gõ mã V1", expect: "Chọn đúng NCC cũ; mã V1 không bị báo trùng", seed: seedK }, async ({ s, p }) => {
  const r = await p.run(async () => { await T.until(() => __ev("!!MSUP.v&&!!MATS.V1")); __ev("fabForm(null)"); await T.until(() => T.q("#sh [data-fbsn]")); await T.sel("#sh [data-fbsn]"); T.set("#fbsnn", "vải tân"); await T.sl(120); await T.sel("#sh [data-kpuse]"); await T.sl(300); T.set("#fbc", "V1"); await T.sl(900); return { sup: document.querySelector("#fbsup").value, dup: document.querySelectorAll("#sh .kpdup").length, off: document.querySelector("#sh [data-fbok]").disabled }; });
  eq([r, s.list("msup").length], [{ sup: "v", dup: 0, off: false }, 2], "mua thêm");
});
tc("TR-06", "CR-014 C", "Cao", "Trùng tên khách chi nhánh khác: không lộ thông tin", { ...N, given: "Bác Quý là khách Q2", steps: "Ở Q1 thêm khách Bác Quý", expect: "Chỉ có câu chung", seed: seedK }, async ({ p }) => {
  const t = await p.run(async () => { await T.until(() => __ev("!!PA.q")); __ev("void newPartnerQuick('customer','b1')"); T.set("#np-n", "bác quý"); await T.sl(120); return T.text("#sh2"); });
  has(t, "Tên này đã có", "câu báo"); yes(!/0933|Q2|Dùng người này/.test(t), "lộ thông tin: " + t);
});
tc("TR-07", "CR-014 C", "Cao", "Nợ đầu kỳ hàng loạt: tên có hai người thì hỏi chọn ai", { ...N, given: "Hai Chị Hoa có từ trước, Bác Quý ở Q2", steps: "Nhập nợ Chị Hoa 500.000, chọn người thứ hai", expect: "Nợ vào đúng người thứ hai; tên của người ở nơi khác thì dừng lại báo", files: () => ({ ...seedK, partners: { ...seedK.partners, h2: K("chị hoà", { phone: "0999" }) } }) }, async ({ s, p }) => {
  const r = await p.run(async () => {
    await T.until(() => __ev("!!PA.h2")); __ev("ndBulk([{t:'c',name:'Bác Quý',v:100000}])"); await T.sl(150); const st = T.text("#ndbr"), k = T.toasts.length; await T.sel("#sh [data-ndbok]"); await T.sl(200); const stop = T.toasts.slice(k).map((x) => x.s).join();
    __ev("ndBulk([{t:'c',name:'Chị Hoa',v:500000}])"); await T.sl(150); const m = T.text("#ndbr"); await T.sel("#sh [data-ndbok]"); await T.until(() => T.q("#sh2 [data-kppick]")); const n = T.qa("#sh2 [data-kppick]").length; await T.sel('#sh2 [data-kppick="h2"]'); await T.asks(1); await T.sl(500); return { st, stop, m, n };
  });
  has(r.st, "Tên này đã có", "dòng"); has(r.stop, "Bác Quý: Tên này đã có", "dừng"); has(r.m, "Có 2 người tên này", "nhắc"); eq([r.n, await p.ev("balance('h1')"), await p.ev("balance('h2')"), s.list("partners").length], [2, 0, 500000, 4], "nợ");
});
tc("TR-08", "CR-014 C", "Vừa", "Danh bạ liệt kê tên đang trùng", { ...N, given: "Hai Chị Hoa từ trước", steps: "Mở Danh bạ, bấm Tên đang trùng; sửa số điện thoại một người; sửa tên", expect: "Thấy cả hai; sửa số vẫn lưu được; đổi tên xong thì hết nhóm", files: () => ({ ...seedK, partners: { ...seedK.partners, h2: K("chị hoà", { phone: "0999" }) } }) }, async ({ s, p }) => {
  const r = await p.run(async () => {
    await T.until(() => __ev("!!PA.h2")); show("khach"); await T.until(() => T.q("#kpdupbar"), 4000, "nút"); const b = T.text("#kpdupbar"); await T.sel("#kpdupbar"); await T.sl(100); const l = T.qa("#sh [data-kpdo]").map(T.n);
    __ev("openPartner('h2')"); await T.sel("#sh [data-ed]"); await T.until(() => T.q("#ep-n"), 4000, "form sửa"); T.set("#ep-p", "0888"); await T.sl(120); const off = T.q("#sh [data-sv]").disabled; await T.sel("#sh [data-sv]"); await T.sl(500); return { b, l, off };
  });
  eq([r.b, r.l.length, r.off, s.all("partners").h2.phone], ["Tên đang trùng (2)", 2, false, "0888"], "danh sách"); has(r.l.join("|"), "0988777111", "chi tiết");
  await p.run(async () => { __ev("openPartner('h2')"); await T.sel("#sh [data-ed]"); await T.until(() => T.q("#ep-n"), 4000, "form sửa"); T.set("#ep-n", "Chị Hoa 0888"); await T.sl(120); await T.sel("#sh [data-sv]"); await T.until(() => !T.q("#kpdupbar"), 4000, "nút biến mất"); });
});
tc("TR-09", "CR-006 A, CR-017", "Cao", "Khôi phục bản sao lưu có phiếu cũ giá 0 và người trùng tên", { ...N, given: "Dữ liệu từ trước khi có luật", steps: "Sao lưu, xóa toàn bộ, khôi phục", expect: "Về đủ, không dở dang", ms: 90000, files: () => ({ ...DB(), partners: { h1: K("Chị Hoa"), h2: K("chị hoà") }, moves: { m0: move("out", [["Đen", "S", 1, 0]]) } }) }, async ({ s, p }) => {
  await p.run(async () => { await T.until(() => __ev("!!PA.h2")); await __ev("makeBackup('manual')"); await T.datMk(); show("nhanvien"); await T.sl(400); __ev("openSettings()"); await T.sl(600); });
  const id = s.list("backups").find((b) => b.kind === "manual").id;
  const t = await p.run(async (id) => { await T.sel(`#bklist [data-bkr="${id}"]`); await T.asks(1, 600); await T.mk3(); const x = await T.toast(/Đã khôi phục dữ liệu|Khôi phục chưa xong/, 30000); return [T.toasts.map((x) => x.s).filter((x) => /khôi phục/i.test(x)).pop(), window.kpBulk]; }, id);
  has(t[0], "Đã khôi phục dữ liệu", "báo"); eq([!!t[1], Object.keys(s.all("partners")).sort(), Object.keys(s.all("moves"))], [false, ["h1", "h2"], ["m0"]], "dữ liệu");
});
