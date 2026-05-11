import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { AnalyzeResult, RiskLevel } from '../../shared/types/analysis'
import type { Guardian, GuardianInput, NotificationItem } from '../../shared/types/guardian'
import type { ProfileInput, UserProfile } from '../../shared/types/profile'
import type { ReportContext } from '../../shared/types/report'

export const useAppStore = defineStore('app', () => {
  const detectResult = ref<AnalyzeResult | null>(null)
  const latestReportContext = ref<ReportContext | null>(null)
  const selectedDetectFileName = ref('')
  const selectedDetectFileMeta = ref('')
  const profileActionMessage = ref('')
  const guardianActionMessage = ref('')
  const profileContextMessage = ref('')
  const profileSuggestedActionTitle = ref('')
  const profileSuggestedActionDescription = ref('')
  const profileSuggestedActionButtonText = ref('')
  const guardianContextMessage = ref('')
  const guardianSuggestedActionTitle = ref('')
  const guardianSuggestedActionDescription = ref('')
  const guardianSuggestedActionButtonText = ref('')
  const reportActionMessage = ref('')

  const profileForm = ref<ProfileInput>({
    name: '默认配置',
    age_group: 'student',
    occupation: 'student',
    risk_preference: 'medium'
  })

  const currentProfile = ref<UserProfile | null>(null)
  const profileList = ref<UserProfile[]>([])

  const guardianForm = ref<GuardianInput>({
    name: '',
    phone: '',
    level: 'high'
  })

  const guardianList = ref<Guardian[]>([])
  const notificationList = ref<NotificationItem[]>([])

  const historyLoading = ref(false)
  const historyErrorMessage = ref('')
  const historyActionMessage = ref('')
  const historySuccessMessage = ref('')
  const historyLinkedActionMessage = ref('')
  const historyContextMessage = ref('')
  const historySuggestedActionTitle = ref('')
  const historySuggestedActionDescription = ref('')
  const historySuggestedActionButtonText = ref('')
  const historyActiveRiskFilter = ref<'all' | RiskLevel>('all')
  const profileLoading = ref(false)
  const profileErrorMessage = ref('')
  const guardianLoading = ref(false)
  const guardianErrorMessage = ref('')
  const detectLoading = ref(false)
  const detectErrorMessage = ref('')

  const hasAnyError = computed(() => [
    historyErrorMessage.value,
    profileErrorMessage.value,
    guardianErrorMessage.value,
    detectErrorMessage.value
  ].some(Boolean))

  function resetAllFeedback() {
    historyErrorMessage.value = ''
    profileErrorMessage.value = ''
    guardianErrorMessage.value = ''
    detectErrorMessage.value = ''
    selectedDetectFileName.value = ''
    selectedDetectFileMeta.value = ''
    latestReportContext.value = null
    historyActionMessage.value = ''
    historySuccessMessage.value = ''
    historyLinkedActionMessage.value = ''
    historyContextMessage.value = ''
    historySuggestedActionTitle.value = ''
    historySuggestedActionDescription.value = ''
    historySuggestedActionButtonText.value = ''
    historyActiveRiskFilter.value = 'all'
    profileActionMessage.value = ''
    guardianActionMessage.value = ''
    reportActionMessage.value = ''
    profileContextMessage.value = ''
    profileSuggestedActionTitle.value = ''
    profileSuggestedActionDescription.value = ''
    profileSuggestedActionButtonText.value = ''
    guardianContextMessage.value = ''
    guardianSuggestedActionTitle.value = ''
    guardianSuggestedActionDescription.value = ''
    guardianSuggestedActionButtonText.value = ''
  }

  return {
    detectResult,
    latestReportContext,
    selectedDetectFileName,
    selectedDetectFileMeta,
    profileActionMessage,
    guardianActionMessage,
    reportActionMessage,
    profileContextMessage,
    profileSuggestedActionTitle,
    profileSuggestedActionDescription,
    profileSuggestedActionButtonText,
    guardianContextMessage,
    guardianSuggestedActionTitle,
    guardianSuggestedActionDescription,
    guardianSuggestedActionButtonText,
    profileForm,
    currentProfile,
    profileList,
    guardianForm,
    guardianList,
    notificationList,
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
    profileLoading,
    profileErrorMessage,
    guardianLoading,
    guardianErrorMessage,
    detectLoading,
    detectErrorMessage,
    hasAnyError,
    resetAllFeedback
  }
})

