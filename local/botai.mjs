/*
 * AI của bot Zalo (CR-120): Gemini là chính, Cloudflare Workers AI là dự phòng khi Gemini hết lượt hoặc hỏng.
 * Khác local/ai.mjs (trợ lý trong app): có gọi tool, không trả dần từng chữ. Không ghi khóa, URL, nội dung chat ra log.
 */
import { setTimeout as cho } from "node:timers/promises";
import { cauHong } from "./botluat.mjs";

const THU_LAI = 3, NGHI_IT = 60e3, NGHI_NHIEU = 3600e3, CHO_TOI_DA = 30e3;

export class LoiAI extends Error {}

/** null khi chưa khai GEMINI_API_KEY. geminiUrl, cfUrl chỉ để test trỏ vào máy giả. */
export function botAiConfig(env = {}) {
  const v = (k, md = "") => String(env[k] || "").trim() || md;
  if (!v("GEMINI_API_KEY")) return null;
  const gia = (k, that) => (/^http:\/\/127\.0\.0\.1:\d+\//.test(v(k)) ? v(k) : that);
  return {
    gemini: { url: gia("GEMINI_API_URL", "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"), khoa: v("GEMINI_API_KEY"), model: v("GEMINI_MODEL", "gemini-3.5-flash-lite") },
    cf: v("CF_ACCOUNT_ID") && v("CF_AI_TOKEN") ? { url: `https://api.cloudflare.com/client/v4/accounts/${v("CF_ACCOUNT_ID")}/ai/v1/chat/completions`, khoa: v("CF_AI_TOKEN"), model: v("CF_MODEL", "@cf/google/gemma-4-26b-a4b-it") } : null,
  };
}

export function makeBotAi(cfg, { fetch: go = fetch, now = Date.now, sleep = cho, log = console.log } = {}) {
  const nghi = { gemini: 0, cf: 0 }, ganNhat = { ai: "", loi: "" }; // nghi: trước mốc này thì không gọi
  let giay = NGHI_IT; // hỏng liên tiếp thì nghỉ lâu gấp đôi
  const loi = (chu) => { ganNhat.loi = chu; log("Bot Zalo:", chu); };
  const cfSan = () => !!cfg.cf && now() >= nghi.cf;

  // Trả message hoặc null. 5xx, lỗi mạng và 429 được thử lại, trừ khi dungKhi429 trả true.
  async function gui(ten, { url, khoa }, than, dungKhi429) {
    for (let lan = 0; lan <= THU_LAI; lan++) {
      if (lan) await sleep(1000 * 2 ** (lan - 1));
      let r, kq = null;
      try {
        r = await go(url, { method: "POST", headers: { Authorization: "Bearer " + khoa, "Content-Type": "application/json" }, body: JSON.stringify(than), signal: AbortSignal.timeout(CHO_TOI_DA) });
        try { kq = await r.json(); } catch (e) { if (e?.name === "TimeoutError" || e?.name === "AbortError") throw e; }
      } catch (e) { loi(`${ten} ${e?.name || "lỗi mạng"}`); continue; } // chỉ tên lỗi: URL Cloudflare chứa mã tài khoản
      if (r.status === 200) {
        const tin = kq?.choices?.[0]?.message;
        if (tin && typeof tin === "object") return tin;
        loi(`${ten} trả sai định dạng`); return null;
      }
      loi(`${ten} HTTP ${r.status}`);
      if (r.status === 429) { if (dungKhi429(kq)) return null; }
      else if (r.status < 500) return null;
    }
    return null;
  }

  async function goiGemini(messages, tools) {
    const tin = await gui("Gemini", cfg.gemini, { model: cfg.gemini.model, messages, tools }, cfSan);
    if (tin) { nghi.gemini = 0; giay = NGHI_IT; Object.assign(ganNhat, { ai: "gemini", loi: "" }); }
    else if (cfSan() && now() >= nghi.gemini) { nghi.gemini = now() + giay; giay = Math.min(giay * 2, NGHI_NHIEU); } // nhiều chat cùng hỏng một lúc thì chỉ tính một lần
    return tin;
  }

  const hetLuot = (kq) => {
    if (!/\b3036\b|daily free allocation/i.test(JSON.stringify(kq) || "")) return false;
    nghi.cf = (Math.floor(now() / 864e5) + 1) * 864e5; // Cloudflare tính lại lượt lúc 0h UTC, là 7h sáng ở Việt Nam
    loi("Cloudflare hết lượt");
    return true;
  };
  async function goiCf(goc, tools) {
    const messages = structuredClone(goc);
    for (const m of messages) { m.content ||= ""; for (const c of m.tool_calls || []) delete c.extra_content; } // chữ ký suy nghĩ của Gemini
    const than = { model: cfg.cf.model, messages, tools, max_completion_tokens: 2000, chat_template_kwargs: { enable_thinking: false } };
    for (let lan = 0; lan < 2; lan++) {
      const tin = await gui("Cloudflare", cfg.cf, than, hetLuot);
      if (!tin) return null;
      // Model có lúc để lọt phần suy nghĩ: <think>...</think> hoặc "thought\n<channel|>".
      tin.content = String(tin.content || "").replace(/<think>[^]*?<\/think>/g, "").split("<channel|>").at(-1).trim();
      if (tin.tool_calls?.length) {
        tin.tool_calls.forEach((c, i) => { c.id ||= `c${i}`; if (typeof c.function.arguments !== "string") c.function.arguments = JSON.stringify(c.function.arguments || {}); });
        return tin;
      }
      if (!cauHong(tin.content)) return tin;
      log("Bot Zalo: Cloudflare trả câu hỏng, bỏ");
    }
    return null;
  }

  return {
    ganNhat,
    /**
     * [message của assistant, "gemini" | "cloudflare"], không được thì ném LoiAI. dangDung là bên đã trả lời ở vòng trước của cùng một lượt:
     * đã sang Cloudflare thì không quay lại giữa chừng, vì Gemini từ chối lời gọi tool không có chữ ký của nó.
     */
    async goi(messages, tools, dangDung) {
      const thu = dangDung !== "cloudflare", dangNghi = now() < nghi.gemini;
      let tin;
      if (thu && !dangNghi && (tin = await goiGemini(messages, tools))) return [tin, "gemini"];
      if (cfSan() && (tin = await goiCf(messages, tools))) { ganNhat.ai = "cloudflare"; return [tin, "cloudflare"]; }
      if (thu && dangNghi && (tin = await goiGemini(messages, tools))) return [tin, "gemini"]; // Cloudflare cũng không được: thử Gemini dù chưa hết giờ nghỉ
      throw new LoiAI(cfg.cf ? "cả hai bên AI đều không trả lời được" : "không gọi được Gemini");
    },
  };
}
