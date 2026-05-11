import type { AnalyzeResult, HistoryItem, StatsResult } from 'shared/types/analysis'
import type { ChatMessage, ChatReply, ChatSession, CreateSessionResponse } from 'shared/types/chat'
import type { AuthSessionPayload } from 'shared/types/account'
import type { ApiEnvelope } from 'shared/types/common'
import type { Guardian, GuardianInput, NotificationItem } from 'shared/types/guardian'
import type { MiniappClientOptions, MiniappRequestOptions } from 'shared/types/miniapp'
import type { ProfileInput, StatusResponse, UserProfile } from 'shared/types/profile'
import type { ReportData } from 'shared/types/report'

const API_ENDPOINTS = {
  authGuest: '/api/auth/guest',
  authLogout: '/api/auth/logout',
  authWechatLogin: '/api/auth/wechat/login',
  authWechatPhone: '/api/auth/wechat/phone',
  accountMe: '/api/account/me',
  analyzeText: '/api/analyze/text',
  analyzeImage: '/api/analyze/image',
  analyzeAudio: '/api/analyze/audio',
  analyzeVideo: '/api/analyze/video',
  history: '/api/history',
  stats: '/api/stats',
  report: '/api/report',
  knowledgeStats: '/api/knowledge/stats',
  profile: '/api/profile',
  profiles: '/api/profiles',
  profileSwitch: '/api/profile/switch',
  guardian: '/api/guardian',
  guardians: '/api/guardians',
  notifications: '/api/notifications',
  chat: '/api/chat',
  chatSession: '/api/chat/session',
  chatSessions: '/api/chat/sessions',
} as const

const MINIAPP_TOKEN_STORAGE_KEY = 'miniapp_auth_token'

export { API_ENDPOINTS }

export type KnowledgeStats = {
  total_cases?: number
  original_cases?: number
  sogou_cases?: number
}

type QueryValue = string | number | boolean | null | undefined

type MiniappUploadResult = {
  data?: string
  statusCode?: number
}

type MiniappRequestResult<T> = {
  data: ApiEnvelope<T>
  statusCode: number
}

type MiniappRequestOptionsNative = {
  url: string
  method?: string
  header?: Record<string, string>
  data?: unknown
  timeout?: number
  success: (result: MiniappRequestResult<unknown>) => void
  fail: (error: unknown) => void
}

type MiniappGetStorageResult = {
  data?: unknown
}

type MiniappSetStorageOptions = {
  key: string
  data: unknown
  success?: () => void
  fail?: (error: unknown) => void
}

type MiniappGetStorageOptions = {
  key: string
  success: (result: MiniappGetStorageResult) => void
  fail: (error: unknown) => void
}

type MiniappUploadFileOptions = {
  url: string
  name: string
  filePath: string
  timeout?: number
  formData?: Record<string, string>
  success: (result: MiniappUploadResult) => void
  fail: (error: unknown) => void
}

declare const wx: {
  request?: (options: MiniappRequestOptionsNative) => unknown
  uploadFile?: (options: MiniappUploadFileOptions) => unknown
  setStorage?: (options: MiniappSetStorageOptions) => unknown
  getStorage?: (options: MiniappGetStorageOptions) => unknown
}

function isMiniappUploadCapableFile(file: File): file is File & { path: string } {
  return typeof (file as File & { path?: unknown }).path === 'string' && Boolean((file as File & { path: string }).path)
}

function buildUrl(baseUrl: string, path: string, query?: MiniappRequestOptions['query']) {
  const normalizedBaseUrl = baseUrl.replace(/\/$/, '')
  const normalizedPath = path.startsWith('/') ? path : `/${path}`

  if (!query) {
    return `${normalizedBaseUrl}${normalizedPath}`
  }

  const queryEntries = Object.entries(query) as Array<[string, QueryValue]>
  const queryString = queryEntries
    .filter(([, value]) => value !== undefined && value !== null && value !== '')
    .map(([key, value]) => `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`)
    .join('&')

  return queryString ? `${normalizedBaseUrl}${normalizedPath}?${queryString}` : `${normalizedBaseUrl}${normalizedPath}`
}

function toErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error && error.message) {
    return error.message
  }

  return fallback
}

function readStoredToken() {
  if (typeof wx === 'undefined' || typeof wx.getStorage !== 'function') {
    return Promise.resolve('')
  }

  return new Promise<string>((resolve) => {
    wx.getStorage?.({
      key: MINIAPP_TOKEN_STORAGE_KEY,
      success: (result) => {
        resolve(typeof result.data === 'string' ? result.data : '')
      },
      fail: () => {
        resolve('')
      },
    })
  })
}

function writeStoredToken(token: string) {
  if (typeof wx === 'undefined' || typeof wx.setStorage !== 'function') {
    return Promise.resolve()
  }

  return new Promise<void>((resolve) => {
    wx.setStorage?.({
      key: MINIAPP_TOKEN_STORAGE_KEY,
      data: token,
      success: () => resolve(),
      fail: () => resolve(),
    })
  })
}

type MiniappClient = {
  request<T>(path: string, requestOptions?: MiniappRequestOptions): Promise<T>
  setToken(token: string): void
  getToken(): string
  clearToken(): void
  loginGuest(displayName?: string): Promise<AuthSessionPayload>
  loginWechat(code: string, displayName?: string, avatarUrl?: string | null): Promise<AuthSessionPayload>
  bindWechatPhone(code: string): Promise<AuthSessionPayload['user']>
  getAccountMe(): Promise<AuthSessionPayload['user']>
  updateAccountMe(displayName: string, avatarUrl?: string | null): Promise<AuthSessionPayload['user']>
  ensureGuestSession(displayName?: string): Promise<AuthSessionPayload>
  analyzeText(text: string): Promise<AnalyzeResult>
  analyzeImage(file: File): Promise<AnalyzeResult>
  analyzeAudio(file: File): Promise<AnalyzeResult>
  analyzeVideo(file: File): Promise<AnalyzeResult>
  getHistory(): Promise<HistoryItem[]>
  getStats(): Promise<StatsResult>
  getReport(days?: number): Promise<ReportData>
  getKnowledgeStats(): Promise<KnowledgeStats>
  getProfiles(): Promise<UserProfile[]>
  getCurrentProfile(): Promise<UserProfile | null>
  createProfile(values: ProfileInput): Promise<StatusResponse>
  switchProfile(profileId: number): Promise<StatusResponse>
  deleteProfile(profileId: number): Promise<StatusResponse>
  getGuardians(): Promise<Guardian[]>
  getNotifications(): Promise<NotificationItem[]>
  createGuardian(values: GuardianInput): Promise<StatusResponse>
  updateGuardianLevel(guardianId: number, level: string): Promise<StatusResponse>
  getChatSessions(userId: string): Promise<ChatSession[]>
  createChatSession(userId: string, title: string): Promise<CreateSessionResponse>
  getChatMessages(sessionId: number): Promise<ChatMessage[]>
  saveChatMessage(sessionId: number, message: ChatMessage): Promise<StatusResponse>
  sendChatMessage(userId: string, message: string): Promise<ChatReply>
}

export function createMiniappClient(options: MiniappClientOptions): MiniappClient {
  let authToken = ''
  let tokenHydrated = false

  const hydrateToken = async () => {
    if (tokenHydrated) {
      return authToken
    }

    authToken = await readStoredToken()
    tokenHydrated = true
    return authToken
  }

  const setToken = (token: string) => {
    authToken = token
    tokenHydrated = true
    void writeStoredToken(token)
  }

  const getToken = () => authToken

  const clearToken = () => {
    authToken = ''
    tokenHydrated = true
    void writeStoredToken('')
  }

  const request = async <T>(path: string, requestOptions: MiniappRequestOptions = {}) => {
    if (typeof wx === 'undefined' || typeof wx.request !== 'function') {
      throw new Error('wx.request is unavailable')
    }

    await hydrateToken()

    return new Promise<T>((resolve, reject) => {
      wx.request?.({
        url: buildUrl(options.baseUrl, path, requestOptions.query),
        method: requestOptions.method || 'GET',
        header: {
          ...(requestOptions.headers || {}),
          ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
        },
        data: requestOptions.body,
        timeout: options.timeout,
        success: (result) => {
          if (result.statusCode < 200 || result.statusCode >= 300) {
            reject(new Error(`HTTP ${result.statusCode}`))
            return
          }

          const payload = result.data as ApiEnvelope<T>
          resolve(payload.data)
        },
        fail: (error) => {
          reject(error)
        },
      })
    })
  }

  const uploadFile = <T>(path: string, file: File) => {
    if (typeof wx === 'undefined' || typeof wx.uploadFile !== 'function' || !isMiniappUploadCapableFile(file)) {
      throw new Error('wx.uploadFile is unavailable')
    }

    return new Promise<T>((resolve, reject) => {
      wx.uploadFile?.({
        url: buildUrl(options.baseUrl, path),
        name: 'file',
        filePath: file.path,
        timeout: Math.max(options.timeout || 10000, 60000),
        formData: {
          filename: file.name || 'upload-file',
        },
        success: (result) => {
          if ((result.statusCode || 0) < 200 || (result.statusCode || 0) >= 300) {
            reject(new Error(`HTTP ${result.statusCode || 0}`))
            return
          }

          try {
            const payload = JSON.parse(result.data || '{}') as ApiEnvelope<T>
            resolve(payload.data)
          } catch (error) {
            reject(error)
          }
        },
        fail: (error) => {
          reject(error)
        },
      })
    })
  }

  const deleteRequest = async <T>(path: string) => {
    await hydrateToken()

    return new Promise<T>((resolve, reject) => {
      wx.request?.({
        url: buildUrl(options.baseUrl, path),
        method: 'DELETE',
        header: authToken ? { Authorization: `Bearer ${authToken}` } : undefined,
        timeout: options.timeout,
        success: (result) => {
          if (result.statusCode < 200 || result.statusCode >= 300) {
            reject(new Error(`HTTP ${result.statusCode}`))
            return
          }

          resolve(result.data.data as T)
        },
        fail: (error) => {
          reject(error)
        },
      })
    })
  }

  return {
    request,
    setToken,
    getToken,
    clearToken,

    loginGuest(displayName = '小程序用户') {
      return request<AuthSessionPayload>(API_ENDPOINTS.authGuest, {
        method: 'POST',
        body: { display_name: displayName },
        headers: { 'Content-Type': 'application/json' },
      })
    },

    async ensureGuestSession(displayName = '小程序用户') {
      if (authToken) {
        try {
          const user = await request<AuthSessionPayload['user']>(API_ENDPOINTS.accountMe)
          return {
            token: authToken,
            expires_at: '',
            user,
          }
        } catch (error) {
          const message = toErrorMessage(error, 'guest session invalid')
          if (message !== 'HTTP 401') {
            throw error
          }
          clearToken()
        }
      }

      const session = await request<AuthSessionPayload>(API_ENDPOINTS.authGuest, {
        method: 'POST',
        body: { display_name: displayName },
        headers: { 'Content-Type': 'application/json' },
      })
      setToken(session.token)
      return session
    },

    loginWechat(code: string, displayName?: string, avatarUrl?: string | null) {
      return request<AuthSessionPayload>(API_ENDPOINTS.authWechatLogin, {
        method: 'POST',
        body: { code, display_name: displayName, avatar_url: avatarUrl },
        headers: { 'Content-Type': 'application/json' },
      })
    },

    bindWechatPhone(code: string) {
      return request<AuthSessionPayload['user']>(API_ENDPOINTS.authWechatPhone, {
        method: 'POST',
        body: { code },
        headers: { 'Content-Type': 'application/json' },
      })
    },

    getAccountMe() {
      return request<AuthSessionPayload['user']>(API_ENDPOINTS.accountMe)
    },

    updateAccountMe(displayName: string, avatarUrl?: string | null) {
      return request<AuthSessionPayload['user']>(API_ENDPOINTS.accountMe, {
        method: 'PUT',
        body: { display_name: displayName, avatar_url: avatarUrl },
        headers: { 'Content-Type': 'application/json' },
      })
    },

    analyzeText(text: string) {
      return request<AnalyzeResult>(API_ENDPOINTS.analyzeText, {
        method: 'POST',
        body: { text },
        headers: { 'Content-Type': 'application/json' },
      })
    },

    analyzeImage(file: File) {
      return uploadFile<AnalyzeResult>(API_ENDPOINTS.analyzeImage, file)
    },

    analyzeAudio(file: File) {
      return uploadFile<AnalyzeResult>(API_ENDPOINTS.analyzeAudio, file)
    },

    analyzeVideo(file: File) {
      return uploadFile<AnalyzeResult>(API_ENDPOINTS.analyzeVideo, file)
    },

    getHistory() {
      return request<HistoryItem[]>(API_ENDPOINTS.history)
    },

    getStats() {
      return request<StatsResult>(API_ENDPOINTS.stats)
    },

    getReport(days = 7) {
      return request<ReportData>(API_ENDPOINTS.report, {
        query: { days },
      })
    },

    getKnowledgeStats() {
      return request<KnowledgeStats>(API_ENDPOINTS.knowledgeStats)
    },

    getProfiles() {
      return request<UserProfile[]>(API_ENDPOINTS.profiles)
    },

    getCurrentProfile() {
      return request<UserProfile | null>(API_ENDPOINTS.profile)
    },

    createProfile(values: ProfileInput) {
      return request<StatusResponse>(API_ENDPOINTS.profile, {
        method: 'POST',
        body: values,
        headers: { 'Content-Type': 'application/json' },
      })
    },

    switchProfile(profileId: number) {
      return request<StatusResponse>(API_ENDPOINTS.profileSwitch, {
        method: 'POST',
        body: { profile_id: profileId },
        headers: { 'Content-Type': 'application/json' },
      })
    },

    deleteProfile(profileId: number) {
      return deleteRequest<StatusResponse>(`${API_ENDPOINTS.profile}/${profileId}`)
    },

    getGuardians() {
      return request<Guardian[]>(API_ENDPOINTS.guardians)
    },

    getNotifications() {
      return request<NotificationItem[]>(API_ENDPOINTS.notifications)
    },

    createGuardian(values: GuardianInput) {
      return request<StatusResponse>(API_ENDPOINTS.guardian, {
        method: 'POST',
        body: {
          name: values.name,
          phone: values.phone,
          notify_level: values.level,
        },
        headers: { 'Content-Type': 'application/json' },
      })
    },

    updateGuardianLevel(guardianId: number, level: string) {
      return request<StatusResponse>(`${API_ENDPOINTS.guardian}/${guardianId}`, {
        method: 'PUT',
        body: {
          notify_level: level,
        },
        headers: { 'Content-Type': 'application/json' },
      })
    },

    getChatSessions(userId: string) {
      return request<ChatSession[]>(`${API_ENDPOINTS.chatSessions}/${encodeURIComponent(userId)}`)
    },

    createChatSession(userId: string, title: string) {
      return request<CreateSessionResponse>(API_ENDPOINTS.chatSession, {
        method: 'POST',
        body: { user_id: userId, title },
        headers: { 'Content-Type': 'application/json' },
      })
    },

    getChatMessages(sessionId: number) {
      return request<ChatMessage[]>(`${API_ENDPOINTS.chatSession}/${sessionId}/messages`)
    },

    saveChatMessage(sessionId: number, message: ChatMessage) {
      return request<StatusResponse>(`${API_ENDPOINTS.chatSession}/${sessionId}/message`, {
        method: 'POST',
        body: {
          role: message.role,
          content: message.content,
          message_type: message.type,
          file_name: message.file_name,
          file_url: message.file_url,
        },
        headers: { 'Content-Type': 'application/json' },
      })
    },

    sendChatMessage(userId: string, message: string) {
      return request<ChatReply>(API_ENDPOINTS.chat, {
        method: 'POST',
        body: { user_id: userId, message },
        headers: { 'Content-Type': 'application/json' },
      })
    },
  }
}
