// Luồng thường dùng, đi qua giao diện thật (chạy trong trang, sau page.js)
Object.assign(window.T, {
  has: (code) => T.until(() => { try { return __ev(code); } catch { return false; } }, 6000, code),
  ov2: () => document.querySelector("#ov2").classList.contains("on"),
  // Màn Nhân viên: mở chi tiết một tài khoản; bấm nút lưu của một khối
  acc: async (uid) => { show("nhanvien"); await T.sel(`[data-kpu="${uid}"]`); await T.until(() => T.q("[data-kpd]"), 4000, "màn chi tiết"); await T.sl(80); },
  blk: async (b) => { await T.sel(`[data-blk="${b}"] [data-ok]`); },
  home: async () => { __ev("close()"); document.querySelector("#ov2").classList.remove("on"); show("kho"); await T.sl(80); },
  // Trả lời Đồng ý mọi hộp hỏi đang hiện, trả về nội dung từng hộp
  asks: async (n = 3, ms = 350) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const t = Date.now(); while (Date.now() - t < ms && !T.ov2()) await T.sl(25);
      if (!T.ov2()) break;
      out.push(T.n(document.querySelector("#sh2"))); const y = document.querySelector("#sh2 [data-y]"); if (!y) break; y.click(); await T.sl(90);
    }
    return out;
  },
  pickCode: async (box, code) => {
    T.set(box, code);
    const c = await T.until(() => T.qa("span.btn,button").find((x) => /^\+? ?Chọn$/.test(T.n(x)) && T.n(x.closest(".pr,[data-add],[data-addc],div")?.parentElement || x).includes(code)), 4000, "kết quả tìm " + code);
    c.click(); await T.sl(150);
  },
  cell: (box, c, z, code) => {
    const i = T.qa(`${box} input`).find((x) => (x.dataset.k === `${c}__${z}` || (x.dataset.c === c && x.dataset.s === z)) && (!code || !x.dataset.code || x.dataset.code === code));
    if (!i) throw new Error(`Không có ô ${c}/${z} | có: ` + T.qa(`${box} input`).map((x) => JSON.stringify(x.dataset)).join(", "));
    return i;
  },
  // Phiếu kho: type in|out|ret|rets|pick; cells {"Đen|S":3}; đến hết bước "Tiếp tục"
  slipFill: async ({ type, partner, code = "AO-01", cells, reason, restock }) => {
    await T.home(); await T.sel(`#v-kho [data-ht="${type}"]`); await T.until(() => T.q("#pq"), 4000, "#pq");
    if (reason) T.set("#preason", reason);
    if (restock === false) T.set(document.querySelector("#prsw input"), false);
    if (partner) { await T.sel("#ppart"); await T.sel(`#sh2 [data-pick="${partner}"]`); }
    for (const c of [].concat(code)) await T.pickCode("#pq", c);
    for (const [k, v] of Object.entries(cells)) { const a = k.split("|"), [cd, c, z] = a.length === 3 ? a : ["", ...a]; T.set(T.cell("#plines", c, z, cd), v); }
    await T.sel("#psave");
  },
  slipMoney: async ({ unit, paid, method, note, nopay }) => {
    await T.until(() => T.q("#sh [data-ok]"), 4000, "màn kiểm tra trước khi lưu").catch((e) => { throw new Error(e.message + " | " + T.toasts.slice(-3).map((x) => x.s).join(" / ")); });
    const U = () => document.querySelectorAll('#ct-lines input[data-f="unit"]');
    if (unit != null) for (let i = 0; i < U().length; i++) { T.set(U()[i], Array.isArray(unit) ? unit[i] : unit); await T.sl(30); }
    if (note != null) T.set("#ct-n", note);
    if (method) await T.sel(`#sh [data-m="${method}"]`);
    if (paid != null) { T.set("#ct-paid", paid); await T.sl(40); }
    // Khách lẻ phải trả đủ (CR-033): ca không ghi tiền trả thì coi như khách trả đủ; nopay để thử trường hợp bị chặn
    else if (!nopay && T.q("#sh [data-kle]")) { const t = T.q("#sh .tot b.money"); T.set("#ct-paid", +String(t ? t.textContent : "").replace(/\D/g, "")); await T.sl(40); }
  },
  slipSave: async () => {
    await T.sel("#sh [data-ok]"); const pre = await T.asks(2, 200); const rc = await T.until(() => T.q("#sh [data-done]") && T.n(document.querySelector("#sh")), 3000, "biên lai");
    const k = T.toasts.length; T.q("#sh [data-done]").click(); const asks = pre.concat(await T.asks(4));
    await T.until(() => T.toasts.slice(k).some((x) => /Đã lưu|Đã sửa|Không lưu|Chưa lưu|quyền/i.test(x.s)), 6000, "báo lưu phiếu");
    await T.sl(150); return { rc, asks, toasts: T.toasts.slice(k).map((x) => x.s) };
  },
  slip: async (o) => { await T.slipFill(o); await T.slipMoney(o); return T.slipSave(); },
  // Mục Phiếu đã hủy, xóa, sửa: mở thẻ, mở dòng đầu tiên khớp chữ (hoặc mới nhất)
  slips: async (tab, re) => { __ev("close()"); kpPhieu.open(tab); const r = await T.until(() => T.qa("#kps [data-kpsk]").find((x) => !re || re.test(T.n(x))), 5000, "dòng " + (re || "đầu tiên")); r.click(); await T.until(() => T.q("#kps1"), 4000, "nội dung phiếu"); return T.n(T.q("#kps1")); },
  // Khôi phục phiếu hủy (huy) hoặc xóa (xoa) mới nhất
  restore: async (tab = "huy") => { await T.slips(tab); await T.sel("#sh [data-kpsr]"); const a = await T.asks(2); await T.until(() => T.q("#kps"), 4000, "về danh sách").catch(() => {}); await T.sl(300); return a; },
});
// Sản xuất: tab cat|theu|may|giat|ht, op in (giao) | out (trả, chuyển); cells {"Đen|m1":100} (mã mặc định AO-01; LOSS = hàng hỏng); sizes {"Đen|S":40} khi hoàn thiện về kho
Object.assign(window.T, {
  prod: async ({ tab, op = "in", src, dst = [], code = "AO-01", cells = {}, sizes, rate, pen, dry }) => {
    __ev("close()"); document.querySelector("#ov2").classList.remove("on"); __ev("mReset()"); show("phieu"); setType("prod"); await T.sl(80);
    await T.sel(`#prodw [data-mt="${tab}"]`); if (T.q(`#prodw [data-mop="${op}"]`)) await T.sel(`#prodw [data-mop="${op}"]`);
    if (src === "CUT") { __ev("PRD.src='CUT';renderProd()"); await T.sl(80); } else if (src) await T.sel(`#prodw [data-msrc="${src}"]`); // kho cắt nháp không có nút chọn, app mở bằng cutGo
    for (const d of dst) { const b = await T.until(() => T.q(`#prodw [data-mdst="${d}"]`), 3000, "nơi nhận " + d); if (!b.classList.contains("on")) await T.sel(`#prodw [data-mdst="${d}"]`); }
    if (!T.q(`#mlines input`)) { T.set("#gq", code); await T.sel(`#prodw [data-madd="${code}"]`); }
    const find = (k) => [...document.querySelectorAll("#mlines input")].find((i) => i.dataset.k === k || i.dataset.sz === k);
    for (const [k, v] of Object.entries(cells)) { const i = find(code + "|" + k); if (!i) throw new Error(`Không có ô ${code}|${k} | có: ` + [...document.querySelectorAll("#mlines input")].map((x) => JSON.stringify(x.dataset)).join(" ")); T.set(i, v); await T.sl(30); }
    for (const [k, v] of Object.entries(sizes || {})) { const i = find(code + "|" + k); if (!i) throw new Error(`Không có ô size ${k} | có: ` + [...document.querySelectorAll("#mlines input")].map((x) => JSON.stringify(x.dataset)).join(" ")); T.set(i, v); await T.sl(30); }
    if (rate != null) T.set(`#mlines [data-mrate="${code}"]`, rate);
    const k = T.toasts.length; await T.sel("#msave"); if (dry) { await T.sl(300); return { toasts: T.toasts.slice(k).map((x) => x.s), txt: T.text("#sh") }; }
    const asks = await T.asks(2, 250); await T.until(() => T.q("#sh [data-mok]"), 4000, "màn kiểm tra").catch((e) => { throw new Error(e.message + " | " + T.toasts.slice(k).map((x) => x.s).join(" / ") + " | " + T.text("#sh").slice(0, 300)); });
    const txt = T.text("#sh"); const c = [...document.querySelectorAll("#sh input[type=checkbox]")].find((x) => /đền/i.test(T.n(x.closest("label") || x.parentElement))); if (pen != null && c) T.set(c, pen); if (rate == null && T.q("#mnw")) T.set("#mnw", true); // ca không khai giá: tích Không tính công (CR-064)
    await T.sel("#sh [data-mok]"); asks.push(...(await T.asks(3, 400))); await T.sl(500); return { asks, txt, pen: !!c, toasts: T.toasts.slice(k).map((x) => x.s) };
  },
  openProd: async (id) => { await T.until(() => __ev(`MP.some(d=>d.id==='${id}')`), 5000, "phiếu sản xuất"); __ev(`viewMDoc(MP.find(d=>d.id==='${id}'))`); await T.sl(250); },
});
// Điền độ dài từng cây vải của màu đầu tiên (form Nhập vải)
T.roll = async (L) => { for (let j = 0; j < L.length; j++) { if (!T.q(`#sh [data-frl="0|${j}"]`)) await T.sel("#sh [data-fbrl='0']"); T.set(T.q(`#sh [data-frl="0|${j}"]`), L[j]); await T.sl(60); } };
// Phiếu chi nhánh: type in|out|ret|back|wsh|xin|xout; cells {"Đen|S":3}; dừng lại trước khi lưu nếu dry
T.br = async ({ type, br = "b1", code = "AO-01", cells, price, partner, paid, fee, car, feePd, dest, unit, restock, note, dry, xong }) => {
  __ev("close()"); document.querySelector("#ov2").classList.remove("on"); await T.until(() => __ev(`!!BRS['${br}']`), 6000, "chi nhánh " + br); __ev(`brView('${br}')`); await T.sl(150);
  const nb = T.q(`#sh [data-bnew="${type}"]`); if (!nb) throw new Error("không có nút phiếu " + type + " | có: " + T.qa("#sh [data-bnew]").map((x) => x.dataset.bnew).join(",")); nb.click(); await T.sl(250);
  T.set("#bsq", code); await T.sl(150); await T.sel(`#sh [data-bsadd="${code}"]`); await T.sl(120);
  for (const [k, v] of Object.entries(cells)) { const i = [...document.querySelectorAll(`#sh [data-bq="${code}"]`)].find((x) => x.dataset.k === k.replace("|", "__")); if (!i) throw new Error("không có ô " + k + " | " + T.dump(document.querySelector("#sh")).ins.join(";").slice(0, 700)); T.set(i, v); await T.sl(40); }
  if (price != null) T.set(`#sh [data-bsp="${code}"]`, price);
  if (partner) { await T.sel("#bs-p"); await T.sel(`#sh2 [data-pick="${partner}"]`); await T.sl(150); }
  if (unit) T.set("#bs-u", unit); if (dest) await T.sel(`#sh [data-bsd="${dest}"]`); if (restock === false) T.set("#bs-rs", false);
  if (paid != null) T.set("#bs-pd", paid); if (fee != null) T.set("#bs-fee", fee); if (note) T.set("#bs-n", note);
  // CR-014 B: phí mặc định chưa trả. Không ghi feePd thì bấm Trả đủ (như trước đây); car: chọn đơn vị vận chuyển
  if (fee) { await T.until(() => T.q("#kpvc"), 3000, "ô đơn vị vận chuyển"); if (car) await T.vcPick(car); if (feePd == null) await T.sel("#sh [data-kpvcfull]"); else if (feePd) T.set("#kpvc-pd", feePd); await T.sl(60); }
  const k = T.toasts.length, t0 = T.text("#sh"); if (dry) return { txt: t0 };
  await T.sel("#sh [data-bsok]"); const asks = await T.asks(3, 500); await T.sl(600);
  if (xong) await T.xfAll();
  return { asks, txt: t0, toasts: T.toasts.slice(k).map((x) => x.s) };
};
// Chọn đơn vị vận chuyển ở ô trên phiếu (CR-014 B, kamy-vanchuyen.js)
T.vcPick = async (id) => { await T.sel("#sh [data-kpvcpick]"); await T.until(() => T.q(`#kpvcov [data-kpvcto="${id}"]`), 3000, "đơn vị " + id); T.q(`#kpvcov [data-kpvcto="${id}"]`).click(); await T.sl(80); };
// Chuyển hàng hai bên (CR-004): bấm một nút trong phiếu đang mở; đi hết hai bên bằng quyền Chủ shop
T.xf = async (a) => { const st = (await T.until(() => T.q("#kpxd"), 4000, "phiếu chuyển")).dataset.st; await T.sel(`#kpxd [data-xa="${a}"]`); await T.until(() => { const y = document.querySelector("#ov2.on #sh2 [data-y]"); if (y) y.click(); return T.q("#kpxd")?.dataset.st !== st; }, 5000, "bước " + a).catch((e) => { throw new Error(e.message + " | " + T.toasts.slice(-2).map((x) => x.s).join(" / ")); }); await T.sl(120); };
T.xfAll = async () => { for (const a of ["accept", "confirm"]) if (T.q(`#kpxd [data-xa="${a}"]`)) await T.xf(a); };
T.xfOpen = async (id) => { await T.until(() => kpXf.open(id), 5000, "phiếu " + id); await T.sl(120); };
// Xóa / khôi phục phiếu chi nhánh
T.brAct = async (id, what) => { await T.until(() => __ev(`BM.some(m=>m.id==='${id}')`)); __ev(`brDoc('${id}')`); await T.sl(200); const k = T.toasts.length; await T.sel(what === "del" ? "#sh [data-bddel]" : "#sh [data-bdrs]"); const asks = await T.asks(2, 500); await T.sl(700); return { asks, toasts: T.toasts.slice(k).map((x) => x.s) }; };
