import { API_ENDPOINTS } from '../../../shared/api/endpoints'
import type { ChatContextPayload, ChatMessage, ChatReply, ChatSession, CreateSessionResponse, SessionActionResponse } from '../../../shared/types/chat'
import { del, get, post } from './client'

export function getSessions(userId: string) {
  return get<ChatSession[]>(`${API_ENDPOINTS.chat}/sessions/${userId}`)
}

export function createSession(userId: string, title: string) {
  return post<CreateSessionResponse>(API_ENDPOINTS.chatSession, { user_id: userId, title })
}

export function getSessionMessages(sessionId: number) {
  return get<ChatMessage[]>(`${API_ENDPOINTS.chatSession}/${sessionId}/messages`)
}

export function saveSessionMessage(sessionId: number, message: ChatMessage) {
  return post<{ status: string }>(`${API_ENDPOINTS.chatSession}/${sessionId}/message`, {
    role: message.role,
    content: message.content,
    message_type: message.type || 'text',
    file_name: message.file_name,
    file_url: message.file_url
  })
}

export function sendChatMessage(userId: string, message: string, context?: ChatContextPayload) {
  return post<ChatReply>(API_ENDPOINTS.chat, { user_id: userId, message, context })
}

export function clearChat(userId: string) {
  return del<{ status: string }>(`${API_ENDPOINTS.chat}/${userId}`)
}

export function deleteSession(sessionId: number) {
  return del<SessionActionResponse>(`${API_ENDPOINTS.chatSession}/${sessionId}`)
}

export function clearSessionMessages(sessionId: number) {
  return del<SessionActionResponse>(`${API_ENDPOINTS.chatSession}/${sessionId}/messages`)
}
