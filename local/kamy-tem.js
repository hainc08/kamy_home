/* In tem (CR-097): In ngay mở bảng in của máy (AirPrint, máy in cài trên Android, Windows); Ảnh PNG, PDF trên điện thoại mở bảng Chia sẻ để gửi sang app máy in.
 * Trang web không tự nối được máy in, máy in do điện thoại hoặc máy tính quản lý. Tem gói hàng vẫn do temLabel của app.
 * Nội dung tem hóa đơn (CR-098) ở bill(): theo mẫu hóa đơn giấy của khách, có mã và màu, không có tên hàng; chỉ đọc số từ temData của app, không tính lại.
 * Nối vào app ở nhóm in_tem, tem_mau trong HTML_FIXES. */
(function () {
  "use strict";
  const RONG = { k80: 80, k58: 58, gl: 100 }, LE = { k80: 4, k58: 5, gl: 3 }; // mm; máy K80 in được 72 mm, máy K58 in được 48 mm
  const CACH = { in: "In ngay", png: "Ảnh PNG", pdf: "PDF" };
  const NHAC = {
    in: "Mở bảng in của máy, chọn máy in rồi bấm In. Không thấy máy in thì chọn Ảnh PNG để gửi sang app của máy in.",
    png: "Điện thoại: gửi ảnh sang app của máy in (máy in Bluetooth). Máy tính: tải ảnh về.",
    pdf: "Điện thoại: gửi file PDF, trong bảng Chia sẻ có mục In. Máy tính: tải file về.",
  };
  const css = document.createElement("style"), trang = document.createElement("style");
  css.textContent = `.kptemn{margin:6px 2px 0;font-size:14px;line-height:1.4;color:var(--mut)}
.temdoc .b-ten{font:italic 800 24px/1.15 "Times New Roman",Times,serif;text-align:center;overflow-wrap:anywhere}.temdoc .b-gt{font:700 13px/1.3 "Times New Roman",Times,serif;text-align:center;white-space:pre-line;overflow-wrap:anywhere}
.temdoc .b-lh{display:flex;align-items:center;justify-content:center;gap:8px;margin-top:4px}.temdoc .b-lh img{flex:none;max-width:60px;max-height:48px}.temdoc .b-lh div{min-width:0;font-size:11.5px;overflow-wrap:anywhere}.temdoc.k58 .b-lh{flex-direction:column;gap:4px;text-align:center}.temdoc.k58 .b-lh img{max-width:110px}
.temdoc .b-stk{text-align:center;white-space:pre-line;overflow-wrap:anywhere;margin-top:4px}.temdoc .b-kh{margin:8px 0;overflow-wrap:anywhere}
.temdoc .b-r{display:flex;gap:6px}.temdoc .b-r>:nth-child(1){flex:1;min-width:0}.temdoc .b-r>:nth-child(2){flex:none;width:44px;text-align:right}.temdoc .b-r>:nth-child(3){flex:none;width:90px;text-align:right}.temdoc.k58 .b-r>:nth-child(2){width:28px}.temdoc.k58 .b-r>:nth-child(3){width:72px}
.temdoc .b-h{font-weight:700;border-top:1.5px solid #000;border-bottom:1.5px solid #000;padding:3px 0}.temdoc .b-d{border-bottom:1px dashed #000;padding:3px 0;overflow-wrap:anywhere}
.temdoc .b-t{display:flex;justify-content:flex-end;gap:10px;font-weight:700}.temdoc .b-t>*{white-space:nowrap}.temdoc .b-t>:last-child{min-width:84px;text-align:right}.temdoc.k58 .b-t>:last-child{min-width:68px}.temdoc .b-chu{font-style:italic;margin-top:2px}
.temdoc .b-qr{display:block;margin:10px auto 0;max-width:60%;max-height:300px}.temdoc.k58 .b-qr{max-width:75%}.temdoc .b-cuoi{margin-top:10px;text-align:center;font-style:italic;white-space:pre-line;overflow-wrap:anywhere}
@media print{html.kpin,html.kpin body{margin:0!important;padding:0!important;background:#fff!important;height:auto!important;min-height:0!important;overflow:visible!important}
html.kpin body>*{display:none!important}html.kpin body>#kpin{display:block!important;position:static!important}}`;
  document.head.append(css, trang);

  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const shop = () => (window.__SET || {}).shop || {}, v = (n) => Math.round(+n || 0).toLocaleString("vi-VN");

  /* ---------- số tiền bằng chữ ---------- */
  const SO = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"], BAC = ["", "nghìn", "triệu", "tỷ", "nghìn tỷ", "triệu tỷ"];
  function ba(n, du) { // du: phía trước còn nhóm khác nên phải đọc đủ hàng trăm
    const t = Math.floor(n / 100), c = Math.floor(n / 10) % 10, d = n % 10, o = [];
    if (t || du) o.push(SO[t], "trăm");
    if (c > 1) o.push(SO[c], "mươi"); else if (c === 1) o.push("mười"); else if (d && o.length) o.push("lẻ");
    if (d) o.push(d === 1 && c > 1 ? "mốt" : d === 4 && c > 1 ? "tư" : d === 5 && c ? "lăm" : SO[d]);
    return o.join(" ");
  }
  function docSo(n) {
    n = Math.round(Math.abs(+n || 0)); if (!n) return "Không đồng";
    const G = []; for (let x = n; x; x = Math.floor(x / 1000)) G.push(x % 1000);
    const o = []; for (let i = G.length - 1; i >= 0; i--) if (G[i]) o.push([ba(G[i], i < G.length - 1), BAC[i]].filter(Boolean).join(" "));
    const s = o.join(" "); return s[0].toUpperCase() + s.slice(1) + " đồng" + (n % 1000 ? "" : " chẵn");
  }

  /* ---------- tem hóa đơn ---------- */
  // Gom các size cùng mã, cùng màu, cùng giá thành một dòng: "8416 - Đen (S 2, M 3)".
  function gom(L) {
    const M = new Map();
    for (const l of L || []) {
      const gia = +(l.unit0 ?? l.unit) || 0, k = JSON.stringify([l.code, l.color || "", gia]), g = M.get(k) || { code: l.code, color: l.color || "", gia, qty: 0, tang: 0, z: new Map() };
      g.qty += +l.qty || 0; g.tang += +l.tang || 0; g.z.set(l.size || "", (g.z.get(l.size || "") || 0) + (+l.qty || 0)); M.set(k, g);
    }
    return [...M.values()].map((g) => ({ ...g, size: g.z.size > 1 ? ` (${[...g.z].map(([z, q]) => `${z || "chưa chia size"} ${q}`).join(", ")})` : [...g.z.keys()][0] ? " - " + [...g.z.keys()][0] : "" }));
  }
  const ngay = (t) => { const d = new Date(t), p = (n) => String(n).padStart(2, "0"); return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`; };
  // o: { mo: được xem tiền, ten: tên cửa hàng, tt: tiêu đề, so: số phiếu, cn: chi nhánh {name, addr, phone} }
  function bill(m, d, o) {
    const x = shop(), ban = m.type === "out", noi = { phone: o.cn?.phone || x.phone, addr: o.cn?.addr || x.addr }, lh = [noi.phone && "ĐT: " + h(noi.phone), noi.addr && "ĐC: " + h(noi.addr)].filter(Boolean), t = (a, b) => `<div class="b-t"><span>${a}:</span><span>${b}</span></div>`, tru = o.mo && window.kpKb?.coTru(m) ? kpKb.tru(m) : [["Tiền hàng", v(d.tot)]];
    return `<div class="b-ten">${h(o.ten)}</div>${x.slog ? `<div class="b-gt">${h(x.slog)}</div>` : ""}${o.cn ? `<div class="t-c"><b>${h(o.cn.name)}</b></div>` : ""}
${x.logo || lh.length ? `<div class="b-lh">${x.logo ? `<img src="${h(x.logo)}" alt="">` : ""}${lh.length ? `<div>${lh.join("<br>")}</div>` : ""}</div>` : ""}${ban && x.bank ? `<div class="b-stk">STK: ${h(x.bank)}</div>` : ""}
<div class="t-c t-tt" style="margin-top:8px">${h(o.tt)}</div><div class="t-c t-sm">Số: ${h(o.so)}<br>${ngay(m.at)}</div>
<div class="b-kh">${m.type === "in" || m.type === "rets" ? "Nhà cung cấp" : "Khách hàng"}: <b>${h(d.pa ? d.pa.name : "Khách lẻ")}</b>${d.pa?.phone ? `<br>SĐT: ${h(d.pa.phone)}` : ""}${d.pa?.address ? `<br>Địa chỉ: ${h(d.pa.address)}` : ""}</div>
<div class="b-r b-h"><span>${o.mo ? "Đơn giá" : "Mã hàng"}</span><span>SL</span>${o.mo ? "<span>Thành tiền</span>" : ""}</div>
${gom(m.lines).map((g) => { const ten = `${h(g.code)}${g.color ? " - " + h(g.color) : ""}${h(g.size)}${g.tang ? ` <b>(tặng ${v(g.tang)})</b>` : ""}`; return `<div class="b-d">${o.mo ? `<div>${ten}</div><div class="b-r"><span>${v(g.gia)}</span><span>${v(g.qty)}</span><span>${v(g.qty * g.gia)}</span></div>` : `<div class="b-r"><span>${ten}</span><span>${v(g.qty)}</span></div>`}</div>`; }).join("")}
<div style="margin-top:8px">${t("Tổng SL", v(d.qty))}${o.mo ? tru.map(([a, b]) => t(a === "Tiền hàng" ? "Tổng tiền hàng" : a, b)).join("") + t("Tổng thanh toán", v(d.tot)) : ""}</div>
${o.mo ? `<div class="b-chu t-sm">(${docSo(d.tot)})</div><div style="margin-top:6px">${d.pays.map((y) => t("Đã trả" + (y.method === "transfer" ? " (CK)" : y.method === "cash" ? " (TM)" : ""), v(y.amount))).join("") || t("Đã trả", "0")}${d.owe ? t(d.owe > 0 ? "Còn nợ" : "Trả dư", v(Math.abs(d.owe))) : '<div class="b-t"><span>Đã thanh toán đủ</span></div>'}</div>` : ""}
${m.note ? `<div class="t-sm" style="margin-top:8px;overflow-wrap:anywhere">Ghi chú: ${h(m.note)}</div>` : ""}${ban && x.qr ? `<img class="b-qr" src="${h(x.qr)}" alt="">` : ""}<div class="b-cuoi">${h((ban && x.foot) || "Cảm ơn quý khách!")}</div>`;
  }
  // Tải sẵn logo, ảnh QR lúc mở màn In tem, để bấm In ngay là có đủ hình.
  let san = [];
  const nap = () => { const x = shop(); san = [x.logo, x.qr].filter(Boolean).map((u) => { const i = new Image(); i.src = u; return i; }); };
  // Ảnh logo, QR giữ dạng PNG nền trắng: JPEG làm nhòe mã QR, còn nền trong suốt thì thành nền đen.
  async function thuNho(f) {
    const b = await createImageBitmap(f), s = Math.min(1, 900 / Math.max(b.width, b.height)), c = document.createElement("canvas"), g = c.getContext("2d");
    c.width = Math.max(1, Math.round(b.width * s)); c.height = Math.max(1, Math.round(b.height * s)); g.fillStyle = "white"; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height);
    return new Promise((r, j) => c.toBlob((x) => (x ? r(x) : j(new Error("ảnh"))), "image/png"));
  }

  const cach = (T) => (CACH[T.w] ? T.w : "in");
  const chon = (T) => (nap(), `<label class="f">Cách in</label><div class="seg" id="temfm">${Object.entries(CACH).map(([k, v]) => `<button data-w="${k}" class="${cach(T) === k ? "on" : ""}">${v}</button>`).join("")}</div><div class="kptemn" id="kptemn">${NHAC[cach(T)]}</div><div id="kptemg"></div>`);
  const doi = (w) => { const n = document.getElementById("kptemn"), g = document.getElementById("kptemg"); if (n) n.textContent = NHAC[w]; if (g) g.innerHTML = ""; };

  // Bấm hoặc gõ phím lại trên trang nghĩa là bảng in đã đóng. Không dựa vào afterprint: iPhone báo sớm, lúc bảng in còn đang dựng trang.
  function don() { document.documentElement.classList.remove("kpin"); trang.textContent = ""; document.getElementById("kpin")?.remove(); }
  for (const ev of ["pointerdown", "keydown"]) addEventListener(ev, () => { if (document.getElementById("kpin")) don(); }, true);

  // Phải gọi print ngay trong lượt bấm, không chờ gì: iPhone chặn nếu gọi muộn.
  function inNgay(html, kind, phong, lai) {
    don();
    const box = document.createElement("div"), w = RONG[kind];
    box.id = "kpin"; box.className = "temdoc " + kind; box.style.cssText = `width:${w}mm;box-sizing:border-box;padding:2mm ${LE[kind]}mm`; box.innerHTML = html;
    document.body.appendChild(box);
    const cho = [...box.querySelectorAll("img")].filter((i) => !i.complete); // hiếm: bấm in trước khi ảnh tải xong
    if (cho.length && !lai) return void Promise.race([Promise.all(cho.map((i) => new Promise((r) => { i.onload = i.onerror = r; }))), new Promise((r) => setTimeout(r, 4000))]).then(() => { if (box.isConnected) inNgay(html, kind, phong, true); });
    if (phong) window.kpCh?.phong(box);
    trang.textContent = `@page{size:${w}mm ${Math.max(30, Math.ceil((box.getBoundingClientRect().height * 25.4) / 96) + 2)}mm;margin:0}`;
    document.documentElement.classList.add("kpin");
    window.print();
  }

  // Điện thoại có khi lờ lệnh in, không báo gì: app mở từ màn hình chính iPhone, trình duyệt trong Zalo, Facebook. du() là việc làm thay: tạo ảnh tem.
  const cham = () => matchMedia("(pointer:coarse)").matches;
  let chiNut = false; // chỉ hiện tem và nút gửi, không tự mở bảng Chia sẻ (bảng in có thể đang mở)
  function inTem(html, kind, phong, du) {
    chiNut = false;
    if (navigator.standalone === true) return du();
    let co = false; const nghe = () => { co = true; };
    addEventListener("beforeprint", nghe, { once: true });
    inNgay(html, kind, phong);
    if (cham()) setTimeout(() => { removeEventListener("beforeprint", nghe); if (co) return; don(); chiNut = true; du(); }, cho4() ? 5500 : 1500);
  }
  const cho4 = () => [...document.querySelectorAll("#kpin img")].some((i) => !i.complete); // còn đang chờ ảnh tải xong mới in

  // true: đã lo xong; false: để app tải file về như cũ.
  async function gui(blob, ten, toast) {
    const nut = chiNut; chiNut = false;
    if (!cham()) return false;
    const f = new File([blob], ten, { type: blob.type }), g = document.getElementById("kptemg"), anh = blob.type === "image/png", mo = () => navigator.share({ files: [f] });
    const duoc = !!navigator.canShare && navigator.canShare({ files: [f] });
    if (duoc && !nut) try { await mo(); return true; } catch (e) { if (e.name === "AbortError") return true; }
    if (!g || (!duoc && !anh)) return false;
    g.innerHTML = `${duoc ? '<button class="btn" style="margin-top:10px;width:100%" data-temgui>Tem đã xong, bấm để in hoặc gửi</button>' : ""}<div class="kptemn">${duoc ? "Trong bảng hiện ra, chọn In hoặc chọn app của máy in." : "Giữ ngón tay lên ảnh, chọn Lưu ảnh, rồi mở bằng app của máy in. Nếu đang mở trong Zalo, Facebook thì hãy mở bằng Safari hoặc Chrome."}</div>${anh ? '<img alt="Tem đã tạo" style="display:block;margin:10px auto 0;width:min(100%,300px);border:1px solid var(--line)">' : ""}`;
    if (anh) g.querySelector("img").src = URL.createObjectURL(blob);
    if (duoc) g.querySelector("[data-temgui]").onclick = (ev) => { ev.stopPropagation(); mo().catch((x) => { if (x.name !== "AbortError") toast("Máy không mở được bảng Chia sẻ, hãy giữ ngón tay lên ảnh tem để lưu", 5000); }); };
    g.scrollIntoView({ block: "start" });
    return true;
  }
  window.kpTem = { bill, docSo, gom, thuNho, cach, chon, doi, in: inTem, gui };
})();
