export type RiskLevel = 'high' | 'medium' | 'low'

export interface AnalyzeResult {
  risk_level: RiskLevel
  risk_score: number
  scam_types: string[]
  evidence: string[]
  advice: string[]
  reasoning?: string
  extracted_text?: string
  uploaded_filename?: string
  transcription?: string
  confidence?: number
  asr_provider?: string
  audio_duration_seconds?: number
  audio_filename?: string
  transcript_segments?: string[]
  summary?: string
  suggested_actions?: string[]
  guardian_recommendation?: boolean
  report_recommendation?: boolean
  guardian_notified?: unknown
}

export interface HistoryItem {
  time: string
  text: string
  risk: RiskLevel
  score: number
}

export interface StatsResult {
  total: number
  high_risk: number
  medium_risk: number
  safe: number
}
