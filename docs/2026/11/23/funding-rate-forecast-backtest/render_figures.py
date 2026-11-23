"""Render the report's static heatmaps from the archived matched scores."""
import csv
import os
from pathlib import Path

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.colors import LinearSegmentedColormap
from matplotlib.font_manager import FontProperties
from matplotlib.patches import Rectangle

ROOT = Path(__file__).resolve().parent
SCORES = ROOT / "evidence/matched/summary.csv"
FONT = FontProperties(fname=os.getenv("FUNDING_REPORT_CJK_FONT", "/System/Library/Fonts/Hiragino Sans GB.ttc"))
HORIZONS = (8, 24, 48, 72, 168)
MODELS = {
    "zero": "零预测",
    "last-rate": "末次费率延续",
    "anchor-baseline": "Anchor Baseline",
    "anchor-reversion": "Anchor Funding Reversion",
    "pulse-v2": "Pulse v2",
    "pulse-v2-4": "Pulse v2-4",
    "pulse-v2-6": "Pulse v2-6",
    "pulse-v3": "Pulse v3",
    "pulse-v3-4": "Pulse v3-4",
    "pulse-v3-6": "Pulse v3-6",
    "pulse-v4": "Pulse v4",
    "anchor-shrink-25": "Anchor 收缩 25%",
    "anchor-shrink-50": "Anchor 收缩 50%",
    "anchor-shrink-75": "Anchor 收缩 75%",
    "robust-mean-reversion": "稳健均值回归",
    "regime-gated-reversion": "状态门控回归",
    "direct-window-median": "历史窗口中位数",
    "conditional-median": "条件中位数",
    "robust-median-blend": "稳健回归 + 条件中位数",
    "lightgbm": "冻结 LightGBM（Pulse v5）",
}
SCOPES = {
    "single-perp": "单腿永续",
    "spot+perp": "现货 + 永续",
    "perp+perp": "永续 + 永续",
}
METRICS = {
    "mae_bp": ("mae", "平均绝对误差（MAE）", "bp", False),
    "rmse_bp": ("rmse", "均方根误差（RMSE）", "bp", False),
    "direction_pct": ("direction", "方向命中率", "%", True),
}
PALETTE = LinearSegmentedColormap.from_list("funding", ("#f3f5f5", "#b8ddd0", "#70bba6", "#075642"))


def render(scores, metric, filename, title, unit, high_is_best):
    fig, axes = plt.subplots(1, 3, figsize=(19, 9.8))
    fig.patch.set_facecolor("white")
    fig.subplots_adjust(left=.145, right=.99, bottom=.085, top=.83, wspace=.10)
    fig.text(.025, .96, title, fontsize=25, fontproperties=FONT, color="#142e32")
    comparison = "越高越好" if high_is_best else "越低越好"
    fig.text(.027, .915, f"同样本逐小时回放  ·  2026-10-01 至 2026-11-22 UTC  ·  单位 {unit}  ·  {comparison}",
             fontsize=12, fontproperties=FONT, color="#42545a")
    for index, ((scope, scope_title), ax) in enumerate(zip(SCOPES.items(), axes)):
        ax.set_xlim(-.5, 4.5)
        ax.set_ylim(len(MODELS)-.5, -.5)
        ax.set_title(scope_title, pad=27, fontsize=16, fontproperties=FONT, color="#142e32")
        ax.set_xticks(range(5), [f"{h}h" for h in HORIZONS])
        ax.xaxis.tick_top()
        ax.set_yticks(range(len(MODELS)), list(MODELS.values()) if index == 0 else [""] * len(MODELS),
                      fontproperties=FONT, fontsize=10)
        ax.tick_params(length=0, pad=5)
        for spine in ax.spines.values():
            spine.set_visible(False)
        for col, horizon in enumerate(HORIZONS):
            values = {model: scores[scope, horizon, model][metric]
                      for model in MODELS if (scope, horizon, model) in scores}
            ranked = sorted(values.values(), reverse=high_is_best)
            for row, model in enumerate(MODELS):
                value = values.get(model)
                position = 1 - ranked.index(value) / (len(ranked) - 1) if value is not None else 0
                color = PALETTE(position) if value is not None else "#fafbfb"
                winner = value == ranked[0]
                ax.add_patch(Rectangle((col-.5, row-.5), 1, 1, facecolor=color,
                                       edgecolor="white", linewidth=1))
                if winner:
                    ax.add_patch(Rectangle((col-.46, row-.43), .92, .86, fill=False,
                                           edgecolor="#e1f8ed", linewidth=1))
                label = "—" if value is None else f"{value:.2f}" if high_is_best else f"{value:.3f}"
                ax.text(col, row, label, ha="center", va="center", fontsize=10, fontproperties=FONT,
                        color="white" if position > .79 else "#15373b",
                        fontweight="bold" if winner else "normal")
        for row in (1, 3, 10, 18):
            ax.axhline(row+.5, linewidth=1.1, color="#b8c9c7")
    fig.text(.027, .035, "颜色按同一结构、同一周期内的名次加深，最优值加框。横线分隔对照、原有 Anchor、原有 Pulse、新规则和 LightGBM。— 表示该结构不适用。",
             fontsize=10, fontproperties=FONT, color="#42545a")
    fig.savefig(ROOT / "figures" / f"{filename}.png", dpi=165, facecolor="white")
    plt.close(fig)


def main():
    with SCORES.open(encoding="utf-8", newline="") as source:
        scores = {(row["structure"], int(row["horizon"]), row["model"]):
                  {metric: float(row[metric]) for metric in METRICS}
                  for row in csv.DictReader(source)}
    assert {key[2] for key in scores} == MODELS.keys(), "Model labels do not match the evidence CSV"
    for metric, options in METRICS.items():
        render(scores, metric, *options)


if __name__ == "__main__":
    main()
