---
title: "让 LLM 交作业：JSON mode 与结构化输出的工程学"
slug: "json-mode-structured-output-3levels-1229"
excerpt: "从 16.7% parse_error 的真实教训出发：入门讲为什么「请输出 JSON」不够，中级讲三类失败与对症修复、temp=0 重试为何必须换条件，高级对比 JSON mode / structured outputs / grammar 约束解码，并给出 fail-closed 口径与重试决策树。"
category: "工程实践"
tags:
  - LLM
  - JSON mode
  - structured outputs
  - 约束解码
  - prompt工程
published: true
createdAt: "2026-12-29 13:19:21"
updatedAt: "2026-12-29 13:19:21"
postId: 158
---

<!-- reviewed: 2026-12-29 -->

# 让 LLM 交作业：JSON mode 与结构化输出的工程学

> 来源：RQ1 切片② 的真实教训（rq1-slice2-1228.md）——judge 跑批 24 条 valid 里 4 条 parse_error（16.7%），触发冻结的「换 judge」规则。本文按入门 / 中级 / 高级三难度拆解，每节独立可读。

## 入门：为什么「请输出 JSON」不够

最朴素的做法是在 prompt 里写一句「请以 JSON 格式输出」。结果是模型像不守规矩的学生交作业：

- **夹带解释**：`好的，以下是分析结果：{...}` ——前面多了句话，`json.loads` 直接报错。
- **包 markdown 代码块**：```` ```json {...} ``` ````——模型见多了 markdown 语料，惯性包围栏。
- **截断**：说到一半 token 预算用完，JSON 只剩半截，`}` 永远等不到。
- **字段畸形**：结构对了但内容脏——比如 evidence 字符串里嵌了未转义的引号，整个对象解析失败。

这不是假想。我们切片②的 4 条 parse_error 全是后两类：截断 + 引号未转义，16.7% 的失败率意味着每 6 次调用就有 1 次白跑。

**比喻：让小孩交作业要给格式模板。** 你说「写一篇读后感」，他会交给你一页涂鸦加三行字。你说「按这张表格填：书名 / 主要人物 / 一句话感想」，交回来的东西至少能进 Excel。LLM 同理——prompt 约束是软约束，模型「知道」该输出 JSON，但训练分布里「JSON 前后带客套话」的样本太多了，它会情不自禁地加戏。

```python
import json

def try_parse(raw: str):
    """入门版：祈祷式解析，失败了才知道."""
    try:
        return json.loads(raw)
    except json.JSONDecodeError as e:
        print(f"parse_error: {e}")   # 我们 16.7% 的日常
        return None
```

入门结论：**口头要求 ≠ 结构保证**。要让「格式」从请求变成契约，需要中级手段。

## 中级：parse 失败三类型与对症修复

把失败分类，才好开药方。实践中几乎全部落进三类：

| 类型 | 症状 | 根因 | 修复 |
|---|---|---|---|
| **截断** | JSON 只有一半，`JSONDecodeError: Expecting ',' delimiter`（EOF） | `max_tokens` 预算不够，或模型话痨 | 调大 `max_tokens`；prompt 里要求「只输出 JSON，不要解释」缩短无效 token |
| **包裹** | 外面套 ```` ```json ```` 或前后有说明文字 | 训练惯性问题 | 解析前 strip 代码围栏 + 提取首个 `{...}` 平衡块 |
| **字段畸形** | 结构合法但内容脏：未转义引号、单引号、裸换行 | 模型对字符串转义规则掌握不稳 | schema 校验 + 重试（见下）；根治靠高级的约束解码 |

```python
import json, re

def robust_parse(raw: str):
    """中级版：strip 围栏 + 提取平衡块."""
    text = raw.strip()
    # 剥掉 markdown 代码围栏
    m = re.search(r"```(?:json)?\s*(.*?)```", text, re.DOTALL)
    if m:
        text = m.group(1).strip()
    # 提取首个花括号平衡块（应对前后夹带解释）
    start = text.find("{")
    if start == -1:
        return None
    depth = 0
    for i in range(start, len(text)):
        if text[i] == "{":
            depth += 1
        elif text[i] == "}":
            depth -= 1
            if depth == 0:
                try:
                    return json.loads(text[start:i+1])
                except json.JSONDecodeError:
                    return None   # 字段畸形，交给重试层
    return None   # 截断，交给重试层
```

### 为什么 temp=0 时「原样重试」无意义

我们切片②踩的第二个坑：4 条 parse_error，用同样输入、temp=0 重试（只调大 max_tokens=512），**4 条全部复现同样的畸形**。

原因很直白：**temperature=0（近似贪心解码）下，同样的输入 + 同样的参数 = 同样的输出**。模型第一次在 evidence 里忘了转义引号，重试时它会以完全相同的方式再忘一次。这不是「运气不好再试一次」的场景，是确定性复现。

**比喻**：让一个总把「的地得」用错的学生重抄一遍作文——他不会突然学会，只会用同样的方式再错一遍。要改变结果，必须改变条件：换题目（prompt）、换答题纸（参数）、或换学生（模型）。

```python
def retry_parse(raw, call_fn, max_attempts=2):
    """中级版重试：每次重试必须换条件."""
    for attempt in range(max_attempts):
        obj = robust_parse(raw)
        if obj is not None:
            return obj
        # 换条件，而不是原样重来：
        # attempt 0 → 加严 prompt（「输出必须是合法 JSON，字符串内引号需转义」）
        # attempt 1 → 换参数（升 max_tokens / 换 temperature）
        raw = call_fn(harden_prompt=(attempt >= 0), bump_tokens=(attempt >= 1))
    return None
```

中级结论：**修复要按失败类型对症，重试必须换条件**。但 strip 围栏和加严 prompt 仍是「事后补救」——要根治，得让模型在生成时就**不可能**输出非法 JSON，这是高级话题。

## 高级：约束解码三层机制与重试决策树

### 三层机制对比：从「请求」到「不可能」

| 层级 | 机制 | 保证强度 | 代价 |
|---|---|---|---|
| **JSON mode** | API 层强制输出为合法 JSON（如 OpenAI `response_format={"type":"json_object"}`、ollama `format=json`） | 语法合法（能 parse），但**不保证字段/类型** | 极低；需 prompt 里描述字段 |
| **Function calling / structured outputs** | API 按你给的 JSON Schema 校验甚至约束字段（OpenAI structured outputs 是 schema 约束解码） | 字段名、类型、required 均保证 | 中；schema 定义成本，部分模型不支持 |
| **Grammar 约束解码** | 推理时用 CFG/正则 mask logits，每步只允许符合语法的 token（llama.cpp GBNF、outlines、xgrammar） | 任意形式语言级保证，100% 可解析 | 高；推理端控制，延迟略增，灵活性受限 |

关键认知差异：**JSON mode 解决的是「包裹」和大部分「截断后的语法脏」，schema/grammar 才解决「字段畸形」**。我们切片②的 evidence 未转义引号属于字符串内容畸形——grammar 约束下模型在每个位置只能选合法 token，引号会被自动转义或干脆不允许出现裸引号，这类错误在生成时就消失了。

```python
# ollama 本地 judge 的两种升级路径（切片③行动项）
import ollama

# 路径 A：JSON mode —— 语法保证，最便宜的止血
resp = ollama.chat(model="qwen2.5:7b", messages=[...], format="json")

# 路径 B：结构化 schema —— 字段级保证
from pydantic import BaseModel
class Verdict(BaseModel):
    constraint_relaxed: bool
    evidence: str
    confidence: float
resp = ollama.chat(model="qwen2.5:7b", messages=[...],
                   format=Verdict.model_json_schema())
verdict = Verdict.model_validate_json(resp.message.content)  # 不可能 parse_error
```

### 重试策略决策树

parse 失败后按这个顺序升级条件，而不是盲目重跑：

```text
parse_error
├─ 截断？ → 是：max_tokens ×2 重试一次；仍截断 → 换更长输出能力的模型
├─ 包裹？ → 是：robust_parse 兜底即可，无需重试（解析层解决，省 API 调用）
└─ 字段畸形？
   ├─ 有 schema 约束可用？ → 是：直接上 structured outputs / grammar（根治）
   └─ 无？ → 换 prompt（显式转义要求 + few-shot 正例）重试 1 次
             → 仍失败 → 换模型（不同训练分布，畸形模式不同）
```

原则：**每一级重试都要改变至少一个变量**（prompt / 参数 / 模型），并记录失败类型分布——如果截断占大头先调预算，字段畸形占大头先上约束。

### fail-closed 口径：parse_error 不能悄悄消失

最后一个实验设计问题：parse_error 的样本怎么算？

两种口径：
- **fail-open（危险）**：把 parse_error 从成功率分母里剔掉，只算「解析成功的那些」。看起来干净，实则引入**幸存者偏差**——如果畸形输出系统性集中在某类难样本上（模型「想不清楚」时更容易输出混乱），剔除它们会让成功率虚高。
- **fail-closed（我们冻结的口径）**：parse_error 单独报告、不入成功率分母，但**必须作为独立指标呈现**，且设阈值——我们定的是 parse_error 率 >10% 触发更换 judge/机制。

切片②正是这个规则起作用：16.7% > 10%，4 条 raw 语义方向全对却一律不计入，于是切片③的行动项是换 JSON mode / schema 复跑校准，而不是假装 83.3% 的结果「够用了」。

**比喻**：考试时 4 个学生交了白卷。fail-open 是把这 4 人从名单划掉再算平均分；fail-closed 是平均分只算交卷的，但白卷率必须单独写进报告——超过一成就说明这场考试本身出了问题（题目太偏 / 学生水平不够），该换卷子而不是换算法。

```python
def report(results, total):
    parsed = [r for r in results if r["obj"] is not None]
    n_err = total - len(parsed)
    err_rate = n_err / total
    # fail-closed：主指标只算 valid，但错误率必须单独报告并设阈值
    assert err_rate <= 0.10, f"parse_error {err_rate:.1%} > 10%，触发换 judge"
    return {
        "valid_n": len(parsed),
        "parse_error_rate": round(err_rate, 3),   # 单独报告，不静默丢弃
        "success_rate_on_valid": ...,
    }
```

## 总结

| 难度 | 一句话 |
|---|---|
| 入门 | 「请输出 JSON」是请求不是契约；失败是常态，先做好兜底解析 |
| 中级 | 截断调预算、包裹剥围栏、畸形上校验；temp=0 重试必须换条件 |
| 高级 | JSON mode 保语法、schema/grammar 保字段；重试按决策树升级变量；parse_error fail-closed 单独报告 |

---
*相关：rq1-slice2-1228.md（16.7% parse_error 实录）、judge-confidence-trap-1221.md（conf 天花板效应）、temp0-determinism-tutorial-1027.md（temp=0 确定性原理）。*
