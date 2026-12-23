<template>
  <div class="layout">
    <header class="site-header">
      <div class="container header-inner">
        <NuxtLink to="/" class="brand" aria-label="Jindou Research Home">
          <span class="brand-dot" aria-hidden="true"></span>
          <span class="brand-name">JINDOU</span>
          <span class="brand-sep" aria-hidden="true">/</span>
          <span class="brand-sub">RESEARCH</span>
        </NuxtLink>

        <nav class="header-nav" aria-label="主导航">
          <NuxtLink to="/#findings" class="nav-link nav-anchor">实证发现</NuxtLink>
          <NuxtLink to="/#labs" class="nav-link nav-anchor">互动实验室</NuxtLink>
          <NuxtLink to="/#archive" class="nav-link nav-anchor">文章索引</NuxtLink>
          <a
            href="https://xiangjianan.github.io/"
            target="_blank"
            rel="noopener"
            class="nav-link nav-ext"
          >作品集 ↗</a>
          <a
            href="https://github.com/xiangjianan"
            target="_blank"
            rel="noopener"
            class="nav-link nav-ext"
          >GitHub ↗</a>
          <button
            type="button"
            class="theme-toggle"
            aria-label="切换深浅色主题"
            @click="toggleTheme"
          >
            <svg class="icon-sun" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="4" />
              <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
            </svg>
            <svg class="icon-moon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>
        </nav>
      </div>
    </header>

    <main class="main">
      <slot />
    </main>

    <footer class="site-footer">
      <div class="container footer-inner">
        <div class="footer-left">
          <p class="footer-title">JINDOU RESEARCH · 独立 AI 实证笔记</p>
          <p class="footer-note">&copy; {{ year }} xiangjianan · 聚焦 Agent 可靠性、失败可观测性与底层原理</p>
        </div>
        <div class="footer-links">
          <a href="https://xiangjianan.github.io/" target="_blank" rel="noopener">xiangjianan.github.io</a>
          <span aria-hidden="true">·</span>
          <a href="https://github.com/xiangjianan/jindou-blog" target="_blank" rel="noopener">Source</a>
        </div>
      </div>
    </footer>
  </div>
</template>

<script setup lang="ts">
const year = new Date().getFullYear()

const toggleTheme = () => {
  const el = document.documentElement
  const dark = !el.classList.contains('dark')
  el.classList.toggle('dark', dark)
  try {
    localStorage.setItem('jd-theme', dark ? 'dark' : 'light')
  } catch {
    /* ignore storage errors */
  }
}
</script>

<style scoped>
.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.site-header {
  position: sticky;
  top: 0;
  z-index: 100;
  background: var(--color-header-bg);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border-bottom: 1px solid var(--color-border);
}

.header-inner {
  height: 64px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.brand {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-mono);
  font-size: 12.5px;
  letter-spacing: 0.12em;
  color: var(--color-text);
  white-space: nowrap;
}

.brand-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.brand-name {
  font-weight: 600;
}

.brand-sep {
  color: var(--color-border-strong);
}

.brand-sub {
  color: var(--color-text-muted);
}

.header-nav {
  display: flex;
  align-items: center;
  gap: 20px;
}

.nav-link {
  font-size: 13.5px;
  color: var(--color-text-secondary);
  transition: color 0.15s ease;
  white-space: nowrap;
}

.nav-ext {
  font-family: var(--font-mono);
  font-size: 12px;
}

.nav-link:hover {
  color: var(--color-primary);
}

.theme-toggle {
  width: 34px;
  height: 34px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--color-card-bg);
  border: 1px solid var(--color-border);
  border-radius: 999px;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: var(--transition);
}

.theme-toggle:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.icon-sun {
  display: none;
}

html.dark .icon-sun {
  display: block;
}

html.dark .icon-moon {
  display: none;
}

.main {
  flex: 1;
}

.site-footer {
  border-top: 1px solid var(--color-border);
  padding: 36px 0 44px;
  margin-top: 48px;
}

.footer-inner {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  gap: 20px;
  flex-wrap: wrap;
}

.footer-title {
  font-family: var(--font-mono);
  font-size: 11.5px;
  letter-spacing: 0.12em;
  color: var(--color-text-secondary);
  margin-bottom: 6px;
}

.footer-note {
  font-size: 13px;
  color: var(--color-text-muted);
}

.footer-links {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--color-text-muted);
}

.footer-links a:hover {
  color: var(--color-primary);
}

@media (max-width: 780px) {
  .nav-anchor {
    display: none;
  }
}

@media (max-width: 520px) {
  .brand-sep,
  .brand-sub {
    display: none;
  }
  .header-nav {
    gap: 12px;
  }
}
</style>
