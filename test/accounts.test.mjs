// Luật tài khoản (local/accounts.mjs): tên, mật khẩu, quyền, chuyển tài khoản email cũ.
import { test } from "node:test";
import assert from "node:assert/strict";
import { migrateAccounts, cleanRights, checkUser, checkEmail, checkPw } from "../local/accounts.mjs";

const U = (uid, name = "") => ({ uid, name, salt: "s", hash: "h" });

test("chuyển tài khoản cũ: tên là phần trước @, Admin giữ tên gốc, trùng thì thêm số, giữ quyền", () => {
  const r = migrateAccounts({
    users: { "chu@nv.vn": U("n1", "NV"), "chu@shop.vn": U("o1", "Chủ"), "thu.kho+a@x.vn": U("n2"), "ql@x.vn": U("n3"), "cu@x.vn": U("n4"), "moi@x.vn": U("n5"), "u:abc": U("n6") },
    docs: { staff: { n1: { rights: { s_out: true } }, n2: { rights: { s_in: true } }, n3: { rights: { a_staff: true } } }, invites: { "moi@x.vn": { rights: { s_out: true, k_view: true } } } },
    ownerEmails: ["chu@shop.vn"],
  });
  const A = r.accounts;
  assert.deepEqual([A.o1.user, A.o1.role, A.o1.email, A.o1.locked], ["chu", "admin", "chu@shop.vn", false]);
  assert.deepEqual([A.n1.user, A.n1.role], ["chu2", "sales"]);
  assert.deepEqual([A.n2.user, A.n2.role], ["thu.khoa", "stock"]);
  assert.equal(A.n3.role, "shop");
  assert.equal(A.n4.locked, true, "người đã bị xóa khỏi nhân viên không sống lại");
  assert.equal(A.n5.locked, false);
  assert.equal(r.staff.n5.rights.k_view, true, "quyền ở lời mời chép sang staff");
  assert.deepEqual(r.dropInvites, ["moi@x.vn"]);
  assert.equal(A.n6, undefined, "tài khoản kiểu mới không do bước này tạo");
});
test("chạy lại không đổi tài khoản đã có", () => {
  const r = migrateAccounts({ users: { "a@b.vn": U("x") }, docs: { accounts: { x: { user: "khac", role: "sales" } }, staff: { x: {} } }, ownerEmails: [] });
  assert.deepEqual(r.accounts, {});
});
test("quyền: bỏ khóa lạ, member không bao giờ có a_staff, shop luôn có", () => {
  assert.equal(cleanRights("sales", { a_staff: true, s_out: true, la: true }).a_staff, false);
  assert.ok(!("la" in cleanRights("sales", { la: true })));
  assert.equal(cleanRights("shop").a_staff, true);
  assert.equal(cleanRights("stock").p_cost, false);
  assert.equal(cleanRights("stock").m_edit, true);
  assert.equal(cleanRights("sales").s_in, false);
});
test("tên, email, mật khẩu hợp lệ", () => {
  for (const x of ["nv_cat", "tmn.haimv", "a1"]) assert.equal(checkUser(x), "", x);
  for (const x of ["a", "nv cat", "a@b.vn", "thợ", "_x", "x".repeat(33), ""]) assert.ok(checkUser(x), x);
  assert.equal(checkEmail("a@b.vn"), ""); assert.ok(checkEmail("a@b"));
  assert.ok(checkPw("12345", "x")); assert.ok(checkPw("nv_cat1", "nv_cat1")); assert.equal(checkPw("abcdef", "x"), "");
});
