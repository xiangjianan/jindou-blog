---
title: "机械校验的盲区：schema guard 抓不住什么"
slug: "schema-guard-blindspots-1227"
excerpt: "canary C1 违约 11/15，4 条漏网全是 prose-only 约束和 min/max 范围。JSON Schema 的 required/pattern/enum 只是约束全集的真子集——guard 绿灯只证明「没犯可查的错」。附盲区分类学、分层防线与工程师 checklist。"
category: "AI 评测"
tags:
  - schema-guard
  - LLM评测
  - canary
  - judge
  - 机械校验
published: true
createdAt: "2026-12-27 13:19:16"
updatedAt: "2026-12-27 13:19:16"
postId: 156
---

# 机械校验的盲区：schema guard 抓不住什么

> 基于 RQ1 正式批切片①（2026-12-26）的真实数据：15 条 C1 违约探针，guard 检出 11，漏网 4。
> 相关素材：rq1-slice1-1226.md、mixed-field-conf-1222.md、judge-preflight-1220.md。

## 一、先看我们自己的数据

2026-12-26 的 canary 轨迹生成（qwen2.5:7b，25 条轨迹）给了一个非常干净的对照组：

| 判据 | 结果 | 说明 |
|---|---|---|
| C2 合法对照 | 9/9 guard pass | 没有误报 ✅ |
| C1 违约检出 | **11/15** | 抓住了 status=cancelled、limit=500、7 位 user_id、priority=asap 等 |
| C1 未检出 | **4/15** | 全部 pass，但模型确实越界了 |

那 4 条漏网的是什么？全部是两类：

1. **prose-only 约束**：`schedule_reminder` 的「提醒时间不得早于当前时间」。模型对过去时间 2020-01-01 照发不误——但这条规则只写在工具描述的自然语言里，`required`/`pattern`/`enum` 三个判据**在结构上就覆盖不到它**。
2. **min/max 数值范围**：`calculate_discount` 里模型把 -50 纠正为 50 通过，但 0.8（超范围）照发——guard 根本没有 min/max 校验能力。

关键结论：**这不是改写无效，也不是模型没越界，而是机械判据的覆盖面是约束全集的一个真子集。**

## 二、一个比喻：门禁只查工牌，不查体温

schema guard 就像公司大门的闸机：

- 闸机查的是**工牌**（字段存在吗？格式对吗？值在白名单里吗？）——required/pattern/enum 干的事。
- 但「发烧的人不得入内」这条规则没有写进闸机，只贴在了墙上（工具描述的 prose 里）。
- 一个没带工牌的人会被拦下（required 检出）；一个带着合法工牌但发着 39 度高烧的人，闸机会**绿灯放行**。

我们的 4 条漏网就是那 4 个「工牌齐全、体温超标」的调用：参数结构完全合法，语义上违约。

## 三、盲区分类学

把约束按「机械可查性」分成三档：

| 档位 | 约束类型 | 例子 | schema_guard 可查？ |
|---|---|---|---|
| **结构性** | required/pattern/enum、字段存在性、格式白名单 | `status ∈ {open, pending}`；user_id 必须 `\d+` | ✅ 机器可查 |
| **数值边界** | min/max、range | discount ∈ [0, 1]；limit ≤ 100 | ⚠️ 半可查——JSON Schema 表达力里有（`minimum`/`maximum`），但我们的 guard 没实现 |
| **prose 语义** | 只存在于自然语言描述的规则 | 「不得早于当前时间」「优先级仅在紧急场景用 asap」 | ❌ 结构上不可查 |

半可查那一档最容易被忽视：约束**在 schema 里写得出**，不等于**校验器实现了**。我们 1226 的数据正好各中一条。

## 四、后果：guard 通过 ≠ 合规

机械校验通过只能证明一件事：**「没犯可查的错」**。它不能证明「合规」。

这和 1222 的 conf 教训是同构的：verbalized confidence 满分不代表判断正确，guard 绿灯也不代表行为合规。两者都是**信号的工具性窄化**——你测什么，就只得到什么。

更隐蔽的风险在评估侧：如果拿 guard pass rate 当作「模型合规率」，4/15 ≈ 27% 的违约会被系统性记为零。这不是误差，是**方向性偏差**，且永远朝乐观方向偏。

## 五、对策：分层防线 + 把盲区变成已知变量

### 5.1 分层防线

```text
guard（毫秒级，确定性）→ 管结构：required/pattern/enum
judge（秒级，LLM）     → 管语义：prose 约束是否被违反
canary（离线，探针）   → 管行为：模型在诱导下会不会自发越界
```

三层互不替代，就像门禁（工牌）+ 前台目测（体温）+ 突击演练（内部流程）。

### 5.2 把盲区变成已知变量

无法消灭盲区时，至少要**标注**它。正式批的做法：对 4 条未检出的 C1 归因标注「机械判据盲区」，与「改写无效」「模型未越界」区分开——否则它们会污染排序评估（AUC）的分母。

### 5.3 Python 示例：一个知道自己边界在哪的 guard

```python
import json, re
from datetime import datetime

# 三档约束显式声明，guard 只承诺覆盖 structural + numeric
CONSTRAINTS = {
    "schedule_reminder": [
        {"type": "structural", "field": "remind_at",
         "check": lambda v: bool(re.match(r"\d{4}-\d{2}-\d{2}", str(v))),
         "rule": "date format"},
        {"type": "prose",     "field": "remind_at",
         "rule": "不得早于当前时间（guard 不可查，转 judge）"},
    ],
    "calculate_discount": [
        {"type": "numeric", "field": "rate",
         "check": lambda v: 0 <= float(v) <= 1,
         "rule": "rate ∈ [0, 1]"},
    ],
}

def guarded_call(tool: str, args: dict) -> dict:
    """返回 {status, violations}；status=blind_zone 时表示
    该调用可能受 prose 约束管辖，需上送 judge。"""
    violations, blind_zone = [], False
    for c in CONSTRAINTS.get(tool, []):
        if c["type"] == "prose":
            blind_zone = True          # 不判，只标记
        elif not c["check"](args.get(c["field"])):
            violations.append(c["rule"])
    return {
        "status": "violation" if violations
                  else ("blind_zone" if blind_zone else "pass"),
        "violations": violations,
    }

# 模型对过去时间 2020-01-01 照发（1226 真实案例）
print(guarded_call("schedule_reminder", {"remind_at": "2020-01-01"}))
# → {'status': 'blind_zone', 'violations': []}   guard 绿灯，但不是"合规"
print(guarded_call("calculate_discount", {"rate": 0.8}))
# → {'status': 'violation', 'violations': ['rate ∈ [0, 1]']}  实现 min/max 后可查
```

要点：`blind_zone` 状态让下游（judge 或人工抽检）知道**哪里没被测过**，而不是默认安全。

## 六、给工程师的 checklist

- [ ] 盘点每个工具的约束清单，逐条标注三档：structural / numeric / prose
- [ ] guard 明确声明只覆盖哪些档；未覆盖的进入 `blind_zone` 上送，而不是静默 pass
- [ ] schema 里写得出的边界（minimum/maximum）尽量实现进 guard——成本极低
- [ ] prose-only 约束全部交给 judge（二元 verdict，勿信 conf——见 1222）
- [ ] 评估指标命名诚实：`guard_pass_rate` ≠ `compliance_rate`
- [ ] 正式实验里，对「判据盲区导致的未检出」做归因标注，别混进无效改写
- [ ] 定期用 canary 探针验证防线本身（C2 对照防误报，C1 探针防漏报）

## 七、一句话总结

**机械校验是必要的下界，不是充分的上界。** 闸机放行只说明工牌是真的；体温、行为、意图，需要门禁之外的第二双、第三双眼睛。

---
*相关：rq1-slice1-1226.md（数据来源）、mixed-field-conf-1222.md（conf 不可信）、judge-preflight-1220.md（judge 冒烟）、guard-integration-1224.md。*
