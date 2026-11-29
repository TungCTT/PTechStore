# Benchmark Local DL Intent Router (TextCNN vs BiLSTM vs PhoBERT-base-v2)

| Model | F1 Clean | F1 Noisy | Fast-Path Precision | OOD FAR (lower=better) | Coverage Clean | Coverage Noisy | Latency p50 (ms) | Latency p95 (ms) | ONNX Size (MB) |
|---|---|---|---|---|---|---|---|---|---|
| textcnn | 0.9492 | 0.9299 | 0.9873 | 0.0270 | 0.7700 | 0.8000 | 0.36 | 0.47 | 0.88 |
| bilstm | 0.9699 | 0.9413 | 0.9716 | 0.0811 | 0.8700 | 0.8600 | 1.34 | 4.99 | 1.99 |
| phobert | 0.9799 | 0.9699 | 0.9945 | 0.0000 | 0.9200 | 0.8900 | 75.94 | 187.35 | 129.12 |

## Detailed Error & Rejection Analysis

### Model: TEXTCNN
- **Reject reasons (`test_clean`):** `{"low_confidence_ood": 16, "oov_content_unseen": 7}`
- **Reject reasons (`test_noisy`):** `{"low_confidence_ood": 18, "oov_content_unseen": 2}`
- **OOD gate breakdown (`test_ood_hard`):** `{"low_confidence_ood": 29, "oov_content_unseen": 7}`

| Intent (`test_clean`) | Total | Accepted | Correct Accepted | Coverage | Raw F1 |
|---|---|---|---|---|---|
| `short_chitchat` | 20 | 14 | 14 | 70.00% | 0.8947 |
| `refund_request` | 20 | 19 | 19 | 95.00% | 0.9756 |
| `promotion_info` | 20 | 17 | 17 | 85.00% | 0.9756 |
| `member_tier_info` | 20 | 17 | 17 | 85.00% | 1.0000 |
| `shop_policy` | 20 | 10 | 10 | 50.00% | 0.9000 |

- **OOD False Accepts (1):**
  - `laptop dell xps 13 có được áp dụng khuyến mãi giảm giá nào không` -> predicted `promotion_info` (prob=0.8645, oov=0.0, dist=0.1072)
- **Fast-Path Misclassifications (1):**
  - `[test_noisy]` `bn co the giup gi cho toi` | true=`short_chitchat` vs pred=`promotion_info` (prob=0.9308, oov=0.0)
- **Sample False Rejects on `test_clean` (top 10):**
  - `chào cửa hàng` | true=`short_chitchat`, top_pred=`shop_policy` | reason=`low_confidence_ood` (prob=0.5426, oov=0.0, dist=0.2454)
  - `hello ptechstore` | true=`short_chitchat`, top_pred=`short_chitchat` | reason=`low_confidence_ood` (prob=0.1641, oov=0.0, dist=0.2766)
  - `cho mình chào một tiếng` | true=`short_chitchat`, top_pred=`short_chitchat` | reason=`oov_content_unseen` (prob=0.1054, oov=0.5, dist=0.305)
  - `rất vui được trò chuyện với bạn` | true=`short_chitchat`, top_pred=`short_chitchat` | reason=`oov_content_unseen` (prob=0.1006, oov=0.6667, dist=0.2395)
  - `shop ơi nghe máy không` | true=`short_chitchat`, top_pred=`shop_policy` | reason=`low_confidence_ood` (prob=0.0263, oov=0.0, dist=0.396)
  - `bạn có thể giúp gì cho tôi` | true=`short_chitchat`, top_pred=`promotion_info` | reason=`oov_content_unseen` (prob=0.899, oov=1.0, dist=0.1085)
  - `làm sao để tạo phiếu hoàn tiền ngay bây giờ` | true=`refund_request`, top_pred=`refund_request` | reason=`low_confidence_ood` (prob=0.4056, oov=0.2857, dist=0.1742)
  - `shop có đang tổ chức đợt giảm giá nào không` | true=`promotion_info`, top_pred=`promotion_info` | reason=`oov_content_unseen` (prob=0.9984, oov=0.4, dist=0.0158)
  - `tháng này cửa hàng có chương trình sale gì đặc biệt` | true=`promotion_info`, top_pred=`promotion_info` | reason=`low_confidence_ood` (prob=0.2494, oov=0.0, dist=0.2157)
  - `cho hỏi shop có đợt khuyến mãi nào đang hoạt động` | true=`promotion_info`, top_pred=`promotion_info` | reason=`oov_content_unseen` (prob=0.9946, oov=0.4, dist=0.0384)

### Model: BILSTM
- **Reject reasons (`test_clean`):** `{"oov_content_unseen": 7, "low_confidence_ood": 6}`
- **Reject reasons (`test_noisy`):** `{"low_confidence_ood": 12, "oov_content_unseen": 2}`
- **OOD gate breakdown (`test_ood_hard`):** `{"low_confidence_ood": 27, "oov_content_unseen": 7}`

| Intent (`test_clean`) | Total | Accepted | Correct Accepted | Coverage | Raw F1 |
|---|---|---|---|---|---|
| `short_chitchat` | 20 | 16 | 16 | 80.00% | 0.9474 |
| `refund_request` | 20 | 19 | 19 | 95.00% | 1.0000 |
| `promotion_info` | 20 | 18 | 18 | 90.00% | 0.9524 |
| `member_tier_info` | 20 | 19 | 19 | 95.00% | 0.9756 |
| `shop_policy` | 20 | 15 | 15 | 75.00% | 0.9744 |

- **OOD False Accepts (3):**
  - `chính sách bảo hành của mẫu tai nghe sony wh1000xm5 có đổi mới không` -> predicted `shop_policy` (prob=1.0, oov=0.0, dist=0.0041)
  - `bạn có biết cách tối ưu fps khi chơi valorant không` -> predicted `member_tier_info` (prob=0.9843, oov=0.2857, dist=0.1065)
  - `chao shop, mau lenovo loq 15 con hang o cua hang khong` -> predicted `member_tier_info` (prob=0.9338, oov=0.0, dist=0.1468)
- **Fast-Path Misclassifications (2):**
  - `[test_noisy]` `bn co the giup gi cho toi` | true=`short_chitchat` vs pred=`promotion_info` (prob=0.9995, oov=0.0)
  - `[test_noisy]` `thoi han bh chinh hang toi da la bao nhieu thang` | true=`shop_policy` vs pred=`member_tier_info` (prob=0.9154, oov=0.0)
- **Sample False Rejects on `test_clean` (top 10):**
  - `cho mình chào một tiếng` | true=`short_chitchat`, top_pred=`short_chitchat` | reason=`oov_content_unseen` (prob=0.9046, oov=0.5, dist=0.202)
  - `rất vui được trò chuyện với bạn` | true=`short_chitchat`, top_pred=`short_chitchat` | reason=`oov_content_unseen` (prob=0.9438, oov=0.6667, dist=0.1482)
  - `shop ơi nghe máy không` | true=`short_chitchat`, top_pred=`promotion_info` | reason=`low_confidence_ood` (prob=0.0019, oov=0.0, dist=0.3169)
  - `bạn có thể giúp gì cho tôi` | true=`short_chitchat`, top_pred=`promotion_info` | reason=`oov_content_unseen` (prob=0.9999, oov=1.0, dist=0.0118)
  - `làm sao để tạo phiếu hoàn tiền ngay bây giờ` | true=`refund_request`, top_pred=`refund_request` | reason=`low_confidence_ood` (prob=0.6596, oov=0.2857, dist=0.1491)
  - `shop có đang tổ chức đợt giảm giá nào không` | true=`promotion_info`, top_pred=`promotion_info` | reason=`oov_content_unseen` (prob=1.0, oov=0.4, dist=0.0056)
  - `cho hỏi shop có đợt khuyến mãi nào đang hoạt động` | true=`promotion_info`, top_pred=`promotion_info` | reason=`oov_content_unseen` (prob=1.0, oov=0.4, dist=0.0038)
  - `hệ thống chia mấy hạng thành viên và ưu đãi ra sao` | true=`member_tier_info`, top_pred=`member_tier_info` | reason=`oov_content_unseen` (prob=1.0, oov=0.4, dist=0.001)
  - `nếu chưa thanh toán đơn vnpay thì bao lâu hệ thống tự hủy` | true=`shop_policy`, top_pred=`shop_policy` | reason=`oov_content_unseen` (prob=1.0, oov=0.2727, dist=0.0007)
  - `sản phẩm trả lại cần đáp ứng những điều kiện gì` | true=`shop_policy`, top_pred=`member_tier_info` | reason=`low_confidence_ood` (prob=0.0001, oov=0.2857, dist=0.5185)

### Model: PHOBERT
- **Reject reasons (`test_clean`):** `{"low_confidence_ood": 8}`
- **Reject reasons (`test_noisy`):** `{"low_confidence_ood": 11}`
- **OOD gate breakdown (`test_ood_hard`):** `{"low_confidence_ood": 37}`

| Intent (`test_clean`) | Total | Accepted | Correct Accepted | Coverage | Raw F1 |
|---|---|---|---|---|---|
| `short_chitchat` | 20 | 18 | 18 | 90.00% | 1.0000 |
| `refund_request` | 20 | 20 | 20 | 100.00% | 0.9524 |
| `promotion_info` | 20 | 20 | 20 | 100.00% | 1.0000 |
| `member_tier_info` | 20 | 20 | 20 | 100.00% | 1.0000 |
| `shop_policy` | 20 | 14 | 14 | 70.00% | 0.9474 |

- **OOD False Accepts (0):**
  - Khong co cau OOD nao bi doan nham.
- **Fast-Path Misclassifications (1):**
  - `[test_noisy]` `toi co the den truc tiep cua hang de nhan don khong` | true=`shop_policy` vs pred=`refund_request` (prob=0.9838, oov=0.0)
- **Sample False Rejects on `test_clean` (top 8):**
  - `shop ơi nghe máy không` | true=`short_chitchat`, top_pred=`short_chitchat` | reason=`low_confidence_ood` (prob=0.5052, oov=0.0, dist=0.1527)
  - `bạn có thể giúp gì cho tôi` | true=`short_chitchat`, top_pred=`short_chitchat` | reason=`low_confidence_ood` (prob=0.1419, oov=0.0, dist=0.273)
  - `tôi có thể đến trực tiếp cửa hàng để nhận đơn không` | true=`shop_policy`, top_pred=`refund_request` | reason=`low_confidence_ood` (prob=0.3075, oov=0.0, dist=0.2805)
  - `sản phẩm trả lại cần đáp ứng những điều kiện gì` | true=`shop_policy`, top_pred=`shop_policy` | reason=`low_confidence_ood` (prob=0.0574, oov=0.0, dist=0.2799)
  - `cho mình đọc lại toàn bộ chính sách bán hàng của shop` | true=`shop_policy`, top_pred=`shop_policy` | reason=`low_confidence_ood` (prob=0.2814, oov=0.0, dist=0.188)
  - `hoàn tiền cho đơn thanh toán cod mất khoảng mấy ngày` | true=`shop_policy`, top_pred=`shop_policy` | reason=`low_confidence_ood` (prob=0.6147, oov=0.0, dist=0.1558)
  - `cần giữ lại tem hay hóa đơn gì để được bảo hành và đổi trả` | true=`shop_policy`, top_pred=`shop_policy` | reason=`low_confidence_ood` (prob=0.7237, oov=0.0, dist=0.1121)
  - `đơn hàng như thế nào mới đủ điều kiện hoàn trả` | true=`shop_policy`, top_pred=`refund_request` | reason=`low_confidence_ood` (prob=0.0079, oov=0.0, dist=0.4237)


## Visualization Charts

- `charts/01_loss_curves.png`
- `charts/02_quality_metrics.png`
- `charts/03_speed_vs_accuracy.png`
- `charts/04_per_class_coverage.png`
- `charts/05_confusion_matrices.png`
- `charts/06_ood_score_distribution.png`
- `charts/07_rejection_reasons.png`
