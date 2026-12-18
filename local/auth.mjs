// Băm mật khẩu: dùng chung cho server và lệnh đặt lại mật khẩu.
import crypto from "node:crypto";

export const hashPw = (pw, salt) => crypto.scryptSync(String(pw), salt, 32).toString("hex");
