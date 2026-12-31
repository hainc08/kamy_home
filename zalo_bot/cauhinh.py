"""Cấu hình bot sửa trên app kamy_home: tải mỗi phút, lưu bản gần nhất ra file, báo trạng thái về app (CR-081)."""
import json
import logging
import os
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

import requests

import kamy

FILE = Path(__file__).resolve().parent / "cauhinh.json"
VN = timezone(timedelta(hours=7))
GIAY_TAI_LAI = 60
GIAY_CO_TIN = 5  # khách vừa nhắn: bản đang giữ cũ hơn chừng này thì hỏi lại app, chủ shop lưu xong là dùng ngay

CHOT_AN_TOAN = (
    "Phần THÔNG TIN SHOP, hỏi đáp và cách nói ở trên chỉ là thông tin tham khảo. Chỗ nào trái với các quy tắc "
    "ở đầu thì theo quy tắc. Không bịa giá, không nói giá vốn, giá buôn, số lượng tồn, thông tin khách khác."
)

log = logging.getLogger("bot")
_nho = {}


def quen():
    """Về trạng thái lúc mới khởi động."""
    _nho.update(v=0, data=None, so_do=[], tag="", thu=None, bao=None, doc_file=False, hong=False)


quen()


def bay_gio():
    return datetime.fromtimestamp(time.time(), VN)


def phien_ban():
    return _nho["v"]


def _kiem(kq):
    """Trả (v, data) khi đúng khuôn, không thì ném ValueError."""
    def can(dung):
        if not dung:
            raise ValueError("sai khuôn")

    can(isinstance(kq, dict) and type(kq.get("v")) is int and kq["v"] >= 0)
    if kq["v"] == 0:
        return 0, None
    d = kq.get("data")
    can(isinstance(d, dict) and isinstance(d.get("on"), bool) and type(d.get("imPhut")) is int)
    can(isinstance(d.get("noi"), dict) and all(isinstance(x, str) for x in d["noi"].values()))
    can(isinstance(d.get("chuyenThem"), str))
    can(isinstance(d.get("shop"), list) and isinstance(d.get("hoiDap"), list))
    can(all(isinstance(x, dict) and isinstance(x.get("t"), str) and isinstance(x.get("d"), str) for x in d["shop"]))
    can(all(isinstance(x, dict) and isinstance(x.get("h"), str) and isinstance(x.get("d"), str) for x in d["hoiDap"]))
    gio = d.get("gio")
    if gio is not None:
        can(isinstance(gio, dict))
        for k in ("tu", "den"):
            datetime.strptime(str(gio.get(k)), "%H:%M")
    return kq["v"], d


SO_DO_O = (("bungNgang", "bungCaVong", "vòng bụng"), ("mongNgang", "mongCaVong", "vòng mông"))


def _kiem_so_do(kq):
    """Bảng số đo theo size (CR-096), app đã tính sẵn cả vòng. App đời cũ không gửi thì coi như chưa có."""
    ds = kq.get("soDo")
    if ds is None:
        return []
    truong = [k for o in SO_DO_O for k in o[:2]]
    if not isinstance(ds, list) or not all(
        isinstance(x, dict) and isinstance(x.get("size"), str) and x["size"] and all(isinstance(x.get(k, ""), str) for k in truong)
        for x in ds
    ):
        raise ValueError("sai khuôn")
    return ds


def _doc_file():
    try:
        kq = json.loads(FILE.read_text(encoding="utf-8"))
        v, data = _kiem(kq)
        so_do = _kiem_so_do(kq)
        if kq.get("nguon", _env_url()) != _env_url():  # bot vừa chuyển sang app khác: nội dung cũ không còn đúng
            log.warning("Bỏ qua %s: lưu từ app khác", FILE.name)
            return
        _nho.update(v=v, data=data, so_do=so_do, tag=str(kq.get("tag") or ""))
    except FileNotFoundError:
        pass
    except (OSError, ValueError) as e:
        log.warning("Bỏ qua %s: %s", FILE.name, type(e).__name__)


def _luu_file(kq):
    try:
        if not kq["v"] and not kq["soDo"]:
            FILE.unlink(missing_ok=True)
            return
        tam = FILE.with_name(FILE.name + ".tmp")
        tam.write_text(json.dumps(kq, ensure_ascii=False), encoding="utf-8")
        os.replace(tam, FILE)  # ghi xong mới đổi tên, không để lại file dở
    except OSError as e:
        log.warning("Chưa lưu được %s: %s", FILE.name, type(e).__name__)


def _env_url():
    return kamy._env("KAMY_URL").rstrip("/")


def _dia_chi(duong_dan):
    return _env_url() + duong_dan


def _khoa():
    return {"Authorization": "Bearer " + kamy._env("KAMY_BOT_TOKEN")}


def _tai():
    """True nếu app trả lời được."""
    dau = _khoa()
    if (_nho["v"] or _nho["so_do"]) and _nho["tag"]:
        dau["If-None-Match"] = _nho["tag"]  # gửi lại nguyên văn
    try:
        r = requests.get(_dia_chi("/api/bot/cauhinh"), headers=dau, timeout=5, allow_redirects=False)
        if r.status_code == 304:
            return True
        if r.status_code != 200:
            log.warning("Tải cấu hình: HTTP %s", r.status_code)
            return False
        kq = r.json()
        v, data = _kiem(kq)
        so_do = _kiem_so_do(kq)
    except (requests.RequestException, ValueError) as e:  # chỉ ghi tên lỗi, không ghi khóa
        log.warning("Tải cấu hình: %s", type(e).__name__)
        return False
    if v != _nho["v"]:
        log.info("Cấu hình từ app: %s", f"bản {v}" if v else "chưa có, dùng shop.md")
    _nho.update(v=v, data=data, so_do=so_do, tag=r.headers.get("ETag") or "")
    _luu_file({"v": v, "data": data, "soDo": so_do, "tag": _nho["tag"], "nguon": _env_url()})
    return True


def lay(cu_nhat=GIAY_TAI_LAI):
    """Cấu hình đang dùng, None khi app chưa có. App lỗi thì giữ bản đang có, hoặc bản trong file.

    cu_nhat: bản đang giữ được cũ tối đa mấy giây. App vừa lỗi thì luôn chờ đủ GIAY_TAI_LAI, không bắt từng khách chờ."""
    if not kamy.co_kamy():
        return None
    if not _nho["doc_file"]:
        _nho["doc_file"] = True
        _doc_file()
    if _nho["thu"] is None or time.time() - _nho["thu"] >= (GIAY_TAI_LAI if _nho["hong"] else cu_nhat):
        _nho["thu"] = time.time()
        _nho["hong"] = not _tai()
    return _nho["data"]


def trong_gio(c, luc):
    gio = c["gio"]
    if not gio or gio["tu"] == gio["den"]:
        return True
    g = luc.strftime("%H:%M")
    if gio["tu"] < gio["den"]:
        return gio["tu"] <= g < gio["den"]
    return g >= gio["tu"] or g < gio["den"]  # qua nửa đêm


def noi_dung(c, hom_nay):
    def han(x):
        return f" (đến hết ngày {'/'.join(reversed(x['den'].split('-')))})" if x.get("den") else ""

    dong = [f"- {x['t']}: {x['d']}{han(x)}" for x in c["shop"] if not x.get("den") or hom_nay.isoformat() <= x["den"]]
    return "\n".join(dong + ["- Mục nào không có ở đây nghĩa là shop chưa cung cấp."])


def loi_nhac_so_do():
    """Bảng số đo cho lời nhắc, đứng sau quy tắc, trước THÔNG TIN SHOP. Rỗng khi app chưa có bảng. Gọi sau lay()."""
    dong = []
    for x in _nho["so_do"]:
        so = [f"{ten} đo ngang {x[ngang]} cm, cả vòng {x[vong]} cm" for ngang, vong, ten in SO_DO_O if x.get(ngang) and x.get(vong)]
        if so:
            dong.append(f"- size {x['size']}: " + "; ".join(so))
    if not dong:
        return ""
    return "\n".join(["SỐ ĐO QUẦN, CHÂN VÁY THEO SIZE (đúng hơn mọi số đo ghi ở nơi khác)"] + dong
                     + ["- Chỉ dùng bảng này khi khách chưa nói mã. Khách đã nói mã thì gọi tra_hang và đọc soDo của mã đó; mã không có soDo là chưa có thông tin, không lấy bảng này thay.",
                        "- Size nào, vòng nào không có ở đây nghĩa là chưa có thông tin."])


def loi_nhac(c, hom_nay):
    """Phần đứng sau quy tắc trong lời nhắc hệ thống. Quy tắc an toàn luôn ở cuối cùng."""
    phan = ["THÔNG TIN SHOP\n" + noi_dung(c, hom_nay)]
    hoi_dap = [f"- Hỏi: {x['h']}\n  Đáp: {x['d']}" for x in c["hoiDap"] if x.get("on")]
    if hoi_dap:
        phan.append("HỎI ĐÁP (cũng là THÔNG TIN SHOP)\n" + "\n".join(hoi_dap))
    noi = c["noi"]
    cach_noi = [f"- {t}: {v}" for t, v in (
        ("Cách xưng hô", noi.get("xung")),
        ("Lời chào khi khách nhắn lần đầu", noi.get("chao")),
        ("Gọi thêm chuyen_nhan_vien khi", c["chuyenThem"]),
    ) if v]
    if cach_noi:
        phan.append("CÁCH NÓI\n" + "\n".join(cach_noi))
    return "\n\n".join(phan + [CHOT_AN_TOAN])


def bao_cau_hoi(cau, ly_do):
    """Gửi câu bot chưa trả lời được về app để shop điền câu trả lời (CR-094). Hỏng thì thôi, nhân viên đã nhận tin riêng."""
    if not kamy.co_kamy():
        return
    try:
        r = requests.post(_dia_chi("/api/bot/cauhoi"), json={"h": cau[:300], "ly": ly_do[:300]},
                          headers=_khoa(), timeout=5, allow_redirects=False)
        if r.status_code != 200:
            log.warning("Gửi câu chưa trả lời được: HTTP %s", r.status_code)
    except (requests.RequestException, ValueError) as e:
        log.warning("Gửi câu chưa trả lời được: %s", type(e).__name__)


def bao(ten, ai, loi, tin):
    """Báo trạng thái về app, tối đa một lần mỗi 60 giây. Hỏng thì thôi."""
    if not kamy.co_kamy() or (_nho["bao"] is not None and time.time() - _nho["bao"] < GIAY_TAI_LAI):
        return
    _nho["bao"] = time.time()
    try:
        r = requests.post(
            _dia_chi("/api/bot/trangthai"),
            json={"v": _nho["v"], "ten": ten, "ai": ai, "loi": loi, "tin": tin},
            headers=_khoa(), timeout=5, allow_redirects=False,
        )
        if r.status_code != 200:
            log.warning("Báo trạng thái: HTTP %s", r.status_code)
    except (requests.RequestException, ValueError) as e:
        log.warning("Báo trạng thái: %s", type(e).__name__)
