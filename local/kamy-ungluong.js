/*
 * Ứng lương trong bảng lương nhân viên (CR-061). server.mjs ghép ungluong.mjs vào đầu file này.
 * Nối vào app qua nhóm HTML_FIXES.ung_luong: window.kpUl (calc, note, box, rem, pay, tail, doc) và window.KPULA (biến, hàm của app).
 * EXS.emps[i].amt là lương sau ngày nghỉ, .net là số còn lại sau khi trừ ứng (âm được).
 */
const A = () => window.KPULA, $ = (s) => document.querySelector(s);
const h = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const money = (n) => A().money(n), num = (n) => Math.round(+n || 0).toLocaleString("vi-VN");
const ngay = (t) => { const d = new Date(+t || 0); return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0"); };
document.head.insertAdjacentHTML("beforeend", `<style>
#icml .kpuln{font-size:12.5px;line-height:1.45;color:#5b21b6;margin:4px 2px 0;overflow-wrap:anywhere}
#icml .kpul{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:6px;align-items:center;margin-top:6px;padding-top:6px;border-top:1px dashed #e9d5ff}
#icml .kpul label{font-size:13px;font-weight:700;color:#6d28d9}
#icml .kpul input{min-width:0;width:100%;text-align:right;font-weight:800;font-size:15px;padding:6px 8px;min-height:44px}
#icml .kpul button{min-height:44px;white-space:nowrap}
#icml .exrem b.kpam{color:#c81e1e}
#icml .kpulh,#icml .kpulo{font-size:12.5px;line-height:1.45;color:#4c1d95;margin:0 0 8px}#icml .kpulo{color:#b45309}
</style>`);

const isAdv = (x) => !!x?.adv;
// Hai dòng trùng tên: chỉ dòng đầu trừ khoản ứng, không trừ hai lần
function calc(S) {
  const seen = new Set();
  for (const e of S.emps) {
    const k = ulNm(e.name), L = k && !seen.has(k) ? advOf(A().CAPS, e.name, S.br) : []; seen.add(k);
    e.advL = L; e.take = advTake(L, +e.amt || 0); e.net = e.take.net;
  }
}
const note = (e) => (e.advL?.length ? `<div class="kpuln">Đã ứng <b>${money(e.advL.reduce((a, x) => a + x.left, 0))}</b>: ${e.advL.map((x) => `${ngay(x.at)} <b>${num(x.left)}</b>${x.left < x.amount ? " (còn lại từ kỳ trước)" : ""}`).join(" · ")}</div>` : "");
const box = (e, j) => `<div class="kpul"><label for="kpula${j}">Ứng lương</label><input class="in" id="kpula${j}" data-kpula="${j}" inputmode="numeric" autocomplete="off" placeholder="Số tiền ứng"><button type="button" class="btn s" data-kpulb="${j}">Xác nhận</button></div>`;
const rem = (b, e) => { b.textContent = money(e.net); b.classList.toggle("kpam", e.net < 0); };
// Khoản lương ghi xuống: số chi thật và phần đã trừ ứng
const pay = (e) => (e.take?.sum > 0 ? { amount: Math.max(0, e.net), advs: e.take.advs, ung: e.take.sum } : { amount: +e.amt });
const cach = () => ($("#icm button.on")?.dataset.m === "transfer" ? "transfer" : "cash");
const hint = () => { const d = $("#icd")?.value; return `Bấm Xác nhận là lưu ngay, lấy từ <b>${cach() === "transfer" ? "chuyển khoản" : "tiền mặt"}</b>, ngày <b>${d ? d.slice(8) + "/" + d.slice(5, 7) : ngay(Date.now())}</b>. Đổi ở ô Hình thức, Ngày bên dưới.`; };
const head = (S) => { const O = advOrphans(A().CAPS, S.emps.map((e) => e.name), S.br); return `<div class="kpulh">${hint()}</div>${O.length ? `<div class="kpulo">Còn khoản ứng chưa trừ của người không có trong bảng này: ${O.map((x) => `<b>${h(x.name)}</b> ${money(x.sum)}`).join(", ")}</div>` : ""}`; };
function doc(x) {
  if (isAdv(x)) { const l = (+x.amount || 0) - ulUsed(A().CAPS, x.id); return `<span>Ứng lương của</span><b>${h(x.emp)}</b><span>Trừ lương</span><b>${l <= 0 ? "Đã trừ vào lương" : l < +x.amount ? `Đã trừ ${money(x.amount - l)}, còn ${money(l)}` : "Chưa trừ"}</b>`; }
  if (!x?.advs) return ""; const t = Object.values(x.advs).reduce((a, v) => a + (+v || 0), 0); return `<span>Đã trừ tiền ứng</span><b>${money(t)}</b>`;
}

function fresh() { // tên vừa sửa: khoản ứng, số còn lại đổi theo mà không vẽ lại ô đang gõ
  const S = A().EXS; if (!S || !$("#icml .exel")) return; calc(S);
  document.querySelectorAll("#icml .exe").forEach((w, j) => { const e = S.emps[j]; if (!e) return; rem(w.querySelector("[data-exer]"), e); w.querySelector(".kpuln")?.remove(); w.querySelector(".exe1").insertAdjacentHTML("afterend", note(e)); });
  A().exTotUpd();
}
async function ung(j, b) {
  const S = A().EXS, e = S?.emps[j], i = $(`[data-kpula="${j}"]`); if (!e || !i || b.disabled) return;
  const n = A().numIn(i.value), name = String(e.name || "").trim();
  if (!(n > 0)) { A().ivT("Nhập số tiền ứng"); return i.focus(); }
  if (!name) { A().ivT("Ghi tên nhân viên trước rồi mới ghi khoản ứng"); return $(`[data-exen="${j}"]`)?.focus(); }
  if (S.emps.some((x, k) => k !== j && ulNm(x.name) === ulNm(name))) return A().ivT(`Có hai dòng cùng tên ${name}. Sửa cho khác nhau rồi mới ghi khoản ứng`);
  b.disabled = true; const dirty = S.ulDirty, now = Date.now(), M = cach(), W = A();
  try {
    const d = { kind: "exp", ...(S.br ? { br: S.br } : {}), cat: UL_CAT, amount: n, method: M, note: "Ứng lương " + name, at: W.dateAt($("#icd").value), paid: true, paidAt: W.dateAt($("#icd").value), paidBy: W.me || "", paidByName: W.myNm(), emp: name, adv: 1, by: W.me || "", byName: W.myNm() };
    const ref = W.db.collection("capital").doc(); await ref.set(d); W.CAPS = [{ ...d, id: ref.id }, ...W.CAPS.filter((y) => y.id !== ref.id)];
    if (!W.EXM.emps.some((x) => ulNm(x.name) === ulNm(name) && (x.br || "") === (S.br || ""))) await W.persist();
    if (W.EXS === S) { W.exRecalc(); W.exDraw(); if (dirty === false) W.dirty = false; S.ulDirty = undefined; }
    W.renderInv(); W.toast(`Đã ghi ứng lương ${name} ${money(n)}, ${M === "transfer" ? "chuyển khoản" : "tiền mặt"}. Khoản này đã lưu, không cần bấm Lưu.`, 4500);
  } catch (x) { b.disabled = false; A().ivT("Chưa lưu được: " + A().writeErr(x)); }
}
document.addEventListener("click", (e) => { const b = e.target.closest?.("[data-kpulb]"); if (b) ung(+b.dataset.kpulb, b); else if (e.target.closest?.("#icm [data-m]")) setTimeout(() => { const w = $("#icml .kpulh"); if (w) w.innerHTML = hint(); }, 0); }, true);
document.addEventListener("input", (e) => {
  const t = e.target; if (!t?.dataset) return;
  if (t.dataset.kpula != null) { const S = A().EXS; if (S && S.ulDirty === undefined) S.ulDirty = !!A().dirty; const n = A().numIn(t.value); t.value = n ? num(n) : ""; A().dirty = true; }
  else if (t.dataset.exen != null) setTimeout(fresh, 0);
  else if (t.id === "icd") { const w = $("#icml .kpulh"); if (w) w.innerHTML = hint(); }
}, true);
window.kpUl = { calc, note, box, rem, pay, head, doc };
