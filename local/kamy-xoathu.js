/*
 * kamy-xoathu.js – hai nút Xóa tồn kho, Xóa dữ liệu báo cáo cạnh "Xóa toàn bộ dữ liệu" (CR-050). Chỉ để thử app:
 * server chỉ phục vụ file này khi đang bật (xtOn ở xoathu.mjs) và chỉ Admin dùng được. Luật ở server, màn hình chỉ hỏi và gửi POST /api/xoathu.
 */
(function () {
  "use strict";
  const A = () => window.KPAPP, X = () => window.KPXT, $ = (s, r = document) => r.querySelector(s), toast = (s, ms = 5000) => A().toast(s, ms);
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const vn = (n) => (+n || 0).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
  const css = document.createElement("style");
  css.textContent = ".kpxl{display:flex;align-items:center;gap:10px;min-height:44px;padding:4px 2px;border-bottom:1px solid var(--line);cursor:pointer}.kpxl input{width:22px;height:22px;flex:none}.kpxl span{flex:1;min-width:0}.kpxl small{color:var(--mut);white-space:nowrap}.kpxl.all{font-weight:700}#kpxt .kpbox{max-height:92vh;overflow:auto}";
  document.head.appendChild(css);

  async function post(b) {
    try { const r = await fetch("/api/xoathu", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) }); return { ...(await r.json().catch(() => ({}))), status: r.status }; } catch { return { status: 0 }; }
  }
  const err = (r) => ({ "pw-unset": "Chưa đặt mật khẩu bảo mật", "pw-wrong": `Mật khẩu không đúng, còn ${r.left} lần`, "pw-locked": `Nhập sai nhiều lần. Thử lại sau ${Math.ceil((r.wait || 0) / 60000) || 1} phút` })[r.error] || (r.status === 0 ? "Chưa kết nối được server" : r.error && !/^[a-z_-]+$/.test(r.error) ? r.error : "Chưa xóa được, thử lại");

  async function open(kind) {
    if (!X().SEC?.hash) { toast("Cần đặt mật khẩu bảo mật trước khi xóa dữ liệu", 4000); return X().pwSet(false); }
    const v = await post({ a: "xem" }); if (v.status !== 200) return toast(err(v));
    const ton = kind === "ton", G = A().STG || {}, st = [...new Set([...A().SFLOW(), ...Object.keys(v.st)])];
    const line = (k, l, n, u) => `<label class="kpxl"><input type="checkbox" data-xk="${h(k)}"><span>${h(l)}</span><small>${vn(n)} ${u}</small></label>`;
    const list = [["nvl", "Nguyên vật liệu", v.nvl, "mã"], ["vai", "Vải", v.vai, "m"], ["kho", "Hàng chính phẩm ở cửa hàng chính", v.kho, "cái"], ["cn", "Hàng chính phẩm ở các chi nhánh", v.cn, "cái"], ...st.map((k) => ["st:" + k, `Đang ở ${G[k] || k}`, v.st[k] || 0, "cái"]), ["hong", "Hàng hỏng chờ thanh lý", v.hong, "cái"]];
    const ov = document.createElement("div"); ov.className = "kpov"; ov.id = "kpxt"; ov.style.zIndex = 9500;
    ov.innerHTML = `<div class="kpbox" role="dialog" aria-modal="true"><h2>${ton ? "Xóa tồn kho" : "Xóa dữ liệu báo cáo"}</h2>
${ton ? `<p class="hint">Chọn nơi cần đưa số tồn về 0. Mã hàng, màu, size, giá, định mức, phiếu cũ và công nợ giữ nguyên. Không tính thành lỗ.</p>
<label class="kpxl all"><input type="checkbox" data-xall><span>Xóa tồn kho tất cả</span></label>${list.map((x) => line(...x)).join("")}`
      : `<p>Xóa mọi phiếu nhập, bán, sản xuất, chuyển hàng, thu chi, vốn, đơn đang chờ và <b>toàn bộ công nợ</b> (cả nợ đầu kỳ) để báo cáo về 0.</p><p class="hint">Giữ lại: mã hàng, vải, NVL, giá, định mức, khách, nhà cung cấp, xưởng, chi nhánh, nhân viên, cài đặt. <b>Số tồn đang có giữ nguyên</b> và thành tồn đầu kỳ mới; tồn âm và hàng hỏng chờ thanh lý về 0.</p>`}
${v.wait ? `<p class="note">Còn ${v.wait} phiếu đang chuyển hoặc đang giao khách. ${ton ? "Muốn xóa hàng chính phẩm thì xác" : "Xác"} nhận hoặc hủy các phiếu đó trước.</p>` : ""}
<p class="hint">Phần mềm tự sao lưu trước khi xóa, cần thì bấm Khôi phục ở danh sách sao lưu.</p>
<label style="display:block;font-weight:700;margin:12px 0 6px" for="kpxpw">Mật khẩu bảo mật</label><input class="in" id="kpxpw" type="password" autocomplete="off" style="width:100%;min-height:46px">
<div data-xe role="alert" style="color:#b91c1c;font-size:14px;min-height:20px;margin:8px 0"></div>
<div class="row" style="gap:8px"><button class="btn r" data-xok data-nopin>${ton ? "Xóa tồn kho đã chọn" : "Xóa dữ liệu báo cáo"}</button><button class="btn g" data-xno data-nopin>Không xóa</button></div></div>`;
    const er = $("[data-xe]", ov), box = () => [...ov.querySelectorAll("[data-xk]")], all = $("[data-xall]", ov);
    ov.addEventListener("change", (e) => { if (e.target === all) box().forEach((i) => { i.checked = all.checked; }); else if (all && e.target.dataset.xk) all.checked = box().every((i) => i.checked); });
    $("[data-xno]", ov).onclick = () => ov.remove();
    $("[data-xok]", ov).onclick = async (e) => {
      const b = e.target, i = $("#kpxpw", ov), on = box().filter((x) => x.checked).map((x) => x.dataset.xk); er.textContent = "";
      if (ton && !on.length) return void (er.textContent = "Chọn ít nhất một nơi");
      if (!i.value) { er.textContent = "Nhập mật khẩu bảo mật"; return i.focus(); }
      if (X().busy) return void (er.textContent = "Đang sao lưu, chờ một lát rồi bấm lại");
      const label = b.textContent; b.disabled = true; X().busy = true; b.textContent = "Đang sao lưu…";
      let r;
      try {
        try { await X().makeBackup("before-thu"); } catch { er.textContent = "Không sao lưu được nên chưa xóa gì"; return; }
        b.textContent = "Đang xóa…";
        const pick = !ton ? undefined : all.checked ? { all: true } : { ...Object.fromEntries(on.filter((k) => !k.startsWith("st:")).map((k) => [k, true])), st: on.filter((k) => k.startsWith("st:")).map((k) => k.slice(3)) };
        r = await post({ a: kind, pick, password: i.value });
      } finally { X().busy = false; b.disabled = false; b.textContent = label; }
      if (r.status !== 200) return void (er.textContent = err(r));
      ov.remove();
      toast(!r.n ? "Không có gì để xóa" : ton ? `Đã xóa tồn kho: ${(r.what || []).join(", ")}` : "Đã xóa dữ liệu báo cáo. Số tồn giữ nguyên, thành tồn đầu kỳ mới", 6000);
    };
    document.body.appendChild(ov);
  }

  // Khung sao lưu được app dời qua lại giữa Nhân viên và Cài đặt nên chỉ cần gắn một lần.
  (function put() {
    const at = $("#bkreset"); if (!window.KPME || !at || !X()) return setTimeout(put, 200);
    if (!window.KPME.xt || $("#kpxt1")) return;
    at.insertAdjacentHTML("afterend", '<button class="btn r" id="kpxt1" data-nopin>Xóa tồn kho</button><button class="btn r" id="kpxt2" data-nopin>Xóa dữ liệu báo cáo</button>');
    $("#kpxt1").onclick = () => open("ton"); $("#kpxt2").onclick = () => open("bao");
  })();
})();
