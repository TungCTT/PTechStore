# Huấn luyện & Benchmark Local DL Intent Router (TextCNN, BiLSTM, PhoBERT-base-v2)

Pipeline này train và so sánh 3 mô hình Deep Learning cho 5 fast-path routes (`short_chitchat`, `refund_request`, `promotion_info`, `member_tier_info`, `shop_policy`) kết hợp **Outlier Exposure + 5 Sigmoid Heads + Temperature Scaling + Centroid OOD Distance** để từ chối đoán các câu ngoài tập train và đẩy sang Gemini LLM Router.

## 1. Chuẩn bị môi trường train

> Lưu ý: `PyTorch` và `onnxruntime` thường hỗ trợ ổn định nhất trên **Python 3.10 – 3.12**. Nếu môi trường hiện tại đang chạy Python 3.14, hãy tạo một venv riêng bằng Python 3.11/3.12 để train & export ONNX.

```powershell
cd d:\backend-service\rag-chatbot
py -3.11 -m venv .venv-train
.\.venv-train\Scripts\Activate.ps1
pip install -r training\requirements-train.txt
```

## 2. Sinh dữ liệu & Huấn luyện + Benchmark cả 3 model

```powershell
# Bước 1 (tuỳ chọn - train script sẽ tự sinh nếu chưa có):
python training\build_dataset.py

# Bước 2: Train & Benchmark TextCNN + BiLSTM + vinai/phobert-base-v2
python training\train_and_benchmark.py --models textcnn bilstm phobert
```

Hoặc chỉ chạy nhanh 2 model nhẹ (không cần tải PhoBERT ~540MB):
```powershell
python training\train_and_benchmark.py --models textcnn bilstm
```

## 3. Kết quả đầu ra

Artifacts sau khi chạy được lưu tại `rag-chatbot/artifacts/intent_router/`:
- `textcnn/` (`model.onnx`, `vocab.json`, `metadata.json`)
- `bilstm/` (`model.onnx`, `vocab.json`, `metadata.json`)
- `phobert/` (`model.onnx` đã quantize INT8, `tokenizer/`, `metadata.json`)
- `benchmark_results.json` & `benchmark_report.md` (bảng so sánh `F1 Clean`, `F1 Noisy`, `Fast-Path Precision`, `OOD FAR`, `Coverage`, `Latency p50/p95`, `Model Size`).

## 4. Kích hoạt model tốt nhất vào `rag-chatbot`

Trong `rag-chatbot/.env`:
```env
LOCAL_INTENT_ROUTER_ENABLED=true
LOCAL_INTENT_MODEL_TYPE=bilstm   # hoặc textcnn / phobert
LOCAL_INTENT_MODEL_DIR=artifacts/intent_router
```

> Lưu ý runtime: Để service `rag-chatbot` chạy được inference ONNX thật, venv chạy FastAPI cần cài thêm `onnxruntime` và `numpy` (và `transformers` + `pyvi` nếu chọn `phobert`). Nếu chưa cài hoặc chưa có artifact, `LocalIntentRouter` sẽ tự động bỏ qua an toàn và đẩy về Gemini LLM Router.
