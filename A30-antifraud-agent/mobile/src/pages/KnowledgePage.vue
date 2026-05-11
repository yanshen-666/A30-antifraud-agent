<template>
  <section class="page-stack">
    <section class="hero-card compact">
      <h2>知识库统计</h2>
      <p>查看当前反诈知识库规模，辅助理解案例覆盖情况。</p>
    </section>

    <section class="panel-card action-card">
      <div>
        <h3>快捷操作</h3>
        <p>支持刷新统计视图，便于随时查看当前知识库案例规模。</p>
      </div>
      <div class="action-buttons">
        <button class="ghost-btn" :disabled="loading" @click="loadStats">刷新统计</button>
      </div>
    </section>

    <FeedbackState
      v-if="loading"
      :loading="true"
      loading-text="正在加载知识库统计..."
    />
    <FeedbackState
      v-else-if="errorMessage"
      :error-message="errorMessage"
    />

    <section v-else class="stats-grid">
      <article class="stat-card total">
        <span class="stat-label">知识库案例总数</span>
        <strong class="stat-value">{{ stats.total_cases || 0 }}</strong>
      </article>
      <article class="stat-card original">
        <span class="stat-label">原始案例</span>
        <strong class="stat-value">{{ stats.original_cases || 0 }}</strong>
      </article>
      <article class="stat-card sogou">
        <span class="stat-label">真实案例（搜狗）</span>
        <strong class="stat-value">{{ stats.sogou_cases || 0 }}</strong>
      </article>
    </section>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import FeedbackState from '../components/FeedbackState.vue'
import { getKnowledgeStats, type KnowledgeStats } from '../knowledge-api'

const loading = ref(false)
const errorMessage = ref('')
const stats = ref<KnowledgeStats>({})

onMounted(() => {
  void loadStats()
})

async function loadStats() {
  loading.value = true
  errorMessage.value = ''

  try {
    stats.value = await getKnowledgeStats()
  } catch (error) {
    console.error(error)
    stats.value = {}
    errorMessage.value = '知识库统计加载失败，请确认后端服务是否可用。'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.action-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
}

.action-buttons {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}

.action-card h3 {
  margin: 0 0 6px;
}

.action-card p {
  margin: 0;
  color: #64748b;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

.stat-card {
  background: #fff;
  border-radius: 20px;
  padding: 24px;
  box-shadow: 0 12px 32px rgba(15, 23, 42, 0.08);
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.stat-label {
  color: #64748b;
}

.stat-value {
  font-size: 36px;
  line-height: 1;
}

.total .stat-value {
  color: #2563eb;
}

.original .stat-value {
  color: #16a34a;
}

.sogou .stat-value {
  color: #ea580c;
}

@media (max-width: 900px) {
  .action-card {
    flex-direction: column;
    align-items: flex-start;
  }

  .stats-grid {
    grid-template-columns: 1fr;
  }
}
</style>
