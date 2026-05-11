export interface UserProfile {
  id: number
  name: string
  age_group: string
  occupation: string
  risk_preference: string
}

export interface ProfileInput {
  name: string
  age_group: string
  occupation: string
  risk_preference: string
}

export interface StatusResponse {
  status: string
  id?: number
}
