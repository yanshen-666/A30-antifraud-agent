import { API_ENDPOINTS } from '../../shared/api/endpoints'
import type { HistoryItem, StatsResult } from '../../shared/types/analysis'
import type { Guardian, GuardianInput, NotificationItem, StatusResponse as GuardianStatusResponse } from '../../shared/types/guardian'
import type { ProfileInput, StatusResponse, UserProfile } from '../../shared/types/profile'
import type { ReportData } from '../../shared/types/report'
import { del, get, post, put } from './api-client'

export function getHistory() {
  return get<HistoryItem[]>(API_ENDPOINTS.history)
}

export function getStats() {
  return get<StatsResult>(API_ENDPOINTS.stats)
}

export function getReport(days = 7) {
  return get<ReportData>(API_ENDPOINTS.report, { days })
}

export function getCurrentProfile() {
  return get<UserProfile | null>(API_ENDPOINTS.profile)
}

export function getProfiles() {
  return get<UserProfile[]>(API_ENDPOINTS.profiles)
}

export function createProfile(values: ProfileInput) {
  return post<StatusResponse>(API_ENDPOINTS.profile, values)
}

export function switchProfile(profileId: number) {
  return post<StatusResponse>(API_ENDPOINTS.profileSwitch, { profile_id: profileId })
}

export function deleteProfile(profileId: number) {
  return del<StatusResponse>(`${API_ENDPOINTS.profile}/${profileId}`)
}

export function getGuardians() {
  return get<Guardian[]>(API_ENDPOINTS.guardians)
}

export function getNotifications() {
  return get<NotificationItem[]>(API_ENDPOINTS.notifications)
}

export function createGuardian(values: GuardianInput) {
  return post<GuardianStatusResponse>(API_ENDPOINTS.guardian, {
    name: values.name,
    phone: values.phone,
    notify_level: values.level
  })
}

export function updateGuardianLevel(guardianId: number, level: string) {
  return put<GuardianStatusResponse>(`${API_ENDPOINTS.guardian}/${guardianId}`, {
    notify_level: level
  })
}
