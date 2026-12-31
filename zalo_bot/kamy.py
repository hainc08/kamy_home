"""Tra giá lẻ, màu, size còn hàng trên kamy_home (API chỉ đọc GET /api/bot/hang)."""
import logging
import os

import requests

log = logging.getLogger("bot")

LOI = {"ok": False, "loi": "Chưa tra được hàng. Nói em chưa tra được và gọi chuyen_nhan_vien, không đoán."}


def _env(ten):
    return os.getenv(ten, "").strip()


def co_kamy():
    return _env("KAMY_URL").startswith("https://") and bool(_env("KAMY_BOT_TOKEN"))


def tra_hang(ma="", tim=""):
    """Trả {"ok": True, "items": [...], "them": bool} hoặc {"ok": False, "loi": str}. Có mã thì bỏ qua tim."""
    ma, tim = str(ma or "").strip(), str(tim or "").strip()
    if not ma and not tim:
        return {"ok": False, "loi": "Thiếu mã hoặc tên hàng, hãy hỏi lại khách."}
    for _ in range(2):  # lỗi mạng hoặc 5xx thử lại đúng một lần
        try:
            r = requests.get(
                _env("KAMY_URL").rstrip("/") + "/api/bot/hang",
                params={"ma": ma} if ma else {"tim": tim},
                headers={"Authorization": "Bearer " + _env("KAMY_BOT_TOKEN")},
                timeout=20,
                allow_redirects=False,  # không mang khóa sang địa chỉ khác
            )
        except (requests.RequestException, ValueError) as e:  # chỉ ghi tên lỗi, không ghi khóa
            log.warning("kamy_home: %s", type(e).__name__)
            continue
        if r.status_code == 200:
            return _doc(r)
        log.warning("kamy_home: HTTP %s", r.status_code)
        if r.status_code < 500:
            break
    return dict(LOI)


def _vong_thieu(so_do):
    """'vòng mông (size S, M)' cho các vòng chưa có số."""
    phan = []
    for khoa, ten in (("bungCaVong", "vòng bụng"), ("mongCaVong", "vòng mông")):
        size = [str(d.get("size")) for d in so_do if not d.get(khoa)]
        if size:
            phan.append(f"{ten} (size {', '.join(size)})")
    return "; ".join(phan)


def _doc(r):
    try:
        kq = r.json()
        items = [dict(x) for x in kq["items"]]
        for x in items:
            if not x["gia"]:
                x["luu_y"] = "Chưa có giá, chuyển nhân viên"
            if not x.get("soDo"):  # chỉ dặn trong lời nhắc thì AI vẫn có lúc lấy bảng chung (hỏi AI thật 30/12/2026)
                x["luu_y_so_do"] = "Chưa có vòng bụng, vòng mông của mã này, không lấy bảng số đo chung. Khách hỏi thì coi là thiếu thông tin, gọi chuyen_nhan_vien"
            else:
                thieu = _vong_thieu(x["soDo"])
                if thieu:  # không dặn thì AI trả lời vòng có số rồi lờ vòng thiếu đi
                    x["luu_y_so_do"] = f"Chưa có {thieu}. Khách hỏi tới thì phải nói rõ là em chưa có thông tin này, gọi chuyen_nhan_vien, rồi hẹn báo lại; không được bỏ qua"
                x["luu_y_chon_size"] = "Khách đưa eo, mông, cân nặng, chiều cao để hỏi mặc size nào: câu trả lời phải đọc cả vòng của tất cả các size trong soDo cho khách tự so, không chọn size hộ (trừ khi mục Bảng size của shop có cách chọn), kể cả khi đã gọi chuyen_nhan_vien"
        return {"ok": True, "items": items, "them": bool(kq.get("them"))}
    except (ValueError, KeyError, TypeError, AttributeError):
        log.error("kamy_home: phản hồi sai định dạng")
        return dict(LOI)
