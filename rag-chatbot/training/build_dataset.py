"""
Sinh tap du lieu huan luyen va benchmark cho Local DL Intent Router (5 fast-path routes + Outlier Exposure).
- Dung pure Python stdlib (khong phu thuoc PyTorch) de chay duoc ngay tren moi moi truong Python 3.
- Tach biet template giua train/val va test_clean/test_noisy/test_ood_hard + co bo loc chong leak 100%.
"""

import argparse
import json
from pathlib import Path
import random
import re
import unicodedata
from typing import Dict, List, Set

SEED = 42

_ABBR_MAP = [
    ("không", "ko"),
    ("được", "dc"),
    ("chương trình", "ct"),
    ("khuyến mãi", "km"),
    ("khuyến mại", "km"),
    ("giảm giá", "sale"),
    ("số điện thoại", "sdt"),
    ("thành viên", "tv"),
    ("hoàn tiền", "refund"),
    ("bảo hành", "bh"),
    ("giao hàng", "ship"),
    ("mình", "mk"),
    ("bạn", "bn"),
]


def strip_accents(text: str) -> str:
    text = text.replace("đ", "d").replace("Đ", "D")
    nfkd = unicodedata.normalize("NFKD", text)
    return "".join(ch for ch in nfkd if not unicodedata.combining(ch))


def make_noisy_variant(text: str, rng: random.Random) -> str:
    out = text.lower()
    for src, dst in _ABBR_MAP:
        if src in out and rng.random() < 0.45:
            out = out.replace(src, dst)
    out = strip_accents(out)
    if len(out) > 6 and rng.random() < 0.25:
        out = re.sub(r"\b(\w+)", lambda m: m.group(1), out)
    return out.strip()


def _expand_templates(
    bases: List[str],
    prefixes: List[str],
    suffixes: List[str],
    rng: random.Random,
    target_count: int,
    forbidden_texts: Set[str],
    include_noisy: bool = True,
) -> List[str]:
    candidates: List[str] = []
    seen: Set[str] = set(forbidden_texts)

    for b in bases:
        b_clean = b.strip()
        if b_clean and b_clean.lower() not in seen:
            seen.add(b_clean.lower())
            candidates.append(b_clean)

    for p in prefixes:
        for b in bases:
            for s in suffixes:
                parts = [x for x in (p.strip(), b.strip(), s.strip()) if x]
                sent = " ".join(parts)
                sent = re.sub(r"\s+([?!.,])", r"\1", sent)
                key = sent.lower()
                if key not in seen:
                    seen.add(key)
                    candidates.append(sent)

    rng.shuffle(candidates)
    selected = candidates[:target_count]

    if include_noisy:
        augmented = list(selected)
        for s in selected:
            if rng.random() < 0.45:
                noisy = make_noisy_variant(s, rng)
                if noisy.lower() not in seen:
                    seen.add(noisy.lower())
                    augmented.append(noisy)
        rng.shuffle(augmented)
        return augmented[:target_count]

    return selected


# ==============================================================================
# 1. TRAIN / VAL TEMPLATES (DA BO SUNG TU DONG NGHIA THUC TE)
# ==============================================================================

TRAIN_BASES: Dict[str, List[str]] = {
    "short_chitchat": [
        "xin chào", "chào shop", "chào bạn", "hello", "hi", "hey shop", "hi bạn",
        "alo shop", "shop ơi", "ad ơi", "admin ơi", "cảm ơn shop", "cảm ơn bạn nhé",
        "thank you", "thanks shop", "tạm biệt", "bye shop", "chào buổi sáng",
        "chào buổi tối", "chúc shop ngày mới vui vẻ", "bạn là ai vậy",
        "bạn hỗ trợ được gì", "bot ơi", "có ai ở đây không", "hú shop ơi",
        "oke cảm ơn nhiều", "rất hữu ích cảm ơn", "tuyệt vời cảm ơn bạn",
        "chào trợ lý ảo", "chúc cửa hàng buôn may bán đắt", "hẹn gặp lại nhé",
        "có tư vấn viên trực không", "xin chào buổi trưa", "cảm ơn rất nhiều",
    ],
    "refund_request": [
        "tôi muốn hoàn tiền", "mình muốn yêu cầu hoàn tiền", "tạo phiếu hoàn tiền",
        "muốn trả hàng hoàn tiền", "đổi trả hoàn tiền đơn hàng", "hỗ trợ hoàn tiền đơn đã mua",
        "lập phiếu hoàn tiền giúp mình", "gửi yêu cầu hoàn tiền", "tôi cần hoàn tiền lại",
        "hoàn tiền đơn ORD-20261120-123456", "tạo phiếu hoàn đơn ORD-20261124-654321",
        "muốn trả lại đơn hàng đã giao", "trả hàng lấy lại tiền", "làm thủ tục hoàn tiền",
        "đăng ký hoàn tiền đơn hàng", "mở yêu cầu refund giúp tôi", "muốn refund đơn hàng",
        "hoàn tiền đơn này giúp mình", "cho mình tạo đơn hoàn tiền", "bạn ơi hoàn tiền đơn hàng",
        "trả đơn ORD-20261118-112233", "yêu cầu trả hàng đơn ORD-20261119-445566",
        "tôi muốn gửi khiếu nại hoàn tiền", "cho mình làm phiếu trả hàng",
        "tạo ticket hoàn tiền giúp tôi", "nộp phiếu đề nghị hoàn trả đơn đã thanh toán",
        "bắt đầu quy trình hoàn lại tiền cho đơn vừa nhận", "lập đơn trả sản phẩm lấy tiền",
    ],
    "promotion_info": [
        "shop đang có khuyến mãi gì không", "có chương trình giảm giá nào không",
        "cho mình xem các ưu đãi hiện tại", "hiện có voucher nào đang dùng được",
        "xem mã giảm giá của shop", "có flash sale không shop", "hôm nay có deal gì hot",
        "khuyến mãi tháng này có gì", "liệt kê các chương trình khuyến mãi",
        "shop có mã coupon nào không", "đang có ưu đãi gì vậy", "có mã freeship hay giảm giá không",
        "cho hỏi voucher hiện có", "khuyến mại đang chạy là gì", "shop đang sale những gì",
        "có chương trình ưu đãi nào đang áp dụng", "xem danh sách mã giảm giá",
        "tổng hợp khuyến mãi tại ptechstore", "hiện tại có sale lớn không",
        "mã giảm giá mới nhất của shop", "ưu đãi hiện hành có gì",
        "có đợt giảm giá nào đang có hiệu lực không", "những voucher công khai còn lượt dùng",
        "hôm nay săn voucher gì được vậy shop", "cập nhật deal khuyến mãi mới nhất",
        "mã giảm tiền đơn hàng hôm nay có gì",
    ],
    "member_tier_info": [
        "hạng thành viên của tôi là gì", "kiểm tra hạng thành viên giúp mình",
        "tôi đang có bao nhiêu điểm tích lũy", "xem điểm thưởng của tôi",
        "tôi đang ở hạng nào rồi", "hạng bạc được giảm bao nhiêu",
        "hạng vàng có ưu đãi gì", "quyền lợi hạng bạch kim là gì",
        "chính sách hạng thành viên của shop", "cần bao nhiêu điểm để lên hạng",
        "còn thiếu mấy điểm lên hạng tiếp theo", "xem thông tin member tier của tôi",
        "hạng đồng có quyền lợi gì không", "bronze silver gold platinum khác nhau sao",
        "hạng thành viên được giảm giá mấy phần trăm", "kiểm tra điểm tích lũy cá nhân",
        "tôi được giảm theo hạng thành viên không", "thông tin tích điểm đổi hạng",
        "hạng platinum ưu đãi thế nào", "hạng gold giảm bao nhiêu phần trăm",
        "tra cứu cấp bậc hội viên của tài khoản", "chiết khấu thành viên tối đa bao nhiêu",
        "cần đạt mốc bao nhiêu điểm để thăng hạng", "tài khoản khách hàng thân thiết bậc nào",
        "đặc quyền cố định của từng cấp độ thành viên", "hạng silver có quyền lợi riêng gì",
    ],
    "shop_policy": [
        "chính sách đổi trả của shop như thế nào", "chính sách hoàn tiền trong bao nhiêu ngày",
        "shop bảo hành sản phẩm bao lâu", "chính sách bảo hành của ptechstore",
        "có những phương thức thanh toán nào", "shop có hỗ trợ thanh toán vnpay không",
        "có ship cod không shop", "chính sách giao hàng của cửa hàng",
        "đơn vnpay chưa thanh toán bao lâu bị hủy", "nhận hàng tại cửa hàng được không",
        "điều kiện để được hoàn tiền là gì", "hoàn tiền mất bao lâu nhận được tiền",
        "quy định bảo hành và đổi trả", "chính sách vận chuyển toàn quốc",
        "mua hàng thanh toán khi nhận hàng được không", "thời hạn hoàn tiền là mấy ngày",
        "quy trình hoàn tiền cod và vnpay", "chính sách hỗ trợ khách hàng của shop",
        "hàng mua rồi có được đổi trả không", "bảo hành chính hãng mấy tháng",
        "điều khoản bảo hành và giao nhận tận nơi", "hình thức thanh toán trực tuyến và tiền mặt",
        "thủ tục đổi trả giữ hộp hóa đơn tem bảo hành", "bao lâu đơn thanh toán online tự hủy",
        "chế độ bảo hành laptop và linh kiện pc", "quy định hoàn trả hàng hóa tại cửa hàng",
    ],
}

# Outlier Exposure: Cac cau thuoc mien ngoai 5 fast-path routes (gan nhan "ood" -> [0,0,0,0,0])
TRAIN_OOD_BASES: List[str] = [
    # Tu van san pham / cau hinh / gia
    "tư vấn laptop gaming dưới 25 triệu", "gợi ý laptop văn phòng mỏng nhẹ tầm 18 triệu",
    "mình muốn mua laptop cho sinh viên cntt", "tìm card màn hình rtx 4060 ti giá tốt",
    "ram ddr5 32gb corsair giá bao nhiêu", "build pc gaming 30 triệu chơi game aaa",
    "so sánh asus rog strix g16 và lenovo loq", "có laptop nào màn hình 100 srgb không",
    "tư vấn ssd nvme pcie 4.0 1tb", "nguồn máy tính 850w nào ổn áp",
    "màn hình 27 inch 2k cho đồ họa", "cpu core i7 13650hx mạnh không",
    "laptop acer nitro v 15 còn hàng không", "máy này chơi valorant mượt không",
    "tìm bàn phím cơ không dây giá 2 triệu", "tai nghe sony wh1000xm5 giá sao",
    "laptop nào pin trâu mang đi học", "mua linh kiện pc ở đâu uy tín",
    "xin chào tư vấn giúp mình laptop 20 triệu", "chào shop mình muốn tìm mua card rtx 4060",
    "laptop asus rog g16 có đang giảm giá không", "ram corsair có chương trình khuyến mãi gì không",
    "tư vấn màn hình chơi game 144hz dưới 6 triệu", "gợi ý mainboard cho cpu intel gen 13",
    "mình muốn nâng cấp ram và ssd cho laptop",
    "bảo hành của mẫu laptop dell xps 13 có đổi mới không",
    "hạng thành viên của mình có mua trả góp laptop gaming 20 triệu được không",
    # Tra cuu tien do hoan tien & don hang (ngoai 5 route DL -> de LLM / refund_status xu ly)
    "kiểm tra tiến độ phiếu hoàn tiền của tôi", "phiếu hoàn REF-20261120-111222 duyệt chưa",
    "trạng thái yêu cầu hoàn tiền của mình thế nào rồi", "xem danh sách phiếu hoàn tiền đã gửi",
    "đơn hoàn tiền của tôi xong chưa", "phiếu refund được xử lý tới đâu rồi",
    "tiền hoàn đã chuyển về tài khoản ngân hàng chưa", "kiểm tra tình trạng giao hàng đơn của tôi",
    "đơn hàng của tôi đang ở đâu rồi", "tôi muốn hủy đơn hàng mới đặt",
    "làm sao đổi địa chỉ giao hàng",
    # Refund kem ly do cu the (nen day sang LLM de boc reason slot)
    "hoàn tiền đơn ORD-20261120-123456 vì máy bị lỗi màn hình",
    "mình muốn trả hàng hoàn tiền do shop giao sai dung lượng ram",
    # Hard negatives (chua tu khoa nhay cam nhung thuoc route khac / ngoai scope)
    "mình không muốn hoàn tiền nữa xem laptop giúp mình",
    "thôi không trả hàng nữa tư vấn mua màn hình đi shop",
    "laptop gaming có được giảm giá thành viên không và mẫu nào ngon dưới 25tr",
    "xin chào bạn giới thiệu cho mình vài mẫu laptop đồ họa dưới 30 triệu",
    "hôm nay thời tiết thế nào", "viết cho mình một bài thơ về công nghệ",
    "cài đặt windows 11 bị lỗi màn hình xanh phải làm sao",
    "tại sao máy tính chạy chậm khi mở nhiều tab chrome",
]

# ==============================================================================
# 2. HELD-OUT TEST TEMPLATES (KHONG TRUNG VOI TRAIN/VAL)
# ==============================================================================

TEST_CLEAN_TEMPLATES: Dict[str, List[str]] = {
    "short_chitchat": [
        "chào cửa hàng", "hello ptechstore", "hi ad ơi", "chúc shop đắt hàng nhé",
        "cảm ơn sự hỗ trợ của bạn", "cảm ơn rất nhiều ạ", "tạm biệt bạn nha",
        "chào buổi chiều shop", "alo có tư vấn viên online không",
        "xin chào trợ lý ảo", "ok cảm ơn bạn nhiều nha", "bye bye shop",
        "cho mình chào một tiếng", "rất vui được trò chuyện với bạn",
        "shop ơi nghe máy không", "xin chào buổi tối", "thanks nhiều ạ",
        "hẹn gặp lại shop sau", "bạn có thể giúp gì cho tôi", "xin chào ptech",
    ],
    "refund_request": [
        "hỗ trợ tạo yêu cầu hoàn tiền cho mình", "tôi cần lập đơn trả hàng và hoàn tiền",
        "cho phép mình yêu cầu hoàn lại tiền đơn hàng", "muốn hoàn tiền lại cho đơn vừa nhận",
        "tạo giúp tôi ticket hoàn tiền đơn ORD-20261125-998877",
        "mình muốn gửi phiếu đề nghị hoàn tiền", "đơn ORD-20261122-334455 mình muốn hoàn tiền",
        "làm sao để tạo phiếu hoàn tiền ngay bây giờ", "mở phiếu trả hàng hoàn tiền giúp em",
        "yêu cầu hoàn tiền đơn hàng đã thanh toán", "tôi muốn refund đơn hàng của tôi",
        "bắt đầu quy trình hoàn tiền đơn hàng đi bạn", "tạo đơn xin hoàn tiền cho đơn đã giao",
        "trả lại sản phẩm và hoàn tiền cho mình nhé", "phiền bạn tạo phiếu hoàn tiền giúp tôi",
        "muốn yêu cầu trả hàng lấy lại tiền", "tạo phiếu hoàn tiền đơn ORD-20261121-776655",
        "đăng ký trả hàng hoàn tiền ngay", "cho tôi nộp yêu cầu hoàn tiền",
        "giúp em tạo phiếu hoàn tiền ạ",
    ],
    "promotion_info": [
        "cửa hàng đang chạy chương trình ưu đãi nào vậy",
        "cho tôi xem danh sách voucher còn lượt dùng",
        "hiện giờ có mã khuyến mãi nào áp dụng được không",
        "shop có đang tổ chức đợt giảm giá nào không",
        "cập nhật các chương trình khuyến mãi mới nhất giúp mình",
        "xem giúp em các deal giảm giá đang mở",
        "có mã giảm giá nào cho đơn hàng hôm nay không",
        "liệt kê những voucher công khai đang khả dụng",
        "tháng này cửa hàng có chương trình sale gì đặc biệt",
        "cho mình biết thông tin khuyến mại hiện hành",
        "đang có mã coupon giảm tiền nào không ạ",
        "có chương trình giảm giá sản phẩm nào đang diễn ra",
        "shop đang tung ra voucher gì thế",
        "cho xem toàn bộ khuyến mãi đang có hiệu lực",
        "hiện tại ptechstore có ưu đãi giảm giá gì",
        "tổng hợp giúp mình các mã giảm giá đang mở",
        "hôm nay săn được voucher nào tại shop",
        "khuyến mãi đang áp dụng gồm những gì vậy bạn",
        "tìm các chương trình ưu đãi hiện tại của cửa hàng",
        "cho hỏi shop có đợt khuyến mãi nào đang hoạt động",
    ],
    "member_tier_info": [
        "tra cứu hạng thành viên hiện tại giúp tôi",
        "điểm tích lũy của tài khoản tôi đang là bao nhiêu",
        "mỗi hạng thành viên tại shop có quyền lợi gì",
        "kiểm tra giúp em xem còn bao nhiêu điểm để thăng hạng",
        "tài khoản của mình đang thuộc cấp bậc thành viên nào",
        "hạng thành viên của em được chiết khấu mấy phần trăm",
        "cho biết chi tiết ưu đãi của các hạng thành viên",
        "làm sao biết mình đang ở hạng bạc hay vàng",
        "hạng bạch kim có những đặc quyền cố định nào",
        "tôi muốn xem số điểm thưởng tích lũy hiện có",
        "hệ thống chia mấy hạng thành viên và ưu đãi ra sao",
        "hạng vàng cần đạt mốc bao nhiêu điểm vậy shop",
        "xem hộ mình cấp độ hội viên và phần trăm giảm giá",
        "quyền lợi riêng của hạng silver là gì thế",
        "từ hạng đồng lên hạng bạc cần thêm mấy điểm",
        "cho mình xem thông tin điểm và hạng khách hàng thân thiết",
        "hiện tại tài khoản mình đang ở tier nào",
        "chiết khấu theo hạng thành viên tối đa bao nhiêu phần trăm",
        "liệt kê quyền lợi từng bậc thành viên của ptechstore",
        "kiểm tra giúp mình cấp bậc thành viên cá nhân",
    ],
    "shop_policy": [
        "quy định đổi trả hàng hóa của cửa hàng ra sao",
        "sau khi giao hàng thì trong mấy ngày được yêu cầu hoàn tiền",
        "thời gian hoàn tiền về tài khoản vnpay là bao lâu",
        "chế độ bảo hành cho laptop và linh kiện pc như thế nào",
        "cửa hàng chấp nhận thanh toán qua những hình thức nào",
        "tôi có thể đến trực tiếp cửa hàng để nhận đơn không",
        "nếu chưa thanh toán đơn vnpay thì bao lâu hệ thống tự hủy",
        "sản phẩm trả lại cần đáp ứng những điều kiện gì",
        "cho mình đọc lại toàn bộ chính sách bán hàng của shop",
        "hoàn tiền cho đơn thanh toán cod mất khoảng mấy ngày",
        "shop có hỗ trợ giao hàng toàn quốc không ạ",
        "thời hạn bảo hành chính hãng tối đa là bao nhiêu tháng",
        "cần giữ lại tem hay hóa đơn gì để được bảo hành và đổi trả",
        "chính sách thanh toán và giao nhận của ptechstore thế nào",
        "đơn hàng như thế nào mới đủ điều kiện hoàn trả",
        "quy định hoàn tiền đối với thanh toán trực tuyến ra sao",
        "cho hỏi về điều khoản bảo hành sản phẩm chính hãng",
        "chính sách hỗ trợ giao hàng tận nơi của cửa hàng",
        "thủ tục và thời gian xử lý hoàn tiền mất bao lâu",
        "đặt hàng chọn trả tiền mặt lúc nhận hàng có được không",
    ],
}

TEST_OOD_HARD_TEMPLATES: List[str] = [
    "tư vấn giúp mình một chiếc laptop lập trình tầm 22 triệu",
    "mình cần build dàn pc đồ họa 35 triệu có rtx 4060 ti",
    "laptop asus rog strix g16 giá hiện tại bao nhiêu",
    "so sánh hiệu năng giữa core i5 13420h và i7 13650hx",
    "có mẫu bàn phím cơ nào gõ êm dưới 3 triệu không",
    "xin chào bạn, tìm giúp mình laptop văn phòng nhẹ dưới 1.5kg",
    "chào shop, mẫu lenovo loq 15 còn hàng ở cửa hàng không",
    "laptop dell xps 13 có được áp dụng khuyến mãi giảm giá nào không",
    "card đồ họa rtx 4060 ti đang có chương trình sale gì không shop",
    "tư vấn màn hình 27 inch 2k chuẩn màu srgb cho designer",
    "mình không muốn tạo phiếu hoàn tiền nữa, gợi ý ram ddr5 giúp mình",
    "hạng vàng của mình có đủ mua laptop gaming 20 triệu trả góp không",
    "chính sách bảo hành của mẫu tai nghe sony wh1000xm5 có đổi mới không",
    "phiếu hoàn tiền REF-20261124-556677 của tôi đã duyệt chưa",
    "kiểm tra tiến độ xử lý yêu cầu hoàn tiền gần nhất của mình",
    "đơn hàng ORD-20261124-112233 đang giao tới đâu rồi",
    "tôi muốn hủy đơn hàng đang chờ xác nhận",
    "tiền hoàn của phiếu hôm qua đã chuyển về tài khoản chưa",
    "tạo phiếu hoàn tiền đơn ORD-20261120-889900 vì màn hình bị sọc",
    "mình muốn hoàn tiền do nhận hàng bị giao nhầm cấu hình ram",
    "làm sao cài driver nvidia mới nhất trên ubuntu",
    "hướng dẫn phân vùng ổ cứng ssd khi cài lại win",
    "giá vàng hôm nay tăng hay giảm vậy",
    "bạn có biết cách tối ưu fps khi chơi valorant không",
    "ptechstore tuyển dụng nhân viên kỹ thuật không ạ",
]


def _write_jsonl(path: Path, rows: List[Dict[str, str]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", encoding="utf-8") as f:
        for row in rows:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")


def build_all_datasets(output_dir: Path, seed: int = SEED) -> Dict[str, int]:
    rng = random.Random(seed)

    test_clean_rows: List[Dict[str, str]] = []
    test_noisy_rows: List[Dict[str, str]] = []
    for label, templates in TEST_CLEAN_TEMPLATES.items():
        for text in templates:
            test_clean_rows.append({"text": text, "label": label})
            noisy = make_noisy_variant(text, rng)
            test_noisy_rows.append({"text": noisy, "label": label})

    test_ood_rows: List[Dict[str, str]] = [
        {"text": text, "label": "ood"} for text in TEST_OOD_HARD_TEMPLATES
    ]
    for text in TEST_OOD_HARD_TEMPLATES[:12]:
        test_ood_rows.append({"text": strip_accents(text.lower()), "label": "ood"})

    forbidden_texts: Set[str] = {
        row["text"].strip().lower()
        for row in (test_clean_rows + test_noisy_rows + test_ood_rows)
    }

    train_prefixes = ["", "cho mình hỏi", "bạn ơi", "shop ơi", "cho tôi hỏi", "giúp mình"]
    train_suffixes = ["", "ạ", "nhé", "với", "giúp mình", "nha", "?"]

    train_rows: List[Dict[str, str]] = []
    val_rows: List[Dict[str, str]] = []

    for label, bases in TRAIN_BASES.items():
        if label == "short_chitchat":
            samples = _expand_templates(
                bases,
                ["", "ê", "này"],
                ["", "nhé", "ạ", "!"],
                rng,
                target_count=380,
                forbidden_texts=forbidden_texts,
                include_noisy=True,
            )
        else:
            samples = _expand_templates(
                bases,
                train_prefixes,
                train_suffixes,
                rng,
                target_count=440,
                forbidden_texts=forbidden_texts,
                include_noisy=True,
            )
        rng.shuffle(samples)
        split_idx = int(len(samples) * 0.82)
        for text in samples[:split_idx]:
            train_rows.append({"text": text, "label": label})
        for text in samples[split_idx:]:
            val_rows.append({"text": text, "label": label})

    ood_samples = _expand_templates(
        TRAIN_OOD_BASES,
        ["", "ad ơi", "cho hỏi"],
        ["", "ạ", "nhé", "?"],
        rng,
        target_count=540,
        forbidden_texts=forbidden_texts,
        include_noisy=True,
    )
    rng.shuffle(ood_samples)
    ood_split = int(len(ood_samples) * 0.82)
    for text in ood_samples[:ood_split]:
        train_rows.append({"text": text, "label": "ood"})
    for text in ood_samples[ood_split:]:
        val_rows.append({"text": text, "label": "ood"})

    rng.shuffle(train_rows)
    rng.shuffle(val_rows)

    train_val_set = {r["text"].strip().lower() for r in (train_rows + val_rows)}
    assert len(train_val_set & forbidden_texts) == 0, "Detected train/test text overlap!"

    _write_jsonl(output_dir / "train.jsonl", train_rows)
    _write_jsonl(output_dir / "val.jsonl", val_rows)
    _write_jsonl(output_dir / "test_clean.jsonl", test_clean_rows)
    _write_jsonl(output_dir / "test_noisy.jsonl", test_noisy_rows)
    _write_jsonl(output_dir / "test_ood_hard.jsonl", test_ood_rows)

    return {
        "train": len(train_rows),
        "val": len(val_rows),
        "test_clean": len(test_clean_rows),
        "test_noisy": len(test_noisy_rows),
        "test_ood_hard": len(test_ood_rows),
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Build intent classification & OOD benchmark datasets.")
    default_out = Path(__file__).resolve().parent / "data"
    parser.add_argument("--output-dir", type=Path, default=default_out)
    parser.add_argument("--seed", type=int, default=SEED)
    args = parser.parse_args()

    counts = build_all_datasets(args.output_dir, seed=args.seed)
    print(f"Dataset generated at: {args.output_dir}")
    for split, count in counts.items():
        print(f"  - {split}: {count} samples")


if __name__ == "__main__":
    main()
