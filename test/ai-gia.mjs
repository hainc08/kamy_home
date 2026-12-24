// Cloudflare giả cho test: tra(yêu cầu) → { status, json } | { text } | { calls } | { chunks }. Ghi lại mọi yêu cầu ở .log.
import http from "node:http";
export const CF = { CF_ACCOUNT_ID: "0123456789abcdef0123456789abcdef", CF_AI_TOKEN: "khoa-gia-chi-dung-khi-test-000" };
export async function aiGia(tra) {
  const log = [];
  const srv = http.createServer(async (req, res) => {
    let s = ""; for await (const c of req) s += c;
    const b = JSON.parse(s); log.push({ url: req.url, auth: req.headers.authorization, body: b });
    const r = (await tra(b, log.length)) || {};
    if (r.status) { res.writeHead(r.status, { "Content-Type": "application/json" }); return res.end(JSON.stringify(r.json || {})); }
    if (b.stream) {
      res.writeHead(200, { "Content-Type": "text/event-stream" });
      for (const t of r.chunks || [r.text]) { res.write(`data: ${JSON.stringify({ choices: [{ delta: { content: t } }] })}\n\n`); await new Promise((k) => setTimeout(k, 30)); }
      return res.end("data: [DONE]\n\n");
    }
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ choices: [{ finish_reason: r.cut ? "length" : "stop", message: { content: r.text ?? null, tool_calls: r.calls } }], usage: { prompt_tokens: 10, completion_tokens: 5 } }));
  });
  await new Promise((k) => srv.listen(0, "127.0.0.1", k)); srv.unref();
  return { log, env: { ...CF, CF_AI_BASE: `http://127.0.0.1:${srv.address().port}` }, stop: () => new Promise((k) => { srv.closeAllConnections(); srv.close(k); }) };
}
