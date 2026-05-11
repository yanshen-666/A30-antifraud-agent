import type { ApiEnvelope } from '../../../shared/types/common'
import { API_BASE_URL } from '../config/env'

type QueryValue = string | number | boolean | null | undefined
export type QueryParams = Record<string, QueryValue>

const AUTH_TOKEN_KEY = 'antifraud_auth_token'

export function getAuthToken() {
  return typeof window === 'undefined' ? '' : window.localStorage.getItem(AUTH_TOKEN_KEY) || ''
}

export function setAuthToken(token: string) {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem(AUTH_TOKEN_KEY, token)
  }
}

export function clearAuthToken() {
  if (typeof window !== 'undefined') {
    window.localStorage.removeItem(AUTH_TOKEN_KEY)
  }
}

function buildUrl(path: string, query?: QueryParams) {
  const url = new URL(path, API_BASE_URL)

  if (query) {
    Object.entries(query).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value))
      }
    })
  }

  return url.toString()
}

async function parseJson<T>(response: Response): Promise<T> {
  const payload = await response.json().catch(() => null)

  if (!response.ok) {
    const message = typeof payload?.message === 'string' ? payload.message : `HTTP ${response.status}`
    const error = new Error(message) as Error & { status?: number; data?: unknown }
    error.status = response.status
    error.data = payload?.data
    throw error
  }

  return payload as T
}

async function requestWithAuth(method: string, path: string, body?: unknown, query?: QueryParams): Promise<Response> {
  const token = getAuthToken()
  const headers: Record<string, string> = {}
  if (!(body instanceof FormData) && body !== undefined) {
    headers['Content-Type'] = 'application/json'
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  return fetch(buildUrl(path, query), {
    method,
    headers: Object.keys(headers).length > 0 ? headers : undefined,
    body: body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body)
  })
}

export async function get<T>(path: string, query?: QueryParams): Promise<T> {
  const response = await requestWithAuth('GET', path, undefined, query)
  return parseJson<ApiEnvelope<T>>(response).then(payload => payload.data)
}

export async function post<T>(path: string, body?: unknown, query?: QueryParams): Promise<T> {
  const response = await requestWithAuth('POST', path, body, query)
  return parseJson<ApiEnvelope<T>>(response).then(payload => payload.data)
}

export async function put<T>(path: string, body?: unknown, query?: QueryParams): Promise<T> {
  const response = await requestWithAuth('PUT', path, body, query)
  return parseJson<ApiEnvelope<T>>(response).then(payload => payload.data)
}

export async function del<T>(path: string, query?: QueryParams): Promise<T> {
  const response = await requestWithAuth('DELETE', path, undefined, query)
  return parseJson<ApiEnvelope<T>>(response).then(payload => payload.data)
}
