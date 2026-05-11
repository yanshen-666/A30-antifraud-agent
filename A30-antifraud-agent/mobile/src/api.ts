import { API_ENDPOINTS } from '../../shared/api/endpoints'
import type { AnalyzeResult } from '../../shared/types/analysis'
import { post, postForm } from './api-client'

export function analyzeText(text: string) {
  return post<AnalyzeResult>(API_ENDPOINTS.analyzeText, { text })
}

export function analyzeImage(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return postForm<AnalyzeResult>(API_ENDPOINTS.analyzeImage, formData)
}

export function analyzeAudio(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return postForm<AnalyzeResult>(API_ENDPOINTS.analyzeAudio, formData)
}

export function analyzeVideo(file: File) {
  const formData = new FormData()
  formData.append('file', file)
  return postForm<AnalyzeResult>(API_ENDPOINTS.analyzeVideo, formData)
}
