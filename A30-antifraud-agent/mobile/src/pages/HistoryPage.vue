<template>
  <HistorySection
    :loading="historyLoading"
    :error-message="historyErrorMessage"
    :action-message="historyActionMessage"
    :success-message="historySuccessMessage"
    :context-message="historyContextMessage"
    :linked-action-message="historyLinkedActionMessage"
    :suggested-action-title="historySuggestedActionTitle"
    :suggested-action-description="historySuggestedActionDescription"
    :suggested-action-button-text="historySuggestedActionButtonText"
    :active-risk-filter="historyActiveRiskFilter"
    :items="historyItems"
    :stats="stats"
    :medium-risk-count="mediumRiskCount"
    @refresh="loadHistorySection"
    @open-chat="openChat"
    @apply-suggested-action="handleSuggestedAction"
    @change-filter="applyRiskFilter"
    @view-report="handleViewReport"
    @view-profile="handleViewProfile"
    @view-guardian="handleViewGuardian"
    @review-item="handleReviewItem"
  />
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { buildHistoryAggregateReportContext, buildHistoryItemReportContext } from '../../../shared/types/report'
import type { HistoryItem, RiskLevel, StatsResult } from '../../../shared/types/analysis'
import HistorySection from '../components/HistorySection.vue'
import { getHistory, getStats } from '../mobile-api'
import { useAppStore } from '../store'

const appStore = useAppStore()
const {
  detectResult,
  historyLoading,
  historyErrorMessage,
  historyActionMessage,
  historySuccessMessage,
  historyLinkedActionMessage,
  historyContextMessage,
  historySuggestedActionTitle,
  historySuggestedActionDescription,
  historySuggestedActionButtonText,
  historyActiveRiskFilter,
  latestReportContext,
  profileActionMessage,
  guardianActionMessage
} = storeToRefs(appStore)
const router = useRouter()
const allHistoryItems = ref<HistoryItem[]>([])
const stats = ref<StatsResult>({ total: 0, high_risk: 0, medium_risk: 0, safe: 0 })

const historyItems = computed(() => {
  if (historyActiveRiskFilter.value === 'all') {
    return allHistoryItems.value
  }

  return allHistoryItems.value.filter((item) => item.risk === historyActiveRiskFilter.value)
})

const mediumRiskCount = computed(() => stats.value.medium_risk || allHistoryItems.value.filter((item) => item.risk === 'medium').length)

function applySuggestedAction(risk?: RiskLevel) {
  if (risk === 'high') {
    historySuggestedActionTitle.value = '建议优先处理高风险记录'
    historySuggestedActionDescription.value = '最近一次检测为高风险，建议先查看高风险记录并尽快联动画像或监护人页面。'
    historySuggestedActionButtonText.value = '标记优先处理'
    return
  }

  if (risk === 'medium') {
    historySuggestedActionTitle.value = '建议复核中风险记录'
    historySuggestedActionDescription.value = '最近一次检测为中风险，可结合历史趋势判断是否需要升级干预。'
    historySuggestedActionButtonText.value = '加入复核队列'
    return
  }

  if (risk === 'low') {
    historySuggestedActionTitle.value = '建议持续观察历史变化'
    historySuggestedActionDescription.value = '最近一次检测风险较低，可继续观察记录趋势，无需立即升级处理。'
    historySuggestedActionButtonText.value = '保持观察'
    return
  }

  historySuggestedActionTitle.value = ''
  historySuggestedActionDescription.value = ''
  historySuggestedActionButtonText.value = ''
}

function syncHistoryContext() {
  const latest = detectResult.value

  if (!latest) {
    historyContextMessage.value = ''
    historyLinkedActionMessage.value = ''
    applySuggestedAction(undefined)
    return
  }

  historyContextMessage.value = `来自最近一次检测：风险等级为 ${latest.risk_level === 'high' ? '高风险' : latest.risk_level === 'medium' ? '中风险' : '低风险'}，风险分 ${latest.risk_score}。`
  historyLinkedActionMessage.value = historyActiveRiskFilter.value === 'all'
    ? ''
    : `当前已切换到${historyActiveRiskFilter.value === 'high' ? '高风险' : historyActiveRiskFilter.value === 'medium' ? '中风险' : '低风险'}记录视图。`
  applySuggestedAction(latest.risk_level)
}

async function loadHistorySection() {
  historyLoading.value = true
  historyErrorMessage.value = ''
  try {
    const [history, statsData] = await Promise.all([getHistory(), getStats()])
    allHistoryItems.value = history
    stats.value = statsData
    syncHistoryContext()
  } catch (error) {
    console.error(error)
    allHistoryItems.value = []
    stats.value = { total: 0, high_risk: 0, medium_risk: 0, safe: 0 }
    historyErrorMessage.value = '历史记录加载失败，请确认后端服务是否可用。'
  } finally {
    historyLoading.value = false
  }
}

function applyRiskFilter(filter: 'all' | RiskLevel) {
  historyActiveRiskFilter.value = filter
  historyActionMessage.value = ''
  historySuccessMessage.value = filter === 'all'
    ? '已切换到全部记录视图。'
    : `已切换为${filter === 'high' ? '高风险' : filter === 'medium' ? '中风险' : '低风险'}记录视图。`
  historyLinkedActionMessage.value = filter === 'all'
    ? ''
    : `当前已切换到${filter === 'high' ? '高风险' : filter === 'medium' ? '中风险' : '低风险'}记录视图。`
}

function handleSuggestedAction() {
  const buttonText = historySuggestedActionButtonText.value || historySuggestedActionTitle.value

  if (!buttonText) {
    return
  }

  if (buttonText === '标记优先处理') {
    applyRiskFilter('high')
    historyActionMessage.value = '已切换为高风险记录视图，便于优先处理。'
    historySuccessMessage.value = ''
    return
  }

  if (buttonText === '加入复核队列') {
    applyRiskFilter('medium')
    historyActionMessage.value = '已切换为中风险记录视图，便于集中复核。'
    historySuccessMessage.value = ''
    return
  }

  applyRiskFilter('all')
  historyActionMessage.value = ''
  historySuccessMessage.value = `已执行建议动作：${buttonText}。`
}

function handleReviewItem(item: HistoryItem) {
  historyActionMessage.value = ''
  historySuccessMessage.value = `已将一条${item.risk === 'high' ? '高风险' : item.risk === 'medium' ? '中风险' : '低风险'}记录加入复核队列，风险分 ${item.score}。`
  if (item.risk !== 'low') {
    applyRiskFilter(item.risk)
    historySuccessMessage.value = `已将一条${item.risk === 'high' ? '高风险' : item.risk === 'medium' ? '中风险' : '低风险'}记录加入复核队列，风险分 ${item.score}。`
  }
}

function handleViewReport(item: HistoryItem) {
  historyActionMessage.value = ''
  historySuccessMessage.value = ''
  latestReportContext.value = buildHistoryItemReportContext(item)
  void router.push('/report')
}

function handleViewProfile(item: HistoryItem) {
  historyActionMessage.value = ''
  historySuccessMessage.value = `已为一条${item.risk === 'high' ? '高风险' : item.risk === 'medium' ? '中风险' : '低风险'}记录触发画像联动建议，风险分 ${item.score}。`
  profileActionMessage.value = `已从历史记录联动画像建议：请优先核查“${item.text}”对应场景，风险分 ${item.score}。`
  void router.push('/profile')
}

function handleViewGuardian(item: HistoryItem) {
  historyActionMessage.value = ''
  historySuccessMessage.value = `已为一条${item.risk === 'high' ? '高风险' : item.risk === 'medium' ? '中风险' : '低风险'}记录触发监护人联动建议，风险分 ${item.score}。`
  guardianActionMessage.value = `已从历史记录触发监护建议：请尽快关注“${item.text}”，风险分 ${item.score}。`
  void router.push('/guardian')
}

function openChat() {
  historyActionMessage.value = ''
  historySuccessMessage.value = '已跳转到助手对话，可继续结合历史记录进行追问。'
  void router.push('/chat')
}

onMounted(() => {
  syncHistoryContext()
  void loadHistorySection()
})
</script>
