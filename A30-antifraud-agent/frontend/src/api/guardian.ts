import { API_ENDPOINTS } from '../../../shared/api/endpoints'
import type { Guardian, GuardianInput, NotificationItem, RiskEventItem, StatusResponse } from '../../../shared/types/guardian'
import { del, get, post, put } from './client'

export function getGuardians() {
  return get<Guardian[]>(API_ENDPOINTS.guardians)
}

export function getNotifications() {
  return get<NotificationItem[]>(API_ENDPOINTS.notifications)
}

export function getRiskEvents() {
  return get<RiskEventItem[]>(API_ENDPOINTS.riskEvents)
}

export function createGuardian(values: GuardianInput) {
  return post<StatusResponse>(API_ENDPOINTS.guardian, {
    name: values.name,
    phone: values.phone,
    notify_level: values.level
  })
}

export function updateGuardian(id: number, values: GuardianInput) {
  return put<StatusResponse>(`${API_ENDPOINTS.guardian}/${id}`, {
    name: values.name,
    phone: values.phone,
    notify_level: values.level
  })
}

export function deleteGuardian(id: number) {
  return del<StatusResponse>(`${API_ENDPOINTS.guardian}/${id}`)
}
