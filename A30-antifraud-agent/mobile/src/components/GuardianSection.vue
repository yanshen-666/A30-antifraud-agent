<template>
  <section class="page-stack">
    <section class="hero-card compact">
      <h2>监护人联动</h2>
      <p>管理高风险通知对象，并查看最近的通知历史。</p>
    </section>

    <section class="panel-card action-card">
      <div>
        <h3>快捷操作</h3>
        <p>可直接新增监护人、刷新数据，并在列表中调整通知级别。</p>
      </div>
      <div class="inline-actions">
        <button class="ghost-btn" :disabled="loading" @click="$emit('submit')">新增监护人</button>
        <button class="ghost-btn" :disabled="loading" @click="$emit('refresh')">刷新数据</button>
      </div>
    </section>

    <section v-if="contextMessage || linkedActionMessage" class="panel-card status-card">
      <h3>当前联动上下文</h3>
      <p v-if="contextMessage">{{ contextMessage }}</p>
      <p v-if="linkedActionMessage" class="helper-text">{{ linkedActionMessage }}</p>
    </section>

    <section v-if="suggestedActionTitle" class="panel-card action-card">
      <div>
        <h3>{{ suggestedActionTitle }}</h3>
        <p>{{ suggestedActionDescription }}</p>
      </div>
      <button class="ghost-btn" :disabled="loading" @click="$emit('apply-suggested-action')">
        {{ suggestedActionButtonText }}
      </button>
    </section>

    <section class="form-card">
      <h3>新增监护人</h3>
      <div class="field-group">
        <label>姓名</label>
        <input :value="form.name" class="text-input" placeholder="请输入姓名" @input="updateField('name', ($event.target as HTMLInputElement).value)" />
      </div>
      <div class="field-group">
        <label>电话</label>
        <input :value="form.phone" class="text-input" placeholder="请输入电话" @input="updateField('phone', ($event.target as HTMLInputElement).value)" />
      </div>
      <div class="field-group">
        <label>通知级别</label>
        <select :value="form.level" class="text-input" @change="updateField('level', ($event.target as HTMLSelectElement).value)">
          <option value="high">仅高风险</option>
          <option value="all">所有风险</option>
        </select>
      </div>
      <button class="primary-btn" :disabled="loading" @click="$emit('submit')">
        {{ loading ? '保存中...' : '添加监护人' }}
      </button>
      <p v-if="actionMessage" class="helper-text">{{ actionMessage }}</p>
      <FeedbackState
        v-if="loading || !!errorMessage || !guardians.length"
        :loading="loading"
        :error-message="errorMessage"
        :is-empty="!guardians.length"
        empty-title="暂无监护人"
        empty-description="保存后可在下方查看监护人列表，并接收高风险通知。"
        loading-text="正在保存监护人..."
      />
    </section>

    <section class="list-card">
      <div class="list-header">
        <h3>监护人列表</h3>
        <button class="ghost-btn" @click="$emit('refresh')">刷新</button>
      </div>
      <div v-if="guardians.length" class="profile-list">
        <article v-for="item in guardians" :key="item.id" class="profile-item">
          <div>
            <strong>{{ item.name }}</strong>
            <p>{{ item.phone }} · {{ item.level === 'all' ? '所有风险' : '仅高风险' }}</p>
          </div>
          <div class="inline-actions">
            <button class="ghost-btn" :disabled="loading" @click="$emit('toggle-level', item)">
              {{ item.level === 'all' ? '切换为仅高风险' : '调整为所有风险' }}
            </button>
          </div>
        </article>
      </div>
    </section>

    <section class="list-card">
      <div class="list-header">
        <h3>通知历史</h3>
      </div>
      <div v-if="notifications.length" class="history-list">
        <article v-for="item in notifications" :key="`${item.time}-${item.guardian_name}`" class="history-item">
          <div class="history-top">
            <span class="history-time">{{ item.time }}</span>
            <span class="status-pill">{{ item.status }}</span>
          </div>
          <p>{{ item.guardian_name }}</p>
          <small>{{ item.message }}</small>
        </article>
      </div>
      <FeedbackState
        v-else
        :is-empty="true"
        empty-title="暂无通知记录"
        empty-description="发生高风险事件并触发通知后，这里会展示最近联动结果。"
      />
    </section>
  </section>
</template>

<script setup lang="ts">
import type { Guardian, GuardianInput, NotificationItem } from '../../../shared/types/guardian'
import FeedbackState from './FeedbackState.vue'

const props = defineProps<{
  loading: boolean
  errorMessage: string
  actionMessage: string
  form: GuardianInput
  guardians: Guardian[]
  notifications: NotificationItem[]
  contextMessage: string
  suggestedActionTitle: string
  suggestedActionDescription: string
  suggestedActionButtonText: string
  linkedActionMessage: string
}>()

const emit = defineEmits<{
  refresh: []
  submit: []
  'toggle-level': [guardian: Guardian]
  'update:form': [value: GuardianInput]
  'apply-suggested-action': []
}>()

function updateField<K extends keyof GuardianInput>(key: K, value: GuardianInput[K]) {
  emit('update:form', {
    ...props.form,
    [key]: value
  })
}
</script>

<style scoped>
.action-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.action-card h3,
.status-card h3 {
  margin: 0 0 6px;
}

.action-card p,
.status-card p {
  margin: 0;
}

@media (max-width: 900px) {
  .action-card {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
