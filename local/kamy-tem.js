/* In tem (CR-097): In ngay mở bảng in của máy (AirPrint, máy in cài trên Android, Windows); Ảnh PNG, PDF trên điện thoại mở bảng Chia sẻ để gửi sang app máy in.
 * Trang web không tự nối được máy in, máy in do điện thoại hoặc máy tính quản lý. Chỉ đổi cách đưa tem ra máy in, nội dung tem vẫn do temBill, temLabel của app.
 * Nối vào app ở nhóm in_tem trong HTML_FIXES. */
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
@media print{html.kpin,html.kpin body{margin:0!important;padding:0!important;background:#fff!important;height:auto!important;min-height:0!important;overflow:visible!important}
html.kpin body>*{display:none!important}html.kpin body>#kpin{display:block!important;position:static!important}}`;
  document.head.append(css, trang);

  const cach = (T) => (CACH[T.w] ? T.w : "in");
  const chon = (T) => `<label class="f">Cách in</label><div class="seg" id="temfm">${Object.entries(CACH).map(([k, v]) => `<button data-w="${k}" class="${cach(T) === k ? "on" : ""}">${v}</button>`).join("")}</div><div class="kptemn" id="kptemn">${NHAC[cach(T)]}</div><div id="kptemg"></div>`;
  const doi = (w) => { const n = document.getElementById("kptemn"), g = document.getElementById("kptemg"); if (n) n.textContent = NHAC[w]; if (g) g.innerHTML = ""; };

  // Bấm hoặc gõ phím lại trên trang nghĩa là bảng in đã đóng. Không dựa vào afterprint: iPhone báo sớm, lúc bảng in còn đang dựng trang.
  function don() { document.documentElement.classList.remove("kpin"); trang.textContent = ""; document.getElementById("kpin")?.remove(); }
  for (const ev of ["pointerdown", "keydown"]) addEventListener(ev, () => { if (document.getElementById("kpin")) don(); }, true);

  // Phải gọi print ngay trong lượt bấm, không chờ gì: iPhone chặn nếu gọi muộn.
  function inNgay(html, kind, phong) {
    don();
    const box = document.createElement("div"), w = RONG[kind];
    box.id = "kpin"; box.className = "temdoc " + kind; box.style.cssText = `width:${w}mm;box-sizing:border-box;padding:2mm ${LE[kind]}mm`; box.innerHTML = html;
    document.body.appendChild(box); if (phong) window.kpCh?.phong(box);
    trang.textContent = `@page{size:${w}mm ${Math.max(30, Math.ceil((box.getBoundingClientRect().height * 25.4) / 96) + 2)}mm;margin:0}`;
    document.documentElement.classList.add("kpin");
    window.print();
  }

  // true: đã lo xong; false: để app tải file về như cũ.
  async function gui(blob, ten, toast) {
    if (!matchMedia("(pointer:coarse)").matches || !navigator.canShare) return false;
    const f = new File([blob], ten, { type: blob.type }), mo = () => navigator.share({ files: [f] });
    if (!navigator.canShare({ files: [f] })) return false;
    try { await mo(); return true; } catch (e) {
      if (e.name === "AbortError") return true;
      const g = document.getElementById("kptemg");
      if (e.name !== "NotAllowedError" || !g) return false;
      // Tạo tem lâu quá thì máy đòi bấm lại một lần nữa mới cho mở bảng Chia sẻ.
      g.innerHTML = '<button class="btn" style="margin-top:10px;width:100%" data-temgui>Tem đã xong, bấm để gửi sang app máy in</button>';
      g.firstChild.onclick = (ev) => { ev.stopPropagation(); mo().catch((x) => { if (x.name !== "AbortError") toast("Máy không mở được bảng Chia sẻ", 4000); }); };
      return true;
    }
  }
  window.kpTem = { cach, chon, doi, in: inNgay, gui };
})();
