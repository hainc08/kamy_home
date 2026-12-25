// CR-057: mở app và cập nhật nhanh. Trang dựng sẵn, script có phiên bản, dữ liệu tải nén, nối lại chỉ nhận phần đã lỡ.
import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import { startServer, tmpDir, seedUsers, login, mkAcc, call, newPw, setPin, ticket } from "./helpers.mjs";

const PW = newPw(), OW = "chu@shop.vn"; let s, own, ke, sx;
before(async () => {
  const dir = tmpDir(); seedUsers(dir, [{ email: OW, pw: PW }]);
  s = await startServer({ dir, env: { KAMY_AUTH: "password", KAMY_SIGNUP: "invite", OWNER_EMAILS: OW } });
  own = (await login(s.base, "chu", PW)).cookie; if (!own) throw new Error("chủ không đăng nhập được");
  await setPin(s.base, own, "2468");
  ke = await mkAcc(s.base, own, { user: "ketoan", role: "acct" }); sx = await mkAcc(s.base, own, { user: "sanxuat", role: "prod" });
});
after(() => s.stop());
const get = (p, ck = own, h = {}) => fetch(s.base + p, { headers: { Cookie: ck, ...h } });
const act = async () => ({ id: "t" + Math.random(), btn: "Test", ctx: "", tk: await ticket(s.base, own, "2468") });
const put = async (id, data, c = "partners") => { const r = await call(s.base, own, "/api/set", { c, id, data, act: await act() }); assert.equal(r.status, 200, r.body.error); };
// Mở /api/events, gom sự kiện tới khi có sự kiện "du" thì thôi
async function nghe(q = "", ck = own, h = {}) {
  const ac = new AbortController(), r = await fetch(s.base + "/api/events" + q, { headers: { Cookie: ck, ...h }, signal: ac.signal }), rd = r.body.getReader(), dec = new TextDecoder(); let t = "";
  const doi = async (re, ms = 3000) => { const het = Date.now() + ms; while (!re.test(t)) { const x = await Promise.race([rd.read(), new Promise((k) => setTimeout(k, Math.max(1, het - Date.now()), null))]); if (!x || x.done) break; t += dec.decode(x.value, { stream: true }); } return t; };
  return { doi, dong: () => ac.abort() };
}

test("trang app có ETag, chưa đổi thì trả 304 không kèm nội dung; đăng xuất thì không trả 304", async () => {
  const a = await get("/"), tag = a.headers.get("etag"), html = await a.text();
  assert.ok(tag, "có ETag"); assert.match(a.headers.get("cache-control"), /private/); assert.match(a.headers.get("cache-control"), /no-cache/);
  const b = await get("/", own, { "If-None-Match": tag }); assert.equal(b.status, 304); assert.equal((await b.text()).length, 0);
  const c = await get("/", "", { "If-None-Match": tag }); assert.equal(c.status, 200); assert.ok((await c.text()).length < html.length / 10, "màn đăng nhập");
});
test("dựng trang không chiếm server: 20 lần mở liên tiếp dưới 1 giây", async () => {
  await (await get("/")).text(); const t = performance.now(); for (let i = 0; i < 20; i++) await (await get("/")).text();
  assert.ok(performance.now() - t < 1000, Math.round(performance.now() - t) + " ms");
});
test("script gắn phiên bản theo nội dung, lưu ở máy lâu dài; phiên bản lạ hoặc không có thì luôn hỏi lại", async () => {
  const html = await (await get("/")).text(), L = [...html.matchAll(/<script src="(\/kamy-[\w-]+\.js)(\?v=[\w-]+)?"/g)];
  assert.ok(L.length > 20); for (const [, p, v] of L) assert.ok(v, p + " thiếu phiên bản");
  for (const [, p, v] of L) { const r = await get(p + v); assert.equal(r.status, 200, p); assert.match(r.headers.get("cache-control"), /immutable/, p); assert.ok((await r.text()).length > 100, p); }
  for (const q of ["", "?v=khac"]) assert.match((await get(L[0][1] + q)).headers.get("cache-control"), /no-cache/);
});
test("/api/snapshot: đúng dữ liệu như /api/events, có nén, không lưu đệm, chưa đăng nhập thì 401", async () => {
  await put("k1", { kind: "customer", name: "Lan", createdAt: 1 });
  const r = await get("/api/snapshot", own, { "Accept-Encoding": "gzip" }); assert.equal(r.status, 200); assert.equal(r.headers.get("content-encoding"), "gzip"); assert.match(r.headers.get("cache-control"), /no-store/);
  const b = await r.json(); assert.equal(b.docs.partners.k1.name, "Lan"); assert.ok(b.id);
  const e = await nghe(), t = await e.doi(/event: snapshot\ndata: .*\n\n/); e.dong(); assert.deepEqual(JSON.parse(t.match(/event: snapshot\ndata: (.*)\n/)[1]), b.docs);
  assert.equal((await get("/api/snapshot", "")).status, 401);
});
test("/api/snapshot lọc theo quyền như /api/events", async () => {
  await call(s.base, own, "/api/set", { c: "capital", id: "v1", data: { kind: "cap", amount: 5, at: 1, title: "Vốn" }, bulk: true });
  assert.ok((await (await get("/api/snapshot", own)).json()).docs.capital.v1); assert.equal((await (await get("/api/snapshot", sx.cookie)).json()).docs.capital.v1, undefined);
});
test("nối lại bằng mã cuối: chỉ nhận phần đã lỡ, đúng thứ tự, có cả xóa", async () => {
  const { id } = await (await get("/api/snapshot")).json(); await put("k2", { kind: "customer", name: "Mai", createdAt: 1 }); await put("k2", { kind: "customer", name: "Mai 2", createdAt: 1 }); await put("k3", { kind: "customer", name: "Hoa", createdAt: 1 }); await call(s.base, own, "/api/delete", { c: "partners", id: "k3", act: await act() });
  for (const [q, h] of [["?last=" + encodeURIComponent(id), {}], ["", { "Last-Event-ID": id }]]) {
    const e = await nghe(q, own, h), t = await e.doi(/"type":"del"[^\n]*\n\n/); e.dong(); assert.doesNotMatch(t, /event: snapshot/);
    const ops = [...t.matchAll(/event: op\ndata: (.*)/g)].map((m) => JSON.parse(m[1])).filter((o) => o.c === "partners"); assert.deepEqual(ops.map((o) => [o.type, o.id, o.data?.name]), [["set", "k2", "Mai"], ["set", "k2", "Mai 2"], ["set", "k3", "Hoa"], ["del", "k3", undefined]]);
  }
});
test("nối lại vẫn lọc theo quyền; mã lạ, mã của người khác, quyền vừa đổi thì gửi lại toàn bộ", async () => {
  const a = (await (await get("/api/snapshot", sx.cookie)).json()).id; await call(s.base, own, "/api/set", { c: "capital", id: "v2", data: { kind: "cap", amount: 777, at: 1, title: "Kín" }, bulk: true }); await put("k4", { kind: "customer", name: "Cúc", createdAt: 1 });
  let e = await nghe("?last=" + encodeURIComponent(a), sx.cookie), t = await e.doi(/"k4"/, 1500); e.dong(); assert.match(t, /"k4"/); assert.doesNotMatch(t, /event: snapshot|Kín/);
  for (const [q, ck] of [["linh-tinh", own], [a, own]]) { e = await nghe("?last=" + encodeURIComponent(q), ck); t = await e.doi(/event: snapshot/); e.dong(); assert.match(t, /event: snapshot/, q); }
  const b = (await (await get("/api/snapshot", ke.cookie)).json()).id; const r = await call(s.base, own, "/api/accounts/update", { uid: ke.uid, rights: { p_view: true } }); assert.equal(r.status, 200, r.body.error);
  e = await nghe("?last=" + encodeURIComponent(b), ke.cookie); t = await e.doi(/event: snapshot/); e.dong(); assert.match(t, /event: snapshot/);
});
test("nhân viên chi nhánh: /api/snapshot trả 204, dữ liệu vẫn đi qua /api/events", async () => {
  await call(s.base, own, "/api/set", { c: "branches", id: "b1", data: { name: "Q1", status: "active", staff: [], emails: [], at: 1 }, bulk: true });
  const cn = await mkAcc(s.base, own, { user: "chinhanh", role: "branch", branch: "b1", br: "b1" }); assert.equal((await get("/api/snapshot", cn.cookie)).status, 204);
});
test("/api/me kèm quyền của chính mình", async () => {
  const m = (await call(s.base, sx.cookie, "/api/me")).body; assert.equal(m.rec.rights.m_view, true); assert.equal(m.rec.rights.i_view, false); assert.equal((await call(s.base, own, "/api/me")).body.rec ?? null, null);
});
test("màn chờ nằm đầu trang, không phải đợi tệp nào khác mới hiện (CR-059)", async () => {
  const html = await (await get("/")).text(), dau = html.slice(0, html.indexOf('id="kptai"'));
  assert.equal(html.split('id="kptai"').length, 2, "có đúng một màn chờ"); assert.ok(!dau.includes("<header"), "trước khung app");
  for (const [l] of dau.matchAll(/<link[^>]+rel="stylesheet"[^>]*>/g)) assert.match(l, /media="print"/, "phông chữ ngoài không được chặn trang vẽ"); assert.ok(!/<script[^>]+src=/.test(dau), "không có script phải tải trước");
  assert.ok(!(await (await get("/", "")).text()).includes('id="kptai"'), "màn đăng nhập không có");
});
