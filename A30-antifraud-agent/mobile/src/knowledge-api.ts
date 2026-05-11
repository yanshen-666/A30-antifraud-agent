import { API_ENDPOINTS } from '../../shared/api/endpoints'
import { get } from './api-client'

export interface KnowledgeStats {
  total_cases?: number
  original_cases?: number
  sogou_cases?: number
}

export function getKnowledgeStats() {
  return get<KnowledgeStats>(API_ENDPOINTS.knowledgeStats)
}
