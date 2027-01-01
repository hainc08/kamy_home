// Bot Zalo gọi Gemini, dự phòng Cloudflare (CR-120). Mạng giả, đồng hồ giả. Tình huống lấy từ zalo_bot/test_bot.py.
import test from "node:test";
import assert from "node:assert/strict";
import { botAiConfig, makeBotAi, LoiAI } from "../local/botai.mjs";
import { TOOLS } from "../local/botluat.mjs";

const ENV = { GEMINI_API_KEY: "KEY-GIA-456" }, CF = { ...ENV, CF_ACCOUNT_ID: "a".repeat(32), CF_AI_TOKEN: "CF-GIA-789" };
const noi = (content) => ({ role: "assistant", content });
const HET = { status: 429, body: { errors: [{ code: 3036 }] } };
const tool = (args = '{"ly_do":"x"}') => ({ role: "assistant", content: null, tool_calls: [{ id: "call1", type: "function", function: { name: "chuyen_nhan_vien", arguments: args }, extra_content: { google: { thought_signature: "chu-ky" } } }] });

// gemini, cf: hàng đợi, mỗi phần tử là message, mã HTTP, {status, body} hoặc Error
function dung(env, { gemini = [], cf = [] } = {}) {
  const s = { nay: Date.parse("2026-12-31T05:00:00Z"), ngu: [], goi: { gemini: [], cf: [] }, log: [], gemini, cf };
  const fetch = async (url, o) => {
    const ben = url.startsWith("https://api.cloudflare.com/") ? "cf" : "gemini";
    assert.ok(o.signal, "phải có giới hạn thời gian");
    s.goi[ben].push({ url, body: JSON.parse(o.body), khoa: o.headers.Authorization });
    const kq = s[ben].shift(); assert.ok(kq !== undefined, `gọi thừa ${ben}`);
    if (kq instanceof Error) throw kq;
    const status = typeof kq === "number" ? kq : kq.status || 200;
    return { status, json: async () => (typeof kq === "number" ? {} : kq.status ? kq.body : { choices: [{ message: kq }] }) };
  };
  s.ai = makeBotAi(botAiConfig(env), { fetch, now: () => s.nay, sleep: async (ms) => { s.ngu.push(ms); }, log: (...a) => s.log.push(a.join(" ")) });
  s.hoi = (ben, tin = [{ role: "user", content: "Alo" }]) => s.ai.goi(tin, TOOLS, ben);
  return s;
}

test("thiếu khóa Gemini thì không có AI", () => { assert.equal(botAiConfig({}), null); assert.equal(botAiConfig({ GEMINI_API_KEY: "  " }), null); });
test("gọi Gemini đúng model, kèm tool", async () => {
  const s = dung(ENV, { gemini: [noi("Dạ")] });
  assert.deepEqual(await s.hoi(), [noi("Dạ"), "gemini"]);
  const g = s.goi.gemini[0];
  assert.equal(g.body.model, "gemini-3.5-flash-lite"); assert.deepEqual(g.body.tools, TOOLS); assert.equal(g.khoa, "Bearer KEY-GIA-456");
  assert.deepEqual(s.ai.ganNhat, { ai: "gemini", loi: "" });
});
for (const ma of [429, 503]) test(`Gemini ${ma}, không có Cloudflare: thử lại 3 lần rồi báo lỗi`, async () => {
  const s = dung(ENV, { gemini: [ma, ma, ma, ma] });
  await assert.rejects(s.hoi(), LoiAI);
  assert.equal(s.goi.gemini.length, 4); assert.deepEqual(s.ngu, [1000, 2000, 4000]);
});
test("lỗi tạm thời rồi được", async () => { const s = dung(ENV, { gemini: [429, new TypeError("fetch failed"), noi("Dạ em đây ạ.")] }); assert.equal((await s.hoi())[0].content, "Dạ em đây ạ."); });
test("Gemini 400 thì không thử lại", async () => { const s = dung(ENV, { gemini: [400] }); await assert.rejects(s.hoi(), LoiAI); assert.equal(s.goi.gemini.length, 1); });
test("Gemini trả sai khuôn thì không thử lại", async () => { const s = dung(ENV, { gemini: [{ status: 200, body: { la: 1 } }] }); await assert.rejects(s.hoi(), LoiAI); assert.equal(s.goi.gemini.length, 1); });

test("Gemini 429 thì sang Cloudflare ngay", async () => {
  const s = dung(CF, { gemini: [429], cf: [noi("<think>x</think>Dạ em đây ạ.")] });
  assert.deepEqual(await s.hoi(), [noi("Dạ em đây ạ."), "cloudflare"]);
  assert.equal(s.goi.gemini.length, 1); assert.equal(s.goi.cf[0].body.model, "@cf/google/gemma-4-26b-a4b-it");
  assert.equal(s.goi.cf[0].url, `https://api.cloudflare.com/client/v4/accounts/${"a".repeat(32)}/ai/v1/chat/completions`);
  assert.deepEqual(s.ai.ganNhat, { ai: "cloudflare", loi: "Gemini HTTP 429" });
});
test("Gemini nghỉ 60 giây rồi quay lại, hỏng tiếp thì nghỉ gấp đôi, tối đa 1 giờ", async () => {
  const s = dung(CF, { gemini: [429, noi("g")], cf: [noi("dạ"), noi("dạ")] });
  await s.hoi(); await s.hoi(); assert.equal(s.goi.gemini.length, 1);
  s.nay += 61e3; assert.equal((await s.hoi())[1], "gemini");
  let nghi = 60e3;
  for (let i = 0; i < 8; i++) {
    s.gemini = [429]; s.cf = [noi("dạ"), noi("dạ")]; await s.hoi();
    s.nay += nghi - 1e3; assert.equal((await s.hoi())[1], "cloudflare", `lượt ${i}`);
    s.nay += 2e3; nghi = Math.min(nghi * 2, 3600e3);
  }
});
test("đang dùng Cloudflare thì không quay lại Gemini giữa lượt", async () => { const s = dung(CF, { cf: [noi("dạ")] }); assert.equal((await s.hoi("cloudflare"))[1], "cloudflare"); assert.equal(s.goi.gemini.length, 0); });
test("giữ chữ ký khi gửi Gemini, bỏ khi gửi Cloudflare, không sửa lịch sử gốc", async () => {
  const goc = tool(), tin = [{ role: "user", content: "a" }, goc, { role: "tool", tool_call_id: "call1", content: "{}" }];
  const s = dung(CF, { gemini: [429], cf: [noi("dạ")] }); await s.hoi(undefined, tin);
  assert.match(JSON.stringify(s.goi.gemini[0].body), /thought_signature/); assert.doesNotMatch(JSON.stringify(s.goi.cf[0].body), /extra_content/);
  assert.equal(s.goi.cf[0].body.messages[1].content, ""); assert.deepEqual(goc, tool());
});
test("Cloudflare trả tool dạng object, thiếu id", async () => {
  const s = dung(CF, { gemini: [429], cf: [{ role: "assistant", content: null, tool_calls: [{ type: "function", function: { name: "luu_khach", arguments: { ten: "Lan" } } }] }] });
  const [t] = await s.hoi(); assert.equal(t.tool_calls[0].id, "c0"); assert.equal(t.tool_calls[0].function.arguments, '{"ten":"Lan"}');
});
test("Cloudflare để lọt phần suy nghĩ", async () => { const s = dung(CF, { gemini: [429], cf: [noi("thought\n<channel|>Dạ em chưa thấy mã này ạ.")] }); assert.equal((await s.hoi())[0].content, "Dạ em chưa thấy mã này ạ."); });
for (const hong of ["越", "探した結果、em chưa thấy mã này ạ", "Cần gọi `chuyen_nhan_vien` để báo", "The user wants a price"]) test(`Cloudflare trả câu hỏng thì hỏi lại: ${hong}`, async () => {
  const s = dung(CF, { gemini: [429], cf: [noi(hong), noi("Dạ em chưa thấy mã này ạ.")] }); assert.equal((await s.hoi())[0].content, "Dạ em chưa thấy mã này ạ.");
});
test("Cloudflare hỏng hai lần liền thì báo lỗi", async () => { const s = dung(CF, { gemini: [429], cf: [noi("越"), noi("越")] }); await assert.rejects(s.hoi("cloudflare"), LoiAI); });
test("Cloudflare hết lượt: nghỉ tới 7 giờ sáng Việt Nam, Gemini đang nghỉ vẫn được thử", async () => {
  const s = dung(CF, { gemini: [429, noi("Dạ em đây ạ.")], cf: [HET] });
  await assert.rejects(s.hoi(), LoiAI); assert.equal(s.ai.ganNhat.loi, "Cloudflare hết lượt");
  assert.equal((await s.hoi())[1], "gemini"); assert.equal(s.goi.cf.length, 1); assert.deepEqual(s.ai.ganNhat, { ai: "gemini", loi: "" });
  s.nay = Date.parse("2027-01-01T00:00:01Z"); s.gemini = [429]; s.cf = [noi("dạ")]; assert.equal((await s.hoi())[1], "cloudflare");
});
test("log và lỗi không chứa khóa, mã tài khoản", async () => {
  const loi = new TypeError("https://api.cloudflare.com/" + "a".repeat(32) + " KEY-GIA-456 CF-GIA-789"), s = dung(CF, { gemini: [loi, loi, loi, loi], cf: [loi, loi, loi, 401] });
  const e = await s.hoi().catch((x) => x); assert.ok(e instanceof LoiAI);
  const chu = s.log.join("\n") + e.message + e.stack + JSON.stringify(s.ai.ganNhat); assert.ok(s.log.length);
  for (const k of ["a".repeat(32), "KEY-GIA", "CF-GIA"]) assert.ok(!chu.includes(k), k);
});

test("nhiều khách cùng gặp một lần Gemini hỏng thì chỉ nghỉ 60 giây, không nhân đôi theo số khách", async () => {
  const s = dung(CF, { gemini: [429, 429, 429, 429, noi("g")], cf: Array(5).fill(noi("dạ")) }); await Promise.all([s.hoi(), s.hoi(), s.hoi(), s.hoi()]);
  s.nay += 61e3; assert.equal((await s.hoi())[1], "gemini");
});
