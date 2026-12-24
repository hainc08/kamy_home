// AI bằng Cloudflare (CR-035): khóa ở server, quyền x_ai, giới hạn lượt, lỗi
import { test } from "node:test";
import assert from "node:assert/strict";
import { aiConfig, aiCheck, pickJson, makeAi } from "../local/ai.mjs";
import { startServer, seedUsers, newPw, tmpDir, login, call, mkAcc } from "./helpers.mjs";
import { aiGia, CF } from "./ai-gia.mjs";

const Q = (o = {}) => ({ messages: [{ role: "user", content: "bán áo" }], ...o });
const lines = async (r) => (await r.text()).trim().split("\n").map((x) => JSON.parse(x));

test("cấu hình: thiếu hoặc sai khóa thì tắt", () => {
  assert.equal(aiConfig({}).on, false); assert.equal(aiConfig({ ...CF, CF_ACCOUNT_ID: "abc/../x" }).on, false); assert.equal(aiConfig({ ...CF, CF_AI_TOKEN: "" }).on, false);
  const c = aiConfig(CF); assert.equal(c.on, true); assert.equal(c.daily, 200); assert.match(c.url, /^https:\/\/api\.cloudflare\.com\/client\/v4\/accounts\/0123456789abcdef0123456789abcdef\/ai\/v1\/chat\/completions$/);
  assert.equal(aiConfig({ ...CF, KAMY_AI_DAILY: "-5" }).daily, 200);
});
test("kiểm nội dung gửi lên: chỉ nhận ảnh nhúng, không nhận vai system, không nhận đường dẫn ngoài", () => {
  for (const b of [null, {}, { messages: [] }, { messages: [{ role: "system", content: "x" }] }, { messages: [{ role: "user", content: 5 }] }]) assert.equal(aiCheck(b), "bad_request");
  assert.equal(aiCheck(Q({ images: ["https://vi.du/x.png"] })), "bad_image"); assert.equal(aiCheck(Q({ images: ["data:image/svg+xml;base64,AA=="] })), "bad_image");
  assert.equal(aiCheck({ messages: [{ role: "user", content: "x".repeat(400001) }] }), "too_large");
  const r = aiCheck(Q({ images: ["data:image/jpeg;base64,AA=="], json: true, model: "khac" })); assert.equal(r.messages[0].content[1].image_url.url, "data:image/jpeg;base64,AA=="); assert.equal(r.model, undefined);
});
test("đọc JSON trong câu trả lời; cắt dở thì không nhận", () => {
  assert.deepEqual(pickJson('```json\n{"a":1}\n```'), { a: 1 }); assert.deepEqual(pickJson('<think>{"b":2}</think>Đây: {"a":1} nhé'), { a: 1 }); assert.deepEqual(pickJson('{"m":"dùng ```x``` nhé"}'.replace(/`/g, "")), { m: "dùng x nhé" });
  assert.equal(pickJson('{"items":[{"code":"A"},{"code":'), undefined); assert.equal(pickJson("không hiểu"), undefined);
});
test("hết lượt miễn phí: nghỉ tới 7 giờ sáng mai, không gọi Cloudflare nữa; bận thì thử lại được", async () => {
  let t = Date.UTC(2026, 11, 24, 10), n = 0, code = 3040; const cfg = aiConfig(CF);
  const a = makeAi(cfg, { now: () => t, log() {}, fetch: async () => { n++; return code ? new Response(JSON.stringify({ errors: [{ code }] }), { status: 429 }) : new Response(JSON.stringify({ choices: [{ message: { content: "ok" } }] })); } });
  const er = () => a.run(aiCheck(Q()), { uid: "a" }).then(() => null, (e) => e.ai);
  assert.match((await er()).text, /đang bận/); code = 3036; assert.match((await er()).text, /7 giờ sáng mai/); code = 0; t += 120e3; assert.match((await er()).text, /7 giờ sáng mai/); assert.equal(n, 2);
  t = Date.UTC(2026, 11, 25, 0, 1); assert.equal((await a.run(aiCheck(Q()), { uid: "a" })).text, "ok");
});
test("giới hạn cả shop mỗi ngày và từng người mỗi phút", async () => {
  let t = 1e12; const ok = async () => new Response(JSON.stringify({ choices: [{ message: { content: "ok" } }] }));
  const a = makeAi({ ...aiConfig(CF), daily: 3, perMin: 2 }, { now: () => t, log() {}, fetch: ok }), go = (uid) => a.run(aiCheck(Q()), { uid }).then(() => "", (e) => e.ai.text);
  assert.deepEqual([await go("a"), await go("a")], ["", ""]); assert.match(await go("a"), /đang bận/); assert.equal(await go("b"), ""); assert.match(await go("c"), /7 giờ sáng mai/);
});
test("câu trả lời bị cắt dở, khóa sai, quá thời gian: báo lỗi, log không có khóa và nội dung", async () => {
  const L = [], cfg = { ...aiConfig(CF), timeout: 50 }, mk = (f) => makeAi(cfg, { fetch: f, log: (...x) => L.push(x.join(" ")) });
  const er = (f) => mk(f).run(aiCheck(Q({ json: true })), { uid: "a" }).then(() => null, (e) => e.ai.code);
  assert.equal(await er(async () => new Response(JSON.stringify({ choices: [{ finish_reason: "length", message: { content: '{"a":1}' } }] }))), "bad_json");
  assert.equal(await er(async () => new Response("{}", { status: 401 })), "unavailable");
  assert.equal(await er((u, o) => new Promise((k, no) => { const z = setTimeout(() => {}, 1000); o.signal.addEventListener("abort", () => { clearTimeout(z); no(o.signal.reason); }); })), "unavailable");
  assert.ok(L.length >= 3 && !L.join().includes(CF.CF_AI_TOKEN) && !L.join().includes("bán áo"), L.join());
});
test("API: chưa có khóa thì tắt; có khóa thì theo quyền x_ai, khóa không lộ ra trình duyệt, trò chuyện trả dần", async () => {
  const g = await aiGia((b) => (b.stream ? { chunks: ["Chào ", "chị"] } : { text: '{"action":"search","query":"áo"}' })), own = { email: "chu@vidu.com", pw: newPw() };
  const off = await startServer({ env: { KAMY_AUTH: "none" } });
  assert.equal((await call(off.base, "", "/api/me")).body.ai, 0); assert.equal((await call(off.base, "", "/api/ai", Q())).status, 403); await off.stop();
  const dir = tmpDir(); seedUsers(dir, [own]);
  const s = await startServer({ dir, env: { ...g.env, OWNER_EMAILS: own.email } });
  try {
    const o = (await login(s.base, "chu", own.pw)).cookie, nv = await mkAcc(s.base, o, { user: "nv1", role: "sales" }), cat = await mkAcc(s.base, o, { user: "cat1", role: "cut" });
    const me = await call(s.base, nv.cookie, "/api/me"); assert.equal(me.body.ai, 1); assert.ok(!JSON.stringify(me.body).includes(CF.CF_AI_TOKEN));
    const post = (ck, b) => fetch(s.base + "/api/ai", { method: "POST", headers: { "Content-Type": "application/json", Cookie: ck }, body: JSON.stringify(b) });
    assert.deepEqual(await lines(await post(nv.cookie, Q({ json: true }))), [{ json: { action: "search", query: "áo" } }]);
    assert.deepEqual(await lines(await post(nv.cookie, Q())), [{ t: "Chào" }, { t: "Chào chị" }, { text: "Chào chị", calls: [] }]);
    assert.equal(g.log[0].auth, "Bearer " + CF.CF_AI_TOKEN); assert.equal(g.log[0].body.model, "@cf/google/gemma-4-26b-a4b-it");
    assert.equal((await post("", Q())).status, 401); assert.equal((await post(cat.cookie, Q())).status, 403); assert.equal((await post(nv.cookie, { messages: [] })).status, 400);
    const st = await call(s.base, o, "/api/accounts/update", { uid: nv.uid, rights: { p_view: true, s_out: true, x_ai: false } }); assert.equal(st.status, 200, JSON.stringify(st.body));
    const n = g.log.length; assert.equal((await post(nv.cookie, Q())).status, 403); assert.equal(g.log.length, n);
  } finally { await s.stop(); await g.stop(); }
});
