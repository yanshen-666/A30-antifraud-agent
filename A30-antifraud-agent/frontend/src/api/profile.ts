import { API_ENDPOINTS } from '../../../shared/api/endpoints'
import type { ProfileInput, StatusResponse, UserProfile } from '../../../shared/types/profile'
import { del, get, post } from './client'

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
