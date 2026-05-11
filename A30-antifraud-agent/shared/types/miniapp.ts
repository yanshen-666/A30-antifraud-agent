export interface MiniappClientOptions {
  baseUrl: string
  timeout?: number
  userId?: string
}

export interface MiniappRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
  query?: Record<string, string | number | boolean | null | undefined>
  body?: unknown
  headers?: Record<string, string>
}
