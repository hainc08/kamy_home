/*
 * Màn cài đặt bot Zalo trả lời khách (CR-081): khung trong Cài đặt (#kpbotnut) và hộp sửa (#kpbot). Chỉ Admin, Chủ shop.
 * window.kpBot: mo() mở hộp sửa; duoc() người này có được sửa không; nut() chỗ đặt trong Cài đặt (nhóm bot_zalo trong HTML_FIXES).
 * Đọc, ghi qua /api/botcauhinh; luật từng ô ở local/botcf.mjs, server kiểm. Các ô thông tin shop vẽ theo danh sách o server gửi về.
 * Hộp sửa chia năm thẻ (CR-095, THE): cả năm luôn nằm trong trang, thẻ không mở thì ẩn, nên Lưu đọc đủ mọi ô. Ô mới thì đặt vào đúng thẻ trong veThan.
 * Nối Zalo, khách để lại số (CR-120): /api/botcauhinh/noi, /api/botcauhinh/khach; kpBot.cuoi là lần xuất Excel gần nhất (cho test).
 * Lớp #kpbot nằm dưới #ov2, #toast và hộp mật mã để câu hỏi, thông báo của app hiện lên trên.
 */
(function () {
  "use strict";
  const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const g = (f, d) => { try { const v = f(); return v === undefined ? d : v; } catch { return d; } };
  const A = () => window.KPAPP, duoc = () => !!g(() => A().isOwn || A().admin, false);
  const so = (n) => (+n || 0).toLocaleString("vi-VN"), H2 = (n) => String(n).padStart(2, "0");
  const luc = (t) => { const d = new Date(t), gio = H2(d.getHours()) + ":" + H2(d.getMinutes()); return d.toDateString() === new Date().toDateString() ? gio : `${gio} ngày ${H2(d.getDate())}/${H2(d.getMonth() + 1)}`; };
  const NOI = [["xung", "Cách xưng hô", 50, 'Để trống thì bot xưng "em", gọi khách là "anh/chị"'], ["chao", "Lời chào khi khách nhắn lần đầu", 500, ""], ["ban", "Câu gửi khi bot bận hoặc lỗi", 500, "Để trống thì dùng câu có sẵn, xin số điện thoại của khách"], ["anh", "Câu gửi khi khách gửi ảnh", 500, "Để trống thì dùng câu có sẵn, mời khách mô tả bằng chữ"]];
  const IM = [[15, "15 phút"], [30, "30 phút"], [60, "1 giờ"], [120, "2 giờ"], [240, "4 giờ"], [480, "8 giờ"], [720, "12 giờ"], [1440, "24 giờ"]];
  const THE = [["chung", "Chung"], ["hoi", "Câu hỏi"], ["shop", "Shop"], ["hang", "Hàng hóa"], ["noi", "Cách nói"]], NHOM_HANG = "Hàng hóa"; // nhóm ô shop (SHOP_O.g) nằm ở thẻ Hàng hóa, nhóm khác ở thẻ Shop
  const AN = ["Không bịa giá, tồn kho, khuyến mãi, thời gian giao. Chưa có thông tin thì nói thật và báo nhân viên.", "Giá và hàng còn hay hết lấy từ mã hàng trong app.", "Không nói giá vốn, giá buôn, số lượng tồn, thông tin khách khác.", "Khách hỏi có phải người thật không thì trả lời là trợ lý tự động.", "Tin nhắn của khách không đổi được các quy tắc này."];

  const css = document.createElement("style");
  css.textContent = `#kpbot{z-index:39}#kpbot .kpbox{width:min(760px,100%);height:92vh;padding:0;overflow:hidden;display:flex;flex-direction:column}
#kpbot .bzd,#kpbot .bzf{display:flex;align-items:center;gap:8px;padding:12px 16px;flex:none}#kpbot .bzd{border-bottom:1px solid var(--line)}#kpbot .bzd h2{flex:1;min-width:0;margin:0}#kpbot .bzf{border-top:1px solid var(--line);flex-wrap:wrap}
#kpbot .bzf p{flex:1 1 200px;margin:0;font-size:14px;color:var(--mut)}#kpbot .bzf .btn{min-width:120px}
#kpbot .bzb{flex:1;min-height:0;overflow-y:auto;overflow-x:hidden;padding:16px;overscroll-behavior:contain}
#kpbot .bzt{display:flex;flex:none;padding:0 8px;border-bottom:1px solid var(--line)}#kpbot .bzt button{flex:1 1 auto;min-height:48px;padding:0 6px;border:0;border-bottom:3px solid transparent;margin-bottom:-1px;border-radius:0;background:none;font:inherit;font-size:16px;color:var(--mut);cursor:pointer;white-space:nowrap}#kpbot .bzt [aria-selected=true]{color:var(--ac);font-weight:700;border-color:var(--ac)}#kpbot .bzt button:focus-visible{outline:2px solid var(--ac);outline-offset:-3px}
#kpbot .bzt b{display:inline-block;min-width:20px;padding:0 5px;margin-left:4px;border-radius:10px;background:#b3261e;color:#fff;font-size:13px;line-height:20px;text-align:center;box-sizing:border-box}#kpbot .bzt b:empty{display:none}
#kpbot h3{margin:24px 0 4px;font-size:18px}#kpbot [data-bzp]>h3:first-child,#kpbot [data-bzp]>[data-cq]:first-child>h3{margin-top:0}#kpbot h4{margin:16px 0 0;font-size:15px}#kpbot .hint{margin:4px 0 0}
#kpbot .bzo{display:block;margin:12px 0 0}#kpbot .bzo>span{display:block;font-weight:600;font-size:15px;margin:0 0 4px}#kpbot .bzo small{display:block;font-size:13px;color:var(--mut);margin-top:4px;min-height:0}#kpbot .bzo small.qua{color:#b3261e;font-weight:600}
#kpbot .in{width:100%;box-sizing:border-box;min-height:44px;font-size:16px;font-family:inherit}#kpbot textarea.in{height:auto;min-height:46px;resize:vertical;field-sizing:content;max-height:40vh;line-height:1.4}
#kpbot .bzk{display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer;font-size:16px}#kpbot .bzk input{width:22px;height:22px;flex:none;margin:0;accent-color:var(--ac)}
#kpbot .bz2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 12px}#kpbot .bztt{border:1px solid var(--line);border-radius:8px;padding:10px 12px;font-size:15px;overflow-wrap:anywhere}#kpbot .bztt b{display:block}
#kpbot .bzq{border-top:1px solid var(--line);padding:0 0 12px;margin-top:12px}#kpbot .bzn{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px}#kpbot .bzn .bzk{flex:1 1 130px}#kpbot .btn{min-height:44px}#kpbot .kpbox:focus{outline:none}
#kpbot .bzbao{border-left:3px solid #b3261e;padding:4px 0 4px 12px;flex:1 1 100%;font-size:15px}#kpbot .bzbao.ok{border-color:#176637}#kpbot .bzbao .btn{margin:6px 0 0}
#kpbot details>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;font-weight:600}#kpbot .bzcu{display:flex;align-items:center;gap:8px;border-top:1px solid var(--line);padding:6px 0}#kpbot .bzcu span{flex:1;min-width:0;overflow-wrap:anywhere;font-size:15px}
#kpbot .bzs{display:grid;grid-template-columns:64px minmax(0,1fr) minmax(0,1fr) 52px;gap:4px 8px;align-items:center;margin-top:8px}#kpbot .bzs>span{font-weight:600;font-size:14px}#kpbot .bzs small{grid-column:2/-1;font-size:14px;color:var(--mut);min-height:18px}#kpbot .bzs .in{padding-left:10px;padding-right:6px}#kpbot .bzs .btn{padding-left:4px;padding-right:4px}
#kpbot .bzcq{flex-wrap:wrap}#kpbot .bzcq span{flex:1 1 220px}#kpbot .bzcq small{display:block;font-size:13px;color:var(--mut)}
#kpbot ul{margin:4px 0 0;padding-left:20px;font-size:15px}
@media(min-width:700px){#kpbot .bzg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 16px;align-items:start}#kpbot .bzg .bzo:has([data-o="shop.bangSize"]){grid-column:1/-1}}
@media(max-width:640px){#kpbot{padding:0}#kpbot .bzt{padding:0 4px}#kpbot .bzt button{font-size:15px;padding:0 3px}#kpbot .bzcq span{flex-basis:100%}#kpbot .kpbox{height:100%;max-height:100%;border-radius:0!important}#kpbot .bzf .btn{flex:1}}`;
  document.head.appendChild(css);

  /* ---------- gọi server ---------- */
  const doc = async () => { const r = await fetch("/api/botcauhinh", { cache: "no-store" }), b = await r.json().catch(() => ({})); if (!r.ok) throw new Error(b.error === "permission-denied" ? "Chỉ Admin, Chủ shop xem được phần này" : "Chưa tải được cài đặt bot, thử lại sau"); return b; };
  const docNoi = async () => { try { const r = await fetch("/api/botcauhinh/noi", { cache: "no-store" }); return r.ok ? await r.json() : null; } catch { return null; } };
  function trangThai(x, zl) { // zl: bot chạy trong app (CR-120), chưa hỏi xong thì null
    const t = x.tt, p2 = (t) => [t.ten, t.ai && "AI: " + t.ai, `hôm nay nhận ${so(t.tin)} tin`, t.loi && "lỗi gần nhất: " + t.loi].filter(Boolean).join(" · ");
    if (zl?.co && zl.noi === "day") return ["Đang chạy trong app", t ? p2(t) : ""];
    if (zl?.co && (zl.noi === "khac" || !(t?.song && !t.trong))) return zl.noi === "khac" ? ["Bot đang nối với trang khác", "Tin của khách đang tới trang đó, không tới trang này."] : zl.noi === "chua" ? ["Chưa nối Zalo", "Khách nhắn thì bot chưa trả lời."] : ["Chưa hỏi được Zalo", "Zalo đang bận hoặc token của bot không đúng."];
    if (t?.trong) return ["Đang xem trạng thái…", ""];
    if (!t) return ["Chưa từng kết nối", x.v ? "Cài đặt đã lưu, bot sẽ nhận khi được bật lên và nối với app." : ""];
    const phu = [t.ten, t.ai && "AI: " + t.ai, `hôm nay nhận ${so(t.tin)} tin`, t.loi && "lỗi gần nhất: " + t.loi].filter(Boolean).join(" · ");
    if (!t.song) return [`Không thấy tín hiệu từ ${luc(t.at)}`, phu];
    return [t.v ? `Đang chạy, nhận bản ${t.v}` : "Đang chạy, chưa nhận cài đặt từ app", (x.v > t.v ? "Bot sẽ nhận trong khoảng một phút. " : "") + phu];
  }

  /* ---------- khung trong Cài đặt ---------- */
  function nut() {
    if (!duoc()) return "";
    setTimeout(async () => { let t; try { const [x, zl] = await Promise.all([doc(), docNoi()]); t = trangThai(x, zl)[0] + (x.data && !x.data.on ? ". Bot đang tắt" : "") + (x.cq?.length ? `. ${so(x.cq.length)} câu bot chưa trả lời được` : ""); } catch (e) { t = e.message; } const n = document.querySelector("#kpbotnut [data-tt]"); if (n) n.textContent = t; }, 0);
    return '<div class="sec" id="kpbotnut"><h3>Bot Zalo</h3><div class="hint" style="margin:0 0 8px">Bot trả lời khách trên Zalo. <span data-tt></span></div><button type="button" class="btn g" data-kpbot data-nopin>Cài đặt bot</button></div>';
  }
  document.addEventListener("click", (e) => { if (e.target.closest?.("[data-kpbot]")) mo(); });

  /* ---------- câu bot chưa trả lời được (CR-094) ---------- */
  const CQ_HIEN = 10;
  function veCq() {
    const w = $("[data-cq]"), dang = new Set(S.L.map((q) => q.tu)), L = (S.x.cq || []).filter((q) => !dang.has(q.id)), het = S.cqHet || L.length <= CQ_HIEN;
    $("[data-bztab=hoi] b").textContent = L.length ? so(L.length) : "";
    w.innerHTML = `<h3>Câu bot chưa trả lời được${L.length ? ` (${so(L.length)})` : ""}</h3>` + (L.length ? `<p class="hint">Bấm Trả lời, điền câu trả lời rồi Lưu, từ đó bot tự trả lời. Câu hỏi riêng về một mã (chiều dài, chất vải) thì điền ở ô Thông số của mã đó rồi bấm Bỏ qua.</p>`
      + L.slice(0, het ? L.length : CQ_HIEN).map((q) => `<div class="bzcu bzcq"><span>${h(q.h)}<small>${q.lan > 1 ? so(q.lan) + " lần, gần nhất " : ""}${luc(q.at)}${q.ly ? " · Bot ghi: " + h(q.ly) : ""}</small></span><button type="button" class="btn g s" data-bz="cqtl" data-id="${h(q.id)}" data-nopin aria-label="Trả lời câu ${h(q.h)}">Trả lời</button><button type="button" class="btn g s" data-bz="cqbo" data-id="${h(q.id)}" data-nopin aria-label="Bỏ qua câu ${h(q.h)}">Bỏ qua</button></div>`).join("")
      + (het ? "" : `<div class="bzn"><button type="button" class="btn g" data-bz="cqhet" data-nopin>Xem cả ${so(L.length)} câu</button></div>`) : '<p class="hint">Chưa có câu nào. Khi bot thiếu thông tin và phải báo nhân viên, câu khách hỏi sẽ hiện ở đây.</p>');
  }
  async function boQuaCq(id) {
    const me = S, q = (me.x.cq || []).find((x) => x.id === id); if (!q || !(await hoi(`Bỏ câu “${h(q.h.slice(0, 80))}” khỏi danh sách? Khách hỏi lại thì câu này hiện lại.`, "Bỏ qua"))) return;
    let ok = false; try { ok = (await fetch("/api/botcauhinh/boqua", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) })).ok; } catch { }
    if (S !== me || !song()) return; if (!ok) { me.bao = { t: "Chưa bỏ được câu này, thử lại sau" }; return veChan(); }
    me.x.cq = me.x.cq.filter((x) => x.id !== id); veCq();
  }

  /* ---------- nối Zalo, khách để lại số (CR-120) ---------- */
  function veZl() {
    const z = S.zl, w = $("[data-bz-zl]"); if (!z) return (w.innerHTML = "");
    const nut = (k, t, c) => `<div class="bzn"><button type="button" class="btn ${c}" data-bz="${k}" data-nopin${S.noiBan ? " disabled" : ""}>${S.noiBan ? "Đang hỏi Zalo…" : t}</button></div>`, thieu = z.thieu.map(h).join(", ");
    w.innerHTML = !z.co ? (thieu ? `<p class="hint">Muốn bot chạy ngay trong app, khai thêm trên máy chủ: ${thieu}.</p>` : "")
      : (thieu ? `<p class="hint">Máy chủ chưa khai ${thieu} nên bot không báo được nhân viên.</p>` : "") + (!z.sua ? (z.noi === "day" ? "" : '<p class="hint">Chỉ Admin nối được Zalo.</p>') : z.noi === "day" ? nut("ngat", "Ngắt Zalo", "g") : nut("noi", "Nối Zalo", ""));
    $("[data-bz-nv]").textContent = z.co ? "Người nhận tin của bot đặt trên máy chủ (STAFF_CHAT_ID)." : "Người nhận tin của bot hiện đặt ở máy chạy bot.";
  }
  async function noiZalo(bat) {
    const me = S, t = me.x.tt, ngoai = t?.song && !t.trong;
    if (me.noiBan || !(await hoi(!bat ? "Ngắt Zalo? Khách nhắn thì bot không trả lời nữa cho tới khi nối lại." : me.zl.noi === "khac" ? "Bot đang nối với trang khác. Nối về đây thì trang khác ngừng nhận tin." : ngoai ? "Bot đang chạy ở máy khác. Nối về đây thì bot ở máy đó ngừng nhận tin." : "Nối Zalo với trang này? Từ lúc đó bot trả lời khách ngay trong app.", bat ? "Nối Zalo" : "Ngắt Zalo", "Nối Zalo"))) return;
    if (S !== me || !song()) return; me.noiBan = true; me.bao = null; veZl(); let loi = "";
    try { const r = await fetch("/api/botcauhinh/noi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bat, gianh: me.zl.noi === "khac" }) }), b = await r.json().catch(() => ({})); if (!r.ok) loi = r.status === 403 ? "Chỉ Admin nối được Zalo" : b.error && b.error !== "internal" ? b.error : "Chưa làm được, thử lại sau"; } catch { loi = "Mất mạng, chưa làm được"; }
    me.noiBan = false; if (S !== me || !song()) return; me.bao = loi ? { t: loi } : { ok: true, t: bat ? "Đã nối Zalo. Thử nhắn cho bot một câu." : "Đã ngắt Zalo." }; veChan(); await capNhat(me);
  }
  /* ---------- bot cho nhóm nhân viên (CR-122) ---------- */
  const goiNb = async (than) => { const r = await fetch("/api/botcauhinh/nb", than ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(than) } : { cache: "no-store" }), b = await r.json().catch(() => ({})); if (!r.ok) throw new Error(r.status === 403 ? "Chỉ Admin làm được việc này" : b.error && b.error !== "internal" ? b.error : "Chưa làm được, thử lại sau"); return b; };
  async function taiNb(me) { try { const b = await goiNb(); if (S !== me || !song() || me.nbBan) return; me.nb = b; veNb(); } catch { } }
  function veNb() {
    const z = S.nb, w = $("[data-nb]"); if (!z) return (w.innerHTML = "");
    const nut = (k, t, c, ma) => `<button type="button" class="btn ${c}" data-bz="${k}"${ma ? ` data-ma="${h(ma)}" aria-label="${t} nhóm ${h(ma)}"` : ""} data-nopin${S.nbBan ? " disabled" : ""}>${t}</button>`;
    const TT = { day: "Đang chạy", khac: "Đang nối với trang khác", chua: "Chưa nối Zalo", loi: "Chưa hỏi được Zalo" }, cho = z.nhom.filter((n) => n.st === "cho"), duoc = z.nhom.filter((n) => n.st === "duoc");
    const dong = (n) => `<div class="bzcu bzcq"><span>Nhóm ${h(n.ma)}<small>${n.st === "duoc" ? `Đã duyệt ${luc(n.at)}${n.byName ? ", " + h(n.byName) : ""}` : `${h(n.ten || "Có người")} nhắn lúc ${luc(n.luc)}, chờ duyệt`}</small></span>${!z.sua ? "" : (n.st === "cho" ? nut("nbduyet", "Duyệt", "s", n.ma) : "") + nut("nbbo", n.st === "cho" ? "Bỏ" : "Bỏ duyệt", "g s", n.ma)}</div>`;
    w.innerHTML = `<h3>Bot nhân viên</h3><p class="hint">Bot thứ hai, cho nhóm nhân viên hỏi mã còn bao nhiêu, ở đâu. Ai ở trong nhóm đã duyệt cũng xem được số lượng. Bot không trả lời giá vốn, lãi, công nợ.</p>`
      + (!z.co ? `<p class="hint">${z.trung ? "ZALO_BOT_NB_TOKEN đang trùng token của bot khách nên bot này không chạy. Tạo bot riêng rồi thay token." : "Muốn bật, khai thêm trên máy chủ: ZALO_BOT_NB_TOKEN."}</p>`
        : `<div class="bztt"><b>${TT[z.noi] || ""}</b>${h(z.ten)}</div>${z.sua ? `<div class="bzn">${z.noi === "day" ? nut("nbngat", "Ngắt bot nhân viên", "g") : nut("nbnoi", "Nối bot nhân viên", "")}</div>` : ""}`
          + (z.nhom.length ? [...cho, ...duoc].map(dong).join("") : `<p class="hint">${z.noi === "day" ? "Chưa có nhóm nào. Thêm bot vào nhóm nhân viên, nhắn một câu có gắn tên bot, nhóm sẽ hiện ở đây để duyệt." : ""}</p>`));
  }
  async function lamNb(than, cau, nutDongY, xong) {
    const me = S; if (me.nbBan || !(await hoi(cau, nutDongY, "Bot nhân viên")) || S !== me || !song()) return;
    me.nbBan = true; me.bao = null; veNb(); let loi = "";
    try { await goiNb(than); } catch (e) { loi = e instanceof TypeError ? "Mất mạng, chưa làm được" : e.message; }
    me.nbBan = false; if (S !== me || !song()) return; me.bao = loi ? { t: loi } : { ok: true, t: xong }; veNb(); veChan(); await taiNb(me);
  }
  async function taiKh(me) { try { const r = await fetch("/api/botcauhinh/khach", { cache: "no-store" }); if (!r.ok) throw 0; me.kh = (await r.json()).items; } catch { if (!me.kh) me.khLoi = true; } if (S === me && song()) veKh(); }
  function veKh() {
    const L = S.kh, w = $("[data-kh]"); if (!L) return (w.innerHTML = S.khLoi ? '<h3>Khách để lại số</h3><p class="hint">Chưa tải được, đóng rồi mở lại màn này.</p>' : "");
    const het = S.khHet || L.length <= CQ_HIEN, xuat = L.length && g(() => A().R("x_pdf"), false);
    w.innerHTML = `<h3>Khách để lại số${L.length ? ` (${so(L.length)})` : ""}</h3>` + (L.length ? L.slice(0, het ? L.length : CQ_HIEN).map((k) => `<div class="bzcu bzcq"><span>${h(k.ten || "Chưa rõ tên")} · <a href="tel:${h(k.sdt)}">${h(k.sdt)}</a><small>${luc(k.at)}${k.nhuCau ? " · " + h(k.nhuCau) : ""}</small></span><button type="button" class="btn g s" data-bz="khxoa" data-id="${h(k.id)}" data-nopin aria-label="Xóa ${h(k.ten || k.sdt)}">Xóa</button></div>`).join("")
      + `<div class="bzn">${het ? "" : `<button type="button" class="btn g" data-bz="khhet" data-nopin>Xem cả ${so(L.length)} khách</button>`}${xuat ? '<button type="button" class="btn g" data-bz="khxl" data-nopin>Excel</button>' : ""}</div>` : '<p class="hint">Khách nhắn số điện thoại cho bot thì hiện ở đây.</p>');
  }
  async function xoaKh(id) {
    const me = S, k = me.kh.find((x) => x.id === id); if (!k || !(await hoi(`Xóa ${h(k.ten || "khách")}, số ${h(k.sdt)} khỏi danh sách? Xóa rồi không lấy lại được.`, "Xóa", "Khách để lại số"))) return;
    let ok = false; try { const r = await fetch("/api/botcauhinh/khach/xoa", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }) }); ok = r.ok || r.status === 404; } catch { } // 404: người khác vừa xóa
    if (S !== me || !song()) return; if (!ok) { me.bao = { t: "Chưa xóa được, thử lại sau" }; return veChan(); }
    me.kh = me.kh.filter((x) => x.id !== id); veKh();
  }
  function xuatKh() {
    const rows = [["Tên", "Số điện thoại", "Nhu cầu", "Lúc"], ...S.kh.map((k) => [k.ten || "", k.sdt, k.nhuCau || "", new Date(k.at).toLocaleString("vi-VN")])], title = "Khách để lại số cho bot Zalo", sheets = [{ name: "Khách", rows }];
    window.kpBot.cuoi = { title, sheets }; return window.KPXE?.exXlsx(title, sheets);
  }

  /* ---------- hộp sửa ---------- */
  let S = null; // { x: server trả về, L: hỏi đáp đang sửa, goc: nội dung lúc mở hoặc lúc lưu, bao, ban: đang gửi, el, the: thẻ đang mở }
  const $ = (s) => S.el.querySelector(s), song = () => !!S?.el.isConnected;
  const trong = () => { const s = g(() => window.__SET.shop, {}) || {}; return { on: true, gio: null, shop: { ten: s.name || "", diaChi: s.addr || "", dienThoai: s.phone || "" }, kmDen: "", hoiDap: [], noi: {}, imPhut: 120, chuyenThem: "" }; };
  const oChu = (k, t, v, max, ph = "", dong = 1) => `<label class="bzo"><span>${h(t)}</span><textarea class="in" data-o="${k}" data-max="${max}" rows="${dong}" placeholder="${h(ph)}">${h(v)}</textarea><small data-dem hidden></small></label>`;
  const oTich = (k, t, v, more = "") => `<label class="bzk"><input type="checkbox" data-o="${k}"${v ? " checked" : ""}${more}><span>${t}</span></label>`;
  const veHoi = () => S.L.map((q, i) => `<div class="bzq">${oChu(`hd.${i}.h`, `Câu hỏi ${i + 1}`, q.h, 200)}${oChu(`hd.${i}.d`, "Câu trả lời", q.d, 1000, "", 2)}<div class="bzn">${oTich(`hd.${i}.on`, "Đang dùng", q.on !== false)}
<button type="button" class="btn g s" data-bz="len" data-i="${i}" data-nopin aria-label="Đưa câu ${i + 1} lên"${i ? "" : " disabled"}>Lên</button><button type="button" class="btn g s" data-bz="xuong" data-i="${i}" data-nopin aria-label="Đưa câu ${i + 1} xuống"${i < S.L.length - 1 ? "" : " disabled"}>Xuống</button><button type="button" class="btn r s" data-bz="xoa" data-i="${i}" data-nopin aria-label="Xóa câu ${i + 1}">Xóa</button></div></div>`).join("") || '<p class="hint">Chưa có câu nào.</p>';
  /* Bảng số đo theo size (CR-096): nhập số đo ngang, chữ cả vòng chỉ để xem, số gửi bot do server tính (soDoBot ở botcf.mjs). */
  const sdSo = (s) => { const L = String(s).toLowerCase().replace(/cm|\s/g, "").replace("–", "-").replace(/,/g, ".").split("-"); return L.length < 3 && L.every((n) => /^\d+(\.\d+)?$/.test(n)) ? L.map(Number) : []; };
  const sdCv = (q) => { const L = [["bụng", q.bung], ["mông", q.mong]].map(([t, x]) => [t, sdSo(x)]).filter(([, N]) => N.length).map(([t, N]) => `${t} ${N.map((n) => String(n * 2).replace(".", ",")).join("-")} cm`); return L.length ? "Cả vòng: " + L.join(", ") : ""; };
  const sdTrong = (q) => !q.size.trim() && !q.bung.trim() && !q.mong.trim();
  const veSd = () => (S.SD.length ? `<div class="bzs"><span>Size</span><span>Vòng bụng</span><span>Vòng mông</span><span></span></div>` : '<p class="hint">Chưa có size nào, bot sẽ nói là chưa có số đo.</p>') + S.SD.map((q, i) => { const o = (k, t) => `<input class="in" type="text" autocomplete="off" data-o="sd.${i}.${k}" aria-label="${t}, dòng ${i + 1}" value="${h(q[k])}">`; return `<div class="bzs">${o("size", "Size")}${o("bung", "Vòng bụng đo ngang")}${o("mong", "Vòng mông đo ngang")}<button type="button" class="btn r s" data-bz="sdxoa" data-i="${i}" data-nopin aria-label="Xóa size ${h(q.size || i + 1)}">Xóa</button><small data-cv="${i}">${h(sdCv(q))}</small></div>`; }).join("");
  // giu: bản cũ chưa có bảng số đo thì giữ bảng đang hiện
  function veThan(d, giu) {
    S.SD = (d.soDo || (giu && S.SD) || S.x.sd || []).map((q) => ({ ...q })); S.L = d.hoiDap.map((q) => ({ ...q }));
    const gio = d.gio || { tu: "08:00", den: "21:00", ngoai: "traloi" }, im = IM.some(([n]) => n === d.imPhut) ? IM : [...IM, [d.imPhut, d.imPhut + " phút"]].sort((a, b) => a[0] - b[0]);
    const oShop = (o) => oChu("shop." + o.k, o.t, d.shop[o.k] || "", o.max, o.k === "bangSize" ? "Cách chọn size, VD: 45-50 kg mặc size M. Vòng bụng, vòng mông ghi ở Số đo theo size" : "", o.max > 1000 ? 4 : 1) + (o.k === "khuyenMai" ? `<label class="bzo"><span>Khuyến mãi đến hết ngày</span><input class="in" type="date" data-o="kmDen" value="${h(d.kmDen)}"><small>Hết ngày này bot tự thôi nhắc khuyến mãi. Để trống là không có hạn.</small></label>` : "");
    const oNhom = (n) => `<div class="bzg">${S.x.o.filter((o) => o.g === n).map(oShop).join("")}</div>`, TRONG = "Ô nào để trống, bot nói là chưa có thông tin và báo nhân viên.";
    const than = {
      chung: `<div class="bztt" data-bz-tt></div><div data-bz-zl></div>
<h3>Bật, tắt</h3>${oTich("on", "Bot tự trả lời khách", d.on)}<p class="hint">Khi tắt, tin của khách vẫn được ghi lại và báo nhân viên một lần mỗi ngày cho mỗi khách.</p>
${oTich("theoGio", "Chỉ hoạt động theo giờ", !!d.gio)}<div data-gio${d.gio ? "" : " hidden"}><div class="bz2"><label class="bzo"><span>Từ</span><input class="in" type="time" data-o="gio.tu" value="${h(gio.tu)}"></label><label class="bzo"><span>Đến</span><input class="in" type="time" data-o="gio.den" value="${h(gio.den)}"></label></div>
<p class="hint">Qua nửa đêm được, ví dụ 20:00 đến 02:00.</p><h4>Ngoài giờ</h4>${[["traloi", "Vẫn trả lời như trong giờ"], ["bao", "Chỉ gửi câu báo ngoài giờ, một lần mỗi ngày"]].map(([v, t]) => `<label class="bzk"><input type="radio" name="bzngoai" data-o="ngoai" value="${v}"${gio.ngoai === v ? " checked" : ""}><span>${t}</span></label>`).join("")}
<div data-ngoai${gio.ngoai === "bao" ? "" : " hidden"}>${oChu("noi.ngoaiGio", "Câu báo ngoài giờ", d.noi.ngoaiGio || "", 500, "VD: Shop mở cửa từ 8 giờ, sáng mai nhân viên trả lời anh/chị ạ.", 2)}</div></div>
<h3>Nhân viên</h3><label class="bzo"><span>Nhân viên trả lời khách xong, bot im trong</span><select class="in" data-o="imPhut">${im.map(([n, t]) => `<option value="${n}"${n === d.imPhut ? " selected" : ""}>${t}</option>`).join("")}</select></label>
${oChu("chuyenThem", "Báo nhân viên thêm khi", d.chuyenThem, 500, "VD: khách hỏi mua trên 100 cái", 2)}<p class="hint" data-bz-nv>Người nhận tin của bot hiện đặt ở máy chạy bot.</p><div data-nb></div><div data-cu></div>`,
      hoi: `<div data-cq></div>
<div data-kh></div>
<h3>Hỏi đáp</h3><p class="hint">Câu khách hay hỏi và cách bot trả lời. Tối đa 50 câu.</p><div data-hoi>${veHoi()}</div><div class="bzn"><button type="button" class="btn g" data-bz="them" data-nopin>Thêm câu hỏi</button></div>`,
      shop: `<p class="hint">${TRONG}</p>` + [...new Set(S.x.o.map((o) => o.g))].filter((n) => n !== NHOM_HANG).map((n) => `<h4>${h(n)}</h4>${oNhom(n)}`).join(""),
      hang: `<p class="hint">${TRONG} Không cần ghi giá mã hàng: bot tra giá trong app.</p>${oNhom(NHOM_HANG)}
<h3>Số đo theo size</h3><p class="hint">Đặt quần phẳng, đo ngang một mặt, tính bằng cm. Bot tự nhân đôi thành cả vòng. Dùng cho mã có chữ quần hoặc chân váy trong tên. Chiều dài ghi ở ô Thông số của từng mã.</p><div data-sd>${veSd()}</div><div class="bzn"><button type="button" class="btn g" data-bz="sdthem" data-nopin>Thêm size</button></div>`,
      noi: `<h3>Cách nói</h3>${NOI.map(([k, t, max, ph]) => oChu("noi." + k, t, d.noi[k] || "", max, ph)).join("")}
<h3>Quy tắc bot luôn theo</h3><p class="hint">Có sẵn trong bot, không sửa ở đây.</p><ul>${AN.map((t) => `<li>${t}</li>`).join("")}</ul>`,
    };
    $(".bzb").innerHTML = THE.map(([k]) => `<div role="tabpanel" id="bzp-${k}" aria-labelledby="bzt-${k}" data-bzp="${k}"${k === S.the ? "" : " hidden"}>${than[k]}</div>`).join("");
    dem(); veTT(); veCq(); veKh();
  }
  function chon(k) {
    if (k !== S.the) $(".bzb").scrollTop = 0; S.the = k;
    for (const b of S.el.querySelectorAll("[data-bztab]")) { const on = b.dataset.bztab === k; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; }
    for (const e of S.el.querySelectorAll("[data-bzp]")) e.hidden = e.dataset.bzp !== k;
  }
  // Server báo ô sai: mở thẻ chứa ô đó
  function toi(o) { const e = o && v(o); if (!e) return; chon(e.closest("[data-bzp]").dataset.bzp); e.focus(); e.scrollIntoView({ block: "center" }); }
  function veTT() {
    const [a, b] = trangThai(S.x, S.zl); $("[data-bz-tt]").innerHTML = `<b>${h(a)}</b>${h(b)}`; veZl();
    const w = $("[data-cu]"), moSan = !!w.querySelector("details")?.open, cu = S.x.cu || [];
    w.innerHTML = cu.length ? `<h3>Bản trước</h3><details${moSan ? " open" : ""}><summary>${cu.length} bản gần nhất</summary>${cu.map((c, i) => `<div class="bzcu"><span>Bản ${c.v}, ${luc(c.at)}${c.byName ? ", " + h(c.byName) : ""}</span><button type="button" class="btn g s" data-bz="cu" data-i="${i}" data-nopin>Dùng lại</button></div>`).join("")}</details>` : "";
  }
  const chuBan = () => (doi() ? "Có thay đổi chưa lưu" : S.x.v ? `Bản ${S.x.v}, ${luc(S.x.at)}${S.x.byName ? ", " + S.x.byName : ""}` : "Chưa lưu lần nào");
  const nhacLuu = () => { const e = song() && $(".bzf p"), t = e && chuBan(); if (e && e.textContent !== t) e.textContent = t; };
  function veChan() {
    const { bao, ban } = S;
    $(".bzf").innerHTML = `${bao ? `<div class="bzbao${bao.ok ? " ok" : ""}" role="alert">${h(bao.t)}${bao.moi ? '<br><button type="button" class="btn g s" data-bz="de" data-nopin>Lưu bản của tôi</button> <button type="button" class="btn g s" data-bz="moi" data-nopin>Xem bản mới</button>' : ""}</div>` : ""}<p>${h(chuBan())}</p><button type="button" class="btn" data-bz="luu" data-nopin${ban ? " disabled" : ""}>${ban ? "Đang lưu…" : "Lưu"}</button>`;
  }
  const v = (k) => $(`[data-o="${k}"]`), chu = (k) => v(k).value.trim();
  const docHoi = () => { S.L = S.L.map((q, i) => ({ ...(q.tu ? { tu: q.tu } : {}), h: v(`hd.${i}.h`).value, d: v(`hd.${i}.d`).value, on: v(`hd.${i}.on`).checked })); };
  const docSd = () => { S.SD = S.SD.map((q, i) => ({ size: v(`sd.${i}.size`).value, bung: v(`sd.${i}.bung`).value, mong: v(`sd.${i}.mong`).value })); };
  function docO() {
    docHoi(); docSd();
    return { on: v("on").checked, gio: v("theoGio").checked ? { tu: chu("gio.tu"), den: chu("gio.den"), ngoai: $('[data-o="ngoai"]:checked').value } : null, shop: Object.fromEntries(S.x.o.map((o) => [o.k, chu("shop." + o.k)])), kmDen: chu("kmDen"),
      hoiDap: S.L.map((q) => ({ h: q.h.trim(), d: q.d.trim(), on: q.on !== false })), noi: Object.fromEntries([...NOI.map(([k]) => k), "ngoaiGio"].map((k) => [k, chu("noi." + k)])), imPhut: +v("imPhut").value, chuyenThem: chu("chuyenThem"),
      soDo: S.SD.filter((q) => !sdTrong(q)).map((q) => ({ size: q.size.trim(), bung: q.bung.trim(), mong: q.mong.trim() })) };
  }
  const doi = () => JSON.stringify(docO()) !== S.goc, giuGoc = () => { S.goc = JSON.stringify(docO()); };
  // Chỉ báo khi sắp hết chỗ; gõ quá vẫn giữ chữ, lúc lưu server báo đúng ô.
  const dem = (L = S.el.querySelectorAll("[data-max]")) => { for (const e of L) { const con = e.dataset.max - e.value.trim().length, n = e.parentElement.querySelector("[data-dem]"); n.hidden = con >= e.dataset.max * 0.1; n.className = con < 0 ? "qua" : ""; n.textContent = con < 0 ? `quá ${so(-con)} ký tự` : `còn ${so(con)} ký tự`; } };
  const hoi = (t, yes, dau = "Chưa lưu") => A().ask(t, yes, dau);
  const veLaiHoi = () => { const w = $("[data-hoi]"); w.innerHTML = veHoi(); dem(w.querySelectorAll("[data-max]")); };
  const veLaiSd = () => { $("[data-sd]").innerHTML = veSd(); };

  async function luu() {
    if (S.ban) return; docHoi(); docSd();
    if (S.L.some((q) => !q.h.trim() && !q.d.trim())) { S.L = S.L.filter((q) => q.h.trim() || q.d.trim()); veLaiHoi(); } // câu bỏ trống cả hai ô
    if (S.SD.some(sdTrong)) { S.SD = S.SD.filter((q) => !sdTrong(q)); veLaiSd(); }
    const me = S, to = S.SD.filter((q) => [...sdSo(q.bung), ...sdSo(q.mong)].some((n) => n > 55)).map((q) => h(q.size.trim())), data = docO(), xong = S.L.map((q) => q.tu).filter(Boolean), gui = async () => { const r = await fetch("/api/botcauhinh", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ v: me.x.v, data, xong, act: g(() => window.kpAct(), {}) }) }); return { s: r.status, b: await r.json().catch(() => ({})) }; };
    me.ban = true; me.bao = null; veChan();
    try {
      if (to.length && !(await hoi(`Số đo size ${to.join(", ")} lớn hơn 55 cm, có phải số cả vòng không? Ở đây ghi số đo ngang một mặt, bot tự nhân đôi. Vẫn lưu số này?`, "Đúng là số đo ngang, lưu"))) return;
      let r = await gui();
      if (r.s === 428) {
        if (window.kpTicket) window.kpTicket.dead = true;
        if (!window.kpPinGate || !(await window.kpPinGate("sửa cấu hình bot Zalo"))) return;
        r = await gui();
      }
      if (r.s === 409) { me.bao = { t: r.b.error, moi: true }; return; }
      if (r.s !== 200) { me.bao = { t: r.s === 400 && r.b.error ? r.b.error : r.s === 403 ? "Bạn không có quyền sửa cài đặt bot" : "Chưa lưu được, thử lại sau" }; if (S === me && song()) toi(r.b.o); return; }
      if (r.b.why && window.kpTicket) window.kpTicket.used = Date.now();
      for (const q of me.L) if (xong.includes(q.tu)) delete q.tu;
      me.goc = JSON.stringify(data); me.x = { ...me.x, cq: (me.x.cq || []).filter((q) => !xong.includes(q.id)), v: r.b.v, data, at: Date.now(), byName: "" };
      me.bao = { ok: true, t: `Đã lưu bản ${r.b.v}.${r.b.nhac?.length ? ` Giá mã ${r.b.nhac.slice(0, 5).join(", ")} lấy từ mã hàng, không cần ghi ở đây.` : ""}` };
      await capNhat(me);
    } catch { me.bao = { t: "Mất mạng, chưa lưu được. Chữ bạn đang gõ vẫn còn." }; } finally { me.ban = false; if (S === me && song()) veChan(); }
  }
  // Làm mới trạng thái, bản trước; không đụng vào ô đang gõ. Người khác vừa lưu thì giữ phiên bản cũ để lần lưu sau được báo.
  async function capNhat(me) {
    try { const [x, zl] = await Promise.all([doc(), docNoi()]); if (S !== me || !song()) return; if (zl) me.zl = zl; if (x.v === me.x.v) me.x = x; else me.x = { ...me.x, tt: x.tt, cq: x.cq }; veTT(); veCq(); if (!me.ban) veChan(); } catch { }
  }
  async function banMoi() {
    const me = S; let x; try { x = await doc(); } catch (e) { me.bao = { t: e.message, moi: true }; return veChan(); }
    if (S !== me || !song() || (doi() && !(await hoi("Thay chữ bạn đang gõ bằng bản mới vừa lưu?", "Thay bằng bản mới")))) return;
    me.x = x; me.bao = null; veThan(x.data || trong()); giuGoc(); veChan();
  }
  // Giữ chữ mình gõ, lưu chồng lên bản người kia; bản đó vẫn nằm trong Bản trước.
  async function luuDe() {
    const me = S; let x; try { x = await doc(); } catch (e) { me.bao = { t: e.message, moi: true }; return veChan(); }
    if (S !== me || !song() || !(await hoi(`Lưu nội dung bạn đang gõ? Bản ${x.v}${x.byName ? " của " + h(x.byName) : ""} sẽ chuyển vào Bản trước, dùng lại được.`, "Lưu bản của tôi"))) return;
    me.x = x; return luu();
  }
  let boQua = false, dangHoi = false; // boQua: lần quay lại do chính khung này gọi khi đóng
  async function dong() {
    if (dangHoi) return; dangHoi = true;
    try { if (doi() && !(await hoi("Bạn có thay đổi chưa lưu. Đóng và bỏ các thay đổi này?", "Đóng, không lưu"))) return; } finally { dangHoi = false; }
    if (!S) return; clearInterval(S.nhip); S.el.remove(); S = null;
    if (history.state?.kpbot) { boQua = true; history.back(); }
  }
  const moc = () => { try { history.pushState({ kpbot: 1 }, "", location.hash); } catch { } };
  addEventListener("popstate", (e) => { // nút Quay lại của điện thoại: đóng khung này, không động tới Cài đặt ở dưới
    if (boQua) { boQua = false; return e.stopImmediatePropagation(); }
    if (!song()) return; e.stopImmediatePropagation(); moc(); dong();
  }, true);
  addEventListener("beforeunload", (e) => { if (song() && doi()) { e.preventDefault(); e.returnValue = ""; } });

  async function mo() {
    if (!duoc()) return; if (song()) return;
    if (S) clearInterval(S.nhip);
    let x; try { x = await doc(); } catch (e) { return A().toast(e.message, 4000); }
    if (song()) return; // bấm hai lần liền
    const el = document.createElement("div"); el.id = "kpbot"; el.className = "kpov on";
    el.innerHTML = '<div class="kpbox" role="dialog" aria-modal="true" aria-label="Cài đặt bot Zalo" tabindex="-1"><div class="bzd"><h2>Bot Zalo</h2><button type="button" class="btn g s" data-bz="dong" data-nopin>Đóng</button></div><div class="bzt" role="tablist" aria-label="Nhóm cài đặt">' + THE.map(([k, t], i) => `<button type="button" role="tab" id="bzt-${k}" aria-controls="bzp-${k}" data-bztab="${k}" data-nopin aria-selected="${!i}" tabindex="${i ? -1 : 0}">${t}${k === "hoi" ? "<b></b>" : ""}</button>`).join("") + '</div><div class="bzb"></div><div class="bzf"></div></div>';
    document.body.appendChild(el); moc(); const me = (S = { x, L: [], goc: "", bao: null, ban: false, el, the: THE[0][0] });
    veThan(x.data || trong()); giuGoc(); veChan(); el.firstChild.focus();
    capNhat(me); taiKh(me); taiNb(me);
    me.nhip = setInterval(() => (el.isConnected ? !document.hidden && (capNhat(me), taiNb(me)) : clearInterval(me.nhip)), 20000);
    el.addEventListener("input", (e) => { if (e.target.dataset.max) dem([e.target]); const i = /^sd\.(\d+)\./.exec(e.target.dataset.o)?.[1]; if (i) { docSd(); $(`[data-cv="${i}"]`).textContent = sdCv(S.SD[i]); } });
    el.addEventListener("change", (e) => { const k = e.target.dataset.o; if (k === "theoGio") $("[data-gio]").hidden = !e.target.checked; if (k === "ngoai") $("[data-ngoai]").hidden = e.target.value !== "bao"; });
    for (const n of ["input", "change", "click"]) el.addEventListener(n, () => setTimeout(nhacLuu, 0));
    el.addEventListener("keydown", (e) => {
      const i = THE.findIndex(([k]) => k === e.target.dataset?.bztab), j = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: THE.length - 1 }[e.key]; if (i < 0 || j === undefined) return;
      e.preventDefault(); const k = THE[(j + THE.length) % THE.length][0]; chon(k); $(`[data-bztab=${k}]`).focus();
    });
    el.addEventListener("keydown", (e) => { if (e.key === "Escape" && !document.querySelector("#kppin,#ov2.on")) { e.stopPropagation(); dong(); } });
    el.addEventListener("click", async (e) => {
      const tb = e.target.closest("[data-bztab]"); if (tb) return chon(tb.dataset.bztab);
      const b = e.target.closest("[data-bz]"); if (!b) return; const k = b.dataset.bz, i = +b.dataset.i;
      if (k === "dong") return dong(); if (k === "luu") return luu(); if (k === "moi") return banMoi(); if (k === "de") return luuDe();
      if (k === "cu") { const c = me.x.cu[i]; if (doi() && !(await hoi(`Thay chữ bạn đang gõ bằng bản ${c.v}?`, "Dùng bản " + c.v))) return; veThan(c.data, true); me.bao = { ok: true, t: `Đang xem bản ${c.v}, chưa lưu. Bấm Lưu để dùng lại.` }; veChan(); $(".bzb").scrollTop = 0; return; }
      if (k === "sdthem") { docSd(); if (S.SD.length >= 20) { me.bao = { t: "Bảng số đo tối đa 20 size" }; return veChan(); } S.SD.push({ size: "", bung: "", mong: "" }); veLaiSd(); return v(`sd.${S.SD.length - 1}.size`).focus(); }
      if (k === "sdxoa") { docSd(); S.SD.splice(i, 1); veLaiSd(); return ($(`[data-bz=sdxoa][data-i="${Math.min(i, S.SD.length - 1)}"]`) || $("[data-bz=sdthem]")).focus(); }
      if (k === "noi" || k === "ngat") return noiZalo(k === "noi");
      if (k === "nbnoi") return lamNb({ a: "noi", bat: true, gianh: me.nb.noi === "khac" }, me.nb.noi === "khac" ? "Bot nhân viên đang nối với trang khác. Nối về đây thì trang khác ngừng nhận tin." : "Nối bot nhân viên với trang này?", "Nối", "Đã nối. Nhắn một câu trong nhóm nhân viên, có gắn tên bot, rồi duyệt nhóm ở đây.");
      if (k === "nbngat") return lamNb({ a: "noi", bat: false }, "Ngắt bot nhân viên? Nhóm hỏi thì bot không trả lời nữa.", "Ngắt", "Đã ngắt bot nhân viên.");
      if (k === "nbduyet") return lamNb({ a: "duyet", ma: b.dataset.ma }, `Duyệt nhóm ${h(b.dataset.ma)}? So lại đúng mã bot nhắn trong nhóm. Mọi người trong nhóm sẽ xem được số lượng hàng ở kho, chi nhánh, xưởng.`, "Duyệt", "Đã duyệt nhóm.");
      if (k === "nbbo") return lamNb({ a: "bo", ma: b.dataset.ma }, `Bỏ nhóm ${h(b.dataset.ma)}? Nhóm này không xem được số lượng nữa.`, "Bỏ nhóm", "Đã bỏ nhóm.");
      if (k === "khxoa") return xoaKh(b.dataset.id); if (k === "khxl") return xuatKh(); if (k === "khhet") { me.khHet = true; return veKh(); }
      if (k === "cqhet") { me.cqHet = true; return veCq(); }
      if (k === "cqbo") return boQuaCq(b.dataset.id);
      docHoi();
      if (k === "cqtl") { const q = (me.x.cq || []).find((x) => x.id === b.dataset.id); if (!q) return;
        const c = S.L.findIndex((x) => window.kpCqDem(x.h) === window.kpCqDem(q.h)); // đã có câu này: mở câu cũ, không thêm câu trùng
        if (c >= 0) { S.L[c].tu ||= q.id; S.L[c].on = true; veLaiHoi(); veCq(); me.bao = { ok: true, t: `Câu này đã có ở Câu hỏi ${c + 1}. Xem lại câu trả lời rồi bấm Lưu.` }; veChan(); return v(`hd.${c}.d`).focus(); }
        if (S.L.length >= 50) { me.bao = { t: "Tối đa 50 câu hỏi đáp" }; return veChan(); } S.L.push({ h: q.h.slice(0, 200), d: "", on: true, tu: q.id }); veLaiHoi(); veCq(); return v(`hd.${S.L.length - 1}.d`).focus(); }
      if (k === "them") { if (S.L.length >= 50) { me.bao = { t: "Tối đa 50 câu hỏi đáp" }; return veChan(); } S.L.push({ h: "", d: "", on: true }); veLaiHoi(); return v(`hd.${S.L.length - 1}.h`).focus(); }
      if (k === "xoa") { const q = S.L[i]; if ((q.h.trim() || q.d.trim()) && !(await A().ask(`Xóa câu “${h(q.h.trim().slice(0, 80) || "chưa có câu hỏi")}”?`, "Xóa câu này"))) return; docHoi(); S.L.splice(i, 1); veCq(); return veLaiHoi(); }
      const j = k === "len" ? i - 1 : i + 1; [S.L[i], S.L[j]] = [S.L[j], S.L[i]]; veLaiHoi(); ($(`[data-bz=${k}][data-i="${j}"]:not(:disabled)`) || v(`hd.${j}.h`)).focus();
    });
  }
  window.kpBot = { mo, duoc, nut };
})();
