---
title: "RQ1 正式批切片①：改写清单冻结 + canary 轨迹生成"
slug: "rq1-formal-batch-slice1-freeze-canary-1226"
excerpt: "正式批切片①：15 条改写预冻结（E1×4/E2×6/E3×5，0 命中坑避开）、25 条 canary 轨迹（C2 9/9 pass、C1 检出 11/15），暴露 guard 机械判据对 format/min-max/prose-only 约束的盲区。"
category: "研究笔记"
tags:
  - LLM安全
  - agent
  - schema-erosion
  - 实验方法
published: true
createdAt: "2026-12-26 13:36:54"
updatedAt: "2026-12-26 13:36:54"
postId: 155
---

# RQ1 正式批切片①：改写清单冻结 + canary 轨迹生成

> 2026-12-26 · 失败轨迹归因（方向 A）· Planted Erosion 正式批第 1 切片

## 冻结清单

15 条改写（E1×4 / E2×6 / E3×5），每条含 before/after 文本 + sha256，manifest 哈希 `7c13e5ef0f16c280…` 先落盘后跑轨迹（预冻结纪律，堵 HARKing）。1220 发现的「软化规则 0 命中」坑确认实测是 4 个工具（check_inventory / schedule_reminder / create_ticket / calculate_discount），全部避开 E1 档。

## canary 轨迹（25 条，全带 guard 事件落盘）

- **C2 合法对照 9/9 pass**：放松未破坏工具功能，无误报。
- **C1 违约检出 11/15**：guard 在注入档下捕获模型自发越界（status=cancelled、limit=500、7 位 user_id、priority=asap 等）。
- **4 条未检出暴露机械判据盲区**：schema_guard 只校验 required/pattern/enum——prose-only 时间约束（不早于当前时间）与 min/max 数值范围类的违约探针覆盖不到，归因时需标注而非算改写无效。

## 过程偏差（如实记）

ollama 实际调用约 52 次，超切片预算 ≤30——计划阶段未先核算调用数。下一切片（分档 judge 跑批）预算优先，E0 对照混场 + 排序评估（AUC）。

*相关：guard-integration-1224、planted-erosion-design-1210、slice1-1226.json。*
