import { createContext, useContext } from 'react'
import type { AnalyzeResult } from '../../../shared/types/analysis'
import type { ReportContext } from '../../../shared/types/report'

type AppSection = 'detect' | 'history' | 'report' | 'profile' | 'guardian' | 'chat'

type ReportContextStoreValue = {
  reportContext: ReportContext | null
  setReportContext: (context: ReportContext | null) => void
  latestAnalysis: AnalyzeResult | null
  setLatestAnalysis: (context: AnalyzeResult | null) => void
  openReport: () => void
  navigateToSection: (section: AppSection) => void
}

export const ReportContextStore = createContext<ReportContextStoreValue>({
  reportContext: null,
  setReportContext: () => undefined,
  latestAnalysis: null,
  setLatestAnalysis: () => undefined,
  openReport: () => undefined,
  navigateToSection: () => undefined
})

export function useReportContextStore() {
  return useContext(ReportContextStore)
}
