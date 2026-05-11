export interface ReportSummary {
  total: number
  high_risk: number
  medium_risk: number
  low_risk: number
}

export interface ReportTimelineItem {
  time: string
  text: string
  risk: 'high' | 'medium' | 'low'
  score?: number
}

export interface ReportData {
  generated_at: string
  period: string
  summary: ReportSummary
  scam_types: Record<string, number>
  timeline: ReportTimelineItem[]
  advice: string[]
}

export interface ReportContext {
  source: 'detect' | 'history'
  summary: string
  risk: string
  score: string
  recommendation: string
  sourceLabel: string
  generatedAt: string
  followUpAction: string
  evidenceSummary: string
  disposition: string
  riskTags: string[]
  evidenceList: string[]
  adviceList: string[]
}

export interface HistoryAggregateReportInput {
  risk: RiskLevel
  score?: string | number
  summary: string
  sourceLabel?: string
  generatedAt?: string
  evidenceSummary?: string
  riskTags?: string[]
  evidenceList?: string[]
}

import type { AnalyzeResult, HistoryItem, RiskLevel } from './analysis'

const detectRecommendationMap: Record<RiskLevel, string> = {
  high: '建议立即发起重点复核，并联动监护人与画像页。',
  medium: '建议进入报告页复核风险证据，并决定是否升级干预。',
  low: '建议在报告页留档本次结果，并继续观察历史趋势。'
}

const detectFollowUpActionMap: Record<RiskLevel, string> = {
  high: '优先联动监护人并复核高风险证据。',
  medium: '结合历史记录与画像继续复核。',
  low: '先留档观察，继续跟踪后续记录。'
}

const detectDispositionMap: Record<RiskLevel, string> = {
  high: '建议立即干预',
  medium: '建议人工复核',
  low: '建议持续观察'
}

const historyRecommendationMap: Record<RiskLevel, string> = {
  high: '建议优先通知监护人并尽快复核该条历史记录。',
  medium: '建议结合画像与历史趋势继续复核该条记录。',
  low: '建议保留该条记录并持续观察后续变化。'
}

const historyFollowUpActionMap: Record<RiskLevel, string> = {
  high: '立即前往监护页处理通知链路。',
  medium: '前往画像页确认当前干预配置。',
  low: '继续留档观察并等待更多记录。'
}

const historyAdviceMap: Record<RiskLevel, string[]> = {
  high: ['优先通知监护人', '尽快人工复核该条记录'],
  medium: ['结合画像继续复核', '观察后续历史趋势'],
  low: ['保留记录留档', '持续观察后续变化']
}

const historyAggregateRecommendationMap: Record<RiskLevel, string> = {
  high: '建议优先通知监护人并结合画像配置做进一步干预。',
  medium: '建议结合画像和历史趋势继续复核，必要时升级处理。',
  low: '建议保持观察并继续累积历史记录，暂不升级干预。'
}

const historyAggregateFollowUpActionMap: Record<RiskLevel, string> = {
  high: '立即查看监护页并确认通知策略。',
  medium: '优先前往画像页确认干预配置。',
  low: '可先返回历史页继续观察更多记录。'
}

const historyAggregateDispositionMap: Record<RiskLevel, string> = {
  high: '建议重点处理',
  medium: '建议继续复核',
  low: '建议观察趋势'
}

const historyAggregateAdviceMap: Record<RiskLevel, string[]> = {
  high: ['立即通知监护人', '结合画像配置做进一步干预'],
  medium: ['结合画像与历史趋势继续复核', '必要时升级处理'],
  low: ['继续观察历史趋势', '暂不升级干预']
}

export function buildDetectReportContext(result: AnalyzeResult, sourceLabel = '检测结果生成'): ReportContext {
  return {
    source: 'detect',
    summary: `本次识别为${result.risk_level}，风险分 ${result.risk_score}。`,
    risk: result.risk_level,
    score: String(result.risk_score),
    recommendation: result.advice[0] || detectRecommendationMap[result.risk_level],
    sourceLabel,
    generatedAt: '刚刚生成',
    followUpAction: detectFollowUpActionMap[result.risk_level],
    evidenceSummary: result.evidence.length ? `已提取 ${result.evidence.length} 条风险证据。` : '当前暂无结构化证据摘要。',
    disposition: detectDispositionMap[result.risk_level],
    riskTags: result.scam_types.length ? result.scam_types : [result.risk_level],
    evidenceList: result.evidence.length ? result.evidence : ['当前暂无明确证据列表'],
    adviceList: result.advice.length ? result.advice : ['当前暂无具体建议列表']
  }
}

export function buildHistoryAggregateReportContext(input: HistoryAggregateReportInput): ReportContext {
  return {
    source: 'history',
    summary: input.summary,
    risk: input.risk,
    score: String(input.score ?? '待补充'),
    recommendation: historyAggregateRecommendationMap[input.risk],
    sourceLabel: input.sourceLabel || '历史记录生成',
    generatedAt: input.generatedAt || '来自历史页操作',
    followUpAction: historyAggregateFollowUpActionMap[input.risk],
    evidenceSummary: input.evidenceSummary || '当前使用的是历史页聚合摘要。',
    disposition: historyAggregateDispositionMap[input.risk],
    riskTags: input.riskTags?.length ? input.riskTags : [input.risk, `风险分 ${String(input.score ?? '待补充')}`],
    evidenceList: input.evidenceList?.length ? input.evidenceList : ['当前暂无单条历史证据，使用的是聚合摘要'],
    adviceList: historyAggregateAdviceMap[input.risk]
  }
}

export function buildHistoryItemReportContext(item: HistoryItem, sourceLabel = '历史单条记录生成'): ReportContext {
  return {
    source: 'history',
    summary: `历史记录报告：${item.text}`,
    risk: item.risk,
    score: String(item.score),
    recommendation: historyRecommendationMap[item.risk],
    sourceLabel,
    generatedAt: '来自历史记录项操作',
    followUpAction: historyFollowUpActionMap[item.risk],
    evidenceSummary: `当前报告基于单条历史记录：${item.text}`,
    disposition: item.risk === 'high' ? '建议重点干预' : item.risk === 'medium' ? '建议继续复核' : '建议持续观察',
    riskTags: [item.risk, `风险分 ${item.score}`, '历史单条记录'],
    evidenceList: [item.text],
    adviceList: historyAdviceMap[item.risk]
  }
}
