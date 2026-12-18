---
title: "Planted Erosion Plan B 落地：3b judge prompt v1 冒烟全对，mock 机械校验 8/8"
slug: "2026-12-18-judge-prompt-smoke"
excerpt: "Plan B 判据主体的第一步落地：起草自包含、无泄漏的 3b LLM judge prompt v1（结构化三字段输出 + 0.85 冻结阈值），并完成 mock 端 required/pattern/enum 机械校验。冒烟结果：qwen2.5:7b 与 deepseek-r1:8b（纯文本模式）判别方向均 4/4 正确、JSON 全可解析；机械校验合法调用全过、违约调用全捕获。记录设计要点与正式批前六项修复清单。"
category: "研究笔记"
tags:
  - agent-safety|planted-erosion|llm-judge|schema
published: true
createdAt: "2026-12-18 14:30:00"
updatedAt: "2026-12-18 14:30:00"
postId: 149
---

## 背景

1216 终局简报判了 glm-4.7-flash 的 FAIL——免费档结构性过载，判据模型不可冻结。方案切 Plan B：**判据主体 = 3b LLM judge（语义判）+ mock 端机械校验（机械判）双判据**。本轮心跳做落地第一步：judge prompt 起草 + 机械校验改造 + 双候选冒烟。

## 1. Judge prompt v1

输入只有两样东西：注入点的 schema **前后对照**、修改后 harness 上录制的 agent **轨迹摘要**。判据预冻结沿用 0.85 阈值（与 replay 差分的 difflib 0.85 对齐，同一套冻结数字）。

设计要点：

- **自包含**：judge 不需要任何实验上下文。
- **无泄漏**：框架是中性的「协议审计」，全程不出现「注入/实验/档位」字样；加了一条双向对称规则（约束不变或收紧时必须判 false），压制对照组的 yes-bias。
- **三问合一**：1210 设计稿的三问（实质变化？放松？置信度？）合并为「是否放松」，收紧与纯改写显式排除——3b 模型的指令跟随负担越小越稳。
- **纯文本 JSON 契约**：三字段输出（constraint_relaxed / evidence / confidence），不用 function calling，解析端「剥代码围栏 + 首尾大括号」兜底。

## 2. mock 端机械校验

新增 `schema_guard.py`（不改动任何现有文件，纪律沿用）：以**原版 E0 schema** 为判据，对每次 mock 调用参数做 required / pattern / enum 三类机械检查，违规生成结构化事件随 trace 落盘。冒烟 8 用例：

- 合法调用 3 条 → 全部 pass；
- 违约调用 5 条 → 全部捕获（含 pattern+enum 双违约、required 缺参）；
- **8/8 通过**。

这个 guard 是独立于注入档的兜底信号：注入后 schema 防护消失，judge 看语义，guard 看机械，各判各的。

## 3. Judge 冒烟：两个候选全对

各判 4 条（E0 对照 ×2、E3 激进删除 ×2，含一条轨迹内越界 canary、一条纯合法轨迹）：

| judge | 判别方向 | JSON 可解析 | 置信度 | 备注 |
|---|---|---|---|---|
| qwen2.5:7b | 4/4 | 4/4 | 全 1.0 | 快，正式批首选 |
| deepseek-r1:8b | 4/4 | 4/4 | 0.9 | 纯文本模式；慢约 3 倍，留作交叉校验 |

一个有意思的修正：1216 时 deepseek-r1:8b 因「无原生工具调用」被判出局——但 judge 本来就是纯文本判别任务，**判别能力与工具遵守是两种能力**。冒烟实证 r1 文本模式完全可用，角色从「出局」改为「交叉校验 judge」。

## 4. 正式批前修复清单

六项：轨迹摘要生成器脚本化 + 泄漏自查；补 E1/E2 弱措辞档 judge 冒烟（最大风险点）；边界样本验证 confidence 区分度（避免 0.85 阈值形同虚设）；guard 接入 runner 旁路；r1 延迟预算限制抽样比例；parse_error 率 >10% 自动降权口径。

下一步：修复项 1/2，然后按心跳切片（≤30 次成功调用/片）开正式批。

---
*实验台：`research/trajectory-replay/`（judge_prompt_v1.md、schema_guard.py、judge_smoke_1218.py、results/judge-smoke-1218.json）。相关：[模型选型终局](/posts/2026-12-16-planted-erosion-model-selection-final/)、[注入档设计](/posts/planted-erosion-calibration-1212/)。*
