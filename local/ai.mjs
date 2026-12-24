// Gọi AI của Cloudflare Workers AI (CR-035). Khóa chỉ nằm ở server; trình duyệt gọi POST /api/ai.
// Bật khi có đủ CF_ACCOUNT_ID và CF_AI_TOKEN. Không ghi nội dung câu hỏi, ảnh, khóa ra log.
const MODEL = "@cf/google/gemma-4-26b-a4b-it"; // đọc được ảnh, rẻ đơn vị nhất trong các mẫu đọc ảnh
const isObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const num = (v, d) => (Number.isFinite(+v) && +v > 0 ? Math.floor(+v) : d);

export function aiConfig(env = {}) {
  const account = String(env.CF_ACCOUNT_ID || "").trim(), token = String(env.CF_AI_TOKEN || "").trim();
  return {
    on: /^[a-f0-9]{32}$/i.test(account) && token.length >= 20, half: !!(account || token),
    url: `${String(env.CF_AI_BASE || "https://api.cloudflare.com").replace(/\/+$/, "")}/client/v4/accounts/${account}/ai/v1/chat/completions`, token,
    model: String(env.KAMY_AI_MODEL || "").trim() || MODEL, daily: num(env.KAMY_AI_DAILY, 200), perMin: num(env.KAMY_AI_PER_MIN, 20), timeout: num(env.KAMY_AI_TIMEOUT, 90) * 1000,
  };
}

// Kiểm nội dung trình duyệt gửi lên, chỉ giữ phần được phép. Trả chuỗi là lý do từ chối.
const IMG = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;
export function aiCheck(b) {
  if (!isObj(b) || !Array.isArray(b.messages) || !b.messages.length || b.messages.length > 60) return "bad_request";
  const messages = []; let n = 0;
  for (const m of b.messages) {
    if (!isObj(m) || typeof m.content !== "string" || !["user", "assistant", "tool"].includes(m.role)) return "bad_request";
    n += m.content.length;
    const x = { role: m.role, content: m.content };
    if (m.role === "tool") x.tool_call_id = String(m.tool_call_id || "").slice(0, 100);
    if (m.role === "assistant" && Array.isArray(m.tool_calls)) x.tool_calls = m.tool_calls.slice(0, 10).map((t) => ({ id: String(t?.id || "").slice(0, 100), type: "function", function: { name: String(t?.function?.name || "").slice(0, 64), arguments: String(t?.function?.arguments || "{}").slice(0, 4000) } }));
    messages.push(x);
  }
  if (n > 400000) return "too_large";
  const images = b.images === undefined ? [] : b.images;
  if (!Array.isArray(images) || images.length > 10 || images.some((s) => typeof s !== "string" || !IMG.test(s))) return "bad_image";
  if (images.length) {
    const last = messages.findLast((m) => m.role === "user"); if (!last) return "bad_request";
    last.content = [{ type: "text", text: last.content }, ...images.map((url) => ({ type: "image_url", image_url: { url } }))];
  }
  const tools = (Array.isArray(b.tools) ? b.tools.slice(0, 10) : []).filter((t) => isObj(t) && /^[\w-]{1,64}$/.test(t.name))
    .map((t) => ({ type: "function", function: { name: t.name, description: String(t.description || "").slice(0, 500), parameters: isObj(t.parameters) ? t.parameters : { type: "object", properties: {} } } }));
  return { messages, tools, json: b.json === true };
}

// Lấy khối JSON trong câu trả lời. Không đọc được, kể cả bị cắt dở, thì trả undefined: thà báo lỗi còn hơn điền thiếu dòng.
export function pickJson(s) {
  s = clean(s); const f = s.match(/```(?:json)?\s*([\s\S]*?)```/i), t = (f ? f[1] : s).trim();
  for (const x of [t, t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)]) try { const r = JSON.parse(x); if (r && typeof r === "object") return r; } catch {}
}
const clean = (s) => String(s || "").replace(/<think>[\s\S]*?<\/think>/g, "").trim();
const oops = (code, text) => Object.assign(new Error(code), { ai: { code, text } });

const nextReset = (now) => (Math.floor(now / 864e5) + 1) * 864e5; // Cloudflare tính lại lượt lúc 0h UTC, là 7h sáng ở Việt Nam
const HET = "Hôm nay đã hết lượt AI. 7 giờ sáng mai có lại. Bạn vẫn làm bằng tay bình thường.";
const BAN = "AI đang bận, thử lại sau ít phút.";
const HONG = "AI chưa trả lời được, thử lại sau.";

// makeAi(cfg).run(yêu cầu đã qua aiCheck, { uid, onText, signal }) → { text, calls } hoặc { json }. Lỗi ném ra có .ai = { code, text }.
export function makeAi(cfg, { fetch: go = fetch, now = Date.now, log = console.log } = {}) {
  let day = 0, used = 0, full = 0; const min = new Map();
  function count(uid) {
    const t = now(), d = Math.floor(t / 864e5); if (d !== day) { day = d; used = 0; }
    if (t < full || used >= cfg.daily) throw oops("rate_limited", HET);
    const L = (min.get(uid) || []).filter((x) => t - x < 60000); if (L.length >= cfg.perMin) throw oops("rate_limited", BAN);
    L.push(t); min.set(uid, L); used++;
  }
  async function run({ messages, tools = [], json }, { uid = "", onText, signal } = {}) {
    count(uid);
    const stream = !json && !tools.length && !!onText, t0 = now(), stop = AbortSignal.timeout(cfg.timeout);
    const think = /gemma-4|qwen3/.test(cfg.model) ? { chat_template_kwargs: { enable_thinking: false } } : {};
    const req = { model: cfg.model, messages, stream, max_completion_tokens: json ? 8000 : 2000, temperature: json ? 0 : 0.4, ...think, ...(tools.length ? { tools, tool_choice: "auto" } : {}) };
    let r, x;
    try {
      r = await go(cfg.url, { method: "POST", headers: { Authorization: `Bearer ${cfg.token}`, "Content-Type": "application/json" }, body: JSON.stringify(req), signal: signal ? AbortSignal.any([signal, stop]) : stop });
      if (!r.ok) throw await fail(r);
      x = stream ? await readStream(r, onText) : whole(await r.json());
    } catch (e) {
      if (e.ai) throw e;
      log("AI: không gọi được", stop.aborted ? "quá thời gian" : e.name);
      throw oops("unavailable", HONG);
    }
    log(`AI: ${json ? "lệnh" : "trò chuyện"} ${now() - t0} ms, vào ${x.usage?.prompt_tokens ?? "?"}, ra ${x.usage?.completion_tokens ?? "?"}, lượt ${used}/${cfg.daily}`);
    if (!json) return { text: clean(x.text), calls: x.calls };
    const v = x.cut ? undefined : pickJson(x.text); if (v === undefined) throw oops("bad_json", "AI chưa hiểu. Thử nói rõ hơn hoặc chia nhỏ phiếu.");
    return { json: v };
  }
  async function fail(r) {
    const t = (await r.text().catch(() => "")).slice(0, 2000); let c = 0;
    try { const j = JSON.parse(t), e = (Array.isArray(j) ? j[0]?.errors?.[0] || j[0]?.error : j.errors?.[0] || j.error) || {}; c = +e.code || 0; } catch {}
    log(`AI: Cloudflare trả ${r.status} mã ${c || "?"}`);
    if (c === 3036 || (r.status === 429 && /daily free allocation/i.test(t))) { full = nextReset(now()); return oops("rate_limited", HET); }
    if (r.status === 429) return oops("rate_limited", BAN);
    return oops("unavailable", r.status === 401 || r.status === 403 ? "Khóa AI chưa đúng hoặc hết hạn. Báo người quản trị kiểm tra." : HONG);
  }
  return { on: cfg.on, run, get used() { return used; } };
}

const callsOf = (L) => (L || []).filter((t) => t?.function?.name).map((t, i) => ({ id: t.id || "c" + i, name: t.function.name, arguments: typeof t.function.arguments === "string" ? t.function.arguments : JSON.stringify(t.function.arguments || {}) }));
function whole(j) {
  const r = j.choices ? j : j.result || {}, c = r.choices?.[0], m = c?.message || {};
  return { text: typeof m.content === "string" ? m.content : typeof r.response === "string" ? r.response : r.response ? JSON.stringify(r.response) : "", calls: callsOf(m.tool_calls), cut: c?.finish_reason === "length", usage: r.usage };
}
async function readStream(r, onText) {
  const dec = new TextDecoder(); let buf = "", text = "", usage;
  const line = (l) => {
    if (!l.startsWith("data:")) return; const d = l.slice(5).trim(); if (!d || d === "[DONE]") return;
    let j; try { j = JSON.parse(d); } catch { return; }
    if (j.usage) usage = j.usage;
    const t = j.choices?.[0]?.delta?.content ?? j.response; if (typeof t === "string" && t) onText(clean((text += t)));
  };
  for await (const ch of r.body) { buf += dec.decode(ch, { stream: true }); const L = buf.split(/\r?\n/); buf = L.pop(); L.forEach(line); }
  line(buf);
  if (!text) throw oops("unavailable", HONG);
  return { text, calls: [], usage };
}
