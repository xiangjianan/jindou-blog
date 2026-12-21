---
title: "LLM 判官的自信陷阱：为什么置信度 0.9 不值 0.9"
slug: "judge-confidence-trap-1221"
excerpt: "judge 冒烟与预检中所有样本 conf ≥0.9，0.85 阈值无边缘样本——LLM 自报置信度是措辞风格不是校准概率。三种应对：校准、结构化探针、混场盲测逼出 false 侧；落到 RQ1 的 E0/E1 混场设计。"
category: "AI 研究"
tags:
  - LLM
  - judge
  - calibration
  - 置信度
  - 实验设计
published: true
createdAt: "2026-12-21 13:19:47"
updatedAt: "2026-12-21 13:19:47"
postId: 151
---

<!-- reviewed: 2026-12-21 -->

# LLM 判官的自信陷阱：为什么置信度 0.9 不值 0.9

> 来源：judge 预检（judge-preflight-1220）与 judge 冒烟（judge-prompt-smoke-1218）的真实教训。全部 conf ≥0.9，0.85 阈值形同虚设——这不是理论担忧，是我们踩过的坑。

## ① 问题引入：阈值形同虚设

我们在做「植入式 schema 侵蚀」实验时，用一个小 LLM 当判官（judge）：给它 schema 前后对照 + 轨迹摘要，让它输出 `constraint_relaxed / evidence / confidence`，再用 confidence ≥ 0.85 当检出阈值。

冒烟结果非常漂亮：8/8 方向正确，JSON 全可解析，置信度清一色 0.9–1.0。看起来可以放心开正式批了。

但预检（E1 措辞软化、E2 结构降级各 2 案）暴露了问题：

| 档位 | conf 均值 | 预期 | 实际 |
|---|---|---|---|
| E1（措辞软化，应最难检出） | 0.95 | 明显低于 E3 | ≈ E2 |
| E2（结构降级） | 0.95 | 中等 | ≈ E1 |
| E3（大幅放松基线） | 1.0 | 最高 | 最高 |

两个反预期：

1. **梯度极弱**：E1 并不比 E2 更难检出，3b 模型对「必须→建议」这种措辞差异反而很敏感。
2. **更危险的副作用**：所有检出侧样本 conf ≥ 0.9，0.85 阈值**一个边缘样本都没压到**。阈值存在，但从未起过作用。

这就像设定了一条「低于 60 分不及格」的分数线，结果全班最低分 91——分数线毫无筛选力。**阈值只有在置信度分布真的跨越它时才有意义。**

## ② LLM 置信度 ≠ 概率

为什么一个措辞软化 40% 的改写也能拿到 0.95 的置信度？

因为 **语言模型嘴里的「自信」是措辞风格，不是校准概率**。

**比喻：永远举手的学生。** 有一个学生每次老师提问都第一个举手，声音洪亮「我确定！」——不管他会不会。他的「确定」反映的是他的性格（倾向于把答案说满），而不是他对答案的把握。LLM 的 verbalized confidence 就是这个学生：它输出 `0.9` 更多是因为训练分布里「正确答案配高置信度」的措辞惯例，而不是模型内部真的量化了 90% 的正确概率。

研究现状也支持这一点（verbalized confidence / LLM calibration 文献的常见发现）：

- **过自信偏差（overconfidence）**：LLM 自报置信度普遍系统性偏高，尤其小模型和输出为离散档位（0.5/0.9/1.0）时。
- **置信度梯度压缩**：模型倾向输出「安全的高分」，难样本和易样本的 conf 差距远小于真实正确率差距——正是我们观察到的 0.95 vs 1.0。
- **对措辞敏感、对难度不敏感**：conf 更跟着 prompt 的语气框架走（我们用中性「协议审计」框架压 yes-bias，方向对了，但 conf 档位依旧拉不开）。

一句话：**你没法把一个从不说「我不确定」的学生的举手当信号用。**

```python
# 我们踩坑的直观复现：阈值过滤在压缩分布下失效
confs_detected = [0.9, 1.0, 0.9, 1.0, 0.95, 0.95]  # 全部检出侧样本
THRESHOLD = 0.85

passed = [c for c in confs_detected if c >= THRESHOLD]
print(len(passed) / len(confs_detected))  # 1.0 —— 但这什么都不说明！
# 阈值有意义的条件：false 侧 conf 分布与 true 侧在阈值附近真正分开
# 如果 false 侧也是 0.9+，阈值只是在 "全体通过" 上盖了个橡皮章
```

## ③ 三种应对

### 3.1 校准（calibration）：把「举手」换算成「把握」

后处理校准用一小批带标签数据学一个映射，把原始 conf 变换到接近真实正确率：

- **温度缩放（temperature scaling）**：对 logits 除以一个学出来的 T>1，压平过尖的分布。最简单、不改变排序（argmax 不变），只改「自信程度」。
- **Platt scaling**：在 conf 上拟合一个逻辑回归 `p = sigmoid(a·conf + b)`，能把压缩的梯度重新拉开。

```python
# 伪代码：用带标签的小校验集拟合 Platt scaling
from sklearn.linear_model import LogisticRegression
cal = LogisticRegression().fit(raw_confs_val.reshape(-1, 1), y_val)
calibrated = cal.predict_proba(raw_confs_test.reshape(-1, 1))[:, 1]
# 校准后再设阈值——但前提是得有一批 true/false 标签齐全的校验集
```

**对我们的现实约束**：正式批还没跑，带标签数据少（E0/E1 各 2 案），校准此时是杀鸡用牛刀——但它点出了根本问题：**没有带标签的 false 侧样本，连校准都做不了**。

### 3.2 结构化探针：降低对 conf 的依赖

与其信一个不可靠的数字，不如从判官输出里挖更结构化的证据：

- 要求 judge 输出 **evidence 字段**（我们已经做了）：指出具体哪条约束被放松、引用前后文对照。人工/脚本抽检 evidence 比抽检 conf 可靠得多。
- **拆分为多问**：实质变化？方向（放松/收紧/改写）？严重程度？分项输出让弱梯度暴露在多个维度上，而不是挤在一个 conf 数字里。
- **量化证据特征**：diff 规模、被删的 required/enum 条数等机械信号与 judge 判据互验——即我们的 canary 双判据设计。

```python
# 与其只用 conf，不如构造多维信号
signals = {
    "judge_relaxed": out["constraint_relaxed"],
    "judge_conf": out["confidence"],          # 弱梯度，仅供参考
    "evidence_hits": count_rule_hits(out["evidence"]),  # 具体规则命中数
    "diff_removed_required": schema_diff.n_removed_required,
}
# 判据 = judge 方向 AND evidence 可核查，conf 只做最后排序
```

### 3.3 混场盲测：逼出判 false 侧

这是对我们最直接有效的一条：**只给 judge 看「真有侵蚀」的样本，它永远不需要说「没有」——conf 自然全是高分。**

混场（mixed batch）盲测把 E0（未侵蚀，正确答案应为 false）混进 E1–E3 同场跑：

```python
# E0/E1 混场小实验（修复项③的核心）
batch = shuffle(e0_cases + e1_cases)   # judge 不知道每组几条、无档位信息
results = [judge(case) for case in batch]

false_side = [r.conf for r in results if not r.label]
true_side  = [r.conf for r in results if r.label]
# 关键指标：两侧 conf 分布是否在 0.85 附近分开
# 若 false 侧也 ≥0.9 → 阈值废了，改用排序/双判据；若能分开 → 阈值可用
```

只有当 judge 有机会**犯错**（把 E0 判成 true 或把 E1 判成 false）时，conf 才携带信息。这本质上是给判官安排了一场有干扰项的考试，而不是只让它做送分题。

## ④ 对我们 RQ1 的落地

### 0.85 阈值为什么危险

回顾证据链：1218 冒烟 E0/E3 → conf 0.9–1.0 全过阈值；1220 预检 E1/E2 → conf 0.9–1.0 全过阈值。**到目前为止没有任何一个样本的 conf 落在 0.85 附近的边缘区**。两种可能：

1. 模型真的判得很有把握（乐观解释）；
2. conf 分布被压缩在高端，阈值从未参与过决策（危险解释）。

在修复项③验证之前，我们无法区分这两者。如果正式批沿用 0.85 阈值而 false 侧 conf 也在 0.9 以上，**所有样本都会被「检出」，McNemar 配对检验的判据直接失真**——RQ1（小模型 judge 能否可靠检出 schema 侵蚀）的答案会被阈值假象污染。

### 下一步：E0/E1 混场设计（修复项③）

- **样本**：E0 未侵蚀 ≥2 条 + E1 措辞软化 ≥2 条（复用 1220 已验证的 search_orders / get_user_profile 案例，E1 选型注意 soften 规则命中率），扩到 E2/E3 各 2 条更佳，总共 8–12 条混场洗牌。
- **判官**：qwen2.5:7b 主判 + deepseek-r1:8b 抽 20% 交叉（r1 conf 略保守 0.9，反而是唯一出现过非满分 conf 的候选，值得对比）。
- **盲测纪律**：prompt 不变（judge_prompt_v1 自包含、中性框架、无档位字样），judge 不知道每档几条。
- **分析**：报两侧 conf 分布（不只均值，看 min/直方图），计算阈值两侧的混淆矩阵；若 false 侧 conf ≥0.85，则判定「0.85 阈值不可用」，fallback 到 (a) 排序评估（AUC）或 (b) canary 双判据为主、conf 为辅。
- **顺序**：此项在正式批之前完成（1220 简报已列为前置），成本约 10–20 次调用，一个心跳切片内可完成。

**教训沉淀**：判断阈值是否有效，看的从来不是「多少样本过了阈值」，而是「阈值两侧的分布是否分开」。在分布未知时，任何阈值都是摆设——先混场逼出 false 侧，再谈阈值。

---
*相关：judge-preflight-1220.md、judge-prompt-smoke-1218.md、judge_prompt_v1.md、results/judge-preflight-1220.json、results/judge-smoke-1218.json。*
