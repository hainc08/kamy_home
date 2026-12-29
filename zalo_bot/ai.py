"""Gọi AI: Gemini là chính, Cloudflare Workers AI là dự phòng khi Gemini hết lượt hoặc hỏng."""
import copy
import json
import logging
import os
import re
import time

import requests

GEMINI_URL = "https://generativelanguage.googleapis.com/v1beta/openai/chat/completions"
CF_URL = "https://api.cloudflare.com/client/v4/accounts/{account}/ai/v1/chat/completions"
GEMINI_MODEL = "gemini-3.5-flash-lite"
CF_MODEL = "@cf/google/gemma-4-26b-a4b-it"

SO_LAN_THU_LAI = 3
NGHI_IT_NHAT, NGHI_NHIEU_NHAT = 60, 3600

log = logging.getLogger("bot")
nghi_toi = {"gemini": 0.0, "cloudflare": 0.0}  # trước mốc này thì không gọi
gemini_nghi = {"giay": NGHI_IT_NHAT}  # hỏng liên tiếp thì nghỉ lâu gấp đôi
gan_nhat = {"ai": "", "loi": ""}  # bên trả lời gần nhất, mã lỗi gần nhất (báo về app)


class LoiAI(Exception):
    pass


def _env(ten, mac_dinh=""):
    return os.getenv(ten, "").strip() or mac_dinh


def co_cloudflare():
    return bool(_env("CF_ACCOUNT_ID") and _env("CF_AI_TOKEN"))


def _cf_san_sang():
    return co_cloudflare() and time.time() >= nghi_toi["cloudflare"]


def _gui(ten, url, khoa, body, dung_khi_429):
    """Trả về message hoặc None. 5xx, lỗi mạng và 429 được thử lại, trừ khi dung_khi_429(r) là True."""
    for lan in range(SO_LAN_THU_LAI + 1):
        if lan:
            time.sleep(2 ** (lan - 1))
        try:
            r = requests.post(url, headers={"Authorization": f"Bearer {khoa}"}, json=body, timeout=30)
        except requests.RequestException as e:  # chỉ ghi tên lỗi: URL Cloudflare chứa Account ID
            log.warning("%s: %s", ten, type(e).__name__)
            gan_nhat["loi"] = f"{ten} {type(e).__name__}"
            continue
        if r.status_code == 200:
            try:
                tin = r.json()["choices"][0]["message"]
                if isinstance(tin, dict):
                    return tin
            except (ValueError, KeyError, IndexError, TypeError):
                pass
            log.error("%s: phản hồi sai định dạng", ten)
            gan_nhat["loi"] = f"{ten} trả sai định dạng"
            return None
        log.warning("%s: HTTP %s", ten, r.status_code)
        gan_nhat["loi"] = f"{ten} HTTP {r.status_code}"
        if r.status_code == 429:
            if dung_khi_429(r):
                return None
        elif r.status_code < 500:
            log.error("%s từ chối yêu cầu, kiểm tra khóa và tên model", ten)
            return None
    return None


def _goi_gemini(messages, tools):
    body = {"model": _env("GEMINI_MODEL", GEMINI_MODEL), "messages": messages, "tools": tools}
    tin = _gui("Gemini", GEMINI_URL, os.environ["GEMINI_API_KEY"], body, lambda r: _cf_san_sang())
    if tin:
        nghi_toi["gemini"], gemini_nghi["giay"] = 0.0, NGHI_IT_NHAT
        gan_nhat.update(ai="gemini", loi="")
    elif _cf_san_sang():
        nghi_toi["gemini"] = time.time() + gemini_nghi["giay"]
        gemini_nghi["giay"] = min(gemini_nghi["giay"] * 2, NGHI_NHIEU_NHAT)
    return tin


def _het_luot_ngay(r):
    try:
        het = re.search(r"\b3036\b|daily free allocation", str(r.json()), re.I)
    except ValueError:
        het = None
    if het:  # Cloudflare tính lại lượt lúc 0h UTC, là 7h sáng ở Việt Nam
        nghi_toi["cloudflare"] = float((int(time.time() // 86400) + 1) * 86400)
        gan_nhat["loi"] = "Cloudflare hết lượt"
        log.warning("Cloudflare hết lượt miễn phí hôm nay, nghỉ tới 7h sáng")
    return bool(het)


def _cau_hong(text, tools):
    """Sau khi gọi tool, gemma có lúc trả chữ Nhật, chữ Hán hoặc bản nháp nhắc tên tool."""
    return (
        not re.search(r"[à-ỹ]", text.lower())  # không có chữ tiếng Việt nào
        or bool(re.search(r"[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]|<\||\|>", text))
        or any(t["function"]["name"] in text for t in tools)
    )


def _goi_cloudflare(messages, tools):
    messages = copy.deepcopy(messages)
    for m in messages:
        m["content"] = m.get("content") or ""
        for call in m.get("tool_calls") or []:
            call.pop("extra_content", None)  # thought signature của Gemini
    body = {
        "model": _env("CF_MODEL", CF_MODEL),
        "messages": messages,
        "tools": tools,
        "max_completion_tokens": 2000,
        "chat_template_kwargs": {"enable_thinking": False},
    }
    url = CF_URL.format(account=_env("CF_ACCOUNT_ID"))
    for _ in range(2):
        tin = _gui("Cloudflare", url, _env("CF_AI_TOKEN"), body, _het_luot_ngay)
        if not tin:
            return None
        # Model có lúc để lọt phần suy nghĩ: <think>...</think> hoặc "thought\n<channel|>".
        text = re.sub(r"(?s)<think>.*?</think>", "", tin.get("content") or "")
        tin["content"] = text.rsplit("<channel|>", 1)[-1].strip()
        if tin.get("tool_calls"):
            break
        if not _cau_hong(tin["content"], tools):
            return tin
        log.warning("Cloudflare: câu trả lời hỏng, bỏ")
    else:
        return None
    for i, call in enumerate(tin["tool_calls"]):
        call["id"] = call.get("id") or f"c{i}"
        if not isinstance(call["function"].get("arguments"), str):
            call["function"]["arguments"] = json.dumps(call["function"].get("arguments") or {}, ensure_ascii=False)
    return tin


def goi_ai(messages, tools, dang_dung=None):
    """Trả về (message của assistant, "gemini" | "cloudflare").

    dang_dung là bên đã trả lời ở vòng trước của cùng một lượt. Đã sang Cloudflare thì không quay lại
    giữa chừng, vì Gemini từ chối lời gọi tool không có thought signature của nó.
    """
    thu_gemini = dang_dung != "cloudflare"
    gemini_dang_nghi = time.time() < nghi_toi["gemini"]
    if thu_gemini and not gemini_dang_nghi:
        tin = _goi_gemini(messages, tools)
        if tin:
            return tin, "gemini"
    if _cf_san_sang():
        if dang_dung != "cloudflare":
            log.info("AI: chuyển sang cloudflare")
        tin = _goi_cloudflare(messages, tools)
        if tin:
            gan_nhat["ai"] = "cloudflare"
            return tin, "cloudflare"
    if thu_gemini and gemini_dang_nghi:  # Cloudflare cũng không được: thử Gemini dù chưa hết giờ nghỉ
        tin = _goi_gemini(messages, tools)
        if tin:
            return tin, "gemini"
    raise LoiAI("cả hai bên AI đều không trả lời được" if co_cloudflare() else "không gọi được Gemini")
