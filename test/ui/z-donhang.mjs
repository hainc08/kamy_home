// Màn Đơn hàng tách Cửa hàng chính, Chi nhánh, Xưởng (CR-110)
import { tc, eq, has, yes, move } from "./tc.mjs";
import { DB2, FULL } from "./t-tongthe.mjs";
const AT = Date.now() - 36e5, L = (q, o = {}) => ({ code: "AO-01", color: "Đen", size: "S", qty: q, unit: 0, cost: 90000, ...o });
export const SEEDX = () => { const d = DB2(); return { ...d, branches: { ...d.branches, b2: { name: "Chi nhánh Hai", createdAt: 2 } },
  moves: { ...d.moves, ban: move("out", [["Đen", "S", 2, 200000]], { partner: "k1", at: AT }), sx1: move("in", [["Đen", "S", 7, 0]], { reason: "prod", at: AT }), le: move("in", [["Đen", "S", 3, 0]], { reason: "prod", at: AT }), ncn: move("in", [["Đen", "S", 4, 90000]], { partner: "n1", toBr: "b1", at: AT }) },
  bmoves: { ...d.bmoves, ncn: { br: "b1", type: "in", buy: 1, supName: "NCC Một", lines: [L(4, { unit: 90000 })], by: "demo-owner", at: AT }, bb: { br: "b1", type: "out", partner: "k3", lines: [L(2, { unit: 250000 })], by: "demo-owner", at: AT + 1 }, b2x: { br: "b2", type: "in", lines: [L(5)], by: "demo-owner", at: AT + 2 }, xoa: { br: "b1", type: "out", status: "deleted", lines: [L(1, { unit: 1000 })], by: "demo-owner", at: AT } },
  mprod: { ...d.mprod, dn: { op: "done", stage: "ht", from: "h1", lines: [{ code: "AO-01", color: "Đen", size: "S", qty: 7, to: "KHO", wage: 3000 }], wage: 21000, moveId: "sx1", by: "demo-owner", at: AT } },
  cutords: { c1: { status: "open", lines: [{ code: "AO-01", color: "Đen", qty: 12 }], by: "demo-owner", at: AT } },
  picks: { p1: { status: "open", partner: "k1", by: "demo-owner", at: AT, lines: [L(1)] } } }; };
const mo = (p) => p.run(async () => { await T.until(() => __ev("MV.length>=5&&BM.length>=5&&MP.length>=2&&CO.length&&PK.length"), 9000, "dữ liệu"); show("don"); await T.sl(300); });
// Bấm nơi, loại; trả số dòng, các nút loại, dòng tổng
const xem = (p, noi, t = "") => p.run(async (noi, t) => { document.querySelector(`#dnoi [data-noi="${noi}"]`).click(); await T.sl(60); document.querySelector(`#dtype [data-t="${t}"]`).click(); await T.sl(120); return { n: T.qa("#dlist .pr").length, loai: [...document.querySelectorAll("#dtype button")].map((b) => b.textContent), on: document.querySelector("#dtype .on").dataset.t, tong: T.n(T.q("#dsum")), chu: T.n(T.q("#dlist")) }; }, noi, t);
for (const gd of ["", "moi"]) {
  const G = gd ? { env: { KAMY_GD: "moi" }, gd: 1 } : {}, k = gd ? "b" : "a";
  tc("DHN-01" + k, "CR-110", "Cao", "Đơn hàng tách ba nơi, loại đơn theo từng nơi", { ...G, given: "Đơn cửa hàng chính, 2 chi nhánh, phiếu xưởng", steps: "Bấm từng nơi, từng loại", expect: "Mỗi nơi chỉ có đơn của nơi đó; không mất phiếu nào", seed: SEEDX() }, async ({ p }) => {
    await FULL(p).catch(() => {}); await mo(p);
    const a = await xem(p, "chinh"); eq([a.n, a.loai], [2, ["Tất cả", "Nhập", "Bán / Xuất", "Khách trả", "Trả NCC", "Sửa tồn", "Sắp hàng chờ"]], "cửa hàng chính: nhập NCC và bán");
    eq((await xem(p, "chinh", "pick")).n, 1, "sắp hàng chờ");
    const b = await xem(p, "cn"); eq([b.n, b.loai], [4, ["Tất cả", "Bán", "Nhận từ kho tổng", "Nhập NCC"]], "chi nhánh, bỏ phiếu đã xóa"); has(b.tong, /tiền bán 500\.000/, "tổng chỉ tính tiền bán");
    const bb = await xem(p, "cn", "out"); eq(bb.n, 1, "bán chi nhánh"); has(bb.chu, /còn nợ 500\.000/, "còn nợ");
    eq(await p.run(async () => { T.q("#dcn").value = "b2"; T.q("#dcn").dispatchEvent(new Event("change", { bubbles: true })); await T.sl(80); document.querySelector('#dtype [data-t=""]').click(); await T.sl(80); const n = T.qa("#dlist .pr").length; T.q("#dcn").value = ""; T.q("#dcn").dispatchEvent(new Event("change", { bubbles: true })); return n; }), 1, "lọc một chi nhánh");
    const x = await xem(p, "xuong"); eq(x.n, 3, "phiếu xưởng và phiếu nhập kho không còn phiếu gốc"); eq((await xem(p, "xuong", "done")).n, 2, "nhập kho"); eq((await xem(p, "xuong", "ht")).n, 1, "hoàn thiện"); eq((await xem(p, "xuong", "co")).n, 1, "chờ cắt");
    eq((await xem(p, "chinh")).n, 2, "quay lại như cũ");
  });
  tc("DHN-02" + k, "CR-110", "Cao", "Bấm dòng mở đúng phiếu, tìm và bảng in theo nơi đang xem, không tràn ngang", { ...G, given: "Như DHN-01", steps: "Mở từng loại dòng; tìm; lấy bảng in; đo 375, 768, 1440px", expect: "Mở đúng phiếu, bảng in đúng nơi", seed: SEEDX() }, async ({ p }) => {
    await FULL(p).catch(() => {}); await mo(p);
    const mo1 = async (noi, t) => { await xem(p, noi, t); return p.run(async () => { T.q("#dlist .pr").click(); await T.sl(250); const r = T.n(T.q("#sh")); __ev("sheetDirty=false;close()"); await T.sl(80); return r; }); };
    has(await mo1("cn", "out"), /Khách Quận Một/, "phiếu chi nhánh"); has(await mo1("xuong", "ht"), /hoàn thiện/i, "phiếu xưởng"); has(await mo1("xuong", "co"), /cắt/i, "phiếu chờ cắt"); has(await mo1("chinh", "pick"), /sắp hàng/i, "phiếu sắp hàng"); has(await mo1("chinh", "out"), /AO-01/, "đơn bán");
    await xem(p, "cn"); eq(await p.run(async () => { const i = T.q("#dq"); i.value = "chi nhanh hai"; i.dispatchEvent(new Event("input", { bubbles: true })); await T.sl(100); const n = T.qa("#dlist .pr").length, b = document.createElement("div"); b.innerHTML = __ev("ordersPdf()"); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); return [n, b.querySelectorAll("tbody tr").length, /Chi nhánh Hai/.test(b.textContent)]; }), [1, 1, true], "tìm, bảng in");
    for (const w of [375, 768, 1440]) { await p.vp({ width: w, height: 800, deviceScaleFactor: 1, mobile: w < 700 }); for (const n of ["chinh", "cn", "xuong"]) { await xem(p, n); await p.run(() => T.sl(250)); eq(await p.run(() => [document.documentElement.scrollWidth <= innerWidth, T.qa("#dnoi button").every((b) => T.vis(b))]), [true, true], `${w} ${n}`); } }
  });
}
tc("DHN-03", "CR-110", "Cao", "Không có chi nhánh, ẩn sản xuất thì màn Đơn hàng như cũ", { given: "Chưa có chi nhánh, tắt sản xuất", steps: "Mở Đơn hàng", expect: "Không có hàng nút nơi, phiếu nhập kho từ sản xuất vẫn hiện", seed: { ...SEEDX(), branches: {}, bmoves: {}, settings: { app: { hide: { parts: ["sx"] } } } } }, async ({ p }) => {
  await FULL(p).catch(() => {}); const r = await p.run(async () => { await T.until(() => __ev("MV.length>=5"), 9000); show("don"); await T.sl(300); return [T.q("#dnoi").hidden, T.qa("#dlist .pr").length]; }); eq(r, [true, 5], "một nơi");
});
