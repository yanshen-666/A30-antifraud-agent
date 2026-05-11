import { API_ENDPOINTS } from '../../../shared/api/endpoints'
import type { AnalyzeResult, HistoryItem, StatsResult } from '../../../shared/types/analysis'
import { get, post } from './client'

const ANALYZE_TEXT_FILE_ENDPOINT = API_ENDPOINTS.analyzeTextFile || '/api/analyze/text-file'

export function analyzeText(text: string) {
  return post<AnalyzeResult>(API_ENDPOINTS.analyzeText, { text })
}

export function analyzeTextFile(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return post<AnalyzeResult>(ANALYZE_TEXT_FILE_ENDPOINT, formData)
}

export function analyzeImage(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return post<AnalyzeResult>(API_ENDPOINTS.analyzeImage, formData)
}

export function analyzeAudio(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return post<AnalyzeResult>(API_ENDPOINTS.analyzeAudio, formData)
}

export function analyzeVideo(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return post<AnalyzeResult>(API_ENDPOINTS.analyzeVideo, formData)
}

export function getHistory() {
  return get<HistoryItem[]>(API_ENDPOINTS.history)
}

export function getStats() {
  return get<StatsResult>(API_ENDPOINTS.stats)
}
