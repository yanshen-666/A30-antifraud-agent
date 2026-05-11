import {
  getLatestActionContext,
  getLatestAnalyzeResult,
  getLatestDetectNavigationContext,
  miniappClient,
  setLatestActionContext,
} from '../../../app'
import type { AccountUser } from 'shared/types/account'
import type { ProfileInput, UserProfile } from 'shared/types/profile'

type WechatLoginResult = {
  code?: string
}

type WechatGetPhoneNumberDetail = {
  code?: string
}

declare const wx: {
  login?: (options: {
    success: (result: WechatLoginResult) => void
    fail: (error: unknown) => void
  }) => void
}

type SwitchProfileDataset = {
  id?: number | string
  name?: string
}

type DeleteProfileDataset = {
  id?: number | string
  name?: string
}

type ProfileFieldDataset = {
  field?: 'name' | 'age_group' | 'occupation' | 'risk_preference' | 'accountDisplayName' | 'accountAvatarUrl'
}

type ProfileInputDetail = {
  value: string
}

type ProfilePickerDetail = {
  value: string | number
}

type ProfilePageData = {
  loading: boolean
  errorMessage: string
  actionMessage: string
  connectionErrorMessage: string
  account: AccountUser | null
  accountDisplayName: string
  accountAvatarUrl: string
  currentProfile: UserProfile | null
  profiles: UserProfile[]
  profileCount: number
  ageGroupLabelMap: Record<string, string>
  occupationLabelMap: Record<string, string>
  riskPreferenceLabelMap: Record<string, string>
  contextMessage: string
  suggestedActionTitle: string
  suggestedActionDescription: string
  suggestedActionButtonText: string
  linkedActionMessage: string
  showCreateForm: boolean
  formName: string
  formAgeGroup: string
  formOccupation: string
  formRiskPreference: string
  topRiskTag: string
  profileStatusText: string
  profileStory: string
}

type ProfilePageMethods = {
  onLoad(query?: WechatMiniprogram.PageQuery): void
  onShow(): void
  loginAsGuest(): Promise<void>
  loginWithWechat(): Promise<void>
  bindWechatPhone(event: WechatMiniprogram.CustomEvent<WechatGetPhoneNumberDetail>): Promise<void>
  saveAccount(): Promise<void>
  handleAccountInput(event: WechatMiniprogram.CustomEvent<ProfileInputDetail, ProfileFieldDataset>): void
  loadProfiles(): Promise<void>
  toggleCreateForm(): void
  handleCreateInput(event: WechatMiniprogram.CustomEvent<ProfileInputDetail | ProfilePickerDetail, ProfileFieldDataset>): void
  submitCreateProfile(): Promise<void>
  handleSwitchProfile(event: WechatMiniprogram.CustomEvent<Record<string, never>, SwitchProfileDataset>): Promise<void>
  handleDeleteProfile(event: WechatMiniprogram.CustomEvent<Record<string, never>, DeleteProfileDataset>): Promise<void>
  applySuggestedAction(risk?: string): void
  handleSuggestedAction(): Promise<void>
}

const ageGroupOptions = ['student', 'adult', 'elder'] as const
const occupationOptions = ['student', 'office', 'retired', 'freelance', 'business'] as const
const riskPreferenceOptions = ['low', 'medium', 'high'] as const

const ageGroupLabelMap: Record<string, string> = {
  student: '学生',
  adult: '成年人',
  elder: '老年人',
}

const occupationLabelMap: Record<string, string> = {
  student: '学生',
  office: '上班族',
  retired: '退休人员',
  freelance: '自由职业',
  business: '企业主',
}

const riskPreferenceLabelMap: Record<string, string> = {
  low: '保守',
  medium: '中等',
  high: '激进',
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

Page<ProfilePageData, ProfilePageMethods>({
  data: {
    loading: false,
    errorMessage: '',
    actionMessage: '',
    connectionErrorMessage: '',
    account: null,
    accountDisplayName: '',
    accountAvatarUrl: '',
    currentProfile: null,
    profiles: [],
    profileCount: 0,
    ageGroupLabelMap,
    occupationLabelMap,
    riskPreferenceLabelMap,
    contextMessage: '',
    suggestedActionTitle: '',
    suggestedActionDescription: '',
    suggestedActionButtonText: '',
    linkedActionMessage: '',
    showCreateForm: false,
    formName: '',
    formAgeGroup: 'adult',
    formOccupation: 'office',
    formRiskPreference: 'medium',
    topRiskTag: '待识别风险标签',
    profileStatusText: '等待创建画像模板',
    profileStory: '系统支持按年龄段、职业与风险偏好构建个性化画像模板，让防护策略更贴合不同用户群体。',
  },

  onLoad(query) {
    const latestResult = getLatestAnalyzeResult()
    const latestActionContext = getLatestActionContext()
    const latestDetectNavigationContext = getLatestDetectNavigationContext()

    if (latestDetectNavigationContext?.source === 'detect') {
      this.setData({
        contextMessage: `来自检测页：${latestDetectNavigationContext.summary}`,
        linkedActionMessage: latestDetectNavigationContext.profileHint,
      })
      this.applySuggestedAction(latestDetectNavigationContext.risk)
    } else if (latestResult) {
      this.setData({
        contextMessage: `来自全局检测上下文：最近一次风险判断为 ${riskPreferenceLabelMap[latestResult.risk_level] || latestResult.risk_level}，可结合画像信息继续判断是否需要干预。`,
      })
      this.applySuggestedAction(latestResult.risk_level)
    } else if (query?.from === 'detect') {
      const risk = typeof query.risk === 'string' ? riskPreferenceLabelMap[query.risk] || query.risk : '未知'
      this.setData({
        contextMessage: `来自检测页：最近一次风险判断为 ${risk}，可结合画像信息继续判断是否需要干预。`,
      })
      this.applySuggestedAction(typeof query.risk === 'string' ? query.risk : undefined)
    }

    if (latestActionContext?.source === 'history' && latestActionContext.action === 'profile') {
      this.setData({
        linkedActionMessage: `${latestActionContext.message} 当前风险分 ${latestActionContext.score}。`,
      })
    }

    void miniappClient.ensureGuestSession('小程序用户')
      .then((session) => {
        this.setData({
          account: session.user,
          accountDisplayName: session.user.display_name,
          accountAvatarUrl: session.user.avatar_url || '',
          errorMessage: '',
          connectionErrorMessage: '',
        })
        return this.loadProfiles()
      })
      .catch((error) => {
        console.error(error)
      })
  },

  onShow() {
    void miniappClient.ensureGuestSession('小程序用户')
      .then((session) => {
        this.setData({
          account: session.user,
          accountDisplayName: session.user.display_name,
          accountAvatarUrl: session.user.avatar_url || '',
        })
        return this.loadProfiles()
      })
      .catch((error) => {
        console.error(error)
      })
  },

  async loginAsGuest() {
    try {
      const session = await miniappClient.ensureGuestSession('小程序用户')
      this.setData({
        account: session.user,
        accountDisplayName: session.user.display_name,
        accountAvatarUrl: session.user.avatar_url || '',
        connectionErrorMessage: '',
        errorMessage: '',
      })
    } catch (error) {
      console.error(error)
      const message = getErrorMessage(error, '游客登录失败，请检查后端服务。')
      this.setData({
        errorMessage: message === 'HTTP 401' ? '游客登录状态失效，请重新登录。' : '游客登录失败，请检查后端服务。',
        connectionErrorMessage: isConnectionError(message) ? `当前无法连接后端：${message}` : '',
      })
      throw error
    }
  },

  async loginWithWechat() {
    if (typeof wx === 'undefined' || typeof wx.login !== 'function') {
      this.setData({ errorMessage: '当前环境不支持微信登录。' })
      return
    }

    this.setData({ loading: true, errorMessage: '' })
    try {
      const code = await new Promise<string>((resolve, reject) => {
        wx.login?.({
          success: (res) => res.code ? resolve(res.code) : reject(new Error('wx.login code missing')),
          fail: reject,
        })
      })
      const session = await miniappClient.loginWechat(code, this.data.accountDisplayName || '微信用户', this.data.accountAvatarUrl || null)
      miniappClient.setToken(session.token)
      this.setData({
        account: session.user,
        accountDisplayName: session.user.display_name,
        accountAvatarUrl: session.user.avatar_url || '',
        actionMessage: '微信登录成功，可继续绑定手机号。',
        connectionErrorMessage: '',
      })
      await this.loadProfiles()
    } catch (error) {
      console.error(error)
      const message = getErrorMessage(error, '未知错误')
      this.setData({
        errorMessage: message === 'HTTP 401' ? '当前登录已失效，请先重新登录。' : `微信登录失败：${message}`,
        connectionErrorMessage: isConnectionError(message) ? `当前无法连接后端：${message}` : '',
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  async bindWechatPhone(event: WechatMiniprogram.CustomEvent<WechatGetPhoneNumberDetail>) {
    const code = event.detail?.code
    if (!code) {
      this.setData({ errorMessage: '未获取到手机号授权 code，请确认已同意手机号授权。' })
      return
    }

    this.setData({ loading: true, errorMessage: '' })
    try {
      const account = await miniappClient.bindWechatPhone(code)
      this.setData({
        account,
        actionMessage: `手机号绑定成功：${account.phone_masked || '已绑定'}。`,
        connectionErrorMessage: '',
      })
    } catch (error) {
      console.error(error)
      const message = getErrorMessage(error, '未知错误')
      this.setData({
        errorMessage: message === 'HTTP 401' ? '当前登录已失效，请先重新登录后再绑定手机号。' : `手机号绑定失败：${message}`,
        connectionErrorMessage: isConnectionError(message) ? `当前无法连接后端：${message}` : '',
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  async saveAccount() {
    if (!this.data.accountDisplayName.trim()) {
      this.setData({ errorMessage: '请输入账号昵称。' })
      return
    }

    this.setData({ loading: true, errorMessage: '' })
    try {
      const account = await miniappClient.updateAccountMe(this.data.accountDisplayName.trim(), this.data.accountAvatarUrl.trim() || null)
      this.setData({
        account,
        actionMessage: '账号信息已保存。',
        connectionErrorMessage: '',
      })
    } catch (error) {
      console.error(error)
      const message = getErrorMessage(error, '账号保存失败，请稍后重试。')
      this.setData({
        errorMessage: message === 'HTTP 401' ? '当前登录已失效，请先重新登录后再保存账号。' : '账号保存失败，请稍后重试。',
        connectionErrorMessage: isConnectionError(message) ? `当前无法连接后端：${message}` : '',
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  handleAccountInput(event: WechatMiniprogram.CustomEvent<ProfileInputDetail, ProfileFieldDataset>) {
    const field = event.currentTarget.dataset.field
    const value = event.detail.value
    if (field === 'accountDisplayName') {
      this.setData({ accountDisplayName: value, errorMessage: '' })
      return
    }
    if (field === 'accountAvatarUrl') {
      this.setData({ accountAvatarUrl: value, errorMessage: '' })
    }
  },

  applySuggestedAction(risk) {
    if (risk === 'high') {
      this.setData({
        suggestedActionTitle: '建议优先核验高风险画像',
        suggestedActionDescription: '最近一次检测为高风险，建议优先切换到更保守的用户画像，减少误操作概率。',
        suggestedActionButtonText: '切换到更保守画像',
      })
      return
    }

    if (risk === 'medium') {
      this.setData({
        suggestedActionTitle: '建议补充干预型画像',
        suggestedActionDescription: '最近一次检测为中风险，可检查当前画像是否覆盖提醒偏好与干预对象。',
        suggestedActionButtonText: '检查当前画像',
      })
      return
    }

    if (risk === 'low') {
      this.setData({
        suggestedActionTitle: '建议保持当前画像配置',
        suggestedActionDescription: '最近一次检测风险较低，可继续沿用当前画像，并观察后续记录变化。',
        suggestedActionButtonText: '确认当前画像',
      })
      return
    }

    this.setData({
      suggestedActionTitle: '',
      suggestedActionDescription: '',
      suggestedActionButtonText: '',
    })
  },

  async loadProfiles() {
    this.setData({
      loading: true,
      errorMessage: '',
    })

    try {
      const [account, currentProfile, profiles] = await Promise.all([
        miniappClient.getAccountMe(),
        miniappClient.getCurrentProfile(),
        miniappClient.getProfiles(),
      ])
      this.setData({
        account,
        accountDisplayName: account.display_name,
        accountAvatarUrl: account.avatar_url || '',
        currentProfile,
        profiles,
        profileCount: profiles.length,
        connectionErrorMessage: '',
        topRiskTag: currentProfile?.age_group === 'student'
          ? '兼职刷单 / 游戏交易 / 社交诱导'
          : currentProfile?.age_group === 'elder'
            ? '熟人冒充 / 客服退款 / 保健投资'
            : currentProfile
              ? '转账诱导 / 身份伪装 / 投资理财'
              : '待识别风险标签',
        profileStatusText: currentProfile ? '当前画像已生效' : '等待创建画像模板',
        profileStory: currentProfile
          ? `当前系统正围绕 ${currentProfile.name} 输出更贴合的风险识别与提醒建议。`
          : '系统支持按年龄段、职业与风险偏好构建个性化画像模板，让防护策略更贴合不同用户群体。',
      })
    } catch (error) {
      console.error(error)
      const message = getErrorMessage(error, '画像加载失败，请确认后端服务是否可用。')
      this.setData({
        currentProfile: null,
        profiles: [],
        profileCount: 0,
        errorMessage: message === 'HTTP 401' ? '当前登录已失效，正在重新获取游客身份。' : '画像加载失败，请确认后端服务是否可用。',
        connectionErrorMessage: isConnectionError(message) ? `当前无法连接后端：${message}` : '',
      })
      if (message === 'HTTP 401') {
        miniappClient.clearToken()
        void this.loginAsGuest()
          .then(() => this.loadProfiles())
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
      formAgeGroup: 'adult',
      formOccupation: 'office',
      formRiskPreference: 'medium',
    })
  },

  handleCreateInput(event: WechatMiniprogram.CustomEvent<ProfileInputDetail | ProfilePickerDetail, ProfileFieldDataset>) {
    const field = event.currentTarget.dataset.field
    const value = event.detail.value

    if (field === 'name' && typeof value === 'string') {
      this.setData({ formName: value, errorMessage: '' })
      return
    }

    if (field === 'age_group') {
      const nextValue = typeof value === 'number' ? ageGroupOptions[value] : ageGroupOptions[Number(value)]

      if (nextValue) {
        this.setData({ formAgeGroup: nextValue, errorMessage: '' })
      }
      return
    }

    if (field === 'occupation') {
      const nextValue = typeof value === 'number' ? occupationOptions[value] : occupationOptions[Number(value)]

      if (nextValue) {
        this.setData({ formOccupation: nextValue, errorMessage: '' })
      }
      return
    }

    if (field === 'risk_preference') {
      const nextValue = typeof value === 'number' ? riskPreferenceOptions[value] : riskPreferenceOptions[Number(value)]

      if (nextValue) {
        this.setData({ formRiskPreference: nextValue, errorMessage: '' })
      }
    }
  },

  async submitCreateProfile() {
    const payload: ProfileInput = {
      name: this.data.formName.trim(),
      age_group: this.data.formAgeGroup,
      occupation: this.data.formOccupation,
      risk_preference: this.data.formRiskPreference,
    }

    if (!payload.name) {
      this.setData({ errorMessage: '请输入画像名称。' })
      return
    }

    try {
      this.setData({
        loading: true,
        errorMessage: '',
      })
      await miniappClient.createProfile(payload)
      await this.loadProfiles()
      this.setData({
        showCreateForm: false,
        formName: '',
        formAgeGroup: 'adult',
        formOccupation: 'office',
        formRiskPreference: 'medium',
        actionMessage: `已创建画像：${payload.name}。`,
      })
    } catch (error) {
      console.error(error)
      this.setData({
        errorMessage: '画像保存失败，请稍后重试。',
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  async handleSuggestedAction() {
    if (!this.data.suggestedActionTitle) {
      return
    }

    const currentProfile = this.data.currentProfile
    const targetProfile = this.data.profiles.find((item) => item.id !== currentProfile?.id && item.risk_preference === 'low')

    if (this.data.suggestedActionButtonText === '切换到更保守画像' && targetProfile) {
      try {
        this.setData({
          loading: true,
          errorMessage: '',
        })
        await miniappClient.switchProfile(targetProfile.id)
        setLatestActionContext(null)
        await this.loadProfiles()
        this.setData({
          linkedActionMessage: '',
          actionMessage: `已切换到更保守画像：${targetProfile.name}。`,
        })
        return
      } catch (error) {
        console.error(error)
        this.setData({
          errorMessage: '画像切换失败，请稍后重试。',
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

  async handleSwitchProfile(event: WechatMiniprogram.CustomEvent<Record<string, never>, SwitchProfileDataset>) {
    const { id, name } = event.currentTarget.dataset
    const targetId = typeof id === 'string' || typeof id === 'number' ? Number(id) : NaN
    const targetName = typeof name === 'string' ? name : '未命名画像'
    const target = this.data.profiles.find((item) => item.id === targetId)

    if (!target) {
      this.setData({ actionMessage: '未找到可切换的画像。' })
      return
    }

    try {
      this.setData({
        loading: true,
        errorMessage: '',
      })
      await miniappClient.switchProfile(targetId)
      await this.loadProfiles()
      this.setData({
        actionMessage: `已切换到画像：${targetName}。`,
      })
    } catch (error) {
      console.error(error)
      this.setData({
        errorMessage: '画像切换失败，请稍后重试。',
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  async handleDeleteProfile(event: WechatMiniprogram.CustomEvent<Record<string, never>, DeleteProfileDataset>) {
    const { id, name } = event.currentTarget.dataset
    const targetId = typeof id === 'string' || typeof id === 'number' ? Number(id) : NaN
    const targetName = typeof name === 'string' ? name : '未命名画像'
    const target = this.data.profiles.find((item) => item.id === targetId)

    if (!target) {
      this.setData({ actionMessage: '未找到可删除的画像。' })
      return
    }

    if (this.data.currentProfile?.id === targetId) {
      this.setData({
        actionMessage: '当前生效画像不能直接删除，请先切换到其他画像。',
      })
      return
    }

    try {
      this.setData({
        loading: true,
        errorMessage: '',
      })
      await miniappClient.deleteProfile(targetId)
      await this.loadProfiles()
      this.setData({
        actionMessage: `已删除画像：${targetName}。`,
      })
    } catch (error) {
      console.error(error)
      this.setData({
        errorMessage: '画像删除失败，请稍后重试。',
      })
    } finally {
      this.setData({ loading: false })
    }
  },
})
