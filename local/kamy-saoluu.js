/*
 * kamy-saoluu.js – khôi phục một bản sao lưu, xóa toàn bộ dữ liệu (CR-114, mục 83): gõ đúng mật khẩu bảo mật 3 lần, server làm một lần
 * (POST /api/saoluu, luật ở khoiphuc.mjs). Nối vào app qua nhóm sao_luu_30 trong HTML_FIXES.
 * window.kpSl: khoiPhuc(mã bản sao lưu, lúc) và xoaHet(), gọi sau khi app đã hỏi "Bạn có chắc".
 */
(function () {
  "use strict";
  if (window.KPCUT) return;
  const $ = (s, r = document) => r.querySelector(s), X = () => window.KPXT, toast = (s, ms = 5000) => window.KPAPP.toast(s, ms), LAN = 3;
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  async function post(b) { try { const r = await fetch("/api/saoluu", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }); return { ...(await r.json().catch(() => ({}))), status: r.status }; } catch { return { status: 0 }; } }
  const loi = (r) => ({ "pw-unset": "Chưa đặt mật khẩu bảo mật", "pw-wrong": `Mật khẩu không đúng, còn ${r.left} lần`, "pw-locked": `Nhập sai nhiều lần. Thử lại sau ${Math.ceil((r.wait || 0) / 60000) || 1} phút` })[r.error] || (r.status === 0 ? "Chưa kết nối được server" : r.error && !/^[a-z_-]+$/.test(r.error) ? r.error : "Chưa làm được, thử lại");

  // viec: { ten, nut, dang, body, xong }. Mỗi lần gõ kiểm ngay; đủ 3 lần mới chạy, server kiểm lại cả 3.
  function go(viec) {
    if (!X().SEC?.hash) { toast("Cần đặt mật khẩu bảo mật trước, rồi làm lại", 5000); return X().pwSet(false); }
    $("#kpsl")?.remove(); const pws = [], ov = document.createElement("div"); ov.className = "kpov"; ov.id = "kpsl"; ov.style.zIndex = 9500; document.body.appendChild(ov);
    ov.innerHTML = `<div class="kpbox" role="dialog" aria-modal="true" aria-labelledby="kpslt"><h2 id="kpslt">${h(viec.ten)}</h2><p class="hint">Gõ mật khẩu bảo mật 3 lần để xác nhận. Phần mềm tự sao lưu dữ liệu hiện tại trước khi làm.</p>
<form><label style="display:block;font-weight:700;margin:12px 0 6px" for="kpslp"></label><input class="in" id="kpslp" type="password" autocomplete="off" style="width:100%;min-height:46px">
<div data-e role="alert" style="color:#b91c1c;font-size:14px;min-height:20px;margin:8px 0"></div>
<div class="row" style="gap:8px"><button class="btn" data-ok data-nopin></button><button type="button" class="btn g" data-no data-nopin>Hủy</button></div></form></div>`;
    const i = $("#kpslp", ov), e = $("[data-e]", ov), ok = $("[data-ok]", ov), no = $("[data-no]", ov);
    const ve = () => { const n = pws.length + 1; $("label", ov).textContent = `Mật khẩu bảo mật, lần ${n}/${LAN}`; ok.textContent = n < LAN ? "Tiếp tục" : viec.nut; ok.className = n < LAN ? "btn" : "btn r"; i.value = ""; i.focus(); };
    no.onclick = () => ov.remove(); ov.onkeydown = (x) => { if (x.key === "Escape" && !no.disabled) { x.stopPropagation(); ov.remove(); } };
    $("form", ov).onsubmit = async (x) => {
      x.preventDefault(); if (ok.disabled) return; const v = i.value; e.textContent = ""; if (!v) { e.textContent = "Nhập mật khẩu bảo mật"; return i.focus(); }
      ok.disabled = true; const cuoi = pws.length === LAN - 1; let r;
      if (!cuoi) { r = await post({ a: "thu", password: v }); ok.disabled = false; if (r.status === 200) pws.push(v); else e.textContent = loi(r); return ve(); }
      if (X().busy) { ok.disabled = false; e.textContent = "Đang sao lưu, chờ một lát rồi bấm lại"; return; }
      no.disabled = true; X().busy = true; ok.textContent = viec.dang; r = await post({ ...viec.body, pws: [...pws, v] }); X().busy = false; ok.disabled = no.disabled = false;
      if (r.status !== 200) { e.textContent = loi(r); return ve(); }
      ov.remove(); viec.xong();
    };
    ve();
  }
  window.kpSl = {
    khoiPhuc: (id, luc) => go({ ten: `Khôi phục về lúc ${luc}`, nut: "Khôi phục", dang: "Đang khôi phục…", body: { a: "khoiphuc", id }, xong: () => toast("Đã khôi phục dữ liệu về lúc " + luc, 6000) }),
    xoaHet: () => go({ ten: "Xóa toàn bộ dữ liệu", nut: "Xóa toàn bộ", dang: "Đang xóa…", body: { a: "xoahet" }, xong: () => { try { for (const k of Object.keys(localStorage)) if (k.startsWith("draft:")) localStorage.removeItem(k); } catch { /* bỏ qua */ } try { window.KPAPP.close?.(); } catch { /* bỏ qua */ } toast("Đã xóa toàn bộ dữ liệu. Bản sao lưu vừa tạo nằm trong mục Khôi phục.", 6000); } }),
  };

  // Gõ ngày muốn quay về: lấy bản cuối cùng của ngày đó, bấm hộ nút Khôi phục của đúng bản ấy.
  const P2 = (n) => String(n).padStart(2, "0"), ngay = (t) => { const d = new Date(t); return `${d.getFullYear()}-${P2(d.getMonth() + 1)}-${P2(d.getDate())}`; }, vn = (s) => s.split("-").reverse().join("/");
  (function dat() {
    const w = $("#kpbkd"); if (!w || !X()) return setTimeout(dat, 200); if (w.firstChild) return;
    w.innerHTML = '<div class="row" style="gap:8px;align-items:end;flex-wrap:wrap;margin:0 0 10px"><div><label class="f" for="kpbkn">Ngày muốn quay về</label><input class="in" type="date" id="kpbkn"></div><button class="btn g" id="kpbkg" data-nopin>Khôi phục về ngày này</button></div><div class="hint" id="kpbkt" role="status" style="margin:0 0 8px"></div>';
    $("#kpbkg").onclick = () => {
      const d = $("#kpbkn").value, t = $("#kpbkt"), B = X().BK || []; t.textContent = ""; if (!d) { t.textContent = "Chọn ngày trước"; return $("#kpbkn").focus(); }
      const b = B.filter((x) => ngay(x.at) === d).sort((a, z) => z.at - a.at)[0];
      if (!b) { const gan = [...B].filter((x) => ngay(x.at) < d).sort((a, z) => z.at - a.at)[0]; t.textContent = `Ngày ${vn(d)} không có bản sao lưu.${gan ? ` Bản gần nhất trước đó: ${vn(ngay(gan.at))}.` : ""}`; return; }
      let n = $("#bklist").querySelector(`[data-bkr="${CSS.escape(b.id)}"]`);
      if (!n) { n = document.createElement("button"); n.dataset.bkr = b.id; n.hidden = true; $("#bklist").append(n); } // bản nằm ngoài khoảng ngày đang lọc
      n.click();
    };
  })();
})();
