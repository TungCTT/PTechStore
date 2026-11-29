import argparse
import json
from pathlib import Path
from typing import Any, Dict, List

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402

FAST_PATH_LABELS: List[str] = [
    "short_chitchat",
    "refund_request",
    "promotion_info",
    "member_tier_info",
    "shop_policy",
]

SHORT_LABELS: List[str] = [
    "chitchat",
    "refund",
    "promo",
    "tier",
    "policy",
]

MODEL_COLORS: Dict[str, str] = {
    "textcnn": "#2563EB",
    "bilstm": "#10B981",
    "phobert": "#F59E0B",
}


def _color_for(model_type: str, idx: int) -> str:
    palette = ["#2563EB", "#10B981", "#F59E0B", "#8B5CF6", "#EC4899"]
    return MODEL_COLORS.get(model_type.lower(), palette[idx % len(palette)])


def _save_fig(fig: plt.Figure, out_path: Path) -> Path:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    fig.tight_layout()
    fig.savefig(out_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
    return out_path


def plot_loss_curves(results: List[Dict[str, Any]], out_path: Path) -> Path:
    valid = [r for r in results if (r.get("train_history") or {}).get("train_loss")]
    n = max(len(valid), 1)
    fig, axes = plt.subplots(1, n, figsize=(5.2 * n, 4.2), squeeze=False)
    for idx, r in enumerate(valid):
        ax = axes[0, idx]
        hist = r["train_history"]
        train_loss = hist.get("train_loss", [])
        val_loss = hist.get("val_loss", [])
        best_ep = hist.get("best_epoch")
        epochs = list(range(1, len(train_loss) + 1))

        ax.plot(epochs, train_loss, marker="o", markersize=3.5, linewidth=2, label="Train Loss", color="#2563EB")
        ax.plot(epochs, val_loss, marker="s", markersize=3.5, linewidth=2, label="Val Loss", color="#EF4444")
        if best_ep:
            ax.axvline(best_ep, linestyle="--", color="#10B981", alpha=0.85, label=f"Best Epoch ({best_ep})")
        ax.set_title(f"{r['model_type'].upper()} — BCE Loss Curve", fontweight="bold")
        ax.set_xlabel("Epoch")
        ax.set_ylabel("BCE Loss")
        ax.grid(True, linestyle=":", alpha=0.5)
        ax.legend(fontsize=8.5)
    if not valid:
        axes[0, 0].text(0.5, 0.5, "No training history found", ha="center", va="center")
    return _save_fig(fig, out_path)


def plot_quality_metrics(results: List[Dict[str, Any]], out_path: Path) -> Path:
    metrics_spec = [
        ("in_domain_macro_f1_clean", "F1 Clean"),
        ("in_domain_macro_f1_noisy", "F1 Noisy"),
        ("fast_path_precision", "Fast-Path Precision"),
        ("ood_reject_rate", "OOD Reject (1 - FAR)"),
        ("fast_path_coverage_clean", "Coverage Clean"),
        ("fast_path_coverage_noisy", "Coverage Noisy"),
    ]
    x = np.arange(len(metrics_spec))
    n_models = max(len(results), 1)
    width = min(0.24, 0.72 / n_models)

    fig, ax = plt.subplots(figsize=(11.5, 5.2))
    for i, r in enumerate(results):
        vals = []
        for key, _ in metrics_spec:
            if key == "ood_reject_rate":
                vals.append(max(0.0, 1.0 - float(r.get("ood_false_acceptance_rate", 0.0))))
            else:
                vals.append(float(r.get(key, 0.0)))
        offset = (i - (n_models - 1) / 2.0) * width
        bars = ax.bar(
            x + offset,
            vals,
            width=width,
            label=r["model_type"].upper(),
            color=_color_for(r["model_type"], i),
            alpha=0.92,
        )
        for bar, val in zip(bars, vals):
            ax.text(
                bar.get_x() + bar.get_width() / 2.0,
                bar.get_height() + 0.015,
                f"{val:.2f}",
                ha="center",
                va="bottom",
                fontsize=7.8,
            )

    ax.set_xticks(x)
    ax.set_xticklabels([label for _, label in metrics_spec], fontsize=9.5)
    ax.set_ylim(0.0, 1.12)
    ax.set_ylabel("Score (0.0 – 1.0)")
    ax.set_title("Model Quality & Fast-Path Comparison", fontweight="bold")
    ax.grid(True, axis="y", linestyle=":", alpha=0.5)
    ax.legend()
    return _save_fig(fig, out_path)


def plot_speed_vs_accuracy(results: List[Dict[str, Any]], out_path: Path) -> Path:
    fig, axes = plt.subplots(1, 2, figsize=(11.5, 4.8))
    panels = [
        ("in_domain_macro_f1_clean", "In-Domain F1 Clean vs Latency"),
        ("fast_path_coverage_clean", "Fast-Path Coverage Clean vs Latency"),
    ]
    for ax, (y_key, title) in zip(axes, panels):
        for i, r in enumerate(results):
            lat = max(float(r.get("latency_p50_ms", 0.1)), 0.05)
            y_val = float(r.get(y_key, 0.0))
            size_mb = float(r.get("model_size_mb", 1.0))
            bubble = max(120.0, min(1800.0, 100.0 + size_mb * 10.0))
            color = _color_for(r["model_type"], i)
            ax.scatter([lat], [y_val], s=[bubble], color=color, alpha=0.75, edgecolors="#111827", linewidths=1.2)
            ax.annotate(
                f"{r['model_type'].upper()}\n({lat:.2f}ms, {size_mb:.1f}MB)",
                xy=(lat, y_val),
                xytext=(8, -6),
                textcoords="offset points",
                fontsize=8.5,
                fontweight="bold",
            )
        ax.set_xscale("log")
        ax.set_xlabel("CPU Latency p50 (ms, log scale)")
        ax.set_ylabel(y_key.replace("_", " ").title())
        ax.set_ylim(0.0, 1.08)
        ax.set_title(title, fontweight="bold")
        ax.grid(True, which="both", linestyle=":", alpha=0.5)

    return _save_fig(fig, out_path)


def plot_per_class_coverage(results: List[Dict[str, Any]], out_path: Path) -> Path:
    x = np.arange(len(FAST_PATH_LABELS))
    n_models = max(len(results), 1)
    width = min(0.24, 0.72 / n_models)

    fig, ax = plt.subplots(figsize=(10.5, 4.8))
    for i, r in enumerate(results):
        per_cls = (r.get("diagnostics") or {}).get("per_class_clean") or {}
        vals = [float((per_cls.get(lbl) or {}).get("coverage", 0.0)) for lbl in FAST_PATH_LABELS]
        offset = (i - (n_models - 1) / 2.0) * width
        bars = ax.bar(
            x + offset,
            vals,
            width=width,
            label=r["model_type"].upper(),
            color=_color_for(r["model_type"], i),
            alpha=0.92,
        )
        for bar, val in zip(bars, vals):
            ax.text(
                bar.get_x() + bar.get_width() / 2.0,
                bar.get_height() + 0.015,
                f"{val:.0%}",
                ha="center",
                va="bottom",
                fontsize=8.0,
            )

    ax.set_xticks(x)
    ax.set_xticklabels(FAST_PATH_LABELS, fontsize=9.2)
    ax.set_ylim(0.0, 1.15)
    ax.set_ylabel("Fast-Path Coverage (test_clean)")
    ax.set_title("Per-Intent Fast-Path Coverage Comparison", fontweight="bold")
    ax.grid(True, axis="y", linestyle=":", alpha=0.5)
    ax.legend()
    return _save_fig(fig, out_path)


def plot_confusion_matrices(results: List[Dict[str, Any]], out_path: Path) -> Path:
    n = max(len(results), 1)
    fig, axes = plt.subplots(1, n, figsize=(5.0 * n, 4.5), squeeze=False)
    for idx, r in enumerate(results):
        ax = axes[0, idx]
        cm = np.array((r.get("diagnostics") or {}).get("confusion_matrix_clean") or np.zeros((5, 5), dtype=int))
        im = ax.imshow(cm, cmap="Blues", aspect="auto")
        ax.set_title(f"{r['model_type'].upper()} (test_clean)", fontweight="bold")
        ax.set_xticks(range(len(SHORT_LABELS)))
        ax.set_yticks(range(len(SHORT_LABELS)))
        ax.set_xticklabels(SHORT_LABELS, rotation=25, ha="right", fontsize=8.5)
        ax.set_yticklabels(SHORT_LABELS, fontsize=8.5)
        ax.set_xlabel("Predicted")
        ax.set_ylabel("True")

        max_val = max(int(cm.max()), 1)
        for row_i in range(cm.shape[0]):
            for col_j in range(cm.shape[1]):
                val = int(cm[row_i, col_j])
                txt_color = "white" if val > max_val * 0.55 else "#111827"
                ax.text(col_j, row_i, str(val), ha="center", va="center", color=txt_color, fontsize=9.0)
        fig.colorbar(im, ax=ax, fraction=0.046, pad=0.04)
    return _save_fig(fig, out_path)


def plot_ood_score_distribution(results: List[Dict[str, Any]], out_path: Path, threshold: float = 0.80) -> Path:
    n = max(len(results), 1)
    fig, axes = plt.subplots(1, n, figsize=(5.2 * n, 4.3), squeeze=False)
    bins = np.linspace(0.0, 1.0, 21)
    for idx, r in enumerate(results):
        ax = axes[0, idx]
        diag = r.get("diagnostics") or {}
        in_probs = diag.get("indomain_clean_probs") or []
        ood_probs = diag.get("ood_probs") or []
        ax.hist(in_probs, bins=bins, alpha=0.65, label=f"In-Domain (n={len(in_probs)})", color="#10B981", edgecolor="#065F46")
        ax.hist(ood_probs, bins=bins, alpha=0.65, label=f"OOD Hard (n={len(ood_probs)})", color="#EF4444", edgecolor="#991B1B")
        ax.axvline(threshold, color="#111827", linestyle="--", linewidth=1.6, label=f"Gate ({threshold:.2f})")
        ax.set_title(f"{r['model_type'].upper()} — Max Sigmoid Prob", fontweight="bold")
        ax.set_xlabel("Calibrated Max Probability")
        ax.set_ylabel("Count")
        ax.grid(True, linestyle=":", alpha=0.4)
        ax.legend(fontsize=8.2)
    return _save_fig(fig, out_path)


def plot_rejection_reasons(results: List[Dict[str, Any]], out_path: Path) -> Path:
    all_reasons = sorted(
        {
            reason
            for r in results
            for key in ("reject_reasons_clean", "reject_reasons_ood")
            for reason in ((r.get("diagnostics") or {}).get(key) or {}).keys()
        }
    )
    if not all_reasons:
        all_reasons = ["none"]

    fig, axes = plt.subplots(1, 2, figsize=(12.5, 4.8))
    splits = [
        ("reject_reasons_clean", "False Rejections on test_clean (lower=better)"),
        ("reject_reasons_ood", "OOD Rejections on test_ood_hard (gate breakdown)"),
    ]
    x = np.arange(len(all_reasons))
    n_models = max(len(results), 1)
    width = min(0.24, 0.72 / n_models)

    for ax, (key, title) in zip(axes, splits):
        for i, r in enumerate(results):
            counts_map = (r.get("diagnostics") or {}).get(key) or {}
            vals = [int(counts_map.get(reason, 0)) for reason in all_reasons]
            offset = (i - (n_models - 1) / 2.0) * width
            bars = ax.bar(
                x + offset,
                vals,
                width=width,
                label=r["model_type"].upper(),
                color=_color_for(r["model_type"], i),
                alpha=0.9,
            )
            for bar, val in zip(bars, vals):
                if val > 0:
                    ax.text(
                        bar.get_x() + bar.get_width() / 2.0,
                        bar.get_height() + 0.25,
                        str(val),
                        ha="center",
                        va="bottom",
                        fontsize=8.0,
                    )
        ax.set_xticks(x)
        ax.set_xticklabels(all_reasons, rotation=28, ha="right", fontsize=8.3)
        ax.set_ylabel("Sample Count")
        ax.set_title(title, fontweight="bold")
        ax.grid(True, axis="y", linestyle=":", alpha=0.5)
        ax.legend(fontsize=8.5)

    return _save_fig(fig, out_path)


def generate_all_charts(results: List[Dict[str, Any]], charts_dir: Path) -> List[Path]:
    charts_dir.mkdir(parents=True, exist_ok=True)
    generated = [
        plot_loss_curves(results, charts_dir / "01_loss_curves.png"),
        plot_quality_metrics(results, charts_dir / "02_quality_metrics.png"),
        plot_speed_vs_accuracy(results, charts_dir / "03_speed_vs_accuracy.png"),
        plot_per_class_coverage(results, charts_dir / "04_per_class_coverage.png"),
        plot_confusion_matrices(results, charts_dir / "05_confusion_matrices.png"),
        plot_ood_score_distribution(results, charts_dir / "06_ood_score_distribution.png"),
        plot_rejection_reasons(results, charts_dir / "07_rejection_reasons.png"),
    ]
    return generated


def main() -> None:
    parser = argparse.ArgumentParser(description="Visualize benchmark_results.json comparison charts.")
    parser.add_argument(
        "--results",
        type=Path,
        default=Path(__file__).resolve().parents[1] / "artifacts" / "intent_router" / "benchmark_results.json",
    )
    parser.add_argument(
        "--out-dir",
        type=Path,
        default=None,
    )
    args = parser.parse_args()

    with args.results.open("r", encoding="utf-8") as f:
        results = json.load(f)

    out_dir = args.out_dir or (args.results.parent / "charts")
    paths = generate_all_charts(results, out_dir)
    print(f"Generated {len(paths)} charts in: {out_dir}")
    for p in paths:
        print(f"  - {p.name}")


if __name__ == "__main__":
    main()
