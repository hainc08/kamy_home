/*
 * Thanh toán từng khoản chi phí (CR-076, docs/spec/04 mục 4.2). Dùng ở danh sách Vốn, khoản chi (cửa hàng chính) và mục Chi phí của chi nhánh.
 * Lãi lỗ tính theo ngày của khoản chi (at); Tồn quỹ trừ theo ngày trả (paidAt, thiếu thì at): hàm kpNgayTra trong HTML_FIXES.thanh_toan.
 * Hàm của app lấy qua window.KPTT. Hủy lần trả là sửa phiếu nên server đòi mật mã và lý do (guard.mjs), shim tự hỏi.
 */
(function () {
  "use strict";
  const T = () => window.KPTT, A = () => window.KPAPP, $ = (s, r = document) => r.querySelector(s);
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  let KT = ""; // "" theo ngày ghi | "due" chưa trả | "paid" lịch sử trả
  const la = (x) => x && (x.kind === "exp" || x.kind === "inv"), ngay = (t) => new Date(t).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });
  const sua = () => { try { return !A().myBr() && !!A().R("i_edit"); } catch { return false; } };
  const luc = (x) => x.paidAt || x.at || 0;
  // Lần trả ghi ở chỗ khác thì hủy ở đó: phí vận chuyển (carpay), ứng lương, khoản lương 0 đ do đã ứng hết
  const huyDuoc = (x) => la(x) && T().capPaid(x) && !x.car && !x.carpay && !x.adv && +x.amount > 0;

  // Các khoản cần hiện: chưa trả thì lấy cả những tháng trước; lịch sử trả lọc theo ngày trả
  function list(L, f, t) {
    if (KT === "due") return L.filter((x) => la(x) && !T().capPaid(x));
    if (KT === "paid") return L.filter((x) => la(x) && T().capPaid(x) && +x.amount > 0 && luc(x) >= f && luc(x) <= t).sort((a, b) => luc(b) - luc(a));
    return L.filter((x) => (x.at || 0) >= f && (x.at || 0) <= t);
  }
  const loc = () => `<div class="seg nopdf" id="kpttf" role="group" aria-label="Lọc theo thanh toán" style="margin:10px 0 8px">${[["", "Tất cả"], ["due", "Chưa trả"], ["paid", "Lịch sử trả"]].map(([k, n]) => `<button type="button" data-kptt="${k}" class="${KT === k ? "on" : ""}">${n}</button>`).join("")}</div>${KT ? `<div class="hint" style="margin:0 0 8px">${KT === "due" ? "Mọi khoản chưa trả, kể cả của các tháng trước." : "Các khoản đã trả, xếp theo ngày trả."}</div>` : ""}`;
  // Dòng chữ nhỏ dưới tên khoản
  const chu = (x) => (!la(x) ? "" : !T().capPaid(x) ? '<b class="pos">Chưa thanh toán</b> · ' : `<span class="kpda">Đã trả ${ngay(luc(x))}${KT === "paid" ? " · " + (x.method === "transfer" ? "Chuyển khoản" : "Tiền mặt") + (x.paidByName ? " · " + h(x.paidByName) : "") : ""}</span> · ${ngay(luc(x)) === ngay(x.at) ? "" : "khoản ngày "}`);
  const nut = (x) => (la(x) && !T().capPaid(x) && +x.amount > 0 && sua() ? `<button type="button" class="btn s nopdf" data-kpttp="${h(x.id)}">Thanh toán</button>` : "");
  const tien = (x, b) => { const n = nut(x); return n ? `<div class="kpttc">${b}${n}</div>` : b; };
  const nutHuy = (x) => (sua() && huyDuoc(x) ? '<button class="btn g" data-kptth>Hủy lần trả</button>' : "");
  async function huy(x) {
    if (!(await A().ask(`Hủy lần trả <b>${h(x.cat || "")} · ${T().money(x.amount)}</b> ngày ${ngay(luc(x))}? Khoản này trở lại chưa thanh toán, tiền cộng lại vào Tồn quỹ.`, "Hủy lần trả"))) return;
    if (window.kpPinGate && !(await window.kpPinGate(`hủy lần trả ${x.cat || ""} ${T().money(x.amount)}`))) return;
    try { await A().db.doc("capital/" + x.id).update({ paid: false, paidAt: null, paidBy: "", paidByName: "", paidNote: "" }); T().dat(x.id, { paid: false, paidAt: null, paidBy: "", paidByName: "", paidNote: "" }); A().toast("Đã hủy lần trả"); T().close(); T().renderInv(); }
    catch (e) { A().toast("Chưa lưu được: " + T().writeErr(e), 4000); }
  }
  // Ô Ngày trả ở form ghi khoản: đi theo ngày của khoản chi tới khi người dùng tự đổi
  const oNgay = (E, pd, at) => `<div id="icpdw"${pd ? "" : " hidden"}><label class="f" for="icpd">Ngày trả</label><input class="in" type="date" id="icpd" value="${T().ymd(new Date(E && T().capPaid(E) ? luc(E) : at || Date.now()))}"${E?.paidAt && T().capPaid(E) ? ' data-tay="1"' : ""}><div class="hint" style="margin:4px 0 0">Tồn quỹ trừ vào ngày này. Báo cáo lãi lỗ vẫn tính theo ngày của khoản chi.</div></div>`;
  // Gọi lúc lưu. Ngày trả lùi thì nhớ tổng tự trừ (CR-036) trước khi lưu để kamy-patch.js báo đúng phần tăng thêm
  let X0 = null;
  const ngayTra = (E) => {
    const v = $("#icpd")?.value; if (!v) return Date.now(); if (E && T().capPaid(E) && T().ymd(new Date(luc(E))) === v) return luc(E);
    const t = T().dateAt(v), n = Date.now();
    if (t < n - 600e3) try { const x = window.kpTq(n + 864e5).xf || {}; X0 = { t: n, toCash: x.toCash || 0, toBank: x.toBank || 0 }; } catch {}
    return t;
  };
  const xfCu = () => { const x = X0; X0 = null; return x && Date.now() - x.t < 15e3 ? x : null; };
  document.addEventListener("click", (e) => {
    const b = e.target.closest?.("#sh #icp [data-pd]"), w = $("#icpdw"); if (b && w) w.hidden = b.dataset.pd !== "1";
    const p = e.target.closest?.("[data-kpttp]"), k = e.target.closest?.("[data-kptt]"); if (!p && !k) return; e.preventDefault(); e.stopPropagation();
    if (p) { const x = T().CAPS.find((y) => y.id === p.dataset.kpttp); if (!x) return; if (p.closest("#brw")) window.kpCn?.veLai(); return T().payItem("c", x); }
    KT = k.dataset.kptt; if (k.closest("#brw")) window.kpCn.ve(); else T().renderInv();
  }, true);
  document.addEventListener("change", (e) => { const i = $("#icpd"); if (!i) return; if (e.target === i) i.dataset.tay = "1"; else if (e.target.id === "icd" && !i.dataset.tay) i.value = e.target.value; }, true);
  document.head.insertAdjacentHTML("beforeend", "<style>.kpttc{display:flex;flex-direction:column;align-items:flex-end;gap:6px}.kpda{color:var(--ok,#15803d)}</style>");
  window.kpTt = { list, loc, chu, tien, nutHuy, huy, oNgay, ngayTra, xfCu, get kt() { return KT; } };
})();
