"""Sinh test/bot-doi-chieu.json: kết quả của bot Python (zalo_bot/) để test bản Node (local/botluat.mjs) so lại (CR-120).

Chạy ở gốc repo:  python tools/bot-doi-chieu.py
Không đọc .env, bot.db, shop.md; không gọi mạng.
"""
import datetime
import json
import os
import sys
import unicodedata
from pathlib import Path

GOC = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(GOC / "zalo_bot"))
os.environ.update(KAMY_URL="https://kamy.test", KAMY_BOT_TOKEN="K" * 40, ZALO_BOT_TOKEN="x", GEMINI_API_KEY="x")

import ai  # noqa: E402
import bot  # noqa: E402
import cauhinh  # noqa: E402
import kamy  # noqa: E402

CAU = [
    "0912345678", "+84 912 345 678", "gọi 0912.345.678 nhé", "lấy 20 mét", "1500000", "sđt 0912-345-678", "84912345678", "090123456789012",
    "8517 giá sao?", "Hàng bị lỗi!", "Hàng bị lỗi em ơi", "Quần bị lỗi", "Quần bị rách", "7732, rách đường may", "Mã 7732 bị bung chỉ ở túi",
    "Mã 7732 bị bung chỉ", "7732 có hay bị bung chỉ không?", "7732 giặt có phai màu ko", "7732 có bị lỗi không ạ", "7732 giá sao",
    "mã 0301 bị ố", "mã 0301 số lượng nhiều", "mã 0301 có bị lỗi không", "mã 0301 đổi màu", "áo A01 loang màu rồi", "A01 bục chỉ", "xố 0301",
    "7732 bớt cho chị đi", "Bớt 20 nghìn nhé", "giảm giá cho chị", "7732 bị rách, giảm giá cho chị", "bớt cho chị, không thì cho gặp nhân viên",
    "A01 vòng bụng bao nhiêu", "150 được không", "Cho chị gặp nhân viên", "Gọi chị 0912345678", "bớt đi em", "rẻ hơn được không", "fix nhẹ nhé", "prefix 100",
    "Có ship sang Lào không?", "Có ship Lào không?", "Vòng mông 7732?", "Mã 7737? Gọi chị 0912345678", "giảm\u00a0giá\u00a0cho chị", "mã 7732\u00a0bị rách ",
    "Dạ em sẽ báo lại anh/chị sớm nhất có thể ạ.", "Dạ em sẽ báo anh/chị sớm nhất có thể ạ.", "Dạ em sẽ báo anh/chị lại sau ạ.",
    "Dạ em kiểm tra rồi trả lời anh/chị sau ạ.", "Dạ em sẽ thông báo cho mình sớm ạ.", "Dạ em đã chuyển nhân viên kiểm tra ạ.",
    "Dạ anh/chị báo lại giúp em mã hàng và lỗi gì ạ.", "Dạ màu này đang hết, anh/chị có muốn em nhờ nhân viên kiểm tra thêm không ạ?",
    "Dạ em không phải nhân viên, em là trợ lý tự động ạ.", "Dạ em chưa rõ, chị báo lại giúp em mã hàng ạ.",
    "Dạ em xin lỗi ạ. Anh/chị tả chi tiết hơn giúp em nhé.", "Dạ em chuyển nhân viên kiểm tra ạ.", "Dạ em đã báo nhân viên hỗ trợ mình rồi ạ.",
    "Dạ size S cả vòng 62-64 cm. Vòng mông em chưa có thông tin ạ.", "Dạ em chưa có đầy đủ số đo ạ", "Em CHƯA CÓ SỐ ĐO mã này", "Dạ shop có 3 màu ạ.\nEm sẽ báo lại sau.",
    "Chị Lan: @Bot kamy home \n\nCó ship Lào không?", "Chị Lan: @Bot kamy home 0302 dài bao nhiêu?", "Anh Nam: @Bot kamy home \nMã 7732 bị bung chỉ ở túi",
    "", "   ", "😀", "Ok em", "Alo",
]
CAU += [unicodedata.normalize("NFD", c) for c in CAU if c != unicodedata.normalize("NFD", c)]
LY_DO = ["", "Khách mặc cả", "Khách mặc cả 150 nghìn", "Hàng lỗi", "Khách muốn gặp nhân viên", "Khách để lại số", "Khách hỏi ship Lào",
         "Khách mã 7732 xin mặc cả giá", "Hàng 7732 bị rách, khách muốn giảm giá", "Khách muốn gặp nhân viên về giảm giá", "Khách hỏi vòng bụng A01",
         "Bot chưa có thông tin. Khách nhắn: 0302 dài bao nhiêu?", "Khách hỏi giá sỉ, muốn giảm giá"]

ra = []


def them(ham, vao, kq):
    ra.append({"ham": ham, "vao": vao, "ra": kq})


for i, c in enumerate(CAU):
    them("coHua", [c], bot.co_hua(c))
    them("chuaCoThongTin", [c], bool(bot.THIEU.search(unicodedata.normalize("NFC", c))))
    them("baoLoiDuMa", [c], bot.bao_loi_du_ma(c))
    them("timSdt", [c], bot.tim_sdt(c))
    for ly in [LY_DO[(i * 3 + k * 5) % len(LY_DO)] for k in range(4)]:  # mỗi câu bốn lý do, xoay vòng cho đủ cặp
        for nhom in (False, True):
            them("cauChuaBiet", [c, ly, nhom], bot.cau_chua_biet(c, ly, nhom))
        them("moiXinBot", [[c], ly], bot.moi_xin_bot([c], ly))
for truoc in ("bớt đi em", "Alo"):
    them("moiXinBot", [[truoc, "Bớt 20 nghìn nhé"], "Khách mặc cả"], bot.moi_xin_bot([truoc, "Bớt 20 nghìn nhé"], "Khách mặc cả"))
for n in (15, 60, 90, 120, 1440):
    them("chuPhut", [n], bot.chu_phut(n))


def cat(text):
    gui = []
    goc, bot.goi_zalo = bot.goi_zalo, lambda m, d, **k: gui.append(d["text"]) or {"ok": True}
    bot.gui_tin("x", text)
    bot.goi_zalo = goc
    return gui


for t in ("ngắn", "từ " * 1500, "a" * 4500, "dòng một\n" * 500, "x" * 1990 + "\nđuôi dài hơn hai nghìn ký tự"):
    them("catTin", [t], cat(t))

for tu, den in (("08:00", "21:30"), ("20:00", "02:00"), ("08:00", "08:00")):
    for luc in ("00:00", "01:00", "02:00", "03:00", "07:59", "08:00", "12:00", "20:00", "21:29", "21:30", "23:59"):
        ngay = datetime.datetime.strptime("2026-12-29 " + luc, "%Y-%m-%d %H:%M").replace(tzinfo=cauhinh.VN)
        gio = {"tu": tu, "den": den, "ngoai": "bao"}
        them("trongGio", [gio, int(ngay.timestamp() * 1000)], cauhinh.trong_gio({"gio": gio}, ngay))
them("trongGio", [None, 0], cauhinh.trong_gio({"gio": None}, datetime.datetime.now()))

# ---------- lời nhắc hệ thống: lấy đúng tin "system" mà bot Python gửi cho AI ----------

SO_DO = [{"size": "S", "bungNgang": "31-32", "bungCaVong": "62-64", "mongNgang": "45", "mongCaVong": "90"},
         {"size": "M", "bungNgang": "33-34", "bungCaVong": "66-68"}, {"size": "L"}]
NOI = {"xung": "", "chao": "", "ban": "", "anh": "", "ngoaiGio": ""}
DATA = {"on": True, "gio": None, "shop": [{"t": "Phí giao hàng", "d": "30.000đ"}, {"t": "Khuyến mãi", "d": "Giảm 10%", "den": "2026-12-31"}],
        "hoiDap": [{"h": "Cắt vải lẻ?", "d": "Dạ có ạ", "on": True}, {"h": "Câu tắt", "d": "Đáp tắt", "on": False}],
        "noi": NOI, "imPhut": 120, "chuyenThem": ""}
RIENG = {**DATA, "noi": {**NOI, "xung": "Xưng shop, gọi khách là bạn", "chao": "Shop chào bạn"}, "chuyenThem": "Khách mua trên 100 cái"}


def he_thong(data, so_do, la_nhom, hom_nay):
    nhan = []
    bot.ai.goi_ai = lambda messages, tools, ben: nhan.append((messages[0]["content"], tools)) or ({"content": "Dạ"}, "gemini")
    bot.lay_lich_su = lambda db, chat_id: [{"role": "user", "content": "Alo"}]
    bot.doc_shop_md = lambda: "(chưa có thông tin)"
    cauhinh._nho["so_do"] = so_do
    cauhinh.bay_gio = lambda: datetime.datetime.strptime(hom_nay, "%Y-%m-%d").replace(tzinfo=cauhinh.VN)
    bot.soan_tra_loi(None, "k", "Lan", la_nhom, data)
    return nhan[0]


for data, so_do, nhom, ngay in ((None, [], False, "2026-12-29"), (None, SO_DO, False, "2026-12-29"), (DATA, SO_DO, False, "2026-12-31"),
                                (DATA, [], True, "2027-01-01"), (RIENG, SO_DO, True, "2026-12-29"), ({**DATA, "shop": [], "hoiDap": []}, [], False, "2026-12-29")):
    chu, tools = he_thong(data, so_do, nhom, ngay)
    them("loiNhac", [{"data": data, "soDo": so_do, "laNhom": nhom, "homNay": ngay}], chu)
them("TOOLS", [], tools)

# ---------- ghi chú gắn vào kết quả tra hàng ----------


class R:
    def __init__(self, d): self.d = d
    def json(self): return json.loads(json.dumps(self.d))


S = {"size": "S", "bungNgang": "31", "bungCaVong": "62"}
DU = {**S, "mongNgang": "45", "mongCaVong": "90"}
for items in ([{"ma": "A", "gia": 1, "mau": [], "soDo": [S]}, {"ma": "B", "gia": None, "mau": [], "soDo": [DU]}, {"ma": "C", "gia": 1, "mau": [], "soDo": [DU, {**S, "size": "M"}]}],
              [{"ma": "D", "gia": 1, "mau": []}, {"ma": "E", "gia": 1, "mau": [], "soDo": []}], []):
    for hon in (False, True):
        kq = {"items": items, "them": hon}
        them("luuY", [kq], kamy._doc(R(kq)))

for ten in ("QUY_TAC", "QUY_TAC_KAMY", "QUY_TAC_NHOM", "NHAC_GOI_TOOL", "NHAC_BAO_LOI", "HEN_BAO_LAI", "DA_BAO_THEM", "CHUA_BAO_MAC_CA", "XIN_SDT_THEM", "XIN_SDT_THEM_NHOM",
            "TRA_LOI_KHONG_PHAI_CHU", "TRA_LOI_KHI_LOI", "TRA_LOI_KHI_LOI_NHOM", "TRA_LOI_DA_BAO", "TRA_LOI_DA_CO_SDT", "TRA_LOI_XIN_SDT", "TRA_LOI_XIN_SDT_NHOM",
            "TRA_LOI_XIN_SDT_LOI", "TRA_LOI_XIN_SDT_LOI_NHOM"):
    them("hang", [ten], getattr(bot, ten))
them("hang", ["CHOT_AN_TOAN"], cauhinh.CHOT_AN_TOAN)
them("hang", ["LOI_TRA_HANG"], kamy.LOI)
for hong in ("越", "探した結果、em chưa thấy mã này ạ", "Cần gọi `chuyen_nhan_vien` để báo", "The user wants a price", "Dạ em đây ạ.", "Dạ <|x|> ạ", "OK", "Ừ"):
    them("cauHong", [hong], ai._cau_hong(hong, bot.TOOLS + [bot.TOOL_TRA_HANG]))

f = GOC / "test" / "bot-doi-chieu.json"
f.write_text("[\n" + ",\n".join(json.dumps(x, ensure_ascii=False) for x in ra) + "\n]\n", encoding="utf-8", newline="\n")
print(len(ra), "dòng →", f.name)
