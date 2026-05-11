/// <reference path="./src/global.d.ts" />

import type { AnalyzeResult } from 'shared/types/analysis'
import { createMiniappClient } from './src/api/client'

const DEFAULT_MINIAPP_BASE_URL = 'http://192.168.3.61:8000'

export function createDefaultMiniappClient() {
  return createMiniappClient({
    baseUrl: DEFAULT_MINIAPP_BASE_URL,
    timeout: 30000,
  })
}

export const miniappClient = createDefaultMiniappClient()

export function setLatestAnalyzeResult(result: AnalyzeResult | null) {
  getApp().globalData.latestAnalyzeResult = result
}

export function getLatestAnalyzeResult() {
  return getApp().globalData.latestAnalyzeResult
}

export function setLatestActionContext(context: MiniappActionContext | null) {
  getApp().globalData.latestActionContext = context
}

export function getLatestActionContext() {
  return getApp().globalData.latestActionContext
}

export function setLatestDetectNavigationContext(context: MiniappDetectNavigationContext | null) {
  getApp().globalData.latestDetectNavigationContext = context
}

export function getLatestDetectNavigationContext() {
  return getApp().globalData.latestDetectNavigationContext
}

export function setLatestReportContext(context: MiniappReportContext | null) {
  getApp().globalData.latestReportContext = context
}

export function getLatestReportContext() {
  return getApp().globalData.latestReportContext
}

export function setLatestChatContext(context: MiniappChatContext | null) {
  getApp().globalData.latestChatContext = context
}

export function getLatestChatContext() {
  return getApp().globalData.latestChatContext
}

App({
  globalData: {
    appName: 'A30 反诈助手',
    miniappClient,
    latestAnalyzeResult: null,
    latestActionContext: null,
    latestDetectNavigationContext: null,
    latestReportContext: null,
    latestChatContext: null,
  },
})
