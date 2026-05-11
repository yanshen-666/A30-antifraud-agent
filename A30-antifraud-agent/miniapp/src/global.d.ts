/// <reference path="./types/wechat-miniprogram.d.ts" />

import type { ChatMessage, ChatReply, ChatSession, CreateSessionResponse } from 'shared/types/chat'

declare global {
  interface File {
    name: string
    size: number
    type: string
  }

  interface ObjectConstructor {
    entries<T extends Record<string, unknown>>(
      obj: T,
    ): Array<[keyof T, T[keyof T]]>
  }

  interface URLSearchParamsLike {
    set(name: string, value: string): void
  }

  class URL {
    constructor(path: string, base?: string)
    searchParams: URLSearchParamsLike
    toString(): string
  }

  interface FormData {
    append(name: string, value: File): void
  }

  interface Response {
    ok: boolean
    status: number
    json(): Promise<unknown>
  }

  interface RequestInit {
    method?: string
    headers?: Record<string, string>
    body?: string | FormData
  }

  interface Console {
    error(...args: unknown[]): void
  }

  type WxRequestSuccessResult<T> = {
    data: T
    statusCode: number
  }

  type WxRequestOptions<T> = {
    url: string
    method?: string
    header?: Record<string, string>
    data?: unknown
    timeout?: number
    success?: (result: WxRequestSuccessResult<T>) => void
    fail?: (error: unknown) => void
  }

  type WxUploadFileOptions = {
    url: string
    name: string
    filePath: string
    timeout?: number
    success?: (result: { data?: string; statusCode?: number }) => void
    fail?: (error: unknown) => void
  }

  type ClipboardDataOptions = {
    data: string
    success?: () => void
    fail?: () => void
  }

  type ShareAppMessageOptions = {
    title: string
    path: string
  }

  const console: Console
  const FormData: {
    new (): FormData
  }

  function fetch(url: string, init?: RequestInit): Promise<Response>

  namespace wx {
    function request<T = unknown>(options: WxRequestOptions<T>): void
    function uploadFile(options: WxUploadFileOptions): void
    function navigateTo(options: { url: string }): void
    function reLaunch(options: { url: string }): void
    function showToast(options: { title: string; icon?: 'none' | 'success' | 'error'; duration?: number }): void
    function setClipboardData(options: ClipboardDataOptions): void
    function showShareMenu(options?: { withShareTicket?: boolean; menus?: string[] }): void
  }

  type MiniappDetectNavigationContext = {
    source: 'detect'
    risk: string
    score: string
    guardianNotified: 'true' | 'false' | 'unknown'
    suggestedHistoryFilter: 'all' | 'high' | 'medium' | 'low'
    profileHint: string
    guardianHint: string
    summary: string
  }

  type MiniappReportContext = ReportContext

  type MiniappActionContext = {
    source: 'history'
    action: 'review' | 'profile' | 'guardian'
    risk: string
    score: string
    message: string
  }

  type MiniappChatContext = {
    latestSessionId: number | null
    latestQuickAnalyzeResult: AnalyzeResult | null
  }

  type MiniappGlobalData = {
    appName: string
    miniappClient: unknown
    latestAnalyzeResult: AnalyzeResult | null
    latestActionContext: MiniappActionContext | null
    latestDetectNavigationContext: MiniappDetectNavigationContext | null
    latestReportContext: MiniappReportContext | null
    latestChatContext: MiniappChatContext | null
  }

  type MiniappClient = {
    request<T>(path: string, requestOptions?: import('shared/types/miniapp').MiniappRequestOptions): Promise<T>
    analyzeText(text: string): Promise<AnalyzeResult>
    analyzeImage(file: File): Promise<AnalyzeResult>
    analyzeAudio(file: File): Promise<AnalyzeResult>
    analyzeVideo(file: File): Promise<AnalyzeResult>
    getHistory(): Promise<HistoryItem[]>
    getStats(): Promise<StatsResult>
    getReport(days?: number): Promise<ReportData>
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

  function getApp(): {
    globalData: MiniappGlobalData
  }
}

export {}
