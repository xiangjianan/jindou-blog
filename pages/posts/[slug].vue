<template>
  <div class="post-page">
    <div class="reading-progress" :style="{ width: `${progress}%` }" aria-hidden="true"></div>

    <article v-if="post" class="post">
      <div class="post-top-nav">
        <NuxtLink to="/" class="back-link">← 返回研究院首页</NuxtLink>
        <span class="slug-code">/{{ post.slug }}</span>
      </div>

      <header class="post-header">
        <div class="header-kicker">
          <span class="chip">{{ post.category }}</span>
          <span class="meta">{{ formatDate(post.createdAt) }}</span>
        </div>
        <h1>{{ post.title }}</h1>
        <p v-if="post.excerpt" class="post-lead">{{ post.excerpt }}</p>
        <div class="meta-bar">
          <span>约 {{ readMinutes }} 分钟阅读</span>
          <span aria-hidden="true">·</span>
          <span>{{ charCount.toLocaleString() }} 字</span>
          <span aria-hidden="true">·</span>
          <span>Jindou Research Monograph</span>
        </div>
      </header>

      <div v-if="post.coverImage" class="cover-image">
        <img :src="post.coverImage" :alt="post.title" />
      </div>

      <div class="content" v-html="renderedContent"></div>

      <div v-if="tagList.length" class="tags">
        <span v-for="tag in tagList" :key="tag" class="chip tag-chip"># {{ tag }}</span>
      </div>

      <aside class="lab-callout">
        <div>
          <p class="callout-kicker">INTERACTIVE LABS</p>
          <p class="callout-text">除了长文笔记，还可以直接在浏览器中体验《金丝雀与裁判》等 5 门可交互 AI 实验课。</p>
        </div>
        <NuxtLink to="/#labs" class="btn btn-outline">前往互动实验室 →</NuxtLink>
      </aside>

      <footer class="post-footer">
        <NuxtLink to="/#archive" class="back-link">← 返回研究索引</NuxtLink>
      </footer>
    </article>
  </div>
</template>

<script setup lang="ts">
import { marked } from 'marked'

interface FullPost {
  id: number
  title: string
  slug: string
  excerpt: string
  content: string
  coverImage: string | null
  category: string
  tags: string | null
  createdAt: string
}

const route = useRoute()
const slug = route.params.slug as string

const { data: post } = await useFetch<FullPost>(`/api/posts/${slug}`)

if (!post.value) {
  throw createError({ statusCode: 404, statusMessage: 'Post not found' })
}

const renderedContent = computed(() => {
  if (!post.value) return ''
  return marked(post.value.content)
})

const charCount = computed(() => {
  if (!post.value) return 0
  return post.value.content.replace(/\s/g, '').length
})

const readMinutes = computed(() => Math.max(1, Math.ceil(charCount.value / 400)))

const tagList = computed(() => {
  if (!post.value?.tags) return []
  return post.value.tags
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
})

const progress = ref(0)

onMounted(() => {
  const onScroll = () => {
    const doc = document.documentElement
    const total = doc.scrollHeight - window.innerHeight
    progress.value = total > 0 ? Math.min(100, Math.max(0, (window.scrollY / total) * 100)) : 0
  }
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
  onUnmounted(() => window.removeEventListener('scroll', onScroll))
})

const formatDate = (date: string) => {
  return new Date(date).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  })
}

useHead({
  title: post.value?.title,
  meta: [{ name: 'description', content: post.value?.excerpt }]
})
</script>

<style scoped>
.reading-progress {
  position: fixed;
  top: 0;
  left: 0;
  height: 2px;
  background: var(--color-primary);
  z-index: 200;
  transition: width 0.08s linear;
}

.post {
  max-width: 740px;
  margin: 0 auto;
  padding: 44px 24px 72px;
}

.post-top-nav {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.back-link {
  font-family: var(--font-mono);
  font-size: 12.5px;
  color: var(--color-text-muted);
  transition: color 0.15s ease;
}

.back-link:hover {
  color: var(--color-primary);
}

.slug-code {
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--color-text-muted);
  opacity: 0.7;
}

.post-header {
  margin-top: 32px;
  padding-bottom: 28px;
  border-bottom: 1px solid var(--color-border);
}

.header-kicker {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.chip {
  display: inline-block;
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.06em;
  padding: 3px 10px;
  border: 1px solid var(--color-border-strong);
  border-radius: 999px;
  color: var(--color-primary);
  background: var(--color-primary-soft);
  white-space: nowrap;
}

.meta {
  font-family: var(--font-mono);
  font-size: 12.5px;
  color: var(--color-text-muted);
}

.post-header h1 {
  font-family: var(--font-serif);
  font-size: clamp(1.85rem, 4vw, 2.55rem);
  font-weight: 600;
  letter-spacing: -0.02em;
  line-height: 1.28;
  color: var(--color-text);
  margin: 18px 0 14px;
}

.post-lead {
  font-size: 16px;
  line-height: 1.75;
  color: var(--color-text-secondary);
}

.meta-bar {
  margin-top: 18px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--color-text-muted);
}

.cover-image {
  margin: 30px 0;
  border-radius: var(--radius-md);
  overflow: hidden;
  border: 1px solid var(--color-border);
}

.cover-image img {
  width: 100%;
  display: block;
}

/* ---- Monograph 正文排版 ---- */
.content {
  margin-top: 32px;
  font-size: 16.5px;
  line-height: 1.88;
  color: var(--color-text);
}

.content :deep(p) {
  margin: 1.35em 0;
}

.content :deep(h1) {
  display: none;
}

.content :deep(h2) {
  font-family: var(--font-serif);
  font-size: 23px;
  font-weight: 600;
  margin: 2.6em 0 0.9em;
  padding-bottom: 8px;
  border-bottom: 1px solid var(--color-border);
  line-height: 1.35;
}

.content :deep(h3) {
  font-size: 18px;
  font-weight: 600;
  margin: 2.1em 0 0.7em;
  line-height: 1.4;
}

.content :deep(code) {
  font-family: var(--font-mono);
  font-size: 0.84em;
  background: var(--color-bg-subtle);
  border: 1px solid var(--color-border);
  border-radius: 5px;
  padding: 1px 6px;
}

.content :deep(pre) {
  background: var(--color-code-bg);
  color: var(--color-code-text);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 18px 20px;
  overflow-x: auto;
  font-family: var(--font-mono);
  font-size: 13.5px;
  line-height: 1.7;
  margin: 1.6em 0;
}

.content :deep(pre code) {
  background: transparent;
  border: none;
  padding: 0;
  font-size: inherit;
  color: inherit;
}

.content :deep(blockquote) {
  margin: 1.6em 0;
  padding: 14px 20px;
  border-left: 3px solid var(--color-primary);
  background: var(--color-bg-subtle);
  border-radius: 0 10px 10px 0;
  color: var(--color-text-secondary);
}

.content :deep(a) {
  color: var(--color-primary);
  text-decoration: underline;
  text-underline-offset: 3px;
}

.content :deep(ul),
.content :deep(ol) {
  padding-left: 1.5em;
  margin: 1.35em 0;
}

.content :deep(li) {
  margin: 0.48em 0;
}

.content :deep(li::marker) {
  color: var(--color-primary);
}

.content :deep(table) {
  display: block;
  width: 100%;
  overflow-x: auto;
  border-collapse: collapse;
  font-size: 14px;
  margin: 1.8em 0;
}

.content :deep(th),
.content :deep(td) {
  border: 1px solid var(--color-border);
  padding: 9px 13px;
  text-align: left;
  white-space: nowrap;
}

.content :deep(th) {
  background: var(--color-bg-subtle);
  font-weight: 600;
}

.content :deep(hr) {
  border: none;
  border-top: 1px solid var(--color-border);
  margin: 3em 0;
}

.tags {
  margin-top: 44px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.tag-chip {
  color: var(--color-text-secondary);
  background: var(--color-bg-subtle);
  border-color: var(--color-border);
}

.lab-callout {
  margin-top: 44px;
  padding: 20px 22px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg-subtle);
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 18px;
  flex-wrap: wrap;
}

.callout-kicker {
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0.12em;
  color: var(--color-accent);
  margin-bottom: 4px;
}

.callout-text {
  font-size: 14px;
  color: var(--color-text-secondary);
}

.post-footer {
  margin-top: 32px;
  padding-top: 22px;
  border-top: 1px solid var(--color-border);
}
</style>
