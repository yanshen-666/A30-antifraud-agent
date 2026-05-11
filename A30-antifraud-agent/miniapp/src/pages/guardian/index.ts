import {
  getLatestActionContext,
  getLatestAnalyzeResult,
  getLatestDetectNavigationContext,
  miniappClient,
  setLatestActionContext,
} from '../../../app'
import type { Guardian, GuardianInput, NotificationItem } from 'shared/types/guardian'

type GuardianLevelDataset = {
  id?: number | string
  name?: string
  level?: string
}

type GuardianFieldDataset = {
  field?: 'name' | 'phone' | 'level'
}

type GuardianInputDetail = {
  value: string
}

type GuardianPickerDetail = {
  value: string | number
}

type GuardianPageData = {
  loading: boolean
  errorMessage: string
  actionMessage: string
  connectionErrorMessage: string
  guardians: Guardian[]
  notifications: NotificationItem[]
  guardianCount: number
  notificationCount: number
  guardianLevelLabelMap: Record<string, string>
  notificationStatusLabelMap: Record<string, string>
  contextMessage: string
  suggestedActionTitle: string
  suggestedActionDescription: string
  suggestedActionButtonText: string
  linkedActionMessage: string
  showCreateForm: boolean
  formName: string
  formPhone: string
  formLevel: string
  successNotificationCount: number
  pendingNotificationCount: number
  latestGuardianName: string
}

type GuardianPageMethods = {
  onLoad(query?: WechatMiniprogram.PageQuery): void
  onShow(): void
  loadGuardianSection(): Promise<void>
  toggleCreateForm(): void
  handleCreateInput(event: WechatMiniprogram.CustomEvent<GuardianInputDetail | GuardianPickerDetail, GuardianFieldDataset>): void
  submitCreateGuardian(): Promise<void>
  handleAdjustGuardianLevel(event: WechatMiniprogram.CustomEvent<Record<string, never>, GuardianLevelDataset>): Promise<void>
  applySuggestedAction(risk?: string): void
  handleSuggestedAction(): Promise<void>
}

const guardianLevelOptions = ['high', 'all'] as const

const guardianLevelLabelMap: Record<string, string> = {
  high: '仅高风险',
  all: '所有风险',
}

const notificationStatusLabelMap: Record<string, string> = {
  sent: '已发送',
  pending: '处理中',
  failed: '发送失败',
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message
  }

  return fallback
}

function isConnectionError(message: string) {
  const normalizedMessage = message.toLowerCase()
  return normalizedMessage.includes('connection refused')
    || normalizedMessage.includes('timeout')
    || normalizedMessage.includes('timed out')
    || normalizedMessage.includes('fail')
    || normalizedMessage.includes('network')
    || normalizedMessage.includes('无法连接')
}

Page<GuardianPageData, GuardianPageMethods>({
  data: {
    loading: false,
    errorMessage: '',
    actionMessage: '',
    connectionErrorMessage: '',
    guardians: [],
    notifications: [],
    guardianCount: 0,
    notificationCount: 0,
    guardianLevelLabelMap,
    notificationStatusLabelMap,
    contextMessage: '',
    suggestedActionTitle: '',
    suggestedActionDescription: '',
    suggestedActionButtonText: '',
    linkedActionMessage: '',
    showCreateForm: false,
    formName: '',
    formPhone: '',
    formLevel: 'high',
    successNotificationCount: 0,
    pendingNotificationCount: 0,
    latestGuardianName: '待补充',
  },

  onLoad(query) {
    const latestResult = getLatestAnalyzeResult()
    const latestActionContext = getLatestActionContext()
    const latestDetectNavigationContext = getLatestDetectNavigationContext()

    if (latestDetectNavigationContext?.source === 'detect') {
      this.setData({
        contextMessage: `来自检测页：${latestDetectNavigationContext.summary}`,
        linkedActionMessage: latestDetectNavigationContext.guardianHint,
      })
      this.applySuggestedAction(latestDetectNavigationContext.risk)
    } else if (latestResult) {
      const riskLabel = latestResult.risk_level === 'high' ? '高风险' : latestResult.risk_level === 'medium' ? '中风险' : '低风险'
      const guardianNotified = latestResult.guardian_notified === true ? '已通知监护人' : latestResult.guardian_notified === false ? '尚未通知监护人' : '监护通知状态未知'
      this.setData({
        contextMessage: `来自全局检测上下文：最近一次风险等级为 ${riskLabel}，${guardianNotified}。`,
      })
      this.applySuggestedAction(latestResult.risk_level)
    } else if (query?.from === 'detect') {
      const risk = typeof query.risk === 'string' ? guardianLevelLabelMap[query.risk] || query.risk : '未知风险'
      const guardianNotified = query.guardianNotified === 'true' ? '已通知监护人' : query.guardianNotified === 'false' ? '尚未通知监护人' : '监护通知状态未知'
      this.setData({
        contextMessage: `来自检测页：最近一次风险等级为 ${risk}，${guardianNotified}。`,
      })
      this.applySuggestedAction(query.risk)
    }

    if (latestActionContext?.source === 'history' && latestActionContext.action === 'guardian') {
      this.setData({
        linkedActionMessage: `${latestActionContext.message} 当前风险分 ${latestActionContext.score}。`,
      })
    }

    void miniappClient.ensureGuestSession('小程序用户')
      .then(() => this.loadGuardianSection())
      .catch((error) => {
        console.error(error)
      })
  },

  onShow() {
    void miniappClient.ensureGuestSession('小程序用户')
      .then(() => this.loadGuardianSection())
      .catch((error) => {
        console.error(error)
      })
  },

  applySuggestedAction(risk) {
    if (risk === 'high') {
      this.setData({
        suggestedActionTitle: '建议立即提升通知强度',
        suggestedActionDescription: '最近一次检测为高风险，建议优先确认监护人联系方式，并提升通知级别。',
        suggestedActionButtonText: '提升通知级别',
      })
      return
    }

    if (risk === 'medium') {
      this.setData({
        suggestedActionTitle: '建议检查通知链路',
        suggestedActionDescription: '最近一次检测为中风险，可先核对最近通知记录是否正常送达。',
        suggestedActionButtonText: '查看通知策略',
      })
      return
    }

    if (risk === 'low') {
      this.setData({
        suggestedActionTitle: '建议保持当前监护配置',
        suggestedActionDescription: '最近一次检测风险较低，可维持当前监护策略，并继续观察通知记录。',
        suggestedActionButtonText: '确认当前配置',
      })
      return
    }

    this.setData({
      suggestedActionTitle: '',
      suggestedActionDescription: '',
      suggestedActionButtonText: '',
    })
  },

  async loadGuardianSection() {
    this.setData({
      loading: true,
      errorMessage: '',
    })

    try {
      await miniappClient.ensureGuestSession('小程序用户')
      const [guardians, notifications] = await Promise.all([
        miniappClient.getGuardians(),
        miniappClient.getNotifications(),
      ])
      const successNotificationCount = notifications.filter((item) => item.status === 'sent').length
      const pendingNotificationCount = notifications.filter((item) => item.status === 'pending').length
      const latestGuardianName = guardians[0]?.name || '待补充'
      this.setData({
        guardians,
        notifications,
        guardianCount: guardians.length,
        notificationCount: notifications.length,
        connectionErrorMessage: '',
        successNotificationCount,
        pendingNotificationCount,
        latestGuardianName,
      })
    } catch (error) {
      console.error(error)
      const message = getErrorMessage(error, '监护数据加载失败，请确认后端服务是否可用。')
      this.setData({
        guardians: [],
        notifications: [],
        guardianCount: 0,
        notificationCount: 0,
        errorMessage: message === 'HTTP 401' ? '当前登录已失效，正在重新获取游客身份。' : '监护数据加载失败，请确认后端服务是否可用。',
        connectionErrorMessage: isConnectionError(message) ? `当前无法连接后端：${message}` : '',
      })
      if (message === 'HTTP 401') {
        miniappClient.clearToken()
        void miniappClient.ensureGuestSession('小程序用户')
          .then(() => this.loadGuardianSection())
          .catch(() => undefined)
      }
    } finally {
      this.setData({ loading: false })
    }
  },

  toggleCreateForm() {
    const nextShowCreateForm = !this.data.showCreateForm
    this.setData({
      showCreateForm: nextShowCreateForm,
      errorMessage: '',
      actionMessage: nextShowCreateForm ? '' : this.data.actionMessage,
      formName: '',
      formPhone: '',
      formLevel: 'high',
    })
  },

  handleCreateInput(event: WechatMiniprogram.CustomEvent<GuardianInputDetail | GuardianPickerDetail, GuardianFieldDataset>) {
    const field = event.currentTarget.dataset.field
    const value = event.detail.value

    if (field === 'name' && typeof value === 'string') {
      this.setData({ formName: value, errorMessage: '' })
      return
    }

    if (field === 'phone' && typeof value === 'string') {
      this.setData({ formPhone: value, errorMessage: '' })
      return
    }

    if (field === 'level') {
      const nextValue = typeof value === 'number' ? guardianLevelOptions[value] : guardianLevelOptions[Number(value)]

      if (nextValue) {
        this.setData({ formLevel: nextValue, errorMessage: '' })
      }
    }
  },

  async submitCreateGuardian() {
    const payload: GuardianInput = {
      name: this.data.formName.trim(),
      phone: this.data.formPhone.trim(),
      level: this.data.formLevel,
    }

    if (!payload.name) {
      this.setData({ errorMessage: '请输入监护人姓名。' })
      return
    }

    if (!payload.phone) {
      this.setData({ errorMessage: '请输入监护人电话。' })
      return
    }

    try {
      this.setData({
        loading: true,
        errorMessage: '',
      })
      await miniappClient.ensureGuestSession('小程序用户')
      await miniappClient.createGuardian(payload)
      await this.loadGuardianSection()
      this.setData({
        showCreateForm: false,
        formName: '',
        formPhone: '',
        formLevel: 'high',
        actionMessage: `已新增监护人：${payload.name}。`,
        connectionErrorMessage: '',
      })
    } catch (error) {
      console.error(error)
      const message = getErrorMessage(error, '监护人保存失败，请稍后重试。')
      this.setData({
        errorMessage: message === 'HTTP 401' ? '当前登录已失效，请先重新登录后再保存监护人。' : '监护人保存失败，请稍后重试。',
        connectionErrorMessage: isConnectionError(message) ? `当前无法连接后端：${message}` : '',
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  async handleSuggestedAction() {
    if (!this.data.suggestedActionTitle) {
      return
    }

    const currentLevel = this.data.guardians.some((item) => item.level === 'all') ? 'all' : 'high'

    if (this.data.suggestedActionButtonText === '提升通知级别' && currentLevel !== 'all') {
      const targetGuardian = this.data.guardians[0]

      if (!targetGuardian) {
        this.setData({
          actionMessage: '当前暂无可调整的监护人。',
        })
        return
      }

      try {
        this.setData({
          loading: true,
          errorMessage: '',
        })
        await miniappClient.ensureGuestSession('小程序用户')
        await miniappClient.updateGuardianLevel(targetGuardian.id, 'all')
        setLatestActionContext(null)
        await this.loadGuardianSection()
        this.setData({
          linkedActionMessage: '',
          actionMessage: `已提升 ${targetGuardian.name} 的通知级别为所有风险。`,
          connectionErrorMessage: '',
        })
        return
      } catch (error) {
        console.error(error)
        const message = getErrorMessage(error, '监护人保存失败，请稍后重试。')
        this.setData({
          errorMessage: message === 'HTTP 401' ? '当前登录已失效，请先重新登录后再调整通知级别。' : '监护人保存失败，请稍后重试。',
          connectionErrorMessage: isConnectionError(message) ? `当前无法连接后端：${message}` : '',
        })
        return
      } finally {
        this.setData({ loading: false })
      }
    }

    setLatestActionContext(null)
    this.setData({
      linkedActionMessage: '',
      actionMessage: `已执行建议动作：${this.data.suggestedActionButtonText || this.data.suggestedActionTitle}。`,
    })
  },

  async handleAdjustGuardianLevel(event: WechatMiniprogram.CustomEvent<Record<string, never>, GuardianLevelDataset>) {
    const { id, name, level } = event.currentTarget.dataset
    const guardianId = typeof id === 'string' || typeof id === 'number' ? Number(id) : NaN
    const guardianName = typeof name === 'string' ? name : '该监护人'
    const currentLevel = typeof level === 'string' ? level : 'high'
    const targetGuardian = this.data.guardians.find((item) => item.id === guardianId)

    if (!targetGuardian) {
      this.setData({
        actionMessage: '未找到可调整的监护人。',
      })
      return
    }

    const nextLevel = currentLevel === 'all' ? 'high' : 'all'

    try {
      this.setData({
        loading: true,
        errorMessage: '',
      })
      await miniappClient.ensureGuestSession('小程序用户')
      await miniappClient.updateGuardianLevel(targetGuardian.id, nextLevel)
      await this.loadGuardianSection()
      this.setData({
        actionMessage: `已将 ${guardianName} 的通知级别调整为${this.data.guardianLevelLabelMap[nextLevel] || nextLevel}。`,
        connectionErrorMessage: '',
      })
    } catch (error) {
      console.error(error)
      const message = getErrorMessage(error, '通知级别调整失败，请稍后重试。')
      this.setData({
        errorMessage: message === 'HTTP 401' ? '当前登录已失效，请先重新登录后再调整通知级别。' : '通知级别调整失败，请稍后重试。',
        connectionErrorMessage: isConnectionError(message) ? `当前无法连接后端：${message}` : '',
      })
    } finally {
      this.setData({ loading: false })
    }
  },
})
