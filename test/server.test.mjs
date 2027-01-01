// Kiểm server.mjs ở chế độ file + demo (không cần MySQL). Chạy: node --test test/
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { ROOT, startServer, tmpDir } from "./helpers.mjs";

let srv, BASE;

const post = async (p, body) => {
  const r = await fetch(BASE + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json().catch(() => ({})) };
};
const snapshot = async () => {
  const ac = new AbortController();
  const r = await fetch(BASE + "/api/events", { signal: ac.signal });
  const rd = r.body.getReader();
  let buf = "";
  for (;;) {
    const { value } = await rd.read();
    buf += new TextDecoder().decode(value);
    const m = buf.match(/event: snapshot\ndata: (.*)\n\n/);
    if (m) { ac.abort(); return JSON.parse(m[1]); }
  }
};

before(async () => { srv = await startServer({ env: { KAMY_AUTH: "none" } }); BASE = srv.base; });
after(async () => { await srv?.stop(); });

const trang = async () => (await (await fetch(BASE + "/")).text()).replace(/(\/kamy-[\w-]+\.js)\?v=[\w-]+"/g, '$1"'); // bỏ phiên bản (CR-057, kiểm ở nhanh.test.mjs)
test("CR-066: tên trên giao diện là KAMY (tab, logo, màn chờ, đăng nhập, trang việc); khóa lưu trên máy vẫn là kamyhome", async () => {
  const s = await startServer({ env: { KAMY_AUTH: "none" } });
  try {
    const html = await (await fetch(s.base + "/")).text();
    assert.ok(html.includes("<title>KAMY</title>") && html.includes("<h1>KAMY</h1>") && html.includes("<b>KAMY</b>"), "trang chính"); assert.ok(!/kamy<(b|i)>home/.test(html), "còn chữ cũ");
    assert.ok(html.includes("const BRAND='kamyhome'"), "đổi BRAND là mất cài đặt, bản nháp đang lưu trên máy người dùng");
  } finally { await s.stop(); }
  for (const f of ["login.html", "viec.html"]) { const x = fs.readFileSync(new URL("../local/" + f, import.meta.url), "utf8"); assert.match(x, /<title>KAMY – /, f); assert.ok(!/kamy<b>home/i.test(x), f); }
});

test("GET / chèn kamy-shim.js trước thẻ <script> đầu tiên", async () => {
  const html = await trang();
  const i = html.indexOf('<script src="/kamy-shim.js"></script>');
  assert.ok(i > 0);
  assert.equal(html.indexOf("<script>"), html.indexOf("<script>", i));
});

test("GET / sửa ngoặc @media(max-width:520px) của prototype để CSS chung có hiệu lực trên máy tính", async () => {
  const html = await trang();
  assert.ok(html.includes("#back span{font-size:14px}}\n.kq{"), "đóng @media ngay sau dòng 51");
  assert.ok(html.includes("#sh2 [data-back]{color:var(--ac);background:var(--acs);border:2px solid var(--ac);font-weight:800}\n#stat{"), "bỏ ngoặc thừa cuối dòng 66");
  assert.ok(html.includes("APP_LINK=location.origin+'/';"), "link trỏ về domain đang chạy");
});

test("GET /healthz trả ok và số bản ghi", async () => {
  const r = await fetch(BASE + "/healthz");
  assert.equal(r.status, 200);
  const b = await r.json();
  assert.equal(b.ok, true);
  assert.equal(b.store, "file");
  assert.equal(typeof b.docs, "number");
  assert.equal(typeof b.uptimeS, "number");
});

test("GET / áp đủ các nhóm HTML_FIXES và chèn kamy-patch.js trước </body>", async () => {
  const html = await trang();
  assert.ok(html.includes("window.KPAPP={get isOwn(){return isOwn}"), "mở cửa đọc biến app cho kamy-patch.js");
  assert.ok(html.includes("if(ch[k]<0&&dv<0&&!opt.neg)short.push("), "tồn âm vẫn cho phiếu làm tồn tăng");
  assert.ok(html.includes("const kpR=cnt?await kpNegReason(code,lines,p):{r:''};if(!kpR)return;"), "kiểm kê hỏi lý do khi sửa ô âm");
  assert.ok(html.includes("await kpAdjMove(kpR,{type:'adj'"), "phiếu kiểm kê ghi theo lý do");
  assert.ok(html.includes("const otCan=()=>(isOwn||R('f_edit'))&&(otCanP()||otCanM());"), "tồn đầu kỳ chỉ chủ shop hoặc người được ủy quyền");
  assert.ok(html.includes("return kpXf.create(BS,L);") && html.includes("const BK_COLS=['transfers',"), "chuyển hàng hai bên (cả nhóm chuyen_hang đã khớp)");
  assert.ok(html.includes("r.tr=kpXf.value();"), "hàng đang chuyển tính vào Vốn thực tế (cả nhóm dang_chuyen đã khớp)");
  assert.ok(html.includes("money(sv+mv+invAll+tr+br+fab+wip)"), "hàng đang chuyển tính vào tổng tài sản (cả nhóm dang_chuyen_tai_san đã khớp)");
  assert.match(html, /<script src="\/kamy-patch.js"><\/script>\n<script src="\/kamy-chinhanh.js"><\/script>\n<script src="\/kamy-chuyen.js"><\/script>\n<script src="\/kamy-suaphieu.js"><\/script>\n<script src="\/kamy-phieu.js"><\/script>\n<script src="\/kamy-ban.js"><\/script>\n<script src="\/kamy-cong.js"><\/script>\n<script src="\/kamy-phieucat.js"><\/script>\n<script src="\/kamy-trung.js"><\/script>\n<script src="\/kamy-yard.js"><\/script>\n<script src="\/kamy-dauky.js"><\/script>\n<script src="\/kamy-tonexcel.js"><\/script>\n<script src="\/kamy-ungluong.js"><\/script>\n<script src="\/kamy-excel.js"><\/script>\n<script src="\/kamy-thanhtoan.js"><\/script>\n<script src="\/kamy-luong.js"><\/script>\n<script src="\/kamy-theovai.js"><\/script>\n<script src="\/kamy-nvlgiao.js"><\/script>\n<script src="\/kamy-goiy.js"><\/script>\n<script src="\/kamy-xoa.js"><\/script>\n<script src="\/kamy-ketso.js"><\/script>\n<script src="\/kamy-chung.js"><\/script>\n<script src="\/kamy-vanchuyen.js"><\/script>\n<script src="\/kamy-nhapvai.js"><\/script>\n<script src="\/kamy-vitri.js"><\/script>\n<script src="\/kamy-gia.js"><\/script>\n<script src="\/kamy-vaima.js"><\/script>\n<script src="\/kamy-tong.js"><\/script>\n<script src="\/kamy-congdoan.js"><\/script>\n<script src="\/kamy-taoma.js"><\/script>\n<script src="\/kamy-nhomnvl.js"><\/script>\n<script src="\/kamy-tygia.js"><\/script>\n<script src="\/kamy-giaohang.js"><\/script>\n<script src="\/kamy-doichieu.js"><\/script>\n<script src="\/kamy-timnhanh.js"><\/script>\n<script src="\/kamy-cuahang.js"><\/script>\n<script src="\/kamy-tem.js"><\/script>\n<script src="\/kamy-kenhban.js"><\/script>\n<script src="\/kamy-mauthem.js"><\/script>\n<script src="\/kamy-nhapkho.js"><\/script>\n<script src="\/kamy-banvl.js"><\/script>\n<script src="\/kamy-chonma.js"><\/script>\n<script src="\/kamy-sotien.js"><\/script>\n<script src="\/kamy-banphim.js"><\/script>\n<script src="\/kamy-donhang.js"><\/script>\n<script src="\/kamy-xoathu.js"><\/script>\n<\/body>/);
  assert.equal(html.split("<script src=\"/kamy-patch.js\">").length, 2);
  assert.ok(html.includes("let nc=ca.set>=0?ca.set:c0;") && html.includes("kpOt.fix(CA,{...m,lines:[]},m.lines||[]);"), "giá vốn khi sửa phiếu nhập (cả nhóm gia_von_sua_phieu đã khớp)");
  assert.ok(html.includes("...(NWK?{nw:1}:{})") && html.includes("kpCong.rate(d)") && !html.includes("(tính 0 đ). Vẫn lưu"), "bắt buộc giá (cả nhóm bat_buoc_gia đã khớp)");
  assert.ok(html.includes("window.kpUl?.calc?.(EXS)") && html.includes("window.KPULA="), "ứng lương (cả nhóm ung_luong đã khớp)");
  assert.ok(html.includes("window.KPTVA=") && html.includes('data-tvs="ton"'), "Theo dõi vải (cả nhóm theo_vai đã khớp)");
  assert.ok(html.includes("ST={...ST,[me]:KPME.rec}") && html.includes("Ô có dấu ☑ là mục <b>đang ẩn</b>"), "quyền đúng ngay lúc mở app (cả nhóm quyen_tu_dau đã khớp)");
  assert.ok(html.includes("r.owe=r.nccH+r.nccM+r.xuong+r.khDu+r.vc+r.sl;") && html.includes("get SHIP(){return SHIP}"), "phí vận chuyển còn nợ vào Shop còn nợ (cả nhóm van_chuyen đã khớp)");
  assert.ok(html.includes("const k=br||'main';return (id,p)=>") && html.includes("get PTX(){return PTX}") && html.includes("khách cả shop đang nợ"), "khách theo nơi, dùng chung (cả nhóm dung_chung đã khớp)");
  const ch = await (await fetch(BASE + "/kamy-chung.js")).text();
  assert.ok(ch.includes("function usableAt") === false && ch.includes("const usableAt") && ch.includes("window.kpChung"), "kamy-chung.js có luật ghép từ share.mjs");
  const vc = await (await fetch(BASE + "/kamy-vanchuyen.js")).text();
  assert.ok(vc.includes("function carStat(") && vc.includes("window.kpVc"), "kamy-vanchuyen.js có luật công nợ ghép từ vanchuyen.mjs");
  assert.ok(html.includes("window.KPTN={get pv()") && html.includes("kpTn.send(t,") && html.includes("kpTn.btns(m.kt)") && html.includes("kpTn.msg(m.text)"), "nút tìm nhanh trong khung trò chuyện (cả nhóm tim_nhanh đã khớp)");
  const tn = await (await fetch(BASE + "/kamy-timnhanh.js")).text();
  assert.ok(tn.includes("function build(") && !/^export /m.test(tn) && tn.includes("window.kpTn"), "kamy-timnhanh.js có luật ghép từ timnhanh.mjs");
  const js = await fetch(BASE + "/kamy-patch.js");
  assert.equal(js.status, 200);
  assert.match(await js.text(), /kpNegReason/);
});

test("AI tắt: lệnh ghim và nút đính kèm vẫn hiện, gõ chữ thường không bị đẩy sang AI", async () => {
  const html = await trang();
  assert.ok(html.includes("claude.use('sample_tay')"), "app nhận AI thay thế của shim (cả nhóm ai_tat_van_hien đã khớp)");
  assert.ok(!html.includes("if(sample&&t.split("), "không còn chỗ đẩy chữ gõ tay sang AI khi AI tắt");
  assert.ok(html.includes("if(sample.off)return aiCommand((editing?"), "form tạo, sửa mã mở bảng có ảnh và chỗ dán kết quả");
  // Dịch vụ sample_tay trong shim: luôn báo rate_limited để app mở bảng "Nhờ app AI khác"; AI thật vẫn tắt.
  const el = { addEventListener() {}, appendChild() {}, style: {}, dataset: {}, classList: { add() {} } };
  const win = { addEventListener() {} };
  const ctx = vm.createContext({
    window: win, crypto, console, setTimeout, clearTimeout, location: { reload() {} }, navigator: {}, Event: class {},
    document: { ...el, createElement: () => ({ ...el }), body: el, head: el, documentElement: el, querySelector: () => null, readyState: "complete" },
    EventSource: class { addEventListener() {} close() {} },
    fetch: async () => ({ ok: true, status: 200, json: async () => ({ uid: "u", email: "", name: "", owner: true, member: true, demo: true }) }),
  });
  vm.runInContext(await (await fetch(BASE + "/kamy-shim.js")).text(), ctx);
  assert.equal(await win.claude.use("sample"), null);
  const s = await win.claude.use("sample_tay");
  await assert.rejects(() => s([]), { code: "rate_limited" });
  await assert.rejects(() => s.json("x"), { code: "rate_limited" });
  assert.equal((await s.limits()).images, true);
});

test("lịch sử thay đổi: ghi thêm/sửa/xóa kèm người làm, nút bấm, số cũ → mới; bỏ bảng ghi tự động", async () => {
  const act = { id: "act1", btn: "Lưu số tồn", ctx: "Kiểm kê, đếm lại số tồn H1" };
  await post("/api/set", { c: "products", id: "H1", data: { code: "H1", price: 100, stock: { "Đen__S": -8 } }, act });
  await post("/api/update", { c: "products", id: "H1", data: { stock: { "Đen__S": 0 }, updatedAt: 5 }, act });
  await post("/api/update", { c: "products", id: "H1", data: { updatedAt: 6 } }); // chỉ đổi dấu thời gian: không ghi
  await post("/api/set", { c: "reads", id: "demo-owner", data: { chat: 1 } }); // bảng tự động: không ghi
  await post("/api/delete", { c: "products", id: "H1", bulk: true, act: { id: "act2", btn: "Xóa mã", ctx: "" } });
  const r = await fetch(BASE + "/api/audit?from=0");
  assert.equal(r.status, 200);
  const L = (await r.json()).items.filter((e) => e.c === "products" && e.id === "H1");
  assert.deepEqual(L.map((e) => e.op), ["del", "edit", "add"], "mới nhất trước, bỏ lần chỉ đổi updatedAt");
  const ed = L[1];
  assert.deepEqual(ed.ch, [["stock.Đen__S", "-8", "0"]]);
  assert.equal(ed.btn, "Lưu số tồn");
  assert.equal(ed.act, "act1");
  assert.equal(ed.name, "Chủ shop", "bản demo không đăng nhập: ghi là chủ shop");
  assert.equal(L[0].old.includes('"H1"'), true, "xóa giữ bản cũ");
  const all = (await (await fetch(BASE + "/api/audit?from=0")).json()).items;
  assert.ok(!all.some((e) => e.c === "reads"));
  assert.equal((await snapshot()).audit, undefined, "lịch sử không gửi xuống trình duyệt trong snapshot");
  assert.equal((await post("/api/set", { c: "audit", id: "x", data: { a: 1 } })).status, 403, "không ai ghi tay vào lịch sử");
});

test("set merge giữ trường cũ", async () => {
  await post("/api/set", { c: "products", id: "A1", data: { code: "A1", price: 1 } });
  await post("/api/set", { c: "products", id: "A1", data: { name: "Áo" }, merge: true });
  assert.deepEqual((await snapshot()).products.A1, { code: "A1", price: 1, name: "Áo" });
});

test("update bản ghi chưa có trả 404 not-found, không tạo mới", async () => {
  const r = await post("/api/update", { c: "moves", id: "khong-co", data: { note: "x" } });
  assert.equal(r.status, 404);
  assert.equal(r.body.error, "not-found");
  assert.equal((await snapshot()).moves?.["khong-co"], undefined);
});

test("update trộn nông, hai lần sửa hai trường đều còn", async () => {
  await post("/api/set", { c: "partners", id: "P1", data: { name: "Lan", phone: "" } });
  await post("/api/update", { c: "partners", id: "P1", data: { phone: "0909" } });
  await post("/api/update", { c: "partners", id: "P1", data: { note: "VIP" } });
  assert.deepEqual((await snapshot()).partners.P1, { name: "Lan", phone: "0909", note: "VIP" });
});

test("acquire: holder khác bị từ chối khi khóa còn hạn, cùng holder thì được", async () => {
  const a = await post("/api/acquire", { c: "products", id: "A1", holder: "m1", ttlMs: 3000 });
  const b = await post("/api/acquire", { c: "products", id: "A1", holder: "m2", ttlMs: 3000 });
  const c = await post("/api/acquire", { c: "products", id: "A1", holder: "m1", ttlMs: 3000 });
  assert.deepEqual([a.body.acquired, b.body.acquired, c.body.acquired], [true, false, true]);
});

test("import-json nạp 2 lần vẫn đúng số bản ghi, bỏ secure và pin", () => {
  const dir = tmpDir("kamyhome-imp-");
  const f = path.join(dir, "x.json");
  fs.writeFileSync(f, JSON.stringify({ v: 1, kind: "full-export", cols: {
    products: [{ id: "P9", data: { code: "P9" } }, { id: "P8", data: { code: "P8" } }],
    settings: [{ id: "expmulti", data: { emps: [], cats: [], wd: 26 } }],
    secure: [{ id: "owner", data: { hash: "x" } }], pin: [{ id: "x", data: {} }],
  }, counts: { products: 2, settings: 1 } }));
  const env = { ...process.env, KAMY_DB: "file", KAMY_DATA_DIR: dir };
  const imp = path.join(ROOT, "local", "import-json.mjs");
  execFileSync(process.execPath, [imp, f], { env });
  execFileSync(process.execPath, [imp, f], { env });
  const db = path.join(dir, "db");
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(path.join(db, "products.json")))).sort(), ["P8", "P9"]);
  assert.ok(fs.existsSync(path.join(db, "settings.json")));
  assert.ok(!fs.existsSync(path.join(db, "secure.json")));
  assert.ok(!fs.existsSync(path.join(db, "pin.json")));
});

test("ảnh cũ có trong legacy thì phục vụ được", async () => {
  const leg = path.join(srv.dir, "assets", "legacy");
  fs.mkdirSync(leg, { recursive: true });
  fs.writeFileSync(path.join(leg, "abc123.jpg"), Buffer.from([0xff, 0xd8, 0xff]));
  const r = await fetch(BASE + "/_blob/abc123");
  assert.equal(r.status, 200);
  assert.equal(r.headers.get("content-type"), "image/jpeg");
  assert.equal(Buffer.from(await r.arrayBuffer()).length, 3);
});

test("id ảnh có .. bị từ chối", async () => {
  for (const id of ["..%2Fdb%2Fproducts", "..%2F..%2Fusers", "a%2Fb", "abc123%00"]) assert.equal((await fetch(BASE + "/_blob/" + id)).status, 404, id);
});

test("import-assets chép ảnh vào legacy và báo ảnh còn thiếu", () => {
  const src = tmpDir("kamyhome-img-"), dir = tmpDir("kamyhome-imp-");
  fs.writeFileSync(path.join(src, "img1.png"), "p");
  fs.writeFileSync(path.join(src, "ghi chu.txt"), "bỏ qua");
  const exp = path.join(src, "export.json");
  fs.writeFileSync(exp, JSON.stringify({ v: 1, kind: "full-export", cols: {}, assets: [{ id: "img1" }, { id: "img2" }] }));
  const out = execFileSync(process.execPath, [path.join(ROOT, "local", "import-assets.mjs"), src, exp],
    { env: { ...process.env, KAMY_DATA_DIR: dir }, encoding: "utf8" });
  assert.deepEqual(fs.readdirSync(path.join(dir, "assets", "legacy")), ["img1.png"]);
  assert.match(out, /img2/);
  assert.doesNotMatch(out.split("\n").filter((l) => /thiếu/i.test(l) || l.startsWith("  ")).join("\n"), /img1/);
});

test("GET / thay APP_LINK bằng domain đang chạy", async () => {
  const html = await trang();
  assert.ok(html.includes("APP_LINK=location.origin+'/';"));
  assert.ok(!html.includes("claude.ai/artifact/8sZ8msMPF8iMwgZU3EdNkr"));
});
