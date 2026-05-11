<template>
  <div class="app-shell">
    <header class="app-header">
      <div>
        <h1>灵盾反诈卫士</h1>
        <p>移动端第一阶段：检测、历史、账号、画像、监护人、对话助手、知识库</p>
      </div>
    </header>

    <nav class="tab-bar">
      <RouterLink v-for="item in tabs" :key="item.path" :to="item.path" class="tab-btn" :class="{ active: route.path === item.path }">
        {{ item.label }}
      </RouterLink>
    </nav>

    <main class="app-main">
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
import { RouterLink, RouterView, useRoute } from 'vue-router'
import type { MobileRoute } from './router'

const route = useRoute()
const tabs: Array<{ path: MobileRoute; label: string }> = [
  { path: '/detect', label: '检测' },
  { path: '/history', label: '历史' },
  { path: '/account', label: '我的' },
  { path: '/profile', label: '画像' },
  { path: '/guardian', label: '监护人' },
  { path: '/chat', label: '助手' },
  { path: '/knowledge', label: '知识库' }
]
</script>
