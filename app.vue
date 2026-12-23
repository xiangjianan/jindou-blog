<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<script setup lang="ts">
useHead({
  titleTemplate: (t) => (t ? `${t} · Jindou Research` : 'Jindou Research · 独立 AI 实证笔记与互动实验室'),
  link: [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    { rel: 'preconnect', href: 'https://fonts.gstatic.com', crossorigin: '' },
    {
      rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Newsreader:ital,opsz,wght@0,6..72,400;0,6..72,500;0,6..72,600;1,6..72,400&family=Noto+Serif+SC:wght@500;600;700&display=swap'
    }
  ],
  script: [
    {
      // 首屏绘制前读取 jd-theme（localStorage 优先，系统偏好兜底），防 FOUC
      innerHTML: `;(function(){try{var t=localStorage.getItem('jd-theme');var d=t?t==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark')}catch(e){}})()`
    }
  ]
})
</script>
