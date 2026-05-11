import { useState, useRef, useEffect, useMemo } from 'react'
import { Alert, Button, Input, Upload, message, Avatar, Typography, Space, Tag, Popconfirm } from 'antd'
import { SendOutlined, FileImageOutlined, AudioOutlined, RobotOutlined, UserOutlined, SafetyOutlined, VideoCameraOutlined, FileTextOutlined, PlusOutlined, DeleteOutlined, ClearOutlined } from '@ant-design/icons'
import { analyzeAudio, analyzeImage, analyzeText, analyzeTextFile, analyzeVideo } from '../api/analysis'
import { createSession, deleteSession, clearSessionMessages, getSessionMessages, getSessions, saveSessionMessage, sendChatMessage as sendChatRequest } from '../api/chat'
import type { AnalyzeResult } from '../../../shared/types/analysis'
import type { ChatContextPayload, ChatMessage, ChatSession } from '../../../shared/types/chat'
import FeedbackState from './FeedbackState'
import { useReportContextStore } from './report-context'

const { TextArea } = Input
const { Text } = Typography

interface ChatProps {
  isDark: boolean
}

type RequestError = Error & {
  status?: number
  data?: {
    detail?: string
    error_type?: string
  } | null
}

export default function Chat({ isDark }: ChatProps) {
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [sessions, setSessions] = useState<ChatSession[]>([])
  const [currentSession, setCurrentSession] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [sessionsLoading, setSessionsLoading] = useState(false)
  const [sessionsError, setSessionsError] = useState('')
  const [messagesError, setMessagesError] = useState('')
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const userIdRef = useRef(`user_${Math.random().toString(36).slice(2, 11)}`)
  const userId = userIdRef.current
  const { latestAnalysis, setLatestAnalysis } = useReportContextStore()

  useEffect(() => {
    void loadSessions()
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const buildChatContext = useMemo<ChatContextPayload | undefined>(() => {
    if (!latestAnalysis) {
      return undefined
    }

    return {
      latest_analysis: latestAnalysis,
      latest_transcription: latestAnalysis.transcription,
      latest_audio_filename: latestAnalysis.audio_filename
    }
  }, [latestAnalysis])

  const getRequestErrorMessage = (error: unknown, fallback: string) => {
    const requestError = error as RequestError
    return requestError?.data?.detail || requestError?.message || fallback
  }

  const loadSessions = async () => {
    setSessionsError('')
    try {
      const data = await getSessions(userId)
      setSessions(data)
      if (data.length === 0) {
        await createNewSession()
      } else if (!currentSession) {
        await loadSession(data[0].id)
      }
    } catch (e) {
      console.error('加载会话失败', e)
      setSessions([])
      setMessages([])
      setSessionsError('会话加载失败，请确认后端是否已启动。')
    } finally {
      setSessionsLoading(false)
    }
  }

  const createNewSession = async () => {
    setSessionsError('')
    try {
      const data = await createSession(userId, '新对话')
      setCurrentSession(data.session_id)
      setMessages([])
      await loadSessions()
    } catch (e) {
      setSessionsError('创建会话失败，请稍后重试。')
      message.error('创建会话失败')
    }
  }

  const loadSession = async (sessionId: number) => {
    setMessages([])
    setCurrentSession(sessionId)
    setMessagesError('')
    try {
      const data = await getSessionMessages(sessionId)
      setMessages(data)
    } catch (e) {
      console.error('加载消息失败', e)
      setMessages([])
      setMessagesError('消息加载失败，请稍后重试。')
    }
  }

  const handleDeleteSession = async (sessionId: number) => {
    try {
      await deleteSession(sessionId)
      message.success('对话已删除')
      if (currentSession === sessionId) {
        setCurrentSession(null)
        setMessages([])
      }
      await loadSessions()
    } catch (e) {
      setSessionsError('删除会话失败，请稍后重试。')
      message.error('删除会话失败')
    }
  }

  const handleClearCurrentSession = async () => {
    if (!currentSession) return
    try {
      await clearSessionMessages(currentSession)
      setMessages([])
      message.success('已清空当前对话记录')
      await loadSessions()
    } catch (e) {
      setMessagesError('清空对话失败，请稍后重试。')
      message.error('清空对话失败')
    }
  }

  const saveMessageToDB = async (sessionId: number, msg: ChatMessage) => {
    try {
      await saveSessionMessage(sessionId, msg)
    } catch (e) {
      console.error('保存消息失败')
    }
  }

  const buildAnalysisContent = (title: string, result: AnalyzeResult, extras: string[] = []) => {
    const sections = extras.filter(Boolean)

    if (result.summary) {
      sections.push(`**综合结论：** ${result.summary}`)
    }

    sections.push(`**风险等级：** ${getRiskTag(result.risk_level)}`)
    sections.push(`**风险分数：** ${result.risk_score}/100`)

    if (result.scam_types?.length) {
      sections.push(`**诈骗类型：** ${result.scam_types.join('、')}`)
    }

    if (result.evidence?.length) {
      sections.push(`**关键证据：**\n${result.evidence.map((item) => `• ${item}`).join('\n')}`)
    }

    if (result.suggested_actions?.length) {
      sections.push(`**建议动作：**\n${result.suggested_actions.map((item) => `✓ ${item}`).join('\n')}`)
    } else if (result.advice?.length) {
      sections.push(`**防范建议：**\n${result.advice.map((item) => `✓ ${item}`).join('\n')}`)
    }

    if (result.reasoning) {
      sections.push(`**分析过程：** ${result.reasoning}`)
    }

    if (result.guardian_recommendation !== undefined) {
      sections.push(`**监护联动建议：** ${result.guardian_recommendation ? '建议立即通知监护人' : '当前可先人工复核'}`)
    }

    if (result.report_recommendation !== undefined) {
      sections.push(`**报告建议：** ${result.report_recommendation ? '建议生成正式报告' : '可暂不生成报告'}`)
    }

    return `${title}\n\n${sections.join('\n\n')}`
  }

  const appendAnalysisMessage = (sessionId: number, content: string, result: AnalyzeResult) => {
    const nextMessage: ChatMessage = {
      role: 'assistant',
      content,
      type: 'analysis',
      metadata: result
    }
    setMessages((prev) => [...prev, nextMessage])
    void saveMessageToDB(sessionId, nextMessage)
  }

  const sendChatMessage = async () => {
    const sessionId = currentSession
    if (!input.trim() || !sessionId) return

    const userMsg: ChatMessage = { role: 'user', content: input, type: 'text' }
    setMessages((prev) => [...prev, userMsg])
    void saveMessageToDB(sessionId, userMsg)
    setInput('')
    setLoading(true)
    setMessagesError('')

    try {
      const data = await sendChatRequest(userId, input, buildChatContext)
      const aiMsg: ChatMessage = {
        role: 'assistant',
        content: data.response,
        type: 'text'
      }
      setMessages((prev) => [...prev, aiMsg])
      void saveMessageToDB(sessionId, aiMsg)
    } catch (e) {
      setMessagesError('发送失败，请稍后重试。')
      message.error('发送失败')
    } finally {
      setLoading(false)
    }
  }

  const quickAnalyze = async () => {
    const sessionId = currentSession
    if (!input.trim() || !sessionId) return

    const userMsg: ChatMessage = { role: 'user', content: input, type: 'text' }
    setMessages((prev) => [...prev, userMsg])
    void saveMessageToDB(sessionId, userMsg)
    const textToAnalyze = input
    setInput('')
    setLoading(true)
    setMessagesError('')

    try {
      const result = await analyzeText(textToAnalyze)
      const content = buildAnalysisContent('🔍 **风险分析结果**', result)
      appendAnalysisMessage(sessionId, content, result)
      setLatestAnalysis(result)

      if (result.risk_level === 'high') {
        message.error('🚨 高风险警报！请立即停止操作！', 5)
      } else if (result.risk_level === 'medium') {
        message.warning('⚠️ 中风险提示，请保持警惕', 3)
      } else {
        message.success('✅ 暂无明显风险', 2)
      }
    } catch (e) {
      setMessagesError('分析失败，请稍后重试。')
      message.error('分析失败')
    } finally {
      setLoading(false)
    }
  }

  const handleImageUpload = async (file: File) => {
    const sessionId = currentSession
    if (!sessionId) return false

    const fileUrl = URL.createObjectURL(file)
    const userMsg: ChatMessage = {
      role: 'user',
      content: `[图片] ${file.name}`,
      type: 'image',
      file_name: file.name,
      file_url: fileUrl
    }
    setMessages((prev) => [...prev, userMsg])
    void saveMessageToDB(sessionId, userMsg)
    setLoading(true)
    setMessagesError('')

    try {
      const result = await analyzeImage(file)
      const extras = result.extracted_text
        ? [`**识别文字：** ${result.extracted_text.substring(0, 200)}${result.extracted_text.length > 200 ? '...' : ''}`]
        : []
      appendAnalysisMessage(sessionId, buildAnalysisContent('🖼️ **图片分析结果**', result, extras), result)
      setLatestAnalysis(result)
    } catch (e) {
      const detail = getRequestErrorMessage(e, '图片分析失败，请稍后重试。')
      setMessagesError(`图片分析失败：${detail}`)
      message.error('图片分析失败')
    } finally {
      setLoading(false)
    }
    return false
  }

  const handleAudioUpload = async (file: File) => {
    const sessionId = currentSession
    if (!sessionId) return false

    const fileUrl = URL.createObjectURL(file)
    const userMsg: ChatMessage = {
      role: 'user',
      content: `[音频] ${file.name}`,
      type: 'audio',
      file_name: file.name,
      file_url: fileUrl
    }
    setMessages((prev) => [...prev, userMsg])
    void saveMessageToDB(sessionId, userMsg)
    setLoading(true)
    setMessagesError('')

    try {
      const result = await analyzeAudio(file)
      const transcription = result.transcription?.trim() || result.extracted_text?.trim() || '当前未返回转写文本，请检查 ASR 配置或后端日志。'
      const extras = [
        `**音频文件：** ${result.audio_filename || file.name}`,
        `**语音转写：** ${transcription}`,
        `**转写置信度：** ${typeof result.confidence === 'number' ? `${Math.round((result.confidence <= 1 ? result.confidence * 100 : result.confidence))}%` : '--'}`,
        `**ASR 引擎：** ${result.asr_provider || '未返回'}`
      ]
      appendAnalysisMessage(sessionId, buildAnalysisContent('🎤 **语音分析结果**', result, extras), result)
      setLatestAnalysis(result)
    } catch (e) {
      setMessagesError('音频分析失败，请稍后重试。')
      message.error('音频分析失败')
    } finally {
      setLoading(false)
    }
    return false
  }

  const handleVideoUpload = async (file: File) => {
    const sessionId = currentSession
    if (!sessionId) return false

    const fileUrl = URL.createObjectURL(file)
    const userMsg: ChatMessage = {
      role: 'user',
      content: `[视频] ${file.name}`,
      type: 'video',
      file_name: file.name,
      file_url: fileUrl
    }
    setMessages((prev) => [...prev, userMsg])
    void saveMessageToDB(sessionId, userMsg)
    setLoading(true)
    setMessagesError('')

    try {
      const result = await analyzeVideo(file)
      appendAnalysisMessage(sessionId, buildAnalysisContent('🎬 **视频分析结果**', result), result)
      setLatestAnalysis(result)
    } catch (e) {
      setMessagesError('视频分析失败，请稍后重试。')
      message.error('视频分析失败')
    } finally {
      setLoading(false)
    }
    return false
  }

  const handleTextFileUpload = async (file: File) => {
    const sessionId = currentSession
    if (!sessionId) return false

    const userMsg: ChatMessage = { role: 'user', content: `[文本文件] ${file.name}`, type: 'text' }
    setMessages((prev) => [...prev, userMsg])
    void saveMessageToDB(sessionId, userMsg)
    setLoading(true)
    setMessagesError('')

    try {
      const result = await analyzeTextFile(file)
      const extras = [
        `**文件名称：** ${result.uploaded_filename || file.name}`,
        result.extracted_text
          ? `**提取内容摘要：** ${result.extracted_text.substring(0, 220)}${result.extracted_text.length > 220 ? '...' : ''}`
          : ''
      ]
      appendAnalysisMessage(sessionId, buildAnalysisContent('📄 **文本文件分析结果**', result, extras), result)
      setLatestAnalysis(result)
    } catch (e) {
      const detail = getRequestErrorMessage(e, '文件分析失败，请稍后重试。')
      setMessagesError(`文件分析失败：${detail}`)
      message.error('分析失败')
    } finally {
      setLoading(false)
    }
    return false
  }

  const getRiskTag = (level: string) => {
    const colors: Record<string, string> = {
      high: '🔴 高风险',
      medium: '🟡 中风险',
      low: '🟢 低风险'
    }
    return colors[level] || level
  }

  const renderMessage = (msg: ChatMessage) => {
    if (msg.type === 'analysis') {
      return (
        <div style={{
          background: isDark ? 'rgba(15, 25, 50, 0.9)' : '#f6ffed',
          border: `1px solid ${isDark ? '#52c41a' : '#b7eb8f'}`,
          borderRadius: 8,
          padding: 12
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
            <SafetyOutlined style={{ color: '#52c41a' }} />
            <Text strong style={{ color: isDark ? '#f8fafc' : '#166534' }}>反诈分析</Text>
          </div>
          <Text style={{ color: isDark ? '#e2e8f0' : '#0f172a', whiteSpace: 'pre-wrap' }}>
            {msg.content}
          </Text>
        </div>
      )
    }

    if (msg.file_url) {
      return (
        <div>
          {msg.type === 'image' && <img src={msg.file_url} alt={msg.file_name} style={{ maxWidth: 200, borderRadius: 8, marginBottom: 8 }} />}
          {msg.type === 'audio' && <audio src={msg.file_url} controls style={{ marginBottom: 8 }} />}
          {msg.type === 'video' && <video src={msg.file_url} controls style={{ maxWidth: 300, borderRadius: 8, marginBottom: 8 }} />}
          <Text style={{ color: msg.role === 'user' ? '#fff' : (isDark ? '#e2e8f0' : '#0f172a'), display: 'block' }}>{msg.content}</Text>
        </div>
      )
    }

    return <Text style={{ color: msg.role === 'user' ? '#fff' : (isDark ? '#e2e8f0' : '#0f172a'), whiteSpace: 'pre-wrap' }}>{msg.content}</Text>
  }

  const bgColor = isDark ? '#07111f' : '#f3f7ff'
  const inputBg = isDark ? 'rgba(11, 18, 32, 0.88)' : '#fff'
  const borderColor = isDark ? 'rgba(96, 165, 250, 0.18)' : '#d9d9d9'
  const analysisModeText = loading ? '分析处理中' : '支持文本、图片、音频、视频统一研判'
  const currentSessionTitle = sessions.find((item) => item.id === currentSession)?.title || '当前会话'

  return (
    <div className="page-shell chat-workspace-shell" style={{ padding: 0 }}>
      <div className="page-hero chat-workspace-hero" style={{ marginBottom: 20 }}>
        <div>
          <span className="status-pill info" style={{ marginBottom: 16 }}>AI 风险分析台 · 对话协同与多模态研判</span>
          <h1 className="page-hero-title">实时分析可疑内容，沉淀清晰处置依据</h1>
          <p className="page-hero-subtitle">
            通过对话提问、上传文本、图片、音频或视频，快速获得风险判断、关键证据和防范建议，让分析过程更清晰、结果更可信。
          </p>
          <Space wrap size={10} style={{ marginTop: 18 }}>
            <Tag color="blue">对话问答</Tag>
            <Tag color="cyan">多模态上传</Tag>
            <Tag color="purple">风险研判</Tag>
            <Tag color="green">会话留痕</Tag>
          </Space>
        </div>
        <div className="page-hero-side">
          <span className={`status-pill ${loading ? 'warning' : 'success'}`}>{analysisModeText}</span>
          <div style={{ display: 'grid', gap: 10, textAlign: 'right' }}>
            <div className="section-desc">当前会话：{currentSessionTitle}</div>
            <div className="section-desc">会话数量：{sessions.length}</div>
            <div className="section-desc">当前消息：{messages.length}</div>
          </div>
        </div>
      </div>

      <div className="chat-workspace-layout">
        <div className="chat-session-panel" style={{ borderColor }}>
          <div className="chat-panel-header" style={{ borderBottom: `1px solid ${borderColor}` }}>
            <div>
              <div className="section-title" style={{ fontSize: 18 }}>会话中心</div>
              <div className="section-desc">沉淀不同案例的分析上下文与处理记录。</div>
            </div>
            <Button type="primary" icon={<PlusOutlined />} onClick={createNewSession}>
              新建对话
            </Button>
          </div>
          <div style={{ padding: 16, paddingTop: 0 }}>
            <FeedbackState error={sessionsError} variant="compact" />
          </div>
          <div className="chat-session-list">
            {sessionsLoading ? (
              <div style={{ padding: 16 }}><Text type="secondary">会话加载中...</Text></div>
            ) : sessions.length === 0 ? (
              <FeedbackState empty={sessions.length === 0} emptyDescription="暂无会话" />
            ) : (
              sessions.map((item) => (
                <div
                  key={item.id}
                  style={{
                    position: 'relative',
                    padding: 12,
                    borderRadius: 18,
                    border: `1px solid ${currentSession === item.id ? '#93c5fd' : borderColor}`,
                    background: currentSession === item.id ? 'rgba(219, 234, 254, 0.55)' : 'rgba(255,255,255,0.78)',
                    marginBottom: 12
                  }}
                >
                  <button
                    type="button"
                    className={`chat-session-item ${currentSession === item.id ? 'active' : ''}`}
                    onClick={() => loadSession(item.id)}
                    style={{ width: '100%', textAlign: 'left' }}
                  >
                    <Text style={{ fontSize: 14, color: isDark ? '#e2e8f0' : '#0f172a' }} ellipsis>
                      {item.title}
                    </Text>
                    <Text style={{ fontSize: 12, color: '#94a3b8', display: 'block', marginTop: 6 }}>
                      {new Date(item.updated_at).toLocaleDateString()}
                    </Text>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="chat-main-panel" style={{ borderColor, background: inputBg }}>
          <div className="chat-panel-header" style={{ borderBottom: `1px solid ${borderColor}` }}>
            <div>
              <div className="section-title" style={{ fontSize: 18 }}>AI 研判对话区</div>
              <div className="section-desc">支持直接提问，也支持上传文本、图片、音频、视频进入分析。</div>
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'flex-end', gap: 8 }}>
              <Tag color="blue">实时交互</Tag>
              <Tag color="purple">分析结果结构化输出</Tag>
              {latestAnalysis?.transcription && <Tag color="cyan">已接入最近音频上下文</Tag>}
              {currentSession && (
                <>
                  <Popconfirm title="确认删除当前对话？" onConfirm={() => handleDeleteSession(currentSession)} okText="删除" cancelText="取消">
                    <Button icon={<DeleteOutlined />} danger type="default" size="large">
                      删除当前对话
                    </Button>
                  </Popconfirm>
                  <Popconfirm title="确认清空当前对话记录？" onConfirm={handleClearCurrentSession} okText="清空" cancelText="取消">
                    <Button icon={<ClearOutlined />} danger type="primary" size="large">
                      清空当前对话记录
                    </Button>
                  </Popconfirm>
                </>
              )}
            </div>
          </div>

          <div className="chat-message-stream" style={{ background: bgColor }}>
            <FeedbackState error={messagesError} variant="compact" />
            {messages.length === 0 ? (
              <FeedbackState empty emptyDescription="发送消息或上传内容后，将在这里显示会话记录" />
            ) : (
              messages.map((msg, i) => (
                <div key={i} style={{
                  marginBottom: 16,
                  display: 'flex',
                  flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                  alignItems: 'flex-start',
                  gap: 12
                }}>
                  <Avatar
                    icon={msg.role === 'user' ? <UserOutlined /> : <RobotOutlined />}
                    style={{
                      background: msg.role === 'user' ? '#409EFF' : '#52c41a',
                      flexShrink: 0
                    }}
                  />
                  <div style={{
                    maxWidth: '70%',
                    padding: '10px 15px',
                    borderRadius: 16,
                    background: msg.role === 'user' ? '#2563eb' : (isDark ? 'rgba(15, 25, 50, 0.84)' : '#fff'),
                    boxShadow: '0 12px 24px rgba(2,6,23,0.12)',
                    border: `1px solid ${msg.role === 'user' ? 'rgba(96,165,250,0.2)' : borderColor}`
                  }}>
                    {renderMessage(msg)}
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-composer" style={{ background: inputBg, borderTop: `1px solid ${borderColor}` }}>
            <div className="chat-upload-row">
              <Upload beforeUpload={handleTextFileUpload} accept=".txt" showUploadList={false}>
                <Button icon={<FileTextOutlined />}>文本文件</Button>
              </Upload>
              <Upload beforeUpload={handleImageUpload} accept="image/*" showUploadList={false}>
                <Button icon={<FileImageOutlined />}>图片</Button>
              </Upload>
              <Upload beforeUpload={handleAudioUpload} accept="audio/*" showUploadList={false}>
                <Button icon={<AudioOutlined />}>音频</Button>
              </Upload>
              <Upload beforeUpload={handleVideoUpload} accept="video/*" showUploadList={false}>
                <Button icon={<VideoCameraOutlined />}>视频</Button>
              </Upload>
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <TextArea
                value={input}
                onChange={e => setInput(e.target.value)}
                onPressEnter={e => {
                  if (!e.shiftKey) {
                    e.preventDefault()
                    sendChatMessage()
                  }
                }}
                placeholder="输入消息，Enter 发送，Shift + Enter 换行"
                autoSize={{ minRows: 2, maxRows: 6 }}
                style={{ flex: 1 }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <Button type="primary" icon={<SendOutlined />} onClick={sendChatMessage} loading={loading}>
                  发送
                </Button>
                <Button onClick={quickAnalyze} disabled={!input.trim()}>
                  快速分析
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
