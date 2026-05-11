import type { AuthSessionPayload, GuestLoginRequest, UpdateAccountRequest, WechatLoginRequest } from '../../../shared/types/account'
import { API_ENDPOINTS } from '../../../shared/api/endpoints'
import { get, post, put } from './client'

export function loginGuest(values: GuestLoginRequest) {
  return post<AuthSessionPayload>(API_ENDPOINTS.authGuest, values)
}

export function loginWechat(values: WechatLoginRequest) {
  return post<AuthSessionPayload>(API_ENDPOINTS.authWechatLogin, values)
}

export function getAccountMe() {
  return get<AuthSessionPayload['user']>(API_ENDPOINTS.accountMe)
}

export function updateAccountMe(values: UpdateAccountRequest) {
  return put<AuthSessionPayload['user']>(API_ENDPOINTS.accountMe, values)
}

export function logoutAccount() {
  return post<{ status?: string }>(API_ENDPOINTS.authLogout)
}
