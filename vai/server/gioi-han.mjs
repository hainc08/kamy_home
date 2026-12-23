// Giới hạn số lần thử sai (đăng nhập, PIN): `max` lần sai trong `windowMs` → khóa khóa đó `lockMs`.
// Nằm trong bộ nhớ: khởi động lại server là mở khóa.
export function makeLimiter({ max = 5, windowMs = 15 * 60e3, lockMs = 15 * 60e3, now = Date.now } = {}) {
  const m = new Map(); // key -> { fails: number[], until: number }
  const get = (k) => {
    let e = m.get(k);
    if (!e) m.set(k, (e = { fails: [], until: 0 }));
    return e;
  };
  return {
    /** Số ms còn bị khóa, 0 = không khóa. */
    blocked(k) {
      const e = m.get(k);
      if (!e || !e.until) return 0;
      const left = e.until - now();
      if (left > 0) return left;
      m.delete(k);
      return 0;
    },
    fail(k) {
      const t = now(), e = get(k);
      if (e.until > t) return;
      e.until = 0;
      e.fails = e.fails.filter((x) => t - x < windowMs);
      e.fails.push(t);
      if (e.fails.length >= max) { e.until = t + lockMs; e.fails = []; }
    },
    reset(k) { m.delete(k); },
    /** Mở mọi khóa có tên bắt đầu bằng `p`. */
    resetPrefix(p) { for (const k of m.keys()) if (k.startsWith(p)) m.delete(k); },
  };
}
