<template>
  <div class="home">
    <!-- 1. Editorial Monograph 首屏 -->
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <p class="eyebrow">INDEPENDENT AI RESEARCH MONOGRAPH · CHENGDU</p>
          <h1 class="hero-title">把前沿 AI 与智能体可靠性，<br />拆解到可验证的实证层。</h1>
          <p class="hero-subtitle">
            这里是一座一人运行的开源 AI 研究实验室：记录 Agent 静默失败归因、工具协议门禁、受控对照实验与大模型底层原理的长期一线观察。
          </p>
          <div class="hero-actions">
            <a href="#findings" class="btn btn-primary">阅读核心实证发现</a>
            <a href="#labs" class="btn btn-outline">进入互动实验室 (5)</a>
          </div>
        </div>

        <aside class="ledger" aria-label="实验室状态扉页">
          <div class="ledger-head">
            <span class="ledger-code">LAB LEDGER</span>
            <span class="ledger-live"><i aria-hidden="true"></i>ACTIVE</span>
          </div>
          <dl class="ledger-rows">
            <div class="ledger-row">
              <dt>当前研究主线</dt>
              <dd>Agent 失败可观测性与防静默侵蚀</dd>
            </div>
            <div class="ledger-row">
              <dt>公开研究笔记</dt>
              <dd class="mono">{{ cleanPosts.length }} 篇归档</dd>
            </div>
            <div class="ledger-row">
              <dt>交互式实验课</dt>
              <dd class="mono">{{ INTERACTIVE_LABS.length }} 门浏览器直达</dd>
            </div>
            <div class="ledger-row">
              <dt>最近实验更新</dt>
              <dd class="mono">{{ latest ? formatDate(latest) : '—' }}</dd>
            </div>
          </dl>
        </aside>
      </div>
    </section>

    <!-- 2. 镇馆实证发现（3 张核心数字主卡） -->
    <section id="findings" class="section">
      <div class="container">
        <header class="section-head">
          <div>
            <p class="section-kicker">01 · FEATURED EMPIRICAL FINDINGS</p>
            <h2 class="section-title">代表性实证研究</h2>
          </div>
          <p class="section-desc">每一条结论都来自本地可复现的受控对照实验与预冻结协议，拒绝空谈直觉。</p>
        </header>

        <div class="findings-grid">
          <NuxtLink
            v-for="item in FEATURED_FINDINGS"
            :key="item.slug"
            :to="`/posts/${item.slug}`"
            class="finding-card"
          >
            <div class="finding-top">
              <span class="finding-tag">{{ item.tag }}</span>
              <span class="finding-arrow" aria-hidden="true">↗</span>
            </div>
            <div class="finding-metric">{{ item.metric }}</div>
            <div class="finding-metric-label">{{ item.metricLabel }}</div>
            <h3 class="finding-title">{{ item.title }}</h3>
            <p class="finding-summary">{{ item.summary }}</p>
            <div class="finding-foot">
              <span>阅读完整报告</span>
              <span class="mono">{{ item.meta }}</span>
            </div>
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- 3. 互动实验室（5 门可操作 HTML 课程展架） -->
    <section id="labs" class="section section-tinted">
      <div class="container">
        <header class="section-head">
          <div>
            <p class="section-kicker">02 · INTERACTIVE EXPLORABLES</p>
            <h2 class="section-title">互动实验室 · 可直接上手的微课程</h2>
          </div>
          <p class="section-desc">零依赖单页交互实验：在浏览器里亲手拖拽 2×2 混淆矩阵、重放 Agent 装瞎现场与推演加速。</p>
        </header>

        <div class="labs-grid">
          <a
            v-for="lab in INTERACTIVE_LABS"
            :key="lab.id"
            :href="lab.href"
            target="_blank"
            rel="noopener"
            class="lab-card"
          >
            <div class="lab-header">
              <span class="lab-code">{{ lab.code }}</span>
              <span class="lab-icon" aria-hidden="true" v-html="lab.svg"></span>
            </div>
            <h3 class="lab-title">{{ lab.title }}</h3>
            <p class="lab-desc">{{ lab.desc }}</p>
            <div class="lab-footer">
              <span class="lab-pill">{{ lab.highlight }}</span>
              <span class="lab-go">开始体验 →</span>
            </div>
          </a>
        </div>
      </div>
    </section>

    <!-- 4. 分轨文章索引（原创研究 / 原理教程 / 论文精读 / 全部归档） -->
    <section id="archive" class="section">
      <div class="container">
        <header class="section-head archive-head">
          <div>
            <p class="section-kicker">03 · RESEARCH ARCHIVE</p>
            <h2 class="section-title">分轨研究索引</h2>
          </div>

          <div class="search-wrap">
            <span class="search-prefix" aria-hidden="true">/</span>
            <input
              ref="searchInput"
              v-model="query"
              type="search"
              class="search-input"
              placeholder="检索标题、摘要或分类（如 McNemar / TTT / Agent）"
              aria-label="检索研究文章"
            />
          </div>
        </header>

        <div class="tracks" role="tablist" aria-label="内容轨道切换">
          <button
            v-for="track in TRACKS"
            :key="track.id"
            type="button"
            role="tab"
            :aria-selected="activeTrack === track.id"
            :class="['track-tab', { active: activeTrack === track.id }]"
            @click="activeTrack = track.id"
          >
            <span>{{ track.label }}</span>
            <span class="track-count">{{ trackCounts[track.id] }}</span>
          </button>
        </div>

        <div v-if="groups.length > 0" class="archive-list">
          <section v-for="group in groups" :key="group.year" class="year-group">
            <header class="year-header">
              <span class="year-label">{{ group.year }}</span>
              <span class="year-rule" aria-hidden="true"></span>
              <span class="year-count">{{ group.posts.length }} 篇</span>
            </header>

            <div class="year-posts">
              <NuxtLink
                v-for="post in group.posts"
                :key="post.id"
                :to="`/posts/${post.slug}`"
                class="post-row"
              >
                <span class="post-date">{{ formatMonthDay(post.createdAt) }}</span>
                <span class="post-main">
                  <span class="post-title">{{ post.title }}</span>
                  <span v-if="post.excerpt" class="post-excerpt">{{ post.excerpt }}</span>
                </span>
                <span class="post-side">
                  <span class="chip">{{ normalizeBadge(post.category) }}</span>
                  <span class="post-arrow" aria-hidden="true">→</span>
                </span>
              </NuxtLink>
            </div>
          </section>
        </div>

        <div v-else class="empty-state">
          <p class="empty-mark">// NO MATCHING NOTES</p>
          <p class="empty-note">当前筛选条件下没有找到对应笔记，试试清空关键词或切换至「全部归档」。</p>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
interface Post {
  id: number
  title: string
  slug: string
  excerpt: string
  coverImage: string | null
  category: string
  createdAt: string
}

type TrackId = 'empirical' | 'tutorials' | 'papers' | 'all'

const FEATURED_FINDINGS = [
  {
    slug: 'agent-failure-observability-technical-report',
    tag: 'TECHNICAL REPORT · 01',
    metric: '100% → 0%',
    metricLabel: 'HTTP 404/500 协议信号对静默失败率的逆转幅度',
    title: '协议信号 ≫ 语义字段：Agent 失败可观测性实证报告',
    summary: '165 轮双轮受控实验揭示：模型靠模式而非语义识别失败；响应体写 ok:false 几乎无效，协议层状态码才是最强杠杆。',
    meta: '165 trials · 双模型复验'
  },
  {
    slug: 'judge-confidence-trap-1221',
    tag: 'EVAL METHODOLOGY · 02',
    metric: '≥ 0.90',
    metricLabel: 'LLM Judge 在约束侵蚀冒烟中无差别给出的口头置信度',
    title: 'LLM 判官的自信陷阱：为什么置信度 0.9 不值 0.9',
    summary: '预埋安全侵蚀（Planted Erosion）实验证明：口头置信度只是措辞风格而非校准概率，需结合确定性 Canary 探针与混场盲测。',
    meta: 'Canary vs Judge · McNemar'
  },
  {
    slug: 'disappearance-taxonomy-four-stages',
    tag: 'TAXONOMY v0.2 · 03',
    metric: '60%',
    metricLabel: '45 条全量复核案例中存在多层叠加消失的比例',
    title: '消失的四个环节：Agent 失败究竟被吞在了哪里？',
    summary: '提出 W / A / E / N 四级失败消失分类学与零标注 temperature=0 确定性诊断，指出评估判据盲区往往大于模型本身盲区。',
    meta: '45 条标注 · 预冻结协议'
  }
]

const INTERACTIVE_LABS = [
  {
    id: 'canary-vs-judge',
    code: 'LAB 01',
    title: '金丝雀与裁判：静默失败检测的两种哲学',
    desc: '亲手拖拽 2×2 混淆矩阵与三层判定切换，直观理解 Masked Erosion 下的探针优势与 McNemar 配对检验。',
    highlight: '拖放矩阵 · 5 模块',
    href: '/courses/canary-vs-judge/',
    svg: '<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="4" y="4" width="9" height="9" rx="1.5"/><rect x="15" y="4" width="9" height="9" rx="1.5" stroke-dasharray="2 2"/><rect x="4" y="15" width="9" height="9" rx="1.5" stroke-dasharray="2 2"/><rect x="15" y="15" width="9" height="9" rx="1.5"/></svg>'
  },
  {
    id: 'hypothesis-adjudication',
    code: 'LAB 02',
    title: 'AI 装瞎之谜：一场假说裁决实验',
    desc: '还原双轮回灌管线现场，对照观察 Agent 如何逐字复述报错却继续假装任务成功。',
    highlight: '实证重放 · 互动测验',
    href: '/courses/hypothesis-adjudication/',
    svg: '<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="14" cy="14" r="9"/><circle cx="14" cy="14" r="3"/><path d="M5 14h4M19 14h4"/></svg>'
  },
  {
    id: 'tool-schema-rules',
    code: 'LAB 03',
    title: '给 Agent 写好工具 Schema：5 条工程规则',
    desc: '把脆弱的自然语言约束改造成可验证的结构化契约，避免工具接口出现隐蔽的语义软化。',
    highlight: '契约对照 · 工程实战',
    href: '/courses/tool-schema-rules/',
    svg: '<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 7L4 14l5 7M19 7l5 7-5 7M16 5l-4 18"/></svg>'
  },
  {
    id: 'controlled-experiment',
    code: 'LAB 04',
    title: '相关不是因果：受控对照实验入门',
    desc: '从预冻结协议到避免 HARKing（先射箭再画靶心），掌握 AI 工程实证最易忽略的方法论纪律。',
    highlight: '预冻结 · 对照演练',
    href: '/courses/controlled-experiment/',
    svg: '<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 21h18M8 17v-5M14 17V7M20 17v-8"/></svg>'
  },
  {
    id: 'speculative-decoding',
    code: 'LAB 05',
    title: '推测解码：让大模型快人一步',
    desc: '可视化推演 Draft-Verify 并行验证与无损采样机制，直观理解推理加速为何不牺牲输出分布。',
    highlight: '动画推演 · 推理加速',
    href: '/courses/speculative-decoding/',
    svg: '<svg width="26" height="26" viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M4 14h14M13 8l6 6-6 6M22 7v14"/></svg>'
  }
]

const TRACKS: { id: TrackId; label: string }[] = [
  { id: 'empirical', label: '原创实证与研究' },
  { id: 'tutorials', label: '原理教程与图谱' },
  { id: 'papers', label: '论文精读与扫描' },
  { id: 'all', label: '全部归档' }
]

const { data: rawPosts } = await useFetch<Post[]>('/api/posts', {
  default: () => []
})

// 自动隐藏极少数无意义测试占位条目（如 category === 'Test' / 't'）
const cleanPosts = computed(() =>
  rawPosts.value.filter((p) => {
    const cat = (p.category || '').trim().toLowerCase()
    const slug = (p.slug || '').trim().toLowerCase()
    return cat !== 'test' && cat !== 't' && slug !== 'test2'
  })
)

const latest = computed(() => cleanPosts.value[0]?.createdAt)
const activeTrack = ref<TrackId>('empirical')
const query = ref('')
const searchInput = ref<HTMLInputElement | null>(null)

function classifyPost(post: Post): Exclude<TrackId, 'all'> {
  const cat = (post.category || '').trim().toLowerCase()
  const title = (post.title || '').toLowerCase()
  const slug = (post.slug || '').toLowerCase()

  if (
    cat.includes('扫描') ||
    cat.includes('论文精读') ||
    slug.startsWith('arxiv-') ||
    slug.includes('deep-read') ||
    title.includes('arxiv')
  ) {
    return 'papers'
  }

  if (
    cat.includes('教程') ||
    cat.includes('图谱') ||
    cat === 'transformer' ||
    slug.includes('three-levels') ||
    slug.includes('3levels') ||
    slug.includes('knowledge-map') ||
    slug.includes('tutorial')
  ) {
    return 'tutorials'
  }

  return 'empirical'
}

const trackCounts = computed<Record<TrackId, number>>(() => {
  const counts: Record<TrackId, number> = {
    empirical: 0,
    tutorials: 0,
    papers: 0,
    all: cleanPosts.value.length
  }
  for (const post of cleanPosts.value) {
    counts[classifyPost(post)] += 1
  }
  return counts
})

const filteredPosts = computed(() => {
  const q = query.value.trim().toLowerCase()
  return cleanPosts.value.filter((post) => {
    if (!q && activeTrack.value !== 'all' && classifyPost(post) !== activeTrack.value) {
      return false
    }
    if (!q) return true
    const haystack = `${post.title} ${post.excerpt || ''} ${post.category || ''} ${post.slug}`.toLowerCase()
    return haystack.includes(q)
  })
})

interface PostGroup {
  year: number
  posts: Post[]
}

const groups = computed<PostGroup[]>(() => {
  const byYear = new Map<number, Post[]>()
  for (const post of filteredPosts.value) {
    const year = new Date(post.createdAt).getFullYear() || 2026
    byYear.set(year, [...(byYear.get(year) ?? []), post])
  }
  return [...byYear.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([year, list]) => ({
      year,
      posts: [...list].sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
    }))
})

const normalizeBadge = (category: string) => {
  const c = (category || '').trim()
  const map: Record<string, string> = {
    research: '实证研究',
    'agent-research': 'Agent 研究',
    AI教程: '原理教程',
    教程: '原理教程',
    研究: '研究笔记',
    transformer: '底层机制'
  }
  return map[c] || c || '研究'
}

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  })
}

const formatMonthDay = (date: string) => {
  const d = new Date(date)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

onMounted(() => {
  const onKey = (e: KeyboardEvent) => {
    if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA') {
      e.preventDefault()
      searchInput.value?.focus()
    }
  }
  window.addEventListener('keydown', onKey)
  onUnmounted(() => window.removeEventListener('keydown', onKey))
})
</script>

<style scoped>
.home {
  padding-bottom: 32px;
}

.mono {
  font-family: var(--font-mono);
}

/* ---- 1. Hero Monograph ---- */
.hero {
  padding: 72px 0 60px;
  border-bottom: 1px solid var(--color-border);
}

.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(280px, 0.85fr);
  gap: 44px;
  align-items: end;
}

.eyebrow {
  font-family: var(--font-mono);
  font-size: 11.5px;
  letter-spacing: 0.14em;
  color: var(--color-primary);
  text-transform: uppercase;
}

.hero-title {
  margin-top: 18px;
  font-family: var(--font-serif);
  font-size: clamp(2rem, 4.2vw, 3.15rem);
  font-weight: 600;
  line-height: 1.22;
  letter-spacing: -0.02em;
  color: var(--color-text);
}

.hero-subtitle {
  margin-top: 20px;
  max-width: 580px;
  font-size: 16px;
  line-height: 1.8;
  color: var(--color-text-secondary);
}

.hero-actions {
  margin-top: 28px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

/* 实验室扉页账本卡 */
.ledger {
  background: var(--color-card-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 20px 22px;
  box-shadow: var(--shadow-sm);
}

.ledger-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding-bottom: 12px;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--color-border);
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.12em;
}

.ledger-code {
  color: var(--color-text-muted);
}

.ledger-live {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--color-primary);
}

.ledger-live i {
  display: inline-block;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--color-primary);
}

.ledger-rows {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ledger-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 14px;
  font-size: 13px;
}

.ledger-row dt {
  color: var(--color-text-muted);
  white-space: nowrap;
}

.ledger-row dd {
  color: var(--color-text);
  text-align: right;
  font-weight: 500;
}

/* ---- 通用 Section ---- */
.section {
  padding: 64px 0;
}

.section-tinted {
  background: var(--color-bg-subtle);
  border-top: 1px solid var(--color-border);
  border-bottom: 1px solid var(--color-border);
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px;
  flex-wrap: wrap;
  margin-bottom: 32px;
}

.section-kicker {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.14em;
  color: var(--color-primary);
  margin-bottom: 8px;
}

.section-title {
  font-family: var(--font-serif);
  font-size: clamp(1.45rem, 2.6vw, 1.95rem);
  font-weight: 600;
  letter-spacing: -0.015em;
  line-height: 1.25;
}

.section-desc {
  max-width: 440px;
  font-size: 14px;
  color: var(--color-text-secondary);
  line-height: 1.7;
}

/* ---- 2. Featured Findings ---- */
.findings-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}

.finding-card {
  background: var(--color-card-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 24px;
  display: flex;
  flex-direction: column;
  transition: var(--transition);
  box-shadow: var(--shadow-sm);
}

.finding-card:hover {
  border-color: var(--color-primary);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.finding-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.1em;
  color: var(--color-text-muted);
}

.finding-arrow {
  color: var(--color-primary);
  font-size: 14px;
  transition: transform 0.18s ease;
}

.finding-card:hover .finding-arrow {
  transform: translate(2px, -2px);
}

.finding-metric {
  margin-top: 18px;
  font-family: var(--font-mono);
  font-size: clamp(1.75rem, 2.4vw, 2.25rem);
  font-weight: 600;
  letter-spacing: -0.03em;
  color: var(--color-primary);
  line-height: 1.1;
}

.finding-metric-label {
  margin-top: 6px;
  font-size: 12.5px;
  color: var(--color-text-muted);
  padding-bottom: 16px;
  border-bottom: 1px solid var(--color-border);
}

.finding-title {
  margin-top: 16px;
  font-family: var(--font-serif);
  font-size: 18px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--color-text);
}

.finding-summary {
  margin-top: 10px;
  font-size: 13.5px;
  line-height: 1.7;
  color: var(--color-text-secondary);
}

.finding-foot {
  margin-top: auto;
  padding-top: 18px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 12px;
  color: var(--color-text-muted);
}

.finding-card:hover .finding-foot span:first-child {
  color: var(--color-primary);
}

/* ---- 3. Interactive Labs ---- */
.labs-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.lab-card {
  background: var(--color-card-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 20px 22px;
  display: flex;
  flex-direction: column;
  transition: var(--transition);
}

.lab-card:hover {
  border-color: var(--color-accent);
  transform: translateY(-2px);
  box-shadow: var(--shadow-md);
}

.lab-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.lab-code {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--color-accent);
  background: var(--color-accent-soft);
  padding: 3px 8px;
  border-radius: 6px;
}

.lab-icon {
  color: var(--color-text-muted);
  display: inline-flex;
}

.lab-card:hover .lab-icon {
  color: var(--color-accent);
}

.lab-title {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.4;
  color: var(--color-text);
}

.lab-desc {
  margin-top: 8px;
  font-size: 13.5px;
  line-height: 1.65;
  color: var(--color-text-secondary);
}

.lab-footer {
  margin-top: auto;
  padding-top: 16px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  font-size: 12px;
}

.lab-pill {
  font-family: var(--font-mono);
  color: var(--color-text-muted);
}

.lab-go {
  font-weight: 500;
  color: var(--color-accent);
}

/* ---- 4. 分轨索引与搜索 ---- */
.archive-head {
  margin-bottom: 22px;
}

.search-wrap {
  position: relative;
  display: flex;
  align-items: center;
  width: 340px;
  max-width: 100%;
}

.search-prefix {
  position: absolute;
  left: 12px;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--color-text-muted);
  pointer-events: none;
}

.search-input {
  width: 100%;
  background: var(--color-card-bg);
  border: 1px solid var(--color-border-strong);
  border-radius: 10px;
  padding: 9px 14px 9px 28px;
  font-size: 13.5px;
  color: var(--color-text);
  outline: none;
  transition: border-color 0.15s ease;
}

.search-input::placeholder {
  color: var(--color-text-muted);
}

.search-input:focus {
  border-color: var(--color-primary);
}

.tracks {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--color-border);
}

.track-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px;
  border-radius: 999px;
  border: 1px solid var(--color-border);
  background: var(--color-card-bg);
  color: var(--color-text-secondary);
  font-size: 13.5px;
  cursor: pointer;
  transition: var(--transition);
}

.track-tab:hover {
  border-color: var(--color-border-strong);
  color: var(--color-text);
}

.track-tab.active {
  background: var(--color-text);
  color: var(--color-bg);
  border-color: var(--color-text);
}

.track-count {
  font-family: var(--font-mono);
  font-size: 11.5px;
  opacity: 0.72;
}

/* 年份列表 */
.year-header {
  margin: 34px 0 8px;
  display: flex;
  align-items: center;
  gap: 14px;
}

.year-label,
.year-count {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--color-text-muted);
}

.year-rule {
  flex: 1;
  height: 1px;
  background: var(--color-border);
}

.post-row {
  display: grid;
  grid-template-columns: 74px minmax(0, 1fr) auto;
  grid-template-areas: 'date main side';
  gap: 18px;
  align-items: baseline;
  padding: 18px 16px;
  margin: 0 -16px;
  border-radius: 10px;
  transition: background-color 0.15s ease;
}

.year-posts > .post-row + .post-row {
  border-top: 1px solid var(--color-border);
}

.post-date {
  grid-area: date;
  font-family: var(--font-mono);
  font-size: 12.5px;
  color: var(--color-text-muted);
}

.post-main {
  grid-area: main;
  min-width: 0;
}

.post-title {
  display: block;
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text);
  line-height: 1.45;
  transition: color 0.15s ease;
}

.post-excerpt {
  display: block;
  margin-top: 4px;
  font-size: 13.5px;
  color: var(--color-text-secondary);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.post-side {
  grid-area: side;
  display: flex;
  align-items: center;
  gap: 12px;
}

.chip {
  font-family: var(--font-mono);
  font-size: 11px;
  padding: 3px 9px;
  border: 1px solid var(--color-border-strong);
  border-radius: 999px;
  color: var(--color-text-secondary);
  white-space: nowrap;
}

.post-arrow {
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--color-primary);
  opacity: 0;
  transform: translateX(-4px);
  transition: opacity 0.15s ease, transform 0.15s ease;
}

.post-row:hover {
  background: var(--color-bg-subtle);
}

.post-row:hover .post-title {
  color: var(--color-primary);
}

.post-row:hover .post-arrow {
  opacity: 1;
  transform: translateX(0);
}

.empty-state {
  text-align: center;
  padding: 64px 16px;
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-md);
  margin-top: 24px;
}

.empty-mark {
  font-family: var(--font-mono);
  font-size: 13px;
  color: var(--color-text-muted);
}

.empty-note {
  margin-top: 8px;
  font-size: 14px;
  color: var(--color-text-secondary);
}

@media (max-width: 960px) {
  .hero-grid {
    grid-template-columns: 1fr;
    gap: 28px;
  }
  .findings-grid,
  .labs-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .hero {
    padding: 44px 0 36px;
  }
  .section {
    padding: 44px 0;
  }
  .findings-grid,
  .labs-grid {
    grid-template-columns: 1fr;
  }
  .search-wrap {
    width: 100%;
  }
  .post-row {
    grid-template-columns: 1fr auto;
    grid-template-areas:
      'date side'
      'main main';
    gap: 8px 12px;
    padding: 15px 0;
    margin: 0;
    border-radius: 0;
  }
  .post-arrow {
    display: none;
  }
}
</style>
