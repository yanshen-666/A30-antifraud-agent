import type { AnalyzeResult } from '../../shared/types/analysis'

export const detectModes = [
  { key: 'text', label: '文本' },
  { key: 'image', label: '图片' },
  { key: 'audio', label: '音频' },
  { key: 'video', label: '视频' }
] as const

export type DetectMode = typeof detectModes[number]['key']

export interface DetectState {
  mode: DetectMode
  text: string
  selectedFile: File | null
  loading: boolean
  errorMessage: string
  result: AnalyzeResult | null
}
