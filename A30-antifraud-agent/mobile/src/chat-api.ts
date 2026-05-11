import { API_ENDPOINTS } from '../../shared/api/endpoints'
import type { ChatMessage, ChatReply, ChatSession, CreateSessionResponse } from '../../shared/types/chat'
import { get, post } from './api-client'

export function getSessions(userId: string) {
  return get<ChatSession[]>(API_ENDPOINTS.chatSession, { user_id: userId })
}

export function createSession(userId: string, title: string) {
  return post<CreateSessionResponse>(API_ENDPOINTS.chatSession, { user_id: userId, title })
}

export function getSessionMessages(sessionId: number) {
  return get<ChatMessage[]>(`${API_ENDPOINTS.chatSession}/${sessionId}`)
}

export function saveSessionMessage(sessionId: number, message: ChatMessage) {
  return post<{ status: string }>(`${API_ENDPOINTS.chatSession}/${sessionId}/message`, message)
}

export function sendChatMessage(userId: string, message: string) {
  return post<ChatReply>(API_ENDPOINTS.chat, { user_id: userId, message })
}
