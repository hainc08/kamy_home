// Màn bán, nhập trên điện thoại; chặn và liệt kê phiếu thiếu thông tin (CR-017)
import { tc, eq, has, yes, stock as st, base, move } from "./tc.mjs";

const CO = ["Đen", "Trắng", "Be", "Nâu tây", "Xanh than", "Đỏ đô"], S6 = ["S", "M", "L", "XL", "2XL", "3XL"], S10 = [...S6, "4XL", "5XL", "6XL", "7XL"];
const big = (co, sz, o = {}) => base(Object.fromEntries(co.flatMap((c) => sz.map((z) => [c + "__" + z, 12]))), { colors: co, sizes: sz, ...o });
const br = { branches: { b1: { name: "Cửa hàng Q1", staff: [], at: 1 } } };
const bin = (st0) => ({ bmoves: { x: { br: "b1", type: "xin", lines: Object.entries(st0).map(([k, qty]) => ({ code: "AO-01", color: k.split("__")[0], size: k.split("__")[1], qty, unit: 0, cost: 1 })), at: 5, hist: [] } } });
const vp = (width, height = 844) => ({ width, height, deviceScaleFactor: 1, mobile: true }), PC = { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false };
const fill = (p, type) => p.run(async (t) => { await T.home(); await T.sel(`#v-kho [data-ht="${t}"]`); await T.pickCode("#pq", "AO-01"); await T.sl(250); document.querySelector("#toast").style.display = "none"; }, type);
// Đo bảng: ô nào nhìn thấy, tên size trên ô, có tràn ngang không
const box = (p, sel = "#plines") => p.run((sel) => {
  const t = document.querySelector(sel + " table.mx"), w = t.closest(".wrapx"), I = T.qa(`${sel} table.mx input`), r = I.map((i) => i.getBoundingClientRect()), B = t.getBoundingClientRect();
  return { n: I.length, right: Math.round(Math.max(...r.map((x) => x.right))), minW: Math.round(Math.min(...r.map((x) => x.width))), minH: Math.round(Math.min(...r.map((x) => x.height))), page: document.documentElement.scrollWidth, vw: innerWidth, wide: w.scrollWidth - w.clientWidth, h: Math.round(B.height), step: T.qa(`${sel} .stp>button`).length,
    sz: [...t.querySelectorAll("tbody tr")[0].querySelectorAll("td[data-sz]")].filter((d) => T.vis(d.querySelector("input"))).map((d) => d.dataset.sz), fs: getComputedStyle(I[0]).fontSize };
}, sel);
const N = { steps: "", expect: "" };

tc("BAN-01", "CR-017 A, CR-047", "Cao", "Mã 6 màu × 6 size: đủ ô, đủ nút − +, không vuốt ngang", { ...N, given: "Điện thoại 390 × 844", steps: "Bán hàng, chọn mã", expect: "36 ô size và 6 ô SL tổng (CR-093), mỗi ô có nút −, +, không vuốt ngang; hai màu thấy cùng lúc", seed: big(CO, S6) }, async ({ p }) => {
  await p.vp(vp(390)); await fill(p, "out"); const b = await box(p);
  eq([b.n, b.page, b.wide, b.step, b.fs], [42, 390, 0, 84, "16px"], "bảng"); eq(b.sz, [...S6, "SL tổng"], "tên size"); yes(b.minW >= 30 && b.minH >= 34, `ô quá nhỏ ${b.minW}×${b.minH}`);
  const v = await p.run(() => { const t = document.querySelector("#plines table.mx"); t.closest(".card").scrollIntoView(); scrollBy(0, -(document.querySelector("header")?.getBoundingClientRect().bottom || 70)); const nav = document.querySelector("#nav").getBoundingClientRect(), top = document.querySelector("header")?.getBoundingClientRect().bottom || 0; return T.qa("#plines table.mx input").filter((i) => { const r = i.getBoundingClientRect(); return r.top >= top && r.bottom <= (nav.top > 400 ? nav.top : innerHeight); }).length; });
  yes(v >= 12, "số ô thấy cùng lúc " + v);
});
for (const [w, type] of [[360, "in"], [360, "out"], [390, "in"]]) tc(`BAN-02${w}${type}`, "CR-017 A", "Cao", `Mã 10 size, màn ${w}, ${type === "in" ? "nhập" : "bán"}: đủ size, xuống dòng`, { ...N, given: `Điện thoại rộng ${w}`, steps: "Chọn mã 10 size", expect: "Đủ 10 size đúng thứ tự, không vuốt ngang", seed: big(CO.slice(0, 3), S10) }, async ({ p }) => {
  await p.vp(vp(w)); await fill(p, type); const b = await box(p); eq(b.sz, [...S10, "SL tổng"], "size"); eq([b.page, b.wide], [w, 0], "tràn ngang"); yes(b.right <= w, "ô ra ngoài màn " + b.right);
});
tc("BAN-03", "CR-017 A", "Cao", "Điện thoại và máy tính lưu ra phiếu giống nhau", { ...N, given: "Cùng số liệu", steps: "Bán ở 390 rồi ở 1440", expect: "Dòng hàng giống từng dòng", seed: big(CO, S6) }, async ({ s, p }) => {
  for (const v of [vp(390), PC]) { await p.vp(v); await p.run((o) => T.slip(o), { type: "out", partner: "k1", cells: { "Đen|S": 2, "Đen|3XL": 1, "Đỏ đô|XL": 4 }, paid: 0 }); }
  const [a, b] = s.list("moves").map((m) => m.lines); eq([a.length, a], [3, b], "dòng hàng"); eq([st(s)["Đen__S"], st(s)["Đỏ đô__XL"]], [8, 4], "tồn");
});
tc("BAN-04", "CR-017 A", "TB", "Nút ◀ ▶ và tổng của màu, của mã", { ...N, given: "Mã 3 màu × 6 size", steps: "Bấm ▶ ở Đen, gõ 5 ở Trắng M", expect: "Đen 6 cái, cả mã 11 cái, nút không đè ô", seed: big(CO.slice(0, 3), S6) }, async ({ p }) => {
  await p.vp(vp(390)); // dòng tổng chỉ có trên điện thoại
  await fill(p, "out"); await p.run(async () => { T.qa('#plines tbody [data-mxa="1"]')[0].click(); T.set(T.cell("#plines", "Trắng", "M"), 5); await T.sl(150); });
  eq(await p.run(() => [T.qa("#plines [data-kbtc]").map(T.n), T.n(T.q("#plines [data-kbtm]"))]), [["6 cái", "5 cái"], "11 cái"], "tổng");
  eq(await p.run(() => T.qa("#plines table.mx input").filter((i) => { i.scrollIntoView({ block: "center" }); const r = i.getBoundingClientRect(); return document.elementFromPoint(r.x + 3, r.y + r.height / 2) !== i; }).length), 0, "ô bị che");
});
tc("BAN-05", "CR-017 A", "Cao", "Màu để ở SL tổng, màu đã chia size, vượt tồn", { ...N, given: "Đen SL tổng 5; Trắng S 12", steps: "Nhập, rồi bán Trắng S 15", expect: "Màu ở SL tổng mở cả size lẫn SL tổng; màu đã chia size khóa ô SL tổng; viền đỏ, ghi vượt 3", seed: base({ "Đen__": 5, "Trắng__S": 12 }) }, async ({ p }) => {
  await fill(p, "in"); await p.run(() => T.sl(200));
  eq(await p.run(() => ["Đen", "Trắng"].map((c) => ["S", ""].map((z) => T.cell("#plines", c, z).disabled))), [[false, false], [false, true]], "khóa");
  await fill(p, "out"); await p.run(async () => { T.set(T.cell("#plines", "Trắng", "S"), 15); await T.sl(150); });
  has(await p.run(() => { const i = T.cell("#plines", "Trắng", "S"); return i.classList.contains("over") + " " + T.n(i.closest("td").querySelector("small")); }), /^true .*vượt 3/, "vượt tồn");
});
tc("BAN-06", "CR-017 A", "Cao", "Phiếu chi nhánh không vuốt ngang", { ...N, given: "Mã 3 màu × 10 size", steps: "Chi nhánh bán; chuyển hàng cho chi nhánh", expect: "Đủ size, không vuốt ngang", seed: { ...big(CO.slice(0, 3), S10), ...br, ...bin(Object.fromEntries(CO.slice(0, 3).flatMap((c) => S10.map((z) => [c + "__" + z, 7])))) } }, async ({ p }) => {
  await p.vp(vp(360)); for (const type of ["out", "in"]) { await p.run((t) => T.br({ type: t, cells: { "Đen|7XL": 1 }, dry: true }), type); const b = await box(p, "#bsl"); eq([b.sz, b.wide, b.step > 0], [[...S10, "SL tổng"], 0, true], type); yes(b.right <= 360, "tràn " + b.right); }
});
tc("BAN-07", "CR-017 A", "TB", "Xoay ngang điện thoại giữa chừng", { ...N, given: "Đã điền 3 ô", steps: "Xoay ngang rồi xoay dọc", expect: "Số còn nguyên", seed: big(CO, S6) }, async ({ p }) => {
  await fill(p, "out"); await p.run(() => { T.set(T.cell("#plines", "Đen", "S"), 1); T.set(T.cell("#plines", "Be", "L"), 2); T.set(T.cell("#plines", "Đỏ đô", "3XL"), 3); });
  const v = () => p.run(async () => { await T.sl(200); return [...document.querySelectorAll("#plines table.mx input")].filter((i) => +i.value).map((i) => i.dataset.c + i.dataset.s + i.value); }), a = await v();
  await p.vp(vp(844, 390)); eq(await v(), a, "ngang"); await p.vp(vp(390)); eq(await v(), a, "dọc"); eq(a, ["ĐenS1", "BeL2", "Đỏ đô3XL3"], "đủ 3 ô");
});
tc("BAN-08", "CR-017 A", "TB", "Máy tính giữ như cũ", { ...N, given: "Màn 1440", steps: "Mở bán hàng", expect: "Bảng một dòng mỗi màu, còn nút −, +", seed: big(CO, S6) }, async ({ p }) => {
  await p.vp(PC); await fill(p, "out"); const b = await box(p); eq([b.step, b.n], [84, 42], "nút"); eq(await p.run(() => [getComputedStyle(document.querySelector("#plines tbody tr")).display, T.qa("#plines [data-kbtc]").length]), ["table-row", 0], "bảng");
});

const D = "Đen__S", free = base({ [D]: 10, "Đen__M": 20 }, { price: 0, cost: 0 });
const err = (p) => p.run(async () => { await T.until(() => T.q("#sh [data-ok]") || document.querySelector("#sh [data-ok]"), 4000, "màn kiểm tra"); await T.sl(150); return { off: document.querySelector("#sh [data-ok]").disabled, t: T.q("#kpbmiss") ? T.n(T.q("#kpbmiss")) : "" }; });
for (const type of ["out", "in", "ret", "rets"]) tc("BAN-10" + type, "CR-017 B", "Cao", `Phiếu ${{ out: "bán", in: "nhập", ret: "khách trả", rets: "trả NCC" }[type]} chưa có giá thì khóa`, { ...N, given: "Mã chưa có giá", steps: "Lập phiếu 2 cái", expect: "Nút khóa, ghi rõ dòng thiếu, điền giá thì lưu được", seed: free }, async ({ s, p }) => {
  await p.run((t) => T.slipFill({ type: t, cells: { "Đen|S": 2 }, partner: t === "in" ? "n1" : "" }), type); const e = await err(p); yes(e.off, "nút chưa khóa"); has(e.t, /AO-01 Đen S: chưa có giá/, "báo thiếu"); eq([st(s)[D], s.list("moves").length], [10, 0], "chưa đổi gì");
  await p.run(async (t) => { await T.slipMoney({ unit: 150000, paid: t === "out" ? 300000 : 0 }); }, type); eq(await err(p), { off: false, t: "" }, "đã đủ"); await p.run(() => T.slipSave()); eq(s.list("moves")[0].lines[0].unit, 150000, "giá"); eq(st(s)[D], ["out", "rets"].includes(type) ? 8 : 12, "tồn");
});
tc("BAN-11", "CR-017 B", "Cao", "Một dòng thiếu giá: bấm vào thì tới đúng ô", { ...N, given: "Phiếu 3 dòng, dòng giữa chưa có giá", steps: "Bấm dòng báo thiếu", expect: "Con trỏ ở ô giá của dòng đó", seed: base({ [D]: 10, "Đen__M": 20, "Trắng__S": 5 }) }, async ({ p }) => {
  await p.run(() => T.slipFill({ type: "out", cells: { "Đen|S": 1, "Đen|M": 1, "Trắng|S": 1 } })); await p.run(() => T.slipMoney({ unit: [100, 0, 300] }));
  const e = await err(p); yes(e.off, "nút chưa khóa"); has(e.t, /AO-01 Đen M: chưa có giá/, "báo"); yes(!/Đen S/.test(e.t), "báo thừa");
  await p.run(() => T.sel("#kpbmiss [data-kbgo]")); eq(await p.run(() => document.activeElement.dataset.f + document.activeElement.dataset.i), "unit1", "con trỏ");
});
tc("BAN-12", "CR-017 B", "Cao", "Điền một giá cho cả mã", { ...N, given: "3 dòng, 1 dòng đã gõ giá 99.000", steps: "Gõ 150.000 ở ô giá cho cả mã", expect: "2 dòng thiếu thành 150.000, dòng đã gõ giữ nguyên", seed: base({ [D]: 10, "Đen__M": 20, "Trắng__S": 5 }, { price: 0, cost: 0 }) }, async ({ s, p }) => {
  await p.run(async () => { await T.slipFill({ type: "out", cells: { "Đen|S": 1, "Đen|M": 1, "Trắng|S": 1 } }); await T.until(() => T.q("#kpbmiss"), 3000, "khung thiếu"); await T.slipMoney({ unit: [99000] .concat(["", ""]) }); await T.until(() => T.q("#kpbmiss [data-kbpr]"), 3000, "ô giá"); T.set("#kpbmiss [data-kbpr]", "150.000"); await T.sel("#kpbmiss [data-kbset]"); await T.sl(100); T.set("#ct-paid", 399000); await T.sl(40); return T.slipSave(); });
  eq(s.list("moves")[0].lines.map((l) => l.unit), [99000, 150000, 150000], "giá");
});
tc("BAN-13", "CR-017 B", "Cao", "Xuất khác giá 0 phải ghi lý do", { ...N, given: "Mã chưa có giá", steps: "Xuất khác, bỏ trống ghi chú; rồi ghi Tặng khách", expect: "Lần đầu không qua, có ghi chú thì lưu", seed: free }, async ({ s, p }) => {
  await p.run(async () => { await T.slipFill({ type: "out", reason: "other", cells: { "Đen|S": 2 } }); await T.until(() => T.q("#sh [data-ok]"), 3000, "nút mở"); await T.sel("#sh [data-ok]"); await T.toast(/Ghi lý do xuất/); if (T.q("#sh [data-done]")) throw new Error("vẫn qua bước sau"); });
  eq(await p.run(() => document.activeElement.id), "ct-n", "con trỏ"); await p.run(async () => { T.set("#ct-n", "Tặng khách"); return T.slipSave(); }); eq(s.list("moves").map((m) => [m.reason, m.note, st(s)[D]]), [["other", "Tặng khách", 8]], "phiếu"); void st;
});
tc("BAN-14", "CR-017 B", "TB", "Đổi lý do xuất thì khóa, mở đúng", { ...N, given: "Mã chưa có giá, đang Bán tại cửa hàng", steps: "Đổi sang Xuất khác rồi đổi lại", expect: "Mở nút rồi khóa lại", seed: free }, async ({ p }) => {
  await p.run(() => T.slipFill({ type: "out", cells: { "Đen|S": 2 } })); for (const [v, off] of [["other", false], ["online", true]]) { await p.run((v) => T.set("#ct-r", v), v); eq((await err(p)).off, off, v); }
});
tc("BAN-15", "CR-017 B", "Cao", "Chi nhánh bán chưa có giá", { ...N, given: "Mã chưa có giá, Q1 còn 7", steps: "Chi nhánh bán 2", expect: "Không mở bảng xác nhận, tới ô giá; điền giá thì lưu", seed: { ...free, ...br, ...bin({ [D]: 7 }) } }, async ({ s, p }) => {
  const r = await p.run(async () => { const r = await T.br({ type: "out", cells: { "Đen|S": 2 }, price: 0 }); return { t: r.toasts.join(), on: document.querySelector("#ov2").classList.contains("on"), f: document.activeElement.dataset.bsp }; });
  has(r.t, /AO-01.*chưa có giá/, "báo"); eq([r.on, r.f, s.list("bmoves").length], [false, "AO-01", 1], "chưa lưu");
  await p.run(async () => { T.set('#sh [data-bsp="AO-01"]', 120000); await T.sel("#sh [data-bsok]"); await T.asks(2, 400); await T.sl(500); }); eq(s.list("bmoves").find((m) => m.type === "out").lines[0].unit, 120000, "giá");
});
const old = (o = {}) => ({ ...move("out", [["Đen", "S", 2, 0]], { partner: "k1", ...o }), at: Date.now() - 3 * 86400000 });
const seedOld = () => { const { products, partners } = base({ [D]: 10 }); return { products, partners, ...br, moves: { a: old(), b: { ...old({ partner: "n1" }), type: "in", reason: "" }, c: old({ reason: "other" }), d: { ...old(), lines: [{ ...old().lines[0], unit: 5 }] } }, bmoves: { z: { br: "b1", type: "out", status: "deleted", lines: old().lines, at: 9 } } }; };
tc("BAN-20", "CR-017 B7", "Cao", "Danh sách phiếu còn thiếu, điền giá thì hết", { ...N, given: "2 phiếu cũ giá 0, 1 xuất khác, 1 đủ, 1 đã xóa", steps: "Cài đặt → Phiếu còn thiếu thông tin → mở phiếu bán → Sửa, điền 50.000", expect: "Đúng 2 dòng; sửa xong còn 1, khách nợ thêm 100.000", files: seedOld }, async ({ s, p }) => {
  await p.run(() => T.until(() => /2 phiếu/.test(T.n(document.querySelector("#kpbbar") || document.body.firstElementChild)), 6000, "thanh báo trang chủ")); const b0 = await p.ev("balance('k1')");
  const L = await p.run(async () => { __ev("openSettings()"); await T.sel("#kpbset"); await T.until(() => T.q("#kpbl [data-kbo]"), 4000, "danh sách"); return T.qa("#kpbl [data-kbo]").map(T.n); });
  eq(L.length, 2, "số dòng " + L); has(L.join("|"), /Bán.*Khách Một.*chưa có giá/, "nội dung"); has(L.join("|"), /NCC Một/, "NCC");
  await p.run(async () => { T.qa("#kpbl [data-kbo]").find((x) => /Khách Một/.test(T.n(x))).click(); await T.sl(200); await T.click(/^Sửa( phiếu| đơn)?/); await T.until(() => T.q('#ct-lines input[data-f="unit"]'), 5000, "form sửa"); await T.slipMoney({ unit: 50000, paid: 0 }); await T.slipSave(); await T.sl(300); });
  eq([s.all("moves").a.lines[0].unit, (await p.ev("balance('k1')")) - b0, st(s)[D]], [50000, 100000, 10], "sau sửa");
  has(await p.run(async () => { __ev("close()"); await T.home(); await T.sl(1300); return T.n(T.q("#kpbbar")); }), /1 phiếu/, "thanh báo");
});
tc("BAN-21", "CR-017 B7", "TB", "Danh sách dài và lọc ngày trên điện thoại nhỏ", { ...N, given: "300 phiếu thiếu giá", steps: "Mở danh sách ở 360, bấm Xem thêm, chọn ngày", expect: "Từng trang 50, không tràn ngang", files: () => { const o = seedOld(); o.moves = Object.fromEntries(Array.from({ length: 300 }, (_, i) => ["p" + i, { ...old(), at: Date.now() - i * 86400000 }])); return o; } }, async ({ p }) => {
  await p.vp(vp(360)); const n = () => p.run(async () => { await T.sl(150); return document.querySelectorAll("#kpbl [data-kbo]").length; });
  await p.run(async () => { await T.until(() => __ev("MV.length===300"), 6000, "phiếu"); kpBan.open(); }); eq(await n(), 50, "trang 1"); await p.run(() => T.sel("#kpbl [data-kbmore]")); eq(await n(), 100, "trang 2");
  yes(await p.run(() => { const b = document.querySelector("#sh"); return b.scrollWidth <= b.clientWidth; }), "tràn ngang");
  await p.run(() => { const d = new Date(Date.now() - 2 * 86400000), z = (x) => String(x).padStart(2, "0"); T.set("#kpbl [data-kbfrom]", `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`); }); eq(await n(), 3, "lọc ngày");
});
tc("BAN-22", "CR-017 B", "Cao", "Khôi phục phiếu giá 0 đã hủy", { ...N, given: "Nhật ký có phiếu bán giá 0", steps: "Khôi phục ở Phiếu đã hủy, xóa, sửa", expect: "Khôi phục được, trừ kho, hiện trong danh sách thiếu", files: () => { const o = seedOld(); return { ...o, moves: {}, logs: { l1: { at: Date.now(), kind: "move", title: "Bán thử", detail: "", by: "demo-owner", byName: "Demo", data: { move: { id: "m9", ...old() }, pays: [] } } } }; } }, async ({ s, p }) => {
  await p.run(() => T.restore()); eq([s.list("moves").length, st(s)[D]], [1, 8], "khôi phục"); eq(await p.run(async () => { kpBan.open(); await T.sl(300); return T.qa("#kpbl [data-kbo]").length; }), 1, "danh sách");
});
tc("BAN-23", "CR-017 B", "Cao", "Sửa ghi chú phiếu cũ giá 0", { ...N, given: "Phiếu bán cũ giá 0", steps: "Sửa phiếu, đổi ghi chú, lưu; sửa lại, đổi số lượng", expect: "Đổi ghi chú lưu được; đổi số lượng thì phải điền giá; kho không lệch", files: seedOld }, async ({ s, p }) => {
  const edit = () => p.run(async () => { await T.until(() => __ev("MV.some(m=>m.id==='a')"), 5000, "phiếu"); __ev("close();editOrder('a')"); await T.until(() => T.q("#ct-n"), 4000, "form sửa"); });
  await edit(); eq(await err(p), { off: false, t: "" }, "chưa đổi hàng"); await p.run(async () => { T.set("#ct-n", "ghi chú mới"); return T.slipSave(); }); eq([s.all("moves").a.note, st(s)[D]], ["ghi chú mới", 10], "lưu");
  await edit(); await p.run(() => T.set('#ct-lines input[data-f="qty"]', 3)); const e = await err(p); yes(e.off, "nút chưa khóa"); has(e.t, /chưa có giá/, "báo");
});
tc("BAN-24", "CR-017 B5", "Cao", "Sửa phiếu nhập ban đầu giá 0", { ...N, given: "Phiếu nhập ban đầu 10 cái, giá 0", steps: "Sửa thành 12 cái", expect: "Lưu được, kho tăng 2, vẫn là phiếu nhập ban đầu", files: () => { const o = seedOld(); o.moves = { a: { ...old({ partner: "" }), type: "in", reason: "init" } }; return o; } }, async ({ s, p }) => {
  await p.run(async () => { await T.until(() => __ev("MV.length===1"), 5000, "phiếu"); __ev("editOrder('a')"); await T.until(() => T.q("#ct-n"), 4000, "form sửa"); T.set('#ct-lines input[data-f="qty"]', 4); await T.sl(100); return T.slipSave(); });
  eq([s.all("moves").a.reason, s.all("moves").a.lines[0].qty, st(s)[D]], ["init", 4, 12], "sau sửa");
});
tc("BAN-25", "CR-017 B", "Cao", "Trang tải thiếu phần kiểm tra thì không cho lưu", { ...N, given: "kamy-ban.js không tải được", steps: "Bán 2 cái mã chưa có giá; chi nhánh bán", expect: "Báo tải lại trang; kho, phiếu giữ nguyên", seed: { ...free, ...br, ...bin({ [D]: 7 }) } }, async ({ s, p }) => {
  await p.run(async () => { delete window.kpErrs; delete window.kpBsStop; await T.slipFill({ type: "out", cells: { "Đen|S": 2 } }); await T.sel("#sh [data-ok]"); await T.sel("#sh [data-done]"); await T.asks(2, 400); await T.toast(/tải lại trang/i); __ev("sheetDirty=false;close()"); });
  has((await p.run(() => T.br({ type: "out", cells: { "Đen|S": 1 }, price: 5 }))).toasts.join(), /tải lại trang/i, "chi nhánh"); eq([st(s)[D], s.list("moves").length, s.list("bmoves").length], [10, 0, 1], "không đổi gì");
});
tc("BAN-26", "CR-017 B4", "Vừa", "Server từ chối thì hiện đúng lý do", { ...N, given: "", steps: "Ghi thẳng phiếu bán giá 0 qua db của app", expect: "Câu báo nêu dòng thiếu, không nói mạng chập chờn", seed: free, okErr: /./ }, async ({ p }) => {
  has(await p.run(async () => { try { await __ev("db.collection('moves').doc('x1')").set({ type: "out", reason: "store", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 1, unit: 0 }], at: 1 }); return "lưu được"; } catch (e) { return String(e.kpMsg); } }), /AO-01 Đen S: chưa có giá/, "câu báo");
});
tc("BAN-27", "CR-017 B", "Vừa", "Xuất khác: lúc soạn chưa khóa; khách chưa có trong danh bạ thì vẫn khóa", { ...N, given: "", steps: "Mở phiếu xuất khác; mở phiếu có tên khách lạ rồi gõ ghi chú", expect: "Lúc đầu nút mở; tên lạ thì nút vẫn khóa", seed: free }, async ({ p }) => {
  await p.run(() => T.slipFill({ type: "out", reason: "other", cells: { "Đen|S": 2 } })); eq(await err(p), { off: false, t: "" }, "lúc soạn");
  yes(await p.run(async () => { __ev("sheetDirty=false;close()"); await T.sl(200); __ev("openConfirm({type:'out',reason:'other',partnerName:'Người Lạ Hoắc',items:[{code:'AO-01',color:'Đen',size:'S',qty:1,price:0}]})"); await T.sl(200); T.set("#ct-n", "Tặng"); await T.sl(100); return document.querySelector("#sh [data-ok]").disabled; }), "nút phải khóa");
});
tc("BAN-28", "CR-017 B", "Cao", "Sửa ghi chú phiếu bán cũ giá 0 của chi nhánh", { ...N, given: "Q1 có phiếu bán cũ 2 cái giá 0, hai size lưu ngược thứ tự", steps: "Sửa phiếu, đổi ghi chú, lưu; sửa lại, đổi số lượng", expect: "Ghi chú lưu được; đổi số lượng thì phải có giá", files: () => { const o = seedOld(), l = { code: "AO-01", color: "Đen", qty: 1, unit: 0, cost: 1 }; o.bmoves = { ...bin({ [D]: 7, "Đen__M": 7 }).bmoves, o1: { br: "b1", type: "out", partner: "", note: "", hist: [], by: "demo-owner", byName: "Demo", lines: [{ ...l, size: "M" }, { ...l, size: "S" }], at: Date.now() - 9e7 } }; return o; } }, async ({ s, p }) => {
  const edit = () => p.run(async () => { __ev("close();brLoad()"); await T.until(() => __ev("BM.some(m=>m.id==='o1')&&!!BRS.b1"), 6000, "phiếu"); __ev("brDoc('o1')"); await T.sl(200); await T.click(/^(✏️ ?)?Sửa/); await T.until(() => T.q("#bs-n"), 5000, "form sửa"); });
  const save = () => p.run(async () => { const k = T.toasts.length; await T.sel("#sh [data-bsok]"); await T.asks(2, 500); await T.sl(500); return T.toasts.slice(k).map((x) => x.s).join(); });
  await edit(); await p.run(() => T.set("#bs-n", "ghi chú mới")); await save(); eq(s.all("bmoves").o1.note, "ghi chú mới", "lưu ghi chú");
  await edit(); await p.run(() => T.set([...document.querySelectorAll("#sh [data-bq]")].find((x) => x.dataset.k === "Đen__S"), 3)); has(await save(), /chưa có giá/, "báo thiếu"); eq(s.all("bmoves").o1.lines.reduce((a, l) => a + l.qty, 0), 2, "chưa lưu");
});
