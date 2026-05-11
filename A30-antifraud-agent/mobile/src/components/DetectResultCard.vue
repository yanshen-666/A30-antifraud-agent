<template>
  <section class="result-card">
    <div class="result-top">
      <span class="risk-badge" :class="result.risk_level">{{ riskLabelMap[result.risk_level] }}</span>
      <strong>{{ result.risk_score }}/100</strong>
    </div>

    <div v-if="mode === 'image' && result.extracted_text" class="result-section">
      <h3>识别文字</h3>
      <p>{{ result.extracted_text }}</p>
    </div>

    <div v-if="mode === 'audio' && result.transcription" class="result-section">
      <h3>语音转写</h3>
      <p>{{ result.transcription }}</p>
    </div>

    <div v-if="mode === 'video' && result.transcription" class="result-section">
      <h3>视频转写</h3>
      <p>{{ result.transcription }}</p>
    </div>

    <div v-if="mode === 'video' && result.extracted_text" class="result-section">
      <h3>抽帧识别文字</h3>
      <p>{{ result.extracted_text }}</p>
    </div>

    <div v-if="result.scam_types.length" class="result-section">
      <h3>诈骗类型</h3>
      <div class="tag-list">
        <span v-for="item in result.scam_types" :key="item" class="tag">{{ item }}</span>
      </div>
    </div>

    <div v-if="result.evidence.length" class="result-section">
      <h3>关键证据</h3>
      <ul>
        <li v-for="item in result.evidence" :key="item">{{ item }}</li>
      </ul>
    </div>

    <div v-if="result.advice.length" class="result-section">
      <h3>防范建议</h3>
      <ul>
        <li v-for="item in result.advice" :key="item">{{ item }}</li>
      </ul>
    </div>

    <div v-if="result.reasoning" class="result-section">
      <h3>分析过程</h3>
      <p>{{ result.reasoning }}</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import type { AnalyzeResult, RiskLevel } from '../../../shared/types/analysis'
import type { DetectMode } from '../modules/detect'

const riskLabelMap: Record<RiskLevel, string> = {
  high: '高风险',
  medium: '中风险',
  low: '低风险'
}

defineProps<{
  mode: DetectMode
  result: AnalyzeResult
}>()
</script>
