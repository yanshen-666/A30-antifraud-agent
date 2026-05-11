import type { AuthSessionPayload, GuestLoginRequest, UpdateAccountRequest, WechatLoginRequest } from 'shared/types/account'
import { miniappClient } from '../../app'

export function loginGuest(values: GuestLoginRequest) {
  return miniappClient.loginGuest(values.display_name || '小程序用户')
}

export function loginWechat(values: WechatLoginRequest) {
  return miniappClient.loginWechat(values.code, values.display_name, values.avatar_url)
}

export function getAccountMe() {
  return miniappClient.getAccountMe()
}

export function updateAccountMe(values: UpdateAccountRequest) {
  return miniappClient.updateAccountMe(values.display_name, values.avatar_url)
}

export async function logoutAccount() {
  const result = await miniappClient.request<{ status?: string }>('/api/auth/logout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  })
  miniappClient.clearToken()
  return result
}
