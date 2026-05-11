<template>
  <GuardianSection
    :loading="guardianLoading"
    :error-message="guardianErrorMessage"
    :action-message="guardianActionMessage"
    :form="guardianForm"
    :guardians="guardianList"
    :notifications="notificationList"
    :context-message="guardianContextMessage"
    :suggested-action-title="guardianSuggestedActionTitle"
    :suggested-action-description="guardianSuggestedActionDescription"
    :suggested-action-button-text="guardianSuggestedActionButtonText"
    :linked-action-message="linkedActionMessage"
    @refresh="loadGuardianSection"
    @submit="submitGuardian"
    @toggle-level="handleToggleGuardianLevel"
    @apply-suggested-action="handleSuggestedAction"
    @update:form="guardianForm = $event"
  />
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import type { Guardian } from '../../../shared/types/guardian'
import GuardianSection from '../components/GuardianSection.vue'
import { createGuardian, getGuardians, getNotifications, updateGuardianLevel } from '../mobile-api'
import { useAppStore } from '../store'

const appStore = useAppStore()
const {
  detectResult,
  guardianForm,
  guardianList,
  notificationList,
  guardianLoading,
  guardianErrorMessage,
  guardianActionMessage,
  guardianContextMessage,
  guardianSuggestedActionTitle,
  guardianSuggestedActionDescription,
  guardianSuggestedActionButtonText
} = storeToRefs(appStore)
const linkedActionMessage = ref('')

function applySuggestedAction(risk?: string) {
  if (risk === 'high') {
    guardianSuggestedActionTitle.value = '建议立即提升通知强度'
    guardianSuggestedActionDescription.value = '最近一次检测为高风险，建议优先确认监护人联系方式，并提升通知级别。'
    guardianSuggestedActionButtonText.value = '提升通知级别'
    return
  }

  if (risk === 'medium') {
    guardianSuggestedActionTitle.value = '建议检查通知链路'
    guardianSuggestedActionDescription.value = '最近一次检测为中风险，可先核对最近通知记录是否正常送达。'
    guardianSuggestedActionButtonText.value = '查看通知策略'
    return
  }

  if (risk === 'low') {
    guardianSuggestedActionTitle.value = '建议保持当前监护配置'
    guardianSuggestedActionDescription.value = '最近一次检测风险较低，可维持当前监护策略，并继续观察通知记录。'
    guardianSuggestedActionButtonText.value = '确认当前配置'
    return
  }

  guardianSuggestedActionTitle.value = ''
  guardianSuggestedActionDescription.value = ''
  guardianSuggestedActionButtonText.value = ''
}

function syncGuardianContext() {
  const latest = detectResult.value

  if (!latest) {
    guardianContextMessage.value = ''
    linkedActionMessage.value = ''
    applySuggestedAction()
    return
  }

  const guardianNotified = latest.guardian_notified === true
    ? '已通知监护人'
    : latest.guardian_notified === false
      ? '尚未通知监护人'
      : '监护通知状态未知'

  guardianContextMessage.value = `来自最近一次检测：风险等级为 ${latest.risk_level === 'high' ? '高风险' : latest.risk_level === 'medium' ? '中风险' : '低风险'}，${guardianNotified}。`
  linkedActionMessage.value = latest.guardian_notified === false && latest.risk_level === 'high'
    ? '建议优先确认监护人联系方式，并尽快提升通知覆盖范围。'
    : ''
  applySuggestedAction(latest.risk_level)
}

async function loadGuardianSection() {
  guardianLoading.value = true
  guardianErrorMessage.value = ''
  try {
    const [guardians, notifications] = await Promise.all([getGuardians(), getNotifications()])
    guardianList.value = guardians
    notificationList.value = notifications
    syncGuardianContext()
  } catch (error) {
    console.error(error)
    guardianList.value = []
    notificationList.value = []
    guardianErrorMessage.value = '监护数据加载失败，请确认后端服务是否可用。'
  } finally {
    guardianLoading.value = false
  }
}

async function submitGuardian() {
  guardianLoading.value = true
  guardianErrorMessage.value = ''
  try {
    await createGuardian(guardianForm.value)
    guardianActionMessage.value = `已新增监护人：${guardianForm.value.name}。`
    guardianForm.value = { name: '', phone: '', level: 'high' }
    await loadGuardianSection()
  } catch (error) {
    console.error(error)
    guardianErrorMessage.value = '监护人保存失败，请稍后重试。'
  } finally {
    guardianLoading.value = false
  }
}

async function handleSuggestedAction() {
  if (!guardianSuggestedActionTitle.value) {
    return
  }

  const hasAllRiskGuardian = guardianList.value.some((item) => item.level === 'all')
  const targetGuardian = guardianList.value[0]

  if (guardianSuggestedActionButtonText.value === '提升通知级别' && !hasAllRiskGuardian) {
    if (!targetGuardian) {
      guardianActionMessage.value = '当前暂无可调整的监护人。'
      return
    }

    guardianLoading.value = true
    guardianErrorMessage.value = ''
    try {
      await updateGuardianLevel(targetGuardian.id, 'all')
      linkedActionMessage.value = ''
      guardianActionMessage.value = `已提升 ${targetGuardian.name} 的通知级别为所有风险。`
      await loadGuardianSection()
    } catch (error) {
      console.error(error)
      guardianErrorMessage.value = '监护人保存失败，请稍后重试。'
    } finally {
      guardianLoading.value = false
    }
    return
  }

  linkedActionMessage.value = ''
  guardianActionMessage.value = `已执行建议动作：${guardianSuggestedActionButtonText.value || guardianSuggestedActionTitle.value}。`
}

async function handleToggleGuardianLevel(guardian: Guardian) {
  const nextLevel = guardian.level === 'all' ? 'high' : 'all'
  const target = guardianList.value.find((item) => item.id === guardian.id)

  if (!target) {
    guardianActionMessage.value = '未找到可调整的监护人。'
    return
  }

  guardianLoading.value = true
  guardianErrorMessage.value = ''
  try {
    await updateGuardianLevel(target.id, nextLevel)
    guardianActionMessage.value = `已将 ${target.name} 的通知级别调整为${nextLevel === 'all' ? '所有风险' : '仅高风险'}。`
    await loadGuardianSection()
  } catch (error) {
    console.error(error)
    guardianErrorMessage.value = '通知级别调整失败，请稍后重试。'
  } finally {
    guardianLoading.value = false
  }
}

onMounted(() => {
  syncGuardianContext()
  void loadGuardianSection()
})
</script>
