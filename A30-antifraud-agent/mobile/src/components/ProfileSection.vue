<template>
  <section class="page-stack">
    <section class="hero-card compact">
      <h2>用户画像</h2>
      <p>可切换不同画像配置，提升风险识别个性化效果。</p>
    </section>

    <section v-if="contextMessage" class="panel-card context-card">
      <h3>上下文提示</h3>
      <p>{{ contextMessage }}</p>
    </section>

    <section v-if="suggestedActionTitle" class="panel-card suggestion-card">
      <h3>建议动作</h3>
      <strong>{{ suggestedActionTitle }}</strong>
      <p>{{ suggestedActionDescription }}</p>
      <button class="secondary-btn" :disabled="loading" @click="$emit('apply-suggested-action')">
        {{ suggestedActionButtonText }}
      </button>
    </section>

    <section class="form-card">
      <h3>新建画像配置</h3>
      <div class="field-group">
        <label>配置名称</label>
        <input :value="form.name" class="text-input" placeholder="如：学生配置" @input="updateField('name', ($event.target as HTMLInputElement).value)" />
      </div>
      <div class="field-group">
        <label>年龄段</label>
        <select :value="form.age_group" class="text-input" @change="updateField('age_group', ($event.target as HTMLSelectElement).value)">
          <option value="student">学生</option>
          <option value="adult">成年人</option>
          <option value="elder">老年人</option>
        </select>
      </div>
      <div class="field-group">
        <label>职业</label>
        <select :value="form.occupation" class="text-input" @change="updateField('occupation', ($event.target as HTMLSelectElement).value)">
          <option value="student">学生</option>
          <option value="office">上班族</option>
          <option value="retired">退休人员</option>
          <option value="freelance">自由职业</option>
          <option value="business">企业主</option>
        </select>
      </div>
      <div class="field-group">
        <label>风险偏好</label>
        <select :value="form.risk_preference" class="text-input" @change="updateField('risk_preference', ($event.target as HTMLSelectElement).value)">
          <option value="low">保守</option>
          <option value="medium">中等</option>
          <option value="high">激进</option>
        </select>
      </div>
      <button class="primary-btn" :disabled="loading" @click="$emit('submit')">
        {{ loading ? '保存中...' : '保存配置' }}
      </button>
      <p v-if="actionMessage" class="helper-text">{{ actionMessage }}</p>
      <FeedbackState
        v-if="loading || !!errorMessage || !profiles.length"
        :loading="loading"
        :error-message="errorMessage"
        :is-empty="!profiles.length"
        empty-title="暂无画像配置"
        empty-description="保存后可在下方查看和切换画像配置。"
        loading-text="正在保存画像..."
      />
    </section>

    <section class="list-card">
      <div class="list-header">
        <h3>当前配置</h3>
        <button class="ghost-btn" @click="$emit('refresh')">刷新</button>
      </div>

      <div v-if="currentProfile" class="current-profile">
        <strong>{{ currentProfile.name }}</strong>
        <p>{{ ageLabels[currentProfile.age_group] }} · {{ occupationLabels[currentProfile.occupation] }} · {{ riskPreferenceLabels[currentProfile.risk_preference] }}</p>
      </div>
      <FeedbackState
        v-else
        :is-empty="true"
        empty-title="当前未设置画像"
        empty-description="创建并切换画像后，这里会展示当前生效的识别配置。"
      />

      <div v-if="profiles.length" class="profile-list">
        <article v-for="item in profiles" :key="item.id" class="profile-item">
          <div>
            <strong>{{ item.name }}</strong>
            <p>{{ ageLabels[item.age_group] }} · {{ occupationLabels[item.occupation] }} · {{ riskPreferenceLabels[item.risk_preference] }}</p>
          </div>
          <div class="inline-actions">
            <button class="ghost-btn" @click="$emit('switch-profile', item.id)">切换</button>
            <button
              class="ghost-btn danger-btn"
              :disabled="currentProfile?.id === item.id"
              @click="$emit('delete-profile', item.id)"
            >
              {{ currentProfile?.id === item.id ? '当前使用中' : '删除' }}
            </button>
          </div>
        </article>
      </div>
    </section>
  </section>
</template>

<script setup lang="ts">
import FeedbackState from './FeedbackState.vue'
import type { ProfileInput, UserProfile } from '../../../shared/types/profile'

const ageLabels: Record<string, string> = {
  student: '学生',
  adult: '成年人',
  elder: '老年人'
}

const occupationLabels: Record<string, string> = {
  student: '学生',
  office: '上班族',
  retired: '退休人员',
  freelance: '自由职业',
  business: '企业主'
}

const riskPreferenceLabels: Record<string, string> = {
  low: '保守',
  medium: '中等',
  high: '激进'
}

const props = defineProps<{
  loading: boolean
  errorMessage: string
  actionMessage: string
  contextMessage: string
  suggestedActionTitle: string
  suggestedActionDescription: string
  suggestedActionButtonText: string
  form: ProfileInput
  currentProfile: UserProfile | null
  profiles: UserProfile[]
}>()

const emit = defineEmits<{
  refresh: []
  submit: []
  'apply-suggested-action': []
  'switch-profile': [profileId: number]
  'delete-profile': [profileId: number]
  'update:form': [value: ProfileInput]
}>()

function updateField<K extends keyof ProfileInput>(key: K, value: ProfileInput[K]) {
  emit('update:form', {
    ...props.form,
    [key]: value
  })
}
</script>
