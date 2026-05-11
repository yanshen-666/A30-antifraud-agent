export interface Guardian {
  id: number
  name: string
  phone: string
  level: string
}

export interface NotificationItem {
  time: string
  guardian_name: string
  message: string
  status: string
  risk_level?: string
  risk_score?: number
}

export interface RiskEventItem {
  id: number
  source: string
  source_filename?: string
  risk_level: string
  risk_score: number
  scam_types: string[]
  evidence: string[]
  advice: string[]
  guardian_notification?: {
    status: string
    notified: NotificationItem[]
  } | null
  created_at: string
}

export interface GuardianInput {
  name: string
  phone: string
  level: string
}

export interface StatusResponse {
  status: string
  id?: number
}
