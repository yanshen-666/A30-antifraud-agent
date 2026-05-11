export interface AccountUser {
  id: number
  display_name: string
  avatar_url: string | null
  phone: string | null
  phone_masked: string | null
  auth_provider: 'guest' | 'wechat'
  guest_id: string | null
  wechat_openid: string | null
  wechat_unionid: string | null
  created_at?: string
  updated_at?: string
}

export interface GuestLoginRequest {
  device_id?: string
  display_name?: string
}

export interface WechatLoginRequest {
  code: string
  display_name?: string
  avatar_url?: string | null
}

export interface UpdateAccountRequest {
  display_name: string
  avatar_url?: string | null
}

export interface AuthSessionPayload {
  token: string
  expires_at?: string | null
  user: AccountUser
}
