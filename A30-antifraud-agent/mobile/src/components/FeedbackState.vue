<script setup lang="ts">
import { computed } from 'vue'

export interface FeedbackStateProps {
  loading?: boolean
  errorMessage?: string
  isEmpty?: boolean
  emptyTitle?: string
  emptyDescription?: string
  loadingText?: string
}

const props = withDefaults(defineProps<FeedbackStateProps>(), {
  loading: false,
  errorMessage: '',
  isEmpty: false,
  emptyTitle: '暂无数据',
  emptyDescription: '稍后再试或先完成相关操作。',
  loadingText: '加载中...'
})

const state = computed(() => {
  if (props.loading) {
    return {
      variant: 'loading',
      title: props.loadingText,
      description: '请稍候，正在同步最新内容。'
    }
  }

  if (props.errorMessage) {
    return {
      variant: 'error',
      title: '加载失败',
      description: props.errorMessage
    }
  }

  return {
    variant: 'empty',
    title: props.emptyTitle,
    description: props.emptyDescription
  }
})
</script>

<template>
  <div class="feedback-state" :class="state.variant">
    <div class="feedback-icon" aria-hidden="true">
      <span v-if="state.variant === 'loading'">…</span>
      <span v-else-if="state.variant === 'error'">!</span>
      <span v-else>·</span>
    </div>
    <div class="feedback-content">
      <strong>{{ state.title }}</strong>
      <p>{{ state.description }}</p>
    </div>
  </div>
</template>
