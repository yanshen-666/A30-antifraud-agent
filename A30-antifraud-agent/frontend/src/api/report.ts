import { API_ENDPOINTS } from '../../../shared/api/endpoints'
import type { ReportData } from '../../../shared/types/report'
import { get } from './client'

export function getReport(days = 7) {
  return get<ReportData>(API_ENDPOINTS.report, { days })
}
