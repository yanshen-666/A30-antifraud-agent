export interface ChatSession {
  id: number
  title: string
  updated_at: string
}

export interface ChatMessage {
  role: 'user' | 'assistant'
  content: string
  type?: 'text' | 'image' | 'audio' | 'video' | 'analysis'
  file_name?: string
  file_url?: string
  metadata?: unknown
}

export interface ChatContextPayload {
  latest_analysis?: unknown
  latest_transcription?: string
  latest_audio_filename?: string
}

export interface ChatReply {
  response: string
}

export interface CreateSessionResponse {
  status: string
  session_id: number
}

export interface SessionActionResponse {
  deleted?: boolean
  cleared?: boolean
}
