<template>
  <section class="page-stack">
    <section class="hero-card">
      <h2>快速识别可疑内容</h2>
      <p>支持文本、图片、音频、视频四种输入。</p>
    </section>

    <section class="detect-card nav-card">
      <h3>快速入口</h3>
      <p class="helper-text">完成检测后，可继续查看历史、画像、监护、报告或进入助手对话。</p>
      <p v-if="detectSummary" class="helper-text">{{ detectSummary }}</p>
      <div class="mode-switch nav-actions">
        <button class="mode-btn" :disabled="loading || !result" @click="$emit('go-history')">{{ historyActionText }}</button>
        <button class="mode-btn" :disabled="loading || !result" @click="$emit('go-profile')">{{ profileActionText }}</button>
        <button class="mode-btn" :disabled="loading || !result" @click="$emit('go-guardian')">{{ guardianActionText }}</button>
        <button class="mode-btn" :disabled="loading || !result" @click="$emit('go-report')">查看报告</button>
        <button class="mode-btn" :disabled="loading || !result" @click="$emit('go-chat')">助手对话</button>
      </div>
    </section>

    <section class="detect-card">
      <div class="mode-switch">
        <button
          v-for="modeItem in detectModes"
          :key="modeItem.key"
          class="mode-btn"
          :class="{ active: mode === modeItem.key }"
          @click="$emit('switch-mode', modeItem.key)"
        >
          {{ modeItem.label }}
        </button>
      </div>

      <template v-if="mode === 'text'">
        <label class="section-title" for="detect-text">可疑文本</label>
        <textarea
          id="detect-text"
          :value="text"
          class="detect-input"
          placeholder="请输入短信、聊天记录、链接文案等可疑内容"
          rows="8"
          @input="$emit('update:text', ($event.target as HTMLTextAreaElement).value)"
        />

        <div class="mode-switch nav-actions">
          <button class="mode-btn" :disabled="loading" @click="$emit('fill-example')">填入示例</button>
          <button class="mode-btn" :disabled="loading && !text.trim()" @click="$emit('clear')">清空</button>
        </div>

        <button class="primary-btn" :disabled="loading || !text.trim()" @click="$emit('submit-text')">
          {{ loading ? '分析中...' : '立即分析' }}
        </button>
      </template>

      <template v-else>
        <label class="section-title">{{ mediaLabel }}</label>
        <input
          class="file-input"
          :accept="accept"
          type="file"
          @change="$emit('select-file', $event)"
        />
        <p class="helper-text">当前模式：{{ detectModes.find(item => item.key === mode)?.label }}</p>
        <p v-if="selectedFileName" class="helper-text">已选文件：{{ selectedFileName }}</p>
        <p v-if="selectedFileMeta" class="helper-text">文件信息：{{ selectedFileMeta }}</p>
        <button class="primary-btn" :disabled="loading || !selectedFile" @click="$emit('submit-media')">
          {{ loading ? '分析中...' : submitLabel }}
        </button>
      </template>

      <FeedbackState
        v-if="loading || !!errorMessage || !result"
        :loading="loading"
        :error-message="errorMessage"
        :is-empty="!result"
        empty-title="等待分析"
        empty-description="提交文本、图片、音频或视频后，这里会展示风险分析结果。"
        loading-text="正在分析内容..."
      />
    </section>

    <DetectResultCard v-if="result" :mode="mode" :result="result" />
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { AnalyzeResult } from '../../../shared/types/analysis'
import DetectResultCard from './DetectResultCard.vue'
import FeedbackState from './FeedbackState.vue'
import { detectModes, type DetectMode } from '../modules/detect'

const props = defineProps<{
  mode: DetectMode
  text: string
  selectedFile: File | null
  selectedFileName: string
  selectedFileMeta: string
  loading: boolean
  errorMessage: string
  result: AnalyzeResult | null
  detectSummary: string
  historyActionText: string
  profileActionText: string
  guardianActionText: string
}>()

defineEmits<{
  'switch-mode': [mode: DetectMode]
  'update:text': [value: string]
  'select-file': [event: Event]
  'submit-text': []
  'submit-media': []
  'fill-example': []
  'clear': []
  'go-history': []
  'go-profile': []
  'go-guardian': []
  'go-report': []
  'go-chat': []
}>()

const accept = computed(() => {
  if (props.mode === 'image') return 'image/*'
  if (props.mode === 'audio') return 'audio/*'
  return 'video/*'
})

const mediaLabel = computed(() => {
  if (props.mode === 'image') return '上传可疑图片'
  if (props.mode === 'audio') return '上传可疑音频'
  return '上传可疑视频'
})

const submitLabel = computed(() => {
  if (props.mode === 'image') return '分析图片'
  if (props.mode === 'audio') return '分析音频'
  return '分析视频'
})
</script>
