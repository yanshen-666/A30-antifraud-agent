<template>
  <DetectSection
    :mode="detectMode"
    :text="text"
    :selected-file="selectedFile"
    :selected-file-name="selectedDetectFileName"
    :selected-file-meta="selectedDetectFileMeta"
    :loading="detectLoading"
    :error-message="detectErrorMessage"
    :result="detectResult"
    :detect-summary="detectSummary"
    :history-action-text="historyActionText"
    :profile-action-text="profileActionText"
    :guardian-action-text="guardianActionText"
    @switch-mode="switchDetectMode"
    @update:text="text = $event"
    @select-file="handleMediaSelected"
    @submit-text="submitDetect"
    @submit-media="submitMediaDetect"
    @fill-example="fillExample"
    @clear="clearDetect"
    @go-history="goToHistory"
    @go-profile="goToProfile"
    @go-guardian="goToGuardian"
    @go-report="goToReport"
    @go-chat="goToChat"
  />
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { useRouter } from 'vue-router'
import { buildDetectReportContext } from '../../../shared/types/report'
import { analyzeAudio, analyzeImage, analyzeText, analyzeVideo } from '../api'
import DetectSection from '../components/DetectSection.vue'
import { useAppStore } from '../store'
import type { DetectMode } from '../modules/detect'

const historyActionTextMap: Record<string, string> = {
  high: '查看高风险历史',
  medium: '查看中风险历史',
  low: '查看低风险历史'
}

const profileActionTextMap: Record<string, string> = {
  high: '查看干预画像',
  medium: '核对当前画像',
  low: '确认当前画像'
}

const guardianActionTextMap: Record<string, string> = {
  high: '处理监护通知',
  medium: '查看通知策略',
  low: '确认监护配置'
}

const appStore = useAppStore()
const {
  detectResult,
  detectLoading,
  detectErrorMessage,
  latestReportContext,
  selectedDetectFileName,
  selectedDetectFileMeta
} = storeToRefs(appStore)
const router = useRouter()

const detectMode = ref<DetectMode>('text')
const text = ref('')
const selectedFile = ref<File | null>(null)

onMounted(() => {
  text.value = ''
  selectedFile.value = null
  resetDetectFeedback()
})

const detectSummary = computed(() => {
  if (!detectResult.value) {
    return ''
  }

  const riskLabel = detectResult.value.risk_level === 'high'
    ? '高风险'
    : detectResult.value.risk_level === 'medium'
      ? '中风险'
      : '低风险'

  return `本次识别为${riskLabel}，风险分 ${detectResult.value.risk_score}，建议继续联动历史、画像与监护人页面。`
})

const historyActionText = computed(() => historyActionTextMap[detectResult.value?.risk_level || ''] || '查看历史')
const profileActionText = computed(() => profileActionTextMap[detectResult.value?.risk_level || ''] || '用户画像')
const guardianActionText = computed(() => guardianActionTextMap[detectResult.value?.risk_level || ''] || '监护人')

function resetDetectFeedback() {
  detectErrorMessage.value = ''
  detectResult.value = null
  latestReportContext.value = null
  selectedDetectFileName.value = ''
  selectedDetectFileMeta.value = ''
}

function switchDetectMode(mode: DetectMode) {
  detectMode.value = mode
  selectedFile.value = null
  resetDetectFeedback()
}

function handleMediaSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const nextFile = input.files?.[0] || null
  selectedFile.value = nextFile
  detectResult.value = null
  latestReportContext.value = null
  detectErrorMessage.value = ''
  selectedDetectFileName.value = nextFile?.name || ''
  selectedDetectFileMeta.value = nextFile
    ? `${detectMode.value === 'image' ? '图片' : detectMode.value === 'audio' ? '音频' : '视频'}文件，${(nextFile.size / 1024 / 1024).toFixed(2)} MB`
    : ''
}

function fillExample() {
  text.value = '您好，您的银行卡因异常交易已被冻结，请立即点击链接完成身份验证并支付保证金解除限制。'
  detectErrorMessage.value = ''
}

function clearDetect() {
  text.value = ''
  selectedFile.value = null
  resetDetectFeedback()
}

function goToHistory() {
  if (!detectResult.value) {
    return
  }

  void router.push('/history')
}

function goToProfile() {
  if (!detectResult.value) {
    return
  }

  void router.push('/profile')
}

function goToGuardian() {
  if (!detectResult.value) {
    return
  }

  void router.push('/guardian')
}

function goToReport() {
  if (!detectResult.value) {
    return
  }

  void router.push('/report')
}

function goToChat() {
  if (!detectResult.value) {
    return
  }

  void router.push('/chat')
}

async function submitDetect() {
  if (!text.value.trim()) return
  detectLoading.value = true
  detectErrorMessage.value = ''
  try {
    detectResult.value = await analyzeText(text.value)
    if (detectResult.value) {
      latestReportContext.value = buildDetectReportContext(detectResult.value)
    }
  } catch (error) {
    console.error(error)
    detectErrorMessage.value = '分析失败，请确认后端服务是否可用。'
  } finally {
    detectLoading.value = false
  }
}

async function submitMediaDetect() {
  if (!selectedFile.value) return
  detectLoading.value = true
  detectErrorMessage.value = ''
  try {
    if (detectMode.value === 'image') {
      detectResult.value = await analyzeImage(selectedFile.value)
    } else if (detectMode.value === 'audio') {
      detectResult.value = await analyzeAudio(selectedFile.value)
    } else {
      detectResult.value = await analyzeVideo(selectedFile.value)
    }
    if (detectResult.value) {
      latestReportContext.value = buildDetectReportContext(detectResult.value)
    }
  } catch (error) {
    console.error(error)
    const label = detectMode.value === 'image' ? '图片' : detectMode.value === 'audio' ? '音频' : '视频'
    detectErrorMessage.value = `${label}分析失败，请确认后端服务是否可用。`
  } finally {
    detectLoading.value = false
  }
}
</script>
