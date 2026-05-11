<template>
  <section class="page-stack">
    <section class="hero-card compact">
      <h2>报告摘要</h2>
      <p>承接检测结果与历史记录，同时补充最近 7 天的统计报告。</p>
    </section>

    <section class="action-card">
      <button class="ghost-btn" :disabled="copying || loading || !hasExportableContent" @click="copyReport">
        {{ copying ? '已复制' : '复制摘要' }}
      </button>
      <button class="ghost-btn" :disabled="loading || !hasExportableContent" @click="downloadTextReport">导出文本</button>
      <button class="ghost-btn" :disabled="loading || !aggregateReport" @click="downloadCsvReport">导出时间线</button>
      <button class="ghost-btn" :disabled="loading || !hasExportableContent" @click="shareGuide">分享指引</button>
      <button class="ghost-btn" :disabled="loading" @click="viewHistory">查看历史</button>
      <button class="ghost-btn" :disabled="loading" @click="viewProfile">查看画像</button>
      <button class="ghost-btn" :disabled="loading" @click="viewGuardian">查看监护</button>
      <button class="ghost-btn" :disabled="loading" @click="loadAggregateReport">刷新统计</button>
    </section>

    <p v-if="reportActionMessage" class="helper-text">{{ reportActionMessage }}</p>

    <FeedbackState
      v-if="loading && !reportContext && !aggregateReport"
      :loading="true"
      loading-text="正在加载报告..."
    />

    <section v-else-if="reportContext" class="result-card">
      <div class="result-top">
        <span class="risk-badge" :class="reportContext.risk">{{ riskLabelMap[reportContext.risk] || reportContext.risk }}</span>
        <strong>{{ reportContext.score }}</strong>
      </div>

      <div class="result-section">
        <h3>报告元信息</h3>
        <p>来源：{{ reportContext.sourceLabel }}</p>
        <p>生成时间：{{ reportContext.generatedAt }}</p>
        <p>处置结论：{{ reportContext.disposition }}</p>
      </div>

      <div class="result-section" v-if="reportContext.riskTags.length">
        <h3>风险标签</h3>
        <div class="tag-list">
          <span v-for="item in reportContext.riskTags" :key="item" class="tag">{{ item }}</span>
        </div>
      </div>

      <div class="result-section">
        <h3>证据摘要</h3>
        <p>{{ reportContext.evidenceSummary }}</p>
      </div>

      <div class="result-section" v-if="reportContext.evidenceList.length">
        <h3>证据列表</h3>
        <ul>
          <li v-for="item in reportContext.evidenceList" :key="item">{{ item }}</li>
        </ul>
      </div>

      <div class="result-section">
        <h3>建议摘要</h3>
        <p>{{ reportContext.recommendation }}</p>
      </div>

      <div class="result-section">
        <h3>建议动作</h3>
        <p>{{ reportContext.followUpAction }}</p>
      </div>

      <div class="result-section" v-if="reportContext.adviceList.length">
        <h3>建议列表</h3>
        <ul>
          <li v-for="item in reportContext.adviceList" :key="item">{{ item }}</li>
        </ul>
      </div>

      <div class="result-section">
        <h3>报告内容</h3>
        <p>{{ reportContext.summary }}</p>
      </div>
    </section>

    <FeedbackState
      v-else
      :is-empty="true"
      empty-title="暂无报告摘要"
      empty-description="请先从检测页或历史页生成一份报告摘要。"
    />

    <FeedbackState
      v-if="errorMessage"
      :error-message="errorMessage"
    />

    <section v-if="aggregateReport" class="aggregate-card">
      <h3>最近 7 天统计</h3>
      <div class="stats-grid">
        <article class="stat-item">
          <span>总检测次数</span>
          <strong>{{ aggregateReport.summary.total }}</strong>
        </article>
        <article class="stat-item high">
          <span>高风险</span>
          <strong>{{ aggregateReport.summary.high_risk }}</strong>
        </article>
        <article class="stat-item medium">
          <span>中风险</span>
          <strong>{{ aggregateReport.summary.medium_risk }}</strong>
        </article>
        <article class="stat-item low">
          <span>低风险</span>
          <strong>{{ aggregateReport.summary.low_risk }}</strong>
        </article>
      </div>

      <div class="result-section" v-if="scamTypeItems.length">
        <h3>诈骗类型统计</h3>
        <ul>
          <li v-for="item in scamTypeItems" :key="item">{{ item }}</li>
        </ul>
      </div>

      <div class="result-section" v-if="timelineItems.length">
        <h3>风险事件时间线</h3>
        <ul>
          <li v-for="item in timelineItems" :key="item">{{ item }}</li>
        </ul>
      </div>
    </section>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import type { ReportData } from '../../../shared/types/report'
import type { RiskLevel } from '../../../shared/types/analysis'
import FeedbackState from '../components/FeedbackState.vue'
import { getReport } from '../mobile-api'
import { useAppStore } from '../store'

const riskLabelMap: Record<RiskLevel, string> = {
  high: '高风险',
  medium: '中风险',
  low: '低风险'
}

const router = useRouter()
const appStore = useAppStore()
const { latestReportContext: reportContext, reportActionMessage } = storeToRefs(appStore)

const loading = ref(false)
const copying = ref(false)
const errorMessage = ref('')
const aggregateReport = ref<ReportData | null>(null)

const scamTypeItems = computed(() => Object.entries(aggregateReport.value?.scam_types || {}).map(([type, count]) => `${type}：${count}`))
const timelineItems = computed(() => (aggregateReport.value?.timeline || []).map((item) => `${item.time}｜${riskLabelMap[item.risk] || item.risk}｜${item.text}`))
const hasExportableContent = computed(() => Boolean(reportContext.value || aggregateReport.value))

function triggerDownload(content: string, fileName: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

onMounted(() => {
  void loadAggregateReport()
})

async function loadAggregateReport() {
  loading.value = true
  errorMessage.value = ''

  try {
    aggregateReport.value = await getReport(7)
  } catch (error) {
    console.error(error)
    aggregateReport.value = null
    errorMessage.value = '报告加载失败，请确认后端服务是否可用。'
  } finally {
    loading.value = false
  }
}

function buildExportText() {
  const lines: string[] = []

  if (reportContext.value) {
    lines.push(
      '反诈报告摘要',
      `风险等级：${riskLabelMap[reportContext.value.risk as RiskLevel] || reportContext.value.risk}`,
      `风险分：${reportContext.value.score}`,
      `来源：${reportContext.value.sourceLabel}`,
      `生成时间：${reportContext.value.generatedAt}`,
      `处置结论：${reportContext.value.disposition}`,
      `建议摘要：${reportContext.value.recommendation}`,
      `证据摘要：${reportContext.value.evidenceSummary}`,
      `建议动作：${reportContext.value.followUpAction}`,
      '',
      '报告内容',
      reportContext.value.summary
    )

    if (reportContext.value.evidenceList.length) {
      lines.push('', '证据列表', ...reportContext.value.evidenceList.map((item) => `- ${item}`))
    }

    if (reportContext.value.adviceList.length) {
      lines.push('', '建议列表', ...reportContext.value.adviceList.map((item) => `- ${item}`))
    }
  }

  if (aggregateReport.value) {
    lines.push(
      '',
      '最近7天统计',
      `总检测次数：${aggregateReport.value.summary.total}`,
      `高风险：${aggregateReport.value.summary.high_risk}`,
      `中风险：${aggregateReport.value.summary.medium_risk}`,
      `低风险：${aggregateReport.value.summary.low_risk}`
    )

    if (scamTypeItems.value.length) {
      lines.push('', '诈骗类型统计', ...scamTypeItems.value.map((item) => `- ${item}`))
    }

    if (timelineItems.value.length) {
      lines.push('', '风险事件时间线', ...timelineItems.value.map((item) => `- ${item}`))
    }
  }

  return lines.join('\n')
}

async function copyReport() {
  if (!hasExportableContent.value) {
    reportActionMessage.value = '当前暂无可导出的报告内容，请先从检测页或历史页生成报告。'
    return
  }

  try {
    await navigator.clipboard.writeText(buildExportText())
    copying.value = true
    reportActionMessage.value = '报告内容已复制到剪贴板，可直接粘贴到备忘录或聊天中保存。'
    window.setTimeout(() => {
      copying.value = false
    }, 1500)
  } catch (error) {
    console.error(error)
    reportActionMessage.value = '复制失败，请稍后重试。'
    errorMessage.value = '复制失败，请稍后重试。'
  }
}

function downloadTextReport() {
  if (!hasExportableContent.value) {
    reportActionMessage.value = '当前暂无可导出的报告内容，请先从检测页或历史页生成报告。'
    return
  }

  try {
    triggerDownload(buildExportText(), `反诈报告_${new Date().toISOString().split('T')[0]}.txt`, 'text/plain;charset=utf-8')
    reportActionMessage.value = '已导出文本报告，可继续分享或归档。'
    errorMessage.value = ''
  } catch (error) {
    console.error(error)
    errorMessage.value = '文本导出失败，请稍后重试。'
  }
}

function downloadCsvReport() {
  if (!aggregateReport.value?.timeline?.length) {
    reportActionMessage.value = '当前暂无可导出的时间线内容，请先刷新统计报告。'
    return
  }

  try {
    const csvLines = [
      '时间,风险等级,事件内容',
      ...aggregateReport.value.timeline.map((item) => `"${item.time}","${riskLabelMap[item.risk] || item.risk}","${item.text.replaceAll('"', '""')}"`)
    ]
    triggerDownload(`\uFEFF${csvLines.join('\n')}`, `反诈报告时间线_${new Date().toISOString().split('T')[0]}.csv`, 'text/csv;charset=utf-8')
    reportActionMessage.value = '已导出时间线 CSV，可用于继续分析或留档。'
    errorMessage.value = ''
  } catch (error) {
    console.error(error)
    errorMessage.value = '时间线导出失败，请稍后重试。'
  }
}

function shareGuide() {
  if (!hasExportableContent.value) {
    reportActionMessage.value = '当前暂无可分享的报告内容，请先生成报告。'
    return
  }

  reportActionMessage.value = '请先复制摘要或导出文件，再通过浏览器或聊天工具继续分享当前报告。Web 端暂不支持原生一键转发。'
}

function viewHistory() {
  reportActionMessage.value = '已跳转到历史页继续查看记录。'
  void router.push('/history')
}

function viewProfile() {
  reportActionMessage.value = '已跳转到画像页继续查看配置。'
  void router.push('/profile')
}

function viewGuardian() {
  reportActionMessage.value = '已跳转到监护页继续查看联动。'
  void router.push('/guardian')
}
</script>

<style scoped>
.action-card {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.aggregate-card {
  background: #fff;
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin-top: 16px;
}

.stat-item {
  background: #f8fafc;
  border-radius: 16px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.stat-item strong {
  font-size: 28px;
}

.stat-item.high strong {
  color: #dc2626;
}

.stat-item.medium strong {
  color: #d97706;
}

.stat-item.low strong {
  color: #16a34a;
}

@media (max-width: 900px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
