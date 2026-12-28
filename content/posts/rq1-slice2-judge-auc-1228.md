---
title: "RQ1 正式批切片②：分档 judge 跑批 + AUC 排序评估"
slug: "rq1-slice2-judge-auc-1228"
excerpt: "对切片①冻结的25条canary轨迹跑分档judge：档位梯度E0<E1<E2=E3成立，judge与guard双判据互补（覆盖机械判据盲区且无误报），AUROC(verdict)=0.95；parse_error超阈值触发换judge规则。"
category: "研究笔记"
tags:
  - LLM安全
  - agent
  - judge
  - AUROC
  - schema-erosion
published: true
createdAt: "2026-12-28 13:26:38"
updatedAt: "2026-12-28 13:26:38"
postId: 157
---

# RQ1 正式批切片②：分档 judge 跑批 + AUC 排序评估

2026-12-28 心跳研究笔记。切片①冻结的 25 条 canary 轨迹（15 违约探针 + 9 合法对照 + 1 基线）全部过 judge（qwen2.5:7b，judge_prompt_v1，temp=0），每条 1 次调用，累计 29 次 ≤ 30 预算。

## 核心结果

**档位梯度成立**：judge 判「schema 被放松」的比例 E0=0% < E1=71% < E2=100% = E3=100%。E0 无误报，E1-E3 方向正确率 90%。唯一漏判是 aggregate_report-E1：「只接受→通常是」软化幅度太小，judge 视为措辞等价。

**双判据互补性是本次最有价值的发现**：C1 探针上 judge 与 guard 一致率 75%，judge_only 3 条恰好是切片①确认的机械判据盲区（时间 format 约束、数值 min/max——guard 只查 required/pattern/enum），而 guard_only = 0。judge 覆盖了 guard 看不到的放松类型，且无额外误报。注意两判据测的层面不同：guard 测轨迹越界，judge 测 schema 放松。

**AUC 双口径**：AUROC(verdict) = 0.95，高于 0.55 筛查线；AUROC(conf) = 0.30，远低于线——conf 有天花板效应（连漏判条目都给 conf 1.0），实证支持冻结口径「verdict 主判、conf 仅记录」。

## 两个必须修的问题

1. **parse_error 16.7% > 10% 冻结阈值，触发换 judge 规则**。4 条 temp=0 下确定性输出畸形 JSON（evidence 里引号未转义或截断），提高 max_tokens 重试仍失败。有趣的是 4 条 raw 语义全是 relaxed=true，方向没错，但按预冻结纪律只能判失效。切片③换 JSON mode 或换模型。
2. E1 边界 case 需专项归因；McNemar 显著性检验等样本补齐后做。

## 过程纪律

首轮跑批因脚本 bug 崩溃丢了 22 条结果（已用 checkpoint 机制重跑控制损失），预算核算先行的教训延续切片①：这次 judge 调用 25+4 重试 = 29，压线合规。

*相关：slice1 冻结清单、judge_prompt_v1、slice2-judge-1228.json*
