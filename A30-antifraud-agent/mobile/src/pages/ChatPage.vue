<template>
  <section class="page-section chat-page">
    <div class="section-header">
      <div>
        <h2>反诈助手对话</h2>
        <p>支持会话切换、文本咨询与快速风险分析。</p>
      </div>
      <button class="secondary-btn" :disabled="sessionsLoading || loading" @click="createNewSession">新建会话</button>
    </div>

    <section class="panel-card quick-actions">
      <div class="chat-title">快捷操作</div>
      <div class="chat-subtitle">可新建会话、刷新历史会话，或直接对输入内容发起风险分析。</div>
      <div class="composer-actions">
        <button class="ghost-btn" :disabled="sessionsLoading || loading" @click="createNewSession">新建会话</button>
        <button class="ghost-btn" :disabled="sessionsLoading || loading" @click="loadSessions">刷新会话</button>
      </div>
      <div v-if="actionMessage" class="empty-inline">{{ actionMessage }}</div>
    </section>

    <FeedbackState
      v-if="sessionsLoading && !sessions.length"
      :loading="true"
      loading-text="正在加载会话..."
    />
    <FeedbackState
      v-else-if="sessionsError && !sessions.length"
      :error-message="sessionsError"
    />

    <div v-else class="chat-layout">
      <aside class="session-list panel-card">
        <div class="session-list-title">会话列表</div>
        <button
          v-for="session in sessions"
          :key="session.id"
          class="session-item"
          :class="{ active: currentSessionId === session.id }"
          :disabled="loading"
          @click="loadSession(session.id)"
        >
          <strong>{{ session.title }}</strong>
          <span>{{ session.updated_at || '刚刚更新' }}</span>
        </button>
        <div v-if="!sessions.length" class="empty-inline">暂无会话，先新建一个。</div>
      </aside>

      <div class="chat-main panel-card">
        <div class="chat-toolbar">
          <div>
            <div class="chat-title">当前会话</div>
            <div class="chat-subtitle">{{ currentSessionTitle }}</div>
          </div>
          <button class="ghost-btn" :disabled="loading || !input.trim()" @click="quickAnalyze">快速分析</button>
        </div>

        <FeedbackState
          v-if="messagesLoading"
          :loading="true"
          loading-text="正在加载消息..."
        />
        <FeedbackState
          v-else-if="messagesError && !messages.length"
          :error-message="messagesError"
        />
        <div v-else-if="!messages.length" class="empty-chat">
          输入可疑文本后，可以直接咨询助手或发起快速分析。
        </div>
        <div v-else class="message-list">
          <article
            v-for="(message, index) in messages"
            :key="`${message.role}-${index}`"
            class="message-item"
            :class="message.role"
          >
            <div class="message-role">{{ message.role === 'user' ? '我' : '助手' }}</div>
            <div class="message-content">{{ message.content }}</div>
          </article>
        </div>

        <div v-if="messagesError && messages.length" class="inline-error">{{ messagesError }}</div>

        <div class="composer">
          <textarea
            v-model="input"
            class="chat-input"
            placeholder="输入诈骗短信、链接文案或你的问题"
            rows="4"
          />
          <div class="composer-actions">
            <button class="secondary-btn" :disabled="loading || !input.trim()" @click="sendMessage">发送消息</button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { analyzeText } from '../api'
import { createSession, getSessionMessages, getSessions, saveSessionMessage, sendChatMessage } from '../chat-api'
import FeedbackState from '../components/FeedbackState.vue'
import type { AnalyzeResult } from '../../../shared/types/analysis'
import type { ChatMessage, ChatSession } from '../../../shared/types/chat'

const input = ref('')
const messages = ref<ChatMessage[]>([])
const sessions = ref<ChatSession[]>([])
const currentSessionId = ref<number | null>(null)
const loading = ref(false)
const sessionsLoading = ref(false)
const messagesLoading = ref(false)
const sessionsError = ref('')
const messagesError = ref('')
const actionMessage = ref('')
const userId = `mobile_user`

const currentSessionTitle = computed(() => {
  const current = sessions.value.find((item) => item.id === currentSessionId.value)
  return current?.title || '未选择会话'
})

onMounted(() => {
  void loadSessions()
})

async function loadSessions() {
  sessionsLoading.value = true
  sessionsError.value = ''
  actionMessage.value = ''

  try {
    const data = await getSessions(userId)
    sessions.value = data

    if (!data.length) {
      await createNewSession()
      return
    }

    if (!currentSessionId.value || !data.some((item) => item.id === currentSessionId.value)) {
      await loadSession(data[0].id)
    }
  } catch (error) {
    console.error(error)
    sessions.value = []
    messages.value = []
    sessionsError.value = '会话加载失败，请确认后端服务是否可用。'
  } finally {
    sessionsLoading.value = false
  }
}

async function createNewSession() {
  sessionsError.value = ''
  actionMessage.value = ''

  try {
    const data = await createSession(userId, '新对话')
    currentSessionId.value = data.session_id
    messages.value = []
    actionMessage.value = '已新建会话，可直接开始提问。'
    await loadSessions()
  } catch (error) {
    console.error(error)
    sessionsError.value = '创建会话失败，请稍后重试。'
  }
}

async function loadSession(sessionId: number) {
  currentSessionId.value = sessionId
  messages.value = []
  messagesLoading.value = true
  messagesError.value = ''

  try {
    messages.value = await getSessionMessages(sessionId)
  } catch (error) {
    console.error(error)
    messages.value = []
    messagesError.value = '消息加载失败，请稍后重试。'
  } finally {
    messagesLoading.value = false
  }
}

async function persistMessage(sessionId: number, message: ChatMessage) {
  try {
    await saveSessionMessage(sessionId, message)
  } catch (error) {
    console.error(error)
  }
}

function buildAnalysisMessage(result: AnalyzeResult): string {
  const lines = [
    `风险等级：${result.risk_level}`,
    `风险分：${result.risk_score}`,
  ]

  if (result.scam_types.length) {
    lines.push(`诈骗类型：${result.scam_types.join('、')}`)
  }

  if (result.evidence.length) {
    lines.push('关键证据：', ...result.evidence.map((item) => `- ${item}`))
  }

  if (result.advice.length) {
    lines.push('防范建议：', ...result.advice.map((item) => `- ${item}`))
  }

  if (result.reasoning) {
    lines.push(`风险说明：${result.reasoning}`)
  }

  return lines.join('\n')
}

async function sendMessage() {
  const sessionId = currentSessionId.value
  const text = input.value.trim()

  if (!sessionId || !text) {
    return
  }

  const userMessage: ChatMessage = { role: 'user', content: text, type: 'text' }
  messages.value = [...messages.value, userMessage]
  void persistMessage(sessionId, userMessage)
  input.value = ''
  loading.value = true
  messagesError.value = ''

  try {
    const reply = await sendChatMessage(userId, text)
    const assistantMessage: ChatMessage = { role: 'assistant', content: reply.response, type: 'text' }
    messages.value = [...messages.value, assistantMessage]
    void persistMessage(sessionId, assistantMessage)
  } catch (error) {
    console.error(error)
    messagesError.value = '发送失败，请稍后重试。'
  } finally {
    loading.value = false
  }
}

async function quickAnalyze() {
  const sessionId = currentSessionId.value
  const text = input.value.trim()

  if (!sessionId || !text) {
    return
  }

  const userMessage: ChatMessage = { role: 'user', content: text, type: 'text' }
  messages.value = [...messages.value, userMessage]
  void persistMessage(sessionId, userMessage)
  input.value = ''
  loading.value = true
  messagesError.value = ''
  actionMessage.value = ''

  try {
    const result = await analyzeText(text)
    const assistantMessage: ChatMessage = {
      role: 'assistant',
      content: buildAnalysisMessage(result),
      type: 'analysis',
      metadata: result,
    }
    messages.value = [...messages.value, assistantMessage]
    void persistMessage(sessionId, assistantMessage)
    actionMessage.value = '分析完成，可继续追问或切换其他会话。'
  } catch (error) {
    console.error(error)
    messagesError.value = '分析失败，请稍后重试。'
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.chat-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.chat-layout {
  display: grid;
  grid-template-columns: 220px 1fr;
  gap: 16px;
}

.panel-card {
  background: #fff;
  border-radius: 16px;
  padding: 16px;
  box-shadow: 0 10px 30px rgba(15, 23, 42, 0.08);
}

.quick-actions {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.session-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.session-list-title,
.chat-title {
  font-weight: 700;
}

.session-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  border: 1px solid #dbeafe;
  background: #f8fbff;
  border-radius: 12px;
  padding: 12px;
  text-align: left;
}

.session-item.active {
  border-color: #2563eb;
  background: #eff6ff;
}

.session-item span,
.chat-subtitle,
.empty-inline,
.inline-error,
.empty-chat {
  color: #64748b;
  font-size: 13px;
}

.chat-main {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.chat-toolbar,
.composer-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.message-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  max-height: 520px;
  overflow: auto;
}

.message-item {
  max-width: 85%;
  border-radius: 14px;
  padding: 12px 14px;
  white-space: pre-wrap;
  line-height: 1.6;
}

.message-item.user {
  align-self: flex-end;
  background: #2563eb;
  color: #fff;
}

.message-item.assistant {
  align-self: flex-start;
  background: #f8fafc;
  color: #0f172a;
}

.message-role {
  font-size: 12px;
  font-weight: 700;
  margin-bottom: 6px;
  opacity: 0.75;
}

.chat-input {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 14px;
  padding: 12px;
  resize: vertical;
  font: inherit;
}

@media (max-width: 960px) {
  .chat-layout {
    grid-template-columns: 1fr;
  }
}
</style>
