import type { ApiEnvelope } from '../../shared/types/common'
import { API_BASE_URL } from './config'

type QueryValue = string | number | boolean | null | undefined

type RequestBody = BodyInit | FormData | null | undefined

const AUTH_TOKEN_KEY = 'antifraud_mobile_auth_token'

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

export type QueryParams = Record<string, QueryValue>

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
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`)
  }

  return response.json()
}

async function request<T>(method: string, path: string, body?: RequestBody, query?: QueryParams): Promise<T> {
  const token = getAuthToken()
  const headers: Record<string, string> = body instanceof FormData || body === undefined || body === null ? {} : { 'Content-Type': 'application/json' }
  if (token) {
    headers.Authorization = `Bearer ${token}`
  }
  const response = await fetch(buildUrl(path, query), {
    method,
    headers: Object.keys(headers).length > 0 ? headers : undefined,
    body: body === undefined ? undefined : body instanceof FormData ? body : body,
  })

  return parseJson<ApiEnvelope<T>>(response).then(payload => payload.data)
}

export async function get<T>(path: string, query?: QueryParams): Promise<T> {
  return request<T>('GET', path, undefined, query)
}

export async function post<T>(path: string, body?: unknown, query?: QueryParams): Promise<T> {
  return request<T>(
    'POST',
    path,
    body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    query
  )
}

export async function put<T>(path: string, body?: unknown, query?: QueryParams): Promise<T> {
  return request<T>(
    'PUT',
    path,
    body === undefined ? undefined : body instanceof FormData ? body : JSON.stringify(body),
    query
  )
}

export async function postForm<T>(path: string, formData: FormData, query?: QueryParams): Promise<T> {
  return post<T>(path, formData, query)
}

export async function del<T>(path: string, query?: QueryParams): Promise<T> {
  return request<T>('DELETE', path, undefined, query)
}
