/*
 * Bot Zalo trả lời khách, chạy trong server (CR-120, docs/spec/06 §6.14). Zalo đẩy tin vào nhan(), nhan() ghi vào hàng chờ trong database rồi
 * trả ngay; phần trả lời chạy nền, cùng một chat thì lần lượt. Server khởi động lại thì chayTiep() xử lý tin còn chờ.
 * Việc AI hay làm sai dù đã dặn (báo nhân viên, lưu số, mặc cả lần đầu) do code ở đây giữ, đừng chỉ dặn trong lời nhắc.
 * KHÔNG ghi ra log: token, địa chỉ gọi Zalo (có token), nội dung chat, tên, số điện thoại.
 */
import crypto from "node:crypto";
import { okName } from "./store.mjs";
import { LoiAI } from "./botai.mjs";
import * as L from "./botluat.mjs";

const SO_TIN = 20, SO_MA = 50, SO_VONG = 5, SO_CHAT = 4, IM_PHUT = 120, CHO_TOI_DA = 10 * 60e3, GIU_TIN = 864e5, GIU_CHAT = 30 * 864e5;
const ZALO_URL = "https://bot-api.zaloplatforms.com";
const KHONG_CHU = "[Khách gửi tin không phải chữ]";
const SAI_THAM_SO = { ok: false, loi: "Tham số không hợp lệ." };

/** Khóa Zalo gửi kèm mỗi tin: tính từ token nên không phải khai thêm biến. */
export const khoaWebhook = (token) => crypto.createHmac("sha256", token).update("kamy-webhook").digest("hex");
export const maKhach = (chat, sdt) => "k" + crypto.createHash("sha256").update(`${chat}|${sdt}`).digest("hex").slice(0, 24);

const laLenh = (s) => /^\/(?:tl|bat)(?:\s|$)/.test(s);
const chuoi = (s, dai) => (typeof s === "string" ? s : "").slice(0, dai);

/** Tin của Zalo → { chat, id, ten, n: chữ hoặc null, nhom }, null nếu không phải việc của bot. */
export function docTin(sk, staff) {
  const m = sk.message, chat = String(m?.chat?.id ?? ""), id = String(m?.message_id ?? ""), kieu = String(m?.chat?.chat_type ?? "").toUpperCase();
  if (!okName(chat) || !id || id.length > 200 || m.from?.is_bot || !["PRIVATE", "GROUP"].includes(kieu)) return null;
  const n = (sk.event_name === "message.text.received" && chuoi(m.text, 4000).trim()) || null, nhom = kieu === "GROUP";
  if (n && laLenh(n) && (!staff || chat !== staff)) return null; // người lạ gửi lệnh
  if (nhom && !n) return null; // không đáp từng ảnh, sticker trong nhóm
  return { chat, id, ten: chuoi(m.from?.display_name, 100) || "Không rõ", n, nhom };
}

/** Thay đổi để xóa một khách đã để lại số: bỏ bản lưu, che số trong lịch sử chat, quên là đã báo nhân viên. Rỗng nếu không có khách này. */
export function opsXoaKhach(botkh = {}, botchat = {}, id) {
  const k = Object.hasOwn(botkh, id) ? botkh[id] : null; if (!k) return [];
  const ops = [{ kind: "del", c: "botkh", id }], d = Object.hasOwn(botchat, k.chat) ? structuredClone(botchat[k.chat]) : null;
  if (d) { if (d.so) delete d.so[k.sdt]; for (const x of [...(d.t || []), ...(d.cho || [])]) if (x.n) x.n = L.cheSdt(x.n, k.sdt); ops.push({ kind: "set", c: "botchat", id: k.chat, data: d }); }
  return ops;
}

/** Gọi API Zalo. goi không bao giờ ném; gui trả false nếu có một đoạn không tới. */
export function makeGoiZalo({ token, url = ZALO_URL, fetch: go = fetch, log = console.log }) {
  async function goi(method, than = {}) {
    let kq;
    try { kq = await (await go(`${url}/bot${token}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(than), signal: AbortSignal.timeout(15e3) })).json(); }
    catch (e) { log(`Zalo ${method}: ${e?.name || "lỗi mạng"}`); return { ok: false }; } // chỉ tên lỗi vì địa chỉ chứa token
    if (!kq?.ok) { log(`Zalo ${method}: mã lỗi ${Number(kq?.error_code) || "?"}`); return { ok: false, error_code: kq?.error_code }; }
    return kq;
  }
  async function gui(chat, text) {
    for (const doan of L.catTin(text)) if (!(await goi("sendMessage", { chat_id: chat, text: doan })).ok) return false;
    return true;
  }
  return { goi, gui };
}

/**
 * kho: { chat(id), dsChat(), khach(id), dem(), ghi(ops) }, ghi lỗi thì ném. cauHinh(): kết quả cfBot() (botcf.mjs). traHang({ ma, tim }): bot.mjs.
 * botchat/<chat>: { t: [{ v: "user"|"assistant", n, l }], da: [mã tin], cho: [{ id, ten, n, nhom, luc, bat }], im: im tới lúc, moc: { bao, ngoai }: ngày đã báo, so: { [sdt]: nhu cầu đã báo }, at }
 */
export function makeBotZalo({ token, staff = "", ai, kho, cauHinh, traHang, baoCauHoi, url = ZALO_URL, fetch: go = fetch, now = Date.now, log = console.log }) {
  const homNay = () => L.ngayVN(new Date(now()));
  let ten = "";
  const { goi, gui } = makeGoiZalo({ token, url, fetch: go, log });

  /* ---------- dữ liệu ---------- */
  // Mọi lần sửa một chat xếp hàng chung, đọc bản mới nhất ngay trước khi ghi: lệnh /tl sửa chat của khách đúng lúc bot đang trả lời khách đó.
  let hang = Promise.resolve();
  const xep = (fn) => { const p = hang.then(fn); hang = p.catch(() => {}); return p; };
  const moi = () => ({ t: [], da: [], cho: [], im: 0, moc: {}, so: {}, at: 0 });
  /** fn sửa thẳng trên bản chép; trả false là thôi, không ghi. */
  const sua = (chat, fn, them = []) => xep(async () => {
    const d = { ...moi(), ...structuredClone(kho.chat(chat) || {}) };
    if (fn(d) === false) return false;
    d.t = d.t.slice(-SO_TIN); d.da = d.da.slice(-SO_MA); d.at = now();
    await kho.ghi([{ kind: "set", c: "botchat", id: chat, data: d }, ...them.map((f) => f())]);
    return true;
  });
  // Ghi lỗi lúc đang trả lời thì vẫn trả lời khách, chỉ thiếu trong lịch sử.
  const suaNhe = (...a) => sua(...a).catch(() => { log("Bot Zalo: chưa ghi được lịch sử chat"); return false; });
  const ghiTin = (d, v, n) => d.t.push({ v, n, l: now() });
  const demTin = () => { const x = kho.dem(), d = homNay(); return { kind: "set", c: "botst", id: "ngay", data: { d, n: (x?.d === d ? x.n : 0) + 1 } }; };

  /* ---------- tool ---------- */
  async function luuKhach(chat, tenKhach, so, nhuCau) {
    const sdt = L.timSdt(so); if (!sdt) return { ok: false, loi: "Số điện thoại không hợp lệ, hãy hỏi lại khách." };
    const id = maKhach(chat, sdt);
    try { await xep(() => kho.ghi([{ kind: "set", c: "botkh", id, data: { chat, ten: chuoi(tenKhach, 100) || kho.khach(id)?.ten || "", sdt, nhuCau: chuoi(nhuCau, 1000), at: now() } }])); }
    catch { log("Bot Zalo: chưa lưu được khách"); return { ok: false, loi: "Chưa lưu được. Hãy gọi chuyen_nhan_vien kèm số điện thoại và nhu cầu." }; }
    return { ok: true };
  }
  /** Báo nhân viên khách vừa để lại số (CR-094). Cùng số, cùng nhu cầu thì chỉ báo một lần. true nếu nhân viên đã có tin. */
  async function baoSo(chat, tenKhach, so, nhuCau) {
    const sdt = L.timSdt(so), khoa = nhuCau.toLowerCase().trim().split(/\s+/).join(" ");
    if (kho.chat(chat)?.so?.[sdt] === khoa) return true;
    if (!staff || !(await gui(staff, `Khách để lại số điện thoại\nTên: ${tenKhach}\nSố: ${sdt}\nNhu cầu: ${nhuCau || "chưa rõ"}\nchat_id: ${chat}\nTrả lời: /tl ${chat} <nội dung>`))) { log("Bot Zalo: chưa báo được nhân viên khách để lại số"); return false; }
    await suaNhe(chat, (d) => { d.so[sdt] = khoa; });
    return true;
  }
  async function chuyenNhanVien(chat, tenKhach, lyDo) {
    if (!staff) log("Bot Zalo: chưa khai STAFF_CHAT_ID nên không báo được nhân viên");
    else if (await gui(staff, `Khách cần hỗ trợ\nTên: ${tenKhach}\nchat_id: ${chat}\nLý do: ${lyDo}\nTrả lời: /tl ${chat} <nội dung>`)) return { ok: true };
    return { ok: false, loi: "Chưa báo được nhân viên. Hãy xin số điện thoại của khách." };
  }
  const docThamSo = (s) => { try { const a = JSON.parse(s || "{}"); return a && typeof a === "object" && !Array.isArray(a) ? a : null; } catch { return null; } };
  const chu = (v) => (v === null || v === undefined ? "" : String(v)).trim();
  async function chayTool(chat, tenKhach, tool, thamSo) {
    const a = docThamSo(thamSo); if (!a) return SAI_THAM_SO;
    if (tool === "luu_khach") {
      if (!("sdt" in a)) return SAI_THAM_SO;
      const kq = await luuKhach(chat, chu(a.ten), chu(a.sdt), chu(a.nhu_cau));
      return kq.ok ? { ...kq, da_bao_nhan_vien: await baoSo(chat, chu(a.ten) || tenKhach, chu(a.sdt), chu(a.nhu_cau)) } : kq;
    }
    if (tool === "chuyen_nhan_vien") return "ly_do" in a ? chuyenNhanVien(chat, tenKhach, chu(a.ly_do)) : SAI_THAM_SO;
    if (tool === "tra_hang") {
      const ma = chu(a.ma), tim = chu(a.tim);
      if (!ma && !tim) return { ok: false, loi: "Thiếu mã hoặc tên hàng, hãy hỏi lại khách." };
      try { return L.luuY(traHang({ ma, tim })); } catch (e) { log(`Bot Zalo: tra hàng lỗi ${e?.name}`); return L.LOI_TRA_HANG; }
    }
    return { ok: false, loi: "Không có tool này." };
  }

  /* ---------- soạn câu trả lời ---------- */
  /** lichSu kết bằng tin đang trả lời. lyDoBao nhận lý do mỗi lần cần tới nhân viên. AI hỏng thì ném LoiAI, kèm daBao nếu nhân viên đã có tin. */
  async function soan(chat, tenKhach, nhom, cf, lichSu, lyDoBao) {
    const bao = async (lyDo) => { lyDoBao.push(lyDo); return (await chuyenNhanVien(chat, tenKhach, lyDo)).ok; };
    const messages = [{ role: "system", content: L.loiNhac({ data: cf.data, soDo: cf.soDo, laNhom: nhom, homNay: homNay() }) }, ...lichSu.map((x) => ({ role: x.v, content: x.n }))];
    const khachNhan = lichSu.at(-1).n, daNhan = lichSu.filter((x) => x.v === "user").map((x) => x.n), trich = khachNhan.slice(0, 300);
    const baoLoi = L.baoLoiDuMa(nhom ? L.boTen(khachNhan) : khachNhan); // bỏ tên người gửi ở đầu tin nhóm
    let ben, daGoi = false, daChanMacCa = false, daChanGan = false, gan = null;
    let daNhacTrong = false;
    let daBao = false; // tin báo đã tới nhân viên
    let choGui = null; // câu có nhắc nhân viên hoặc hứa báo lại, đang được kiểm tra lại
    try {
      for (let vong = 0; vong < SO_VONG; vong++) {
        let tin; [tin, ben] = await ai.goi(messages, L.TOOLS, ben);
        if (!tin.tool_calls?.length) {
          const text = String(tin.content || "").replaceAll("**", "").trim();
          if (!text) throw new LoiAI("câu trả lời rỗng");
          if (L.conChoTrong(text, messages.filter((m) => m.role !== "assistant" && m.content !== L.NHAC_CHO_TRONG).map((m) => m.content).join("\n"))) {
            if (daNhacTrong) throw new LoiAI("câu trả lời còn chỗ trống");
            daNhacTrong = true; messages.push(tin, { role: "user", content: L.NHAC_CHO_TRONG }); continue;
          }
          if (baoLoi && !daGoi) {
            if (!choGui) { choGui = text; messages.push(tin, { role: "user", content: L.NHAC_BAO_LOI }); continue; }
            if (await bao(`Khách báo hàng lỗi: ${trich}`)) return choGui + (/nhân viên/i.test(choGui) ? "" : L.DA_BAO_THEM);
            return nhom ? L.TRA_LOI_XIN_SDT_LOI_NHOM : L.TRA_LOI_XIN_SDT_LOI;
          }
          const hua = L.coHua(choGui || text);
          if (!hua && !daBao && !choGui && L.chuaCoThongTin(text))
            return text + (!daGoi && (await bao(`Bot chưa có thông tin. Khách nhắn: ${trich}`)) ? L.HEN_BAO_LAI : nhom ? L.XIN_SDT_THEM_NHOM : L.XIN_SDT_THEM);
          if (daBao || !(hua || /nhân viên/i.test(text))) return choGui || text;
          if (choGui || daGoi) { // đã nhắc mà vẫn chưa báo, hoặc đã gọi mà tin không tới
            if (!hua || (!daGoi && (await bao(`Bot hẹn báo lại. Khách nhắn: ${trich}`)))) return choGui || text;
            return nhom ? L.TRA_LOI_XIN_SDT_NHOM : L.TRA_LOI_XIN_SDT;
          }
          choGui = text; messages.push(tin, { role: "user", content: L.NHAC_GOI_TOOL });
          continue;
        }
        choGui = null;
        messages.push(tin); // giữ nguyên vẹn vì có chữ ký suy nghĩ của Gemini
        for (const c of tin.tool_calls) {
          const f = c.function, laBao = f.name === "chuyen_nhan_vien", lyDo = laBao ? chu(docThamSo(f.arguments)?.ly_do) : "";
          let kq;
          if (laBao && !daChanMacCa && L.moiXinBot(daNhan, lyDo)) { daChanMacCa = true; kq = L.CHUA_BAO_MAC_CA; } // chỉ chặn một lần mỗi lượt: AI vẫn đòi báo thì cho báo, không để bot nói suông
          else if (laBao && !daChanGan && L.canHoiLai(gan, khachNhan, lichSu.filter((x) => x.v === "assistant").map((x) => x.n))) { daChanGan = true; kq = L.CHUA_BAO_GAN; } // mã gõ sai: hỏi lại khách trước (CR-121)
          else {
            kq = await chayTool(chat, tenKhach, f.name, f.arguments);
            if (f.name === "tra_hang") gan = kq.gan || null;
            if (laBao) { daGoi = true; lyDoBao.push(lyDo); }
          }
          log(`Bot Zalo: tool ${L.TOOLS.some((t) => t.function.name === f.name) ? f.name : "lạ"}: ${kq.ok ? "được" : "không được"}`);
          daBao ||= (laBao && kq.ok) || !!kq.da_bao_nhan_vien;
          messages.push({ role: "tool", tool_call_id: c.id, name: f.name, content: JSON.stringify(kq) });
        }
      }
      throw new LoiAI("gọi tool quá nhiều vòng");
    } catch (e) { if (e instanceof LoiAI) e.daBao = daBao; throw e; }
  }

  /** Khi AI hỏng: xin số điện thoại, hoặc ghi lại luôn nếu khách vừa nhắn số. */
  async function duPhong(chat, tenKhach, text, nhom, daBao, cauBan) {
    const sdt = L.timSdt(text);
    if (!sdt) return daBao ? L.TRA_LOI_DA_BAO : nhom ? L.TRA_LOI_KHI_LOI_NHOM : cauBan || L.TRA_LOI_KHI_LOI;
    const luu = (await luuKhach(chat, tenKhach, sdt, text)).ok, bao = daBao || (await chuyenNhanVien(chat, tenKhach, `Bot đang lỗi, khách để lại số ${sdt}`)).ok;
    return luu || bao ? L.TRA_LOI_DA_CO_SDT : nhom ? L.TRA_LOI_KHI_LOI_NHOM : cauBan || L.TRA_LOI_KHI_LOI; // chưa ghi được ở đâu thì đừng nói là đã ghi
  }

  /* ---------- xử lý một tin ---------- */
  async function lenh(text, imPhut) {
    const tl = /^\/tl\s+(\S+)\s+([^]+)$/.exec(text), bat = /^\/bat\s+(\S+)$/.exec(text);
    if (tl) {
      const [, chat, noiDung] = tl;
      if (!okName(chat) || !(await gui(chat, noiDung))) return gui(staff, `Chưa gửi được tin cho ${chat}. Anh/chị kiểm tra lại chat_id.`);
      await suaNhe(chat, (d) => { ghiTin(d, "assistant", noiDung); d.im = now() + imPhut * 60e3; });
      return gui(staff, `Đã gửi. Bot ngừng tự trả lời khách này ${L.chuPhut(imPhut)}. Bật lại: /bat ${chat}`);
    }
    if (bat) {
      if (okName(bat[1]) && kho.chat(bat[1])) await suaNhe(bat[1], (d) => { d.im = 0; });
      return gui(staff, `Đã bật lại bot cho ${bat[1]}.`);
    }
    return gui(staff, "Cú pháp: /tl <chat_id> <nội dung> hoặc /bat <chat_id>");
  }

  /** Bot đang tắt hoặc ngoài giờ: mỗi ngày báo nhân viên một lần cho mỗi khách, ngoài giờ thì gửi khách câu báo. */
  async function khongTraLoi(chat, tenKhach, text, c) {
    const d = homNay(), moc = kho.chat(chat)?.moc || {};
    if (moc.bao !== d && (await chuyenNhanVien(chat, tenKhach, `${c.on ? "Ngoài giờ bot trả lời" : "Bot đang tắt"}, khách nhắn: ${text.slice(0, 300)}`)).ok) await suaNhe(chat, (x) => { x.moc.bao = d; });
    const cau = c.noi.ngoaiGio;
    if (c.on && cau && moc.ngoai !== d && (await gui(chat, cau))) await suaNhe(chat, (x) => { x.moc.ngoai = d; ghiTin(x, "assistant", cau); });
  }

  async function xuLy(chat, q) {
    const cf = cauHinh(), c = cf.data, nhom = q.nhom;
    if (q.n && laLenh(q.n)) return lenh(q.n, c?.imPhut ?? IM_PHUT);
    const tenKhach = nhom ? `${q.ten} (trong nhóm)` : q.ten, text = !q.n ? KHONG_CHU : nhom ? `${q.ten}: ${q.n}` : q.n;
    const lichSu = [...(kho.chat(chat)?.t || []), { v: "user", n: text }].slice(-SO_TIN);
    await suaNhe(chat, (d) => { ghiTin(d, "user", text); }, [demTin]);
    if ((kho.chat(chat)?.im || 0) > now()) return;
    if (c && (!c.on || (c.gio?.ngoai === "bao" && !L.trongGio(c.gio, new Date(now()))))) return nhom ? undefined : khongTraLoi(chat, tenKhach, text, c);

    const lyDoBao = []; let traLoi;
    if (q.n) {
      await goi("sendChatAction", { chat_id: chat, action: "typing" });
      try {
        traLoi = await soan(chat, tenKhach, nhom, cf, lichSu, lyDoBao);
        const sdt = L.timSdt(text);
        if (sdt && !kho.khach(maKhach(chat, sdt))) { await luuKhach(chat, tenKhach, sdt, text); await baoSo(chat, tenKhach, sdt, text); } // AI quên lưu
      } catch (e) {
        if (!(e instanceof LoiAI)) throw e;
        log("Bot Zalo: dùng câu trả lời dự phòng,", e.message);
        traLoi = await duPhong(chat, tenKhach, text, nhom, e.daBao, c?.noi.ban);
      }
    } else traLoi = c?.noi.anh || L.TRA_LOI_KHONG_PHAI_CHU;
    if ((kho.chat(chat)?.im || 0) > now()) return; // nhân viên vừa trả lời lúc AI đang nghĩ
    if (await gui(chat, traLoi)) await suaNhe(chat, (d) => { ghiTin(d, "assistant", traLoi); });
    const ly = lyDoBao.at(-1), cau = lyDoBao.length ? L.cauChuaBiet(text, ly, nhom) : "";
    if (cau) await Promise.resolve(baoCauHoi(cau, ly.startsWith("Bot ") ? "" : ly)).catch(() => log("Bot Zalo: chưa ghi được câu chưa trả lời"));
  }

  /* ---------- hàng chờ ---------- */
  const dangCo = new Set(), theoChat = new Map(), doi = []; // dangCo: tin đã vào hàng trong lần chạy này; doi: việc chờ tới lượt
  let dangChay = 0;
  const luot = async (fn) => {
    if (dangChay >= SO_CHAT) await new Promise((r) => doi.push(r)); else dangChay++;
    try { await fn(); } finally { const r = doi.shift(); if (r) r(); else dangChay--; }
  };
  const daXong = new Set(); // xử lý xong mà chưa xóa được khỏi hàng chờ vì database lỗi: chayTiep() chỉ xóa, không làm lại
  const boCho = async (chat, id) => { const k = chat + "|" + id; daXong.add(k); if (await suaNhe(chat, (d) => { d.cho = d.cho.filter((x) => x.id !== id); })) daXong.delete(k); };
  const tinHong = (chat, q, vi) => (q.n && laLenh(q.n) ? gui(staff, `${vi}, lệnh này có thể chưa chạy: ${q.n.slice(0, 200)}`) : chuyenNhanVien(chat, q.ten, `${vi}, tin này có thể chưa được trả lời: ${q.n?.slice(0, 300) || KHONG_CHU}`));
  /** Tin không trả lời được: báo nhân viên, không báo được thì nhắn khách xin số. Cả hai đều hỏng thì giữ trong hàng chờ, chayTiep() lần sau làm lại; quá một ngày thì bỏ. */
  async function boDo(chat, q, vi) {
    const xong = (await tinHong(chat, q, vi)).ok ?? true;
    if (xong || now() - q.luc > GIU_TIN || (!(q.n && laLenh(q.n)) && (await gui(chat, q.nhom ? L.TRA_LOI_KHI_LOI_NHOM : L.TRA_LOI_KHI_LOI)))) return boCho(chat, q.id);
    log("Bot Zalo: một tin chưa trả lời, chưa báo được ai, giữ lại để thử sau");
  }
  function vaoHang(chat, q) {
    dangCo.add(chat + "|" + q.id);
    const p = (theoChat.get(chat) || Promise.resolve()).then(() => luot(async () => {
      try { await suaNhe(chat, (d) => { const x = d.cho.find((y) => y.id === q.id); if (x) x.bat = now(); }); await xuLy(chat, q); }
      catch (e) { log(`Bot Zalo: lỗi khi xử lý tin, ${e?.name}`); return boDo(chat, q, "Bot gặp lỗi"); } // một tin lỗi không được làm bot dừng
      await boCho(chat, q.id);
    })).catch((e) => log(`Bot Zalo: ${e?.name}`)).finally(() => { dangCo.delete(chat + "|" + q.id); if (theoChat.get(chat) === p) theoChat.delete(chat); });
    theoChat.set(chat, p);
  }

  return {
    goi,
    /** Nhận một tin Zalo đẩy tới: ghi vào hàng chờ rồi trả ngay. false: tin trùng hoặc không phải việc của bot. Ghi lỗi thì ném. */
    async nhan(sk) {
      sk = sk?.result?.message ? sk.result : sk; // Zalo có chỗ ghi tin nằm trong result, có chỗ không
      if (!sk?.message) { log("Bot Zalo: nhận tin không đúng khuôn"); return false; }
      const t = docTin(sk, staff); if (!t) return false;
      const { chat, ...x } = t, q = { ...x, luc: now(), bat: 0 };
      const duoc = await sua(chat, (d) => { if (d.da.includes(q.id)) return false; d.da.push(q.id); d.cho.push(q); dangCo.add(chat + "|" + q.id); }).catch((e) => { dangCo.delete(chat + "|" + q.id); throw e; });
      if (duoc) vaoHang(chat, q);
      return duoc;
    },
    /** Gọi lúc server vừa chạy và vài phút một lần. Tin đã bắt đầu trả lời hoặc quá cũ thì báo nhân viên: trả lời lại có thể thành hai câu. */
    async chayTiep() {
      const bo = [];
      for (const [chat, d] of kho.dsChat()) for (const q of d.cho || []) {
        if (dangCo.has(chat + "|" + q.id)) continue;
        if (daXong.has(chat + "|" + q.id)) { boCho(chat, q.id); continue; }
        if (!q.bat && now() - q.luc <= CHO_TOI_DA) { vaoHang(chat, q); continue; }
        dangCo.add(chat + "|" + q.id); bo.push([chat, q]);
      }
      for (const [chat, q] of bo) { await boDo(chat, q, "Máy chủ vừa khởi động lại"); dangCo.delete(chat + "|" + q.id); }
    },
    /** false nếu không có khách này. */
    xoaKhach: (id) => xep(async () => { const ops = opsXoaKhach(Object.fromEntries([[id, kho.khach(id)]].filter(([, k]) => k)), Object.fromEntries(kho.dsChat()), id); if (ops.length) await kho.ghi(ops); return !!ops.length; }),
    /** Chờ hết việc đang chạy. */
    async xong() { while (theoChat.size) await Promise.all(theoChat.values()); await hang; },
    /** Bỏ chat lâu không nhắn. */
    don: () => xep(async () => {
      const ops = kho.dsChat().filter(([, d]) => !d.cho?.length && now() - (d.at || 0) > GIU_CHAT).map(([id]) => ({ kind: "del", c: "botchat", id }));
      if (ops.length) await kho.ghi(ops);
    }),
    async hoiTen() { const r = ten ? null : await goi("getMe"); if (r?.ok) ten = chuoi(r.result?.account_name, 80); return ten; },
    trangThai: () => { const x = kho.dem(); return { ten, ...ai.ganNhat, tin: x?.d === homNay() ? x.n : 0 }; },
  };
}
