<template>
  <section class="page-stack">
    <section class="hero-card compact">
      <h2>检测历史</h2>
      <p>查看最近的检测记录与风险趋势。</p>
    </section>

    <section v-if="contextMessage || linkedActionMessage || suggestedActionTitle" class="panel-card">
      <h3 v-if="contextMessage">联动上下文</h3>
      <p v-if="contextMessage">{{ contextMessage }}</p>
      <p v-if="linkedActionMessage" class="helper-text">{{ linkedActionMessage }}</p>
      <template v-if="suggestedActionTitle">
        <h3>建议动作</h3>
        <strong>{{ suggestedActionTitle }}</strong>
        <p>{{ suggestedActionDescription }}</p>
        <button class="ghost-btn" :disabled="loading" @click="$emit('apply-suggested-action')">
          {{ suggestedActionButtonText }}
        </button>
      </template>
      <p v-if="actionMessage" class="helper-text">{{ actionMessage }}</p>
      <p v-if="successMessage" class="helper-text success-text">{{ successMessage }}</p>
    </section>

    <section class="stats-grid">
      <div class="stat-card">
        <span class="stat-label">总检测</span>
        <strong>{{ stats.total }}</strong>
      </div>
      <div class="stat-card">
        <span class="stat-label">高风险</span>
        <strong class="danger-text">{{ stats.high_risk }}</strong>
      </div>
      <div class="stat-card medium-stat">
        <span class="stat-label">中风险</span>
        <strong>{{ mediumRiskCount }}</strong>
      </div>
      <div class="stat-card">
        <span class="stat-label">低风险</span>
        <strong class="safe-text">{{ stats.safe }}</strong>
      </div>
    </section>

    <section class="filter-row">
      <button class="ghost-btn" :class="{ active: activeRiskFilter === 'all' }" @click="$emit('change-filter', 'all')">全部</button>
      <button class="ghost-btn" :class="{ active: activeRiskFilter === 'high' }" @click="$emit('change-filter', 'high')">高风险</button>
      <button class="ghost-btn" :class="{ active: activeRiskFilter === 'medium' }" @click="$emit('change-filter', 'medium')">中风险</button>
      <button class="ghost-btn" :class="{ active: activeRiskFilter === 'low' }" @click="$emit('change-filter', 'low')">低风险</button>
    </section>

    <section class="list-card">
      <div class="list-header">
        <h3>最近记录</h3>
        <div class="inline-actions">
          <button class="ghost-btn" :disabled="loading || !items.length" @click="$emit('view-report', items[0])">查看报告</button>
          <button class="ghost-btn" :disabled="loading" @click="$emit('open-chat')">助手对话</button>
          <button class="ghost-btn" @click="$emit('refresh')">刷新</button>
        </div>
      </div>

      <FeedbackState
        v-if="loading || !!errorMessage || !items.length"
        :loading="loading"
        :error-message="errorMessage"
        :is-empty="!items.length"
        empty-title="暂无检测记录"
        empty-description="完成一次检测后，这里会展示最近记录与风险趋势。"
        loading-text="正在加载检测记录..."
      />
      <div v-else class="history-list">
        <article v-for="item in items" :key="`${item.time}-${item.text}`" class="history-item">
          <div class="history-top">
            <span class="history-time">{{ item.time }}</span>
            <span class="risk-mini" :class="item.risk">{{ riskLabelMap[item.risk] }}</span>
          </div>
          <p>{{ item.text }}</p>
          <small>风险分：{{ item.score }}</small>
          <div class="history-actions">
            <button class="ghost-btn" @click="$emit('view-report', item)">查看报告</button>
            <button class="ghost-btn" @click="$emit('view-profile', item)">联动画像</button>
            <button class="ghost-btn" @click="$emit('review-item', item)">加入复核</button>
            <button v-if="item.risk === 'high'" class="ghost-btn" @click="$emit('view-guardian', item)">通知监护人</button>
          </div>
        </article>
      </div>
    </section>
  </section>
</template>

<script setup lang="ts">
import type { HistoryItem, RiskLevel, StatsResult } from '../../../shared/types/analysis'
import FeedbackState from './FeedbackState.vue'

const riskLabelMap: Record<RiskLevel, string> = {
  high: '高风险',
  medium: '中风险',
  low: '低风险'
}

defineProps<{
  loading: boolean
  errorMessage: string
  actionMessage: string
  successMessage: string
  contextMessage: string
  linkedActionMessage: string
  suggestedActionTitle: string
  suggestedActionDescription: string
  suggestedActionButtonText: string
  activeRiskFilter: 'all' | RiskLevel
  items: HistoryItem[]
  stats: StatsResult
  mediumRiskCount: number
}>()

defineEmits<{
  refresh: []
  'apply-suggested-action': []
  'change-filter': [filter: 'all' | RiskLevel]
  'view-report': [item: HistoryItem]
  'view-profile': [item: HistoryItem]
  'view-guardian': [item: HistoryItem]
  'review-item': [item: HistoryItem]
  'open-chat': []
}>()
</script>

<style scoped>
.filter-row {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.ghost-btn.active {
  border-color: #2563eb;
  color: #2563eb;
}

.medium-stat strong {
  color: #d97706;
}
</style>
