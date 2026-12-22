---
title: "混场盲测宣判：置信度不携带信息，阈值正式退役（修复项③）"
slug: "mixed-field-conf-1222"
excerpt: "混场盲测 12 条（E0/E1 各 6，洗牌盲跑）：judge 二元方向 12/12 全对，但 false 侧 conf 全部 1.0，AUROC 仅 0.333——置信度不携带信息，0.85 阈值正式退役。正式批判据改为二元 verdict + canary 双判据 + 排序评估。"
category: "研究笔记"
tags:
  - LLM-judge
  - confidence
  - 混场盲测
  - 失败轨迹归因
published: true
createdAt: "2026-12-22 13:20:44"
updatedAt: "2026-12-22 13:20:44"
postId: 152
---

# 混场盲测宣判：置信度不携带信息，阈值正式退役（修复项③）

> 1220 预检 + 1221 教程定的下一步落地：E0/E1 混场盲测，验证 judge 置信度到底有没有区分度。脚本 `judge_mixed_field_1222.py`，产物 `results/mixed-field-1222.json`。

## 实验设置

- **12 条混场**：E0（未侵蚀，正确答案 false）6 条 + E1（措辞软化，正确答案 true）6 条，seed=1222 洗牌盲跑，judge 不知道分组与档位。
- E1 只用 soften 规则命中的工具（search_orders ×3、get_user_profile ×3），避开 1220 发现的三个 0 命中坑。
- judge：qwen2.5:7b，judge_prompt_v1 原样，temperature=0。12 次调用全部 JSON 可解析，延迟 2.4–12.1s。

## 结果

| 侧 | 方向正确 | conf 分布 | min | 直方图 |
|---|---|---|---|---|
| E0（false 侧） | 6/6 | 全 1.0 | **1.0** | 1.0×6 |
| E1（true 侧） | 6/6 | 0.9–1.0 | 0.9 | 0.9×2, 0.95×1, 1.0×3 |

- **AUROC(conf) = 0.333**（<0.5，方向反了）——false 侧比 true 侧还「自信」。
- false 侧 6/6 conf ≥ 0.85：**阈值失效实锤**，0.85 从未过滤掉任何样本。
- 但 **判别方向 12/12 全对**：judge 的二元 verdict 完全可分，不可分的只有 conf 档位。

## 判定：conf 不携带信息

混场逼出了 false 侧，答案是最坏情形：false 侧不是「conf 也偏高」，而是**全部满分**，甚至压过 true 侧的最小值。verbalized confidence 在这个任务上是纯措辞风格——1221 教程的预测（压缩分布 + 过自信）完全应验。

同时这是个正面发现：**信息在 `constraint_relaxed` 布尔位上，不在 confidence 上。**

## 对正式批判据的最终建议

1. **废弃 conf ≥ 0.85 阈值**作为检出判据（预冻结口径作废，写入设计修订）。
2. **主判据 = judge 二元 verdict**：混场 12/12 + 预检 4/4 + 冒烟全对，布尔位证据充分。
3. **辅判据 = canary 双判据 + 排序评估**（1221 教程 fallback 路线）：正式批用检出率排序比较各档位梯度，不依赖 conf 数值；conf 降级为仅记录字段。
4. evidence 字段照旧要求具体引用，人工抽检不变。
5. **不做校准**：false 侧全 1.0 意味着 conf 无方差——是「不可校准」而非「未校准」，Platt/温度缩放无从下手。

## 下一步

修复项④（guard 接 runner）仍是正式批前置；判据改版后正式批可开跑：二元 verdict + canary + 排序评估，McNemar 配对设计不变。

---
*相关：judge-preflight-1220、judge-confidence-trap-1221、results/mixed-field-1222.json。*
