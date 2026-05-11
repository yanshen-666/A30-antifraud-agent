<template>
  <ProfileSection
    :loading="profileLoading"
    :error-message="profileErrorMessage"
    :action-message="profileActionMessage"
    :context-message="profileContextMessage"
    :suggested-action-title="profileSuggestedActionTitle"
    :suggested-action-description="profileSuggestedActionDescription"
    :suggested-action-button-text="profileSuggestedActionButtonText"
    :form="profileForm"
    :current-profile="currentProfile"
    :profiles="profileList"
    @refresh="loadProfileSection"
    @submit="submitProfile"
    @apply-suggested-action="handleSuggestedAction"
    @switch-profile="handleSwitchProfile"
    @delete-profile="handleDeleteProfile"
    @update:form="profileForm = $event"
  />
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { storeToRefs } from 'pinia'
import ProfileSection from '../components/ProfileSection.vue'
import { useAppStore } from '../store'
import { createProfile, deleteProfile, getCurrentProfile, getProfiles, switchProfile } from '../mobile-api'

const appStore = useAppStore()
const {
  currentProfile,
  profileForm,
  profileList,
  profileLoading,
  profileErrorMessage,
  profileActionMessage,
  profileContextMessage,
  profileSuggestedActionTitle,
  profileSuggestedActionDescription,
  profileSuggestedActionButtonText,
} = storeToRefs(appStore)

function applySuggestedAction(risk?: string) {
  if (risk === 'high') {
    profileSuggestedActionTitle.value = '建议优先核验高风险画像'
    profileSuggestedActionDescription.value = '最近一次检测为高风险，建议优先切换到更保守的用户画像，减少误操作概率。'
    profileSuggestedActionButtonText.value = '切换到更保守画像'
    return
  }

  if (risk === 'medium') {
    profileSuggestedActionTitle.value = '建议补充干预型画像'
    profileSuggestedActionDescription.value = '最近一次检测为中风险，可检查当前画像是否覆盖提醒偏好与干预对象。'
    profileSuggestedActionButtonText.value = '检查当前画像'
    return
  }

  if (risk === 'low') {
    profileSuggestedActionTitle.value = '建议保持当前画像配置'
    profileSuggestedActionDescription.value = '最近一次检测风险较低，可继续沿用当前画像，并观察后续记录变化。'
    profileSuggestedActionButtonText.value = '确认当前画像'
    return
  }

  profileSuggestedActionTitle.value = ''
  profileSuggestedActionDescription.value = ''
  profileSuggestedActionButtonText.value = ''
}

async function loadProfileSection() {
  profileLoading.value = true
  profileErrorMessage.value = ''
  try {
    const [current, profiles] = await Promise.all([getCurrentProfile(), getProfiles()])
    currentProfile.value = current
    profileList.value = profiles
  } catch (error) {
    console.error(error)
    currentProfile.value = null
    profileList.value = []
    profileErrorMessage.value = '画像加载失败，请确认后端服务是否可用。'
  } finally {
    profileLoading.value = false
  }
}

async function submitProfile() {
  profileLoading.value = true
  profileErrorMessage.value = ''
  try {
    await createProfile(profileForm.value)
    profileActionMessage.value = `已创建画像：${profileForm.value.name}。`
    profileForm.value = {
      name: '默认配置',
      age_group: 'student',
      occupation: 'student',
      risk_preference: 'medium'
    }
    await loadProfileSection()
  } catch (error) {
    console.error(error)
    profileErrorMessage.value = '画像保存失败，请稍后重试。'
  } finally {
    profileLoading.value = false
  }
}

async function handleSuggestedAction() {
  if (!profileSuggestedActionTitle.value) {
    return
  }

  const targetProfile = profileList.value.find((item) => item.id !== currentProfile.value?.id && item.risk_preference === 'low')

  if (profileSuggestedActionButtonText.value === '切换到更保守画像' && targetProfile) {
    try {
      profileLoading.value = true
      profileErrorMessage.value = ''
      await switchProfile(targetProfile.id)
      await loadProfileSection()
      profileActionMessage.value = `已切换到更保守画像：${targetProfile.name}。`
      profileContextMessage.value = ''
      return
    } catch (error) {
      console.error(error)
      profileErrorMessage.value = '画像切换失败，请稍后重试。'
      return
    } finally {
      profileLoading.value = false
    }
  }

  profileContextMessage.value = ''
  profileActionMessage.value = `已执行建议动作：${profileSuggestedActionButtonText.value || profileSuggestedActionTitle.value}。`
}

async function handleSwitchProfile(profileId: number) {
  const target = profileList.value.find((item) => item.id === profileId)

  if (!target) {
    profileActionMessage.value = '未找到可切换的画像。'
    return
  }

  try {
    profileLoading.value = true
    profileErrorMessage.value = ''
    await switchProfile(profileId)
    await loadProfileSection()
    profileActionMessage.value = `已切换到画像：${target.name || '未命名画像'}。`
  } catch (error) {
    console.error(error)
    profileErrorMessage.value = '画像切换失败，请稍后重试。'
  } finally {
    profileLoading.value = false
  }
}

async function handleDeleteProfile(profileId: number) {
  const target = profileList.value.find((item) => item.id === profileId)

  if (!target) {
    profileActionMessage.value = '未找到可删除的画像。'
    return
  }

  if (currentProfile.value?.id === profileId) {
    profileActionMessage.value = '当前生效画像不能直接删除，请先切换到其他画像。'
    return
  }

  try {
    profileLoading.value = true
    profileErrorMessage.value = ''
    await deleteProfile(profileId)
    await loadProfileSection()
    profileActionMessage.value = `已删除画像：${target.name || '未命名画像'}。`
  } catch (error) {
    console.error(error)
    profileErrorMessage.value = '画像删除失败，请稍后重试。'
  } finally {
    profileLoading.value = false
  }
}

onMounted(() => {
  if (profileActionMessage.value.includes('已从历史记录联动画像建议')) {
    profileContextMessage.value = profileActionMessage.value
    applySuggestedAction('medium')
  } else if (!profileSuggestedActionTitle.value) {
    applySuggestedAction(undefined)
  }

  void loadProfileSection()
})
</script>
