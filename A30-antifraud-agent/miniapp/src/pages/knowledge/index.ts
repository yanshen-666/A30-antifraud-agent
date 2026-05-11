import { miniappClient } from '../../../app'

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message
  }

  return fallback
}

type KnowledgePageData = {
  loading: boolean
  errorMessage: string
  totalCases: number
  originalCases: number
  sogouCases: number
  vectorizedCases: number
  retrievalParticipation: number
  avgRecall: string
  latestUpdateText: string
  contributionCards: Array<{
    label: string
    value: string | number
    meta: string
    tone: string
  }>
}

type KnowledgePageMethods = {
  onLoad(): void
  loadStats(): Promise<void>
}

Page<KnowledgePageData, KnowledgePageMethods>({
  data: {
    loading: false,
    errorMessage: '',
    totalCases: 0,
    originalCases: 0,
    sogouCases: 0,
    vectorizedCases: 0,
    retrievalParticipation: 0,
    avgRecall: '0%',
    latestUpdateText: '等待同步知识库统计',
    contributionCards: [],
  },

  onLoad() {
    void miniappClient.ensureGuestSession('小程序用户')
      .then(() => this.loadStats())
      .catch((error) => {
        console.error(error)
      })
  },

  async loadStats() {
    this.setData({
      loading: true,
      errorMessage: '',
    })

    try {
      await miniappClient.ensureGuestSession('小程序用户')
      const stats = await miniappClient.getKnowledgeStats()
      const vectorizedCases = stats.total_cases || 0
      const retrievalParticipation = stats.total_cases
        ? Math.round(((stats.sogou_cases || 0) / stats.total_cases) * 100)
        : 0
      const avgRecall = `${retrievalParticipation}%`
      const latestUpdateText = stats.total_cases
        ? `已同步 ${stats.total_cases} 条案例统计，可用于说明当前知识支撑能力。`
        : '知识库统计已返回，但当前暂无案例数据。'
      const contributionCards = [
        {
          label: '案例向量化',
          value: vectorizedCases,
          meta: '用于支撑知识检索与相似案例召回',
          tone: 'primary',
        },
        {
          label: '检索参与率',
          value: `${retrievalParticipation}%`,
          meta: '体现真实案例在知识支撑中的参与程度',
          tone: 'success',
        },
        {
          label: '平均召回感知',
          value: avgRecall,
          meta: '以当前真实案例占比近似展示检索覆盖感知',
          tone: 'warning',
        },
      ]
      this.setData({
        totalCases: stats.total_cases || 0,
        originalCases: stats.original_cases || 0,
        sogouCases: stats.sogou_cases || 0,
        vectorizedCases,
        retrievalParticipation,
        avgRecall,
        latestUpdateText,
        contributionCards,
      })
    } catch (error) {
      console.error(error)
      const message = getErrorMessage(error, '知识库统计加载失败，请确认后端服务是否可用。')
      this.setData({
        totalCases: 0,
        originalCases: 0,
        sogouCases: 0,
        vectorizedCases: 0,
        retrievalParticipation: 0,
        avgRecall: '0%',
        latestUpdateText: '知识库统计加载失败，请稍后重试。',
        contributionCards: [],
        errorMessage: message === 'HTTP 401' ? '当前登录已失效，正在重新获取游客身份。' : '知识库统计加载失败，请确认后端服务是否可用。',
      })
      if (message === 'HTTP 401') {
        miniappClient.clearToken()
        void miniappClient.ensureGuestSession('小程序用户')
          .then(() => this.loadStats())
          .catch(() => undefined)
      }
    } finally {
      this.setData({ loading: false })
    }
  },
})
