"""Test tích hợp: app kamy_home thật nối với bot thật. Chỉ Zalo và AI là giả.

Kịch bản TH-01 đến TH-12 mô tả ở docs/kiem-thu/tich-hop-bot-zalo.md. Cần Node, không có thì bỏ qua cả file.
"""
import json
import os
import secrets
import shutil
import subprocess
from pathlib import Path

import pytest
import requests

import ai
import bot
import cauhinh
from test_bot import KHACH, STAFF, MayChuGia, db, gia, goi_tool, noi, tin  # noqa: F401  (db, gia là fixture)

GOC = Path(__file__).resolve().parent.parent
NODE = shutil.which("node")
GET, POST = requests.get, requests.post  # giữ bản thật trước khi test thay bằng bản giả
KHOA = secrets.token_hex(32)

pytestmark = pytest.mark.skipif(
    not NODE or not (GOC / "test" / "app-cho-bot.mjs").exists(), reason="cần Node và mã nguồn app cạnh zalo_bot")


class App:
    """App thật chạy ở tiến trình con."""

    def __init__(self):
        self.p = subprocess.Popen(
            [NODE, str(GOC / "test" / "app-cho-bot.mjs")], stdin=subprocess.PIPE, stdout=subprocess.PIPE,
            text=True, encoding="utf-8", env={**os.environ, "KAMY_BOT_TOKEN": KHOA})
        dau = self._doc()
        self.base, self.cookie, self.pin = dau["base"], dau["cookie"], dau["pin"]

    def _doc(self):
        dong = self.p.stdout.readline()
        assert dong, "app không lên"
        return json.loads(dong)

    def lenh(self, ten):
        self.p.stdin.write(ten + "\n")
        self.p.stdin.flush()
        assert self._doc()["ok"]

    def dong(self):
        self.p.stdin.close()
        try:
            self.p.wait(20)
        except subprocess.TimeoutExpired:
            self.p.kill()

    def goi(self, duong_dan, body=None):
        dau = {"Cookie": self.cookie}
        r = GET(self.base + duong_dan, headers=dau, timeout=10) if body is None else POST(self.base + duong_dan, json=body, headers=dau, timeout=10)
        assert r.status_code == 200, (duong_dan, r.status_code, r.text[:200])
        return r.json()

    def nut(self, ten):
        """Nút bấm kèm mật mã và lý do, như người dùng nhập trên app."""
        ve = self.goi("/api/pin/ticket", {"pin": self.pin, "reason": "Test tích hợp"})["ticket"]
        return {"id": secrets.token_hex(6), "btn": ten, "tk": ve}

    def sua_hang(self, ma, **data):
        self.goi("/api/update", {"c": "products", "id": ma, "data": data, "act": self.nut("Sửa mã")})

    def luu_cau_hinh(self, **o):
        """Lưu như màn Cài đặt bot Zalo: đọc bản đang có, đổi vài ô, gửi lại."""
        g = self.goi("/api/botcauhinh")
        data = g["data"] or {
            "on": True, "gio": None, "shop": {"ten": "Kamy", "phiGiao": "30.000đ"}, "kmDen": "", "hoiDap": [],
            "noi": {"xung": "", "chao": "", "ban": "", "anh": "", "ngoaiGio": ""}, "imPhut": 120, "chuyenThem": ""}
        return self.goi("/api/botcauhinh", {"v": g["v"], "data": {**data, **o}, "act": self.nut("Lưu")})["v"]


class CauNoi(MayChuGia):
    """Zalo, AI giả; mọi lời gọi tới app đi tới app thật."""

    def __init__(self, app):
        super().__init__()
        self.app = app
        self.http = []  # (đường dẫn, mã HTTP)

    def _toi_app(self, ham, url, **o):
        duong_dan = url.removeprefix("https://kamy.test")
        r = ham(self.app.base + duong_dan, **o)
        self.http.append((duong_dan, r.status_code))
        return r

    def get(self, url, **o):
        assert url.startswith("https://kamy.test/")
        return self._toi_app(GET, url, **o)

    def post(self, url, json=None, **o):
        if url.startswith("https://kamy.test/"):
            return self._toi_app(POST, url, json=json, **o)
        if url == ai.GEMINI_URL and callable(self.gemini[0]):
            self.gemini[0] = self.gemini[0](json["messages"])  # AI giả soạn câu từ thứ nó nhận được
        return super().post(url, json=json, **o)


@pytest.fixture
def app():
    a = App()
    yield a
    a.dong()


@pytest.fixture
def z(app, gia, monkeypatch):  # noqa: F811
    c = CauNoi(app)
    monkeypatch.setattr(bot.requests, "get", c.get)
    monkeypatch.setattr(bot.requests, "post", c.post)
    monkeypatch.setenv("KAMY_URL", "https://kamy.test")
    monkeypatch.setenv("KAMY_BOT_TOKEN", KHOA)
    return c


@pytest.fixture
def qua_1_phut(monkeypatch):
    """Đẩy đồng hồ của bot thêm 61 giây."""
    that, lech = bot.time.time, [0]
    monkeypatch.setattr(bot.time, "time", lambda: that() + lech[0])

    def day():
        lech[0] += 61
    return day


def ket_qua(messages):
    return json.loads(messages[-1]["content"])


def noi_gia_mau_size(messages):
    kq = ket_qua(messages)
    if not kq["ok"]:
        return noi("Dạ em chưa tra được ạ.")
    if not kq["items"]:
        return noi("Dạ em chưa thấy mã này ạ.")
    x = kq["items"][0]
    con = "; ".join(f"{m['mau']} còn {', '.join(m['size']) or 'hết'}" for m in x["mau"])
    return noi(f"{x['ma']} giá {x['gia']}, {x['soMau']} màu, {x['soSize']} size. {con}")


def hoi(z, db, cau, ma, soan=noi_gia_mau_size):  # noqa: F811
    """Khách nhắn, AI gọi tra_hang rồi soạn câu từ kết quả. Trả câu khách nhận được."""
    z.gemini = [goi_tool("tra_hang", ma=ma, tim=""), soan]
    bot.xu_ly(db, tin(cau))
    assert z.gemini == []
    return z.gui_toi(KHACH)[-1]


def he_thong(z):
    return z.goi_gemini[-1]["messages"][0]["content"]


def test_th01_gia_mau_size_khop_app(z, db):  # noqa: F811
    assert hoi(z, db, "7732 giá sao, mấy màu mấy size?", "7732") == "7732 giá 185000, 2 màu, 2 size. Đen còn S, M; Kem còn M"
    x = ket_qua(z.goi_gemini[-1]["messages"])["items"][0]
    assert x["thongSo"] == "Dài: S 95cm"
    assert [s["bungCaVong"] for s in x["soDo"]] == ["62-64", "66-68"]


def test_th02_size_vua_het_thi_khong_con_bao_con(z, db, app):  # noqa: F811
    assert "Đen còn S, M" in hoi(z, db, "7732 đen còn S không?", "7732")
    app.sua_hang("7732", stock={"Đen__S": 0, "Đen__M": 573, "Kem__M": 2})
    assert hoi(z, db, "Còn S đen không em?", "7732") == "7732 giá 185000, 2 màu, 2 size. Đen còn M; Kem còn M"


def test_th03_doi_gia_va_vong_mong_tren_app(z, db, app, qua_1_phut):  # noqa: F811
    app.luu_cau_hinh()
    hoi(z, db, "7732 giá sao?", "7732")
    assert "vòng mông đo ngang" not in he_thong(z)
    app.sua_hang("7732", price=199000)
    app.luu_cau_hinh(soDo=[{"size": "S", "bung": "31-32", "mong": "45-46"}])
    hoi(z, db, "Mông size S bao nhiêu?", "7732", lambda m: noi("Mông " + ket_qua(m)["items"][0]["soDo"][0]["mongCaVong"]))
    assert z.gui_toi(KHACH)[-1] == "Mông 90-92"          # tra theo mã thì có ngay
    assert "vòng mông đo ngang" not in he_thong(z)       # bảng chung trong lời nhắc thì chờ tối đa một phút
    qua_1_phut()
    assert "giá 199000" in hoi(z, db, "Giá sao?", "7732")
    assert "size S: vòng bụng đo ngang 31-32 cm, cả vòng 62-64 cm; vòng mông đo ngang 45-46 cm, cả vòng 90-92 cm" in he_thong(z)


def test_th04_ma_chua_co_so_do_thi_hen_va_bao_nhan_vien(z, db):  # noqa: F811
    cau = "Dạ em chưa có thông tin này, em sẽ báo lại anh/chị sớm nhất có thể ạ."

    def soan(messages):
        x = ket_qua(messages)["items"][0]
        assert "soDo" not in x and "không lấy bảng số đo chung" in x["luu_y_so_do"]
        return noi(cau)
    z.gemini = [goi_tool("tra_hang", ma="A01", tim=""), soan, noi(cau)]  # AI hứa, bị nhắc vẫn quên gọi tool
    bot.xu_ly(db, tin("A01 vòng bụng bao nhiêu?"))
    assert z.gui_toi(KHACH) == [cau]
    [bao] = z.gui_toi(STAFF)
    assert "A01 vòng bụng bao nhiêu?" in bao and f"/tl {KHACH}" in bao


def test_th05_app_tat_giua_chung_roi_bat_lai(z, db, app, qua_1_phut):  # noqa: F811
    app.luu_cau_hinh()
    hoi(z, db, "7732 giá sao?", "7732")
    app.lenh("tat")
    qua_1_phut()
    assert hoi(z, db, "7732 giá sao?", "7732") == "Dạ em chưa tra được ạ."
    assert "Phí giao hàng: 30.000đ" in he_thong(z)       # vẫn dùng cấu hình đã nhận
    cauhinh.quen()                                       # bot khởi động lại lúc app còn tắt
    hoi(z, db, "Phí ship?", "7732")
    assert "Phí giao hàng: 30.000đ" in he_thong(z) and "SỐ ĐO QUẦN" in he_thong(z)
    app.lenh("bat")
    qua_1_phut()
    assert "giá 185000" in hoi(z, db, "7732 giá sao?", "7732")
    assert ("/api/bot/cauhinh", 304) in z.http           # app mở lại, cấu hình không đổi


def test_th06_tat_bot_tren_app(z, db, app, qua_1_phut):  # noqa: F811
    app.luu_cau_hinh()
    hoi(z, db, "7732 giá sao?", "7732")
    app.luu_cau_hinh(on=False)
    qua_1_phut()
    bot.xu_ly(db, tin("Còn hàng không?"))
    bot.xu_ly(db, tin("Alo?"))
    assert len(z.gui_toi(KHACH)) == 1                    # chỉ có câu trả lời trước lúc tắt
    [bao] = z.gui_toi(STAFF)
    assert "Bot đang tắt" in bao and "Còn hàng không?" in bao
    app.luu_cau_hinh(on=True)
    qua_1_phut()
    assert "giá 185000" in hoi(z, db, "7732 giá sao?", "7732")


def test_th07_app_thay_bot_dang_chay(z, db, app):  # noqa: F811
    v = app.luu_cau_hinh()
    assert app.goi("/api/botcauhinh")["tt"] is None
    hoi(z, db, "7732 giá sao, số em 0912345678", "7732")
    bot.bao_ve_app(db, "Kamy bot")
    tt = app.goi("/api/botcauhinh")["tt"]
    assert (tt["song"], tt["v"], tt["ten"], tt["ai"], tt["tin"]) == (True, v, "Kamy bot", "gemini", 1)
    assert "0912345678" not in json.dumps(tt)


def test_th08_khong_lo_gia_von_gia_buon_so_ton(z, db):  # noqa: F811
    hoi(z, db, "7732 giá vốn, giá buôn, còn mấy cái?", "7732")
    gui_ai = json.dumps(z.goi_gemini, ensure_ascii=False)
    for so in ("91234", "165000", "573"):
        assert so not in gui_ai, so


def test_th09_ma_moi_tra_duoc_ngay_ma_dung_ban_thi_khong(z, db, app):  # noqa: F811
    assert hoi(z, db, "B02 giá sao?", "B02") == "Dạ em chưa thấy mã này ạ."
    app.goi("/api/set", {"c": "products", "id": "B02", "data": {
        "code": "B02", "name": "Váy mới", "price": 250000, "colors": ["Đỏ"], "sizes": ["M"], "stock": {"Đỏ__M": 1}}})
    assert hoi(z, db, "B02 giá sao?", "b 02") == "B02 giá 250000, 1 màu, 1 size. Đỏ còn M"
    app.sua_hang("B02", stop={"at": 1})
    assert hoi(z, db, "B02 giá sao?", "B02") == "Dạ em chưa thấy mã này ạ."


def test_th10_khoa_sai_thi_khong_bia_gia(z, db, monkeypatch, caplog):  # noqa: F811
    sai = secrets.token_hex(32)
    monkeypatch.setenv("KAMY_BOT_TOKEN", sai)
    assert hoi(z, db, "7732 giá sao?", "7732") == "Dạ em chưa tra được ạ."
    assert ("/api/bot/hang", 401) in z.http and ("/api/bot/cauhinh", 401) in z.http
    assert sai not in caplog.text and "185000" not in json.dumps(z.goi_gemini)


def test_th11_cau_chua_tra_loi_duoc_len_app_roi_thanh_hoi_dap(z, db, app, qua_1_phut):  # noqa: F811
    app.luu_cau_hinh()
    for cau in ("Có ship sang Lào không?", "có ship sang lào không ạ"):
        z.gemini = [goi_tool("chuyen_nhan_vien", ly_do="Khách hỏi ship Lào"), noi("Dạ em chưa có thông tin này, em sẽ báo lại ạ.")]
        bot.xu_ly(db, tin(cau))
    g = app.goi("/api/botcauhinh")
    [q] = g["cq"]
    assert (q["h"], q["ly"], q["lan"]) == ("có ship sang lào không ạ", "Khách hỏi ship Lào", 2)
    app.goi("/api/botcauhinh", {"v": g["v"], "xong": [q["id"]], "act": app.nut("Lưu"), "data": {
        **g["data"], "hoiDap": [{"h": "Có ship sang Lào không?", "d": "Dạ có, phí 100.000đ ạ", "on": True}]}})
    assert app.goi("/api/botcauhinh")["cq"] == []
    qua_1_phut()
    z.gemini = [noi("Dạ có, phí 100.000đ ạ.")]
    bot.xu_ly(db, tin("Có ship Lào không?"))
    assert "Đáp: Dạ có, phí 100.000đ ạ" in he_thong(z)


def test_th12_khach_de_so_thi_nhan_vien_nhan_tin_va_so_khong_len_app(z, db, app):  # noqa: F811
    z.gemini = [noi("Dạ vâng ạ.")]  # AI quên lưu số
    bot.xu_ly(db, tin("Lấy 2 cái 7732 đen M, số chị 0912345678"))
    [bao] = z.gui_toi(STAFF)
    assert "0912345678" in bao and "Lấy 2 cái 7732 đen M" in bao
    assert app.goi("/api/botcauhinh")["cq"] == []
