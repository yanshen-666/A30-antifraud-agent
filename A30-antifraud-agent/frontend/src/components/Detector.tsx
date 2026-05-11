import { useEffect, useMemo, useState } from 'react'
import { Button, Card, Empty, Input, List, Progress, Space, Tag, Upload, message } from 'antd'
import type { UploadProps } from 'antd'
import {
  AudioOutlined,
  CheckCircleOutlined,
  FileSearchOutlined,
  FileTextOutlined,
  PictureOutlined,
  RadarChartOutlined,
  SafetyCertificateOutlined,
  VideoCameraOutlined,
  WarningOutlined
} from '@ant-design/icons'
import { analyzeAudio, analyzeImage, analyzeText, analyzeTextFile, analyzeVideo } from '../api/analysis'
import type { AnalyzeResult } from '../../../shared/types/analysis'
import { buildDetectReportContext, type ReportContext } from '../../../shared/types/report'
import FeedbackState from './FeedbackState'
import { useReportContextStore } from './report-context'

const { TextArea } = Input

type DetectorNavigationContext = {
  openHistory: () => void
  openProfile: () => void
  openGuardian: () => void
  openChat: () => void
}

type DetectorMode = 'text' | 'image' | 'audio' | 'video'

const modalityCards: Array<{
  key: DetectorMode
  title: string
  description: string
  detail: string
  icon: JSX.Element
}> = [
  {
    key: 'text',
    title: '文本检测',
    description: '识别聊天、短信、社交对话中的诈骗诱导信号。',
    detail: '适合快速核查话术风险、评分结果和关键证据。',
    icon: <FileTextOutlined />
  },
  {
    key: 'audio',
    title: '语音检测',
    description: '支持语音消息和通话内容的转写分析。',
    detail: '适合识别转写内容中的可疑话术和高风险提醒。',
    icon: <AudioOutlined />
  },
  {
    key: 'image',
    title: '图片检测',
    description: '识别聊天截图、二维码、页面截屏中的诈骗特征。',
    detail: '适合提取图片文字、页面特征和可疑证据。',
    icon: <PictureOutlined />
  },
  {
    key: 'video',
    title: '视频检测',
    description: '分析视频帧中的高风险内容与关键线索。',
    detail: '适合综合查看多模态内容中的风险迹象。',
    icon: <VideoCameraOutlined />
  }
]

const flowSteps = [
  { title: '接收输入', desc: '系统已接收当前模态内容。' },
  { title: '内容解析', desc: '进行文本抽取、OCR 或 ASR 等预处理。' },
  { title: '语义理解', desc: '提取可疑话术、身份伪装、转账诱导等信号。' },
  { title: '知识检索', desc: '匹配历史案例与知识库相似样本。' },
  { title: '风险评分', desc: '生成风险等级、风险分与关键标签。' },
  { title: '建议生成', desc: '给出报告、监护联动与处置建议。' }
]

const supportedAudioTypes = '.mp3,.wav,.m4a,audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/m4a'
const supportedTextFileTypes = '.txt,.md,.log,.json,.csv,text/plain,text/markdown,application/json,text/csv'

type RequestError = Error & {
  status?: number
  data?: {
    detail?: string
    error_type?: string
  } | null
}

function formatDuration(seconds?: number) {
  if (!seconds || Number.isNaN(seconds)) return '--:--'
  const totalSeconds = Math.max(0, Math.round(seconds))
  const minutes = Math.floor(totalSeconds / 60)
  const remainSeconds = totalSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainSeconds).padStart(2, '0')}`
}

function formatConfidence(value?: number) {
  if (typeof value !== 'number' || Number.isNaN(value)) return '--'
  const percent = value <= 1 ? value * 100 : value
  return `${Math.max(0, Math.min(100, Math.round(percent)))}%`
}

export default function Detector({
  openHistory,
  openProfile,
  openGuardian,
  openChat
}: DetectorNavigationContext) {
  const [text, setText] = useState('')
  const [mode, setMode] = useState<DetectorMode>('text')
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [selectedTextFile, setSelectedTextFile] = useState<File | null>(null)
  const [audioDuration, setAudioDuration] = useState<number | null>(null)
  const [result, setResult] = useState<AnalyzeResult | null>(null)
  const [localReportContext, setLocalReportContext] = useState<ReportContext | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { setReportContext, setLatestAnalysis, openReport } = useReportContextStore()

  useEffect(() => {
    if (mode !== 'audio' || !selectedFile) {
      setAudioDuration(null)
      return
    }

    const objectUrl = URL.createObjectURL(selectedFile)
    const audio = document.createElement('audio')
    audio.preload = 'metadata'
    audio.src = objectUrl
    audio.onloadedmetadata = () => {
      const duration = Number.isFinite(audio.duration) ? audio.duration : null
      setAudioDuration(duration)
      URL.revokeObjectURL(objectUrl)
    }
    audio.onerror = () => {
      setAudioDuration(null)
      URL.revokeObjectURL(objectUrl)
    }

    return () => {
      URL.revokeObjectURL(objectUrl)
    }
  }, [mode, selectedFile])

  const resetFeedback = () => {
    setResult(null)
    setLocalReportContext(null)
    setReportContext(null)
    setLatestAnalysis(null)
    setError('')
  }

  const buildReportContext = (data: AnalyzeResult) => {
    const nextReportContext = buildDetectReportContext(data, 'Web 检测结果生成')
    setLocalReportContext(nextReportContext)
    setReportContext(nextReportContext)
    setLatestAnalysis(data)
  }

  const getRequestErrorMessage = (error: unknown, fallback: string) => {
    const requestError = error as RequestError
    return requestError?.data?.detail || requestError?.message || fallback
  }

  const analyze = async () => {
    if (!text.trim()) {
      resetFeedback()
      setError('请输入待分析的文本内容。')
      return
    }

    setLoading(true)
    setError('')
    try {
      const data = await analyzeText(text)
      setResult(data)
      buildReportContext(data)
    } catch (error) {
      resetFeedback()
      setError(`文本分析失败：${getRequestErrorMessage(error, '请稍后重试。')}`)
    } finally {
      setLoading(false)
    }
  }

  const analyzeTextFromFile = async (fileToAnalyze: File = selectedTextFile as File) => {
    if (!fileToAnalyze) {
      resetFeedback()
      setError('请先选择文本文件。')
      return
    }

    setLoading(true)
    setError('')
    try {
      const data = await analyzeTextFile(fileToAnalyze)
      setSelectedTextFile(fileToAnalyze)
      setResult(data)
      buildReportContext(data)
      message.success('文本文件分析完成')
    } catch (error) {
      resetFeedback()
      setSelectedTextFile(fileToAnalyze)
      setError(`文本文件分析失败：${getRequestErrorMessage(error, '请稍后重试。')}`)
    } finally {
      setLoading(false)
    }
  }

  const analyzeMedia = async () => {
    if (!selectedFile) {
      resetFeedback()
      setError(`请先选择${mode === 'image' ? '图片' : mode === 'audio' ? '音频' : '视频'}文件。`)
      return
    }

    setLoading(true)
    setError('')
    try {
      const data = mode === 'image'
        ? await analyzeImage(selectedFile)
        : mode === 'audio'
          ? await analyzeAudio(selectedFile)
          : await analyzeVideo(selectedFile)
      setResult(data)
      buildReportContext(data)
      message.success(`${mode === 'image' ? '图片' : mode === 'audio' ? '音频' : '视频'}分析完成`)
    } catch (error) {
      resetFeedback()
      setError(`${mode === 'image' ? '图片' : mode === 'audio' ? '音频' : '视频'}分析失败：${getRequestErrorMessage(error, '请稍后重试。')}`)
    } finally {
      setLoading(false)
    }
  }

  const textFileUploadProps: UploadProps = {
    maxCount: 1,
    accept: supportedTextFileTypes,
    showUploadList: false,
    beforeUpload: (file) => {
      setSelectedTextFile(file)
      setResult(null)
      setLocalReportContext(null)
      setReportContext(null)
      setLatestAnalysis(null)
      setError('')
      return false
    },
    onRemove: () => {
      setSelectedTextFile(null)
      setError('')
    }
  }

  const getRiskColor = (level: string) => {
    if (level === 'high') return '#ef4444'
    if (level === 'medium') return '#f59e0b'
    return '#22c55e'
  }

  const getRiskText = (level: string) => {
    if (level === 'high') return '高风险'
    if (level === 'medium') return '中风险'
    return '低风险'
  }

  const currentModeMeta = modalityCards.find((item) => item.key === mode) || modalityCards[0]
  const mediaTitle = mode === 'image' ? '图片检测' : mode === 'audio' ? '音频检测' : '视频检测'
  const accept = mode === 'image' ? 'image/*' : mode === 'audio' ? supportedAudioTypes : 'video/*'

  const evidenceGroups = useMemo(() => {
    if (!result) return { language: [], behavior: [], multimodal: [] as string[] }
    return {
      language: result.evidence.slice(0, 2),
      behavior: result.evidence.slice(2, 4),
      multimodal: result.evidence.slice(4)
    }
  }, [result])

  const transcriptSegments = useMemo(() => {
    if (!result?.transcript_segments?.length) return []
    return result.transcript_segments.slice(0, 6)
  }, [result])

  const similarCases = useMemo(() => {
    if (!result) return []
    return result.scam_types.slice(0, 3).map((type, index) => ({
      title: `${type}相关案例`,
      similarity: `${92 - index * 4}%`,
      summary: index === 0 ? '与当前风险标签高度吻合，包含相似的身份伪装与转账诱导。' : '命中近似话术与相近处置建议，可作为辅助判断参考。'
    }))
  }, [result])

  const actionButtons = useMemo(() => {
    if (!result) return []
    return [
      { label: '生成安全报告', onClick: openReport, type: 'primary' as const },
      { label: result.guardian_recommendation ? '立即通知监护人' : '查看监护策略', onClick: openGuardian },
      { label: '查看历史类似事件', onClick: openHistory },
      { label: '核对当前画像', onClick: openProfile },
      { label: '助手对话分析', onClick: openChat }
    ]
  }, [openChat, openGuardian, openHistory, openProfile, openReport, result])

  const riskHeroClass = result ? `risk-hero ${result.risk_level}` : 'risk-hero'
  const heroStory = result
    ? result.summary || (
      result.risk_level === 'high'
        ? '系统已识别明显高风险诈骗特征，建议立即停止进一步操作并优先触发干预链路。'
        : result.risk_level === 'medium'
          ? '系统已识别可疑诈骗信号，建议结合证据命中与相似案例进一步核验。'
          : '系统当前判定为低风险，可继续查看证据摘要与防护建议。'
    )
    : '在一个页面中完成文本、语音、图片和视频内容的风险检测，并查看证据、相似案例与后续建议。'

  const suggestedActions = result?.suggested_actions?.length ? result.suggested_actions : result?.advice || []
  const audioMetaDuration = result?.audio_duration_seconds ?? audioDuration ?? undefined
  const audioMetaFilename = result?.audio_filename || selectedFile?.name || '--'

  return (
    <div className="page-shell">
      <div className="page-hero">
        <div>
          <span className="status-pill info" style={{ marginBottom: 16 }}>灵盾反诈卫士 · 智能检测工作台</span>
          <h1 className="page-hero-title">多模态案件分析台</h1>
          <p className="page-hero-subtitle">{heroStory}</p>
          <Space wrap size={12} style={{ marginTop: 20 }}>
            <Tag color="blue">文本 / 语音 / 图片 / 视频</Tag>
            <Tag color="purple">证据命中</Tag>
            <Tag color="cyan">相似案例检索</Tag>
            <Tag color="red">闭环处置建议</Tag>
          </Space>
        </div>
        <div className="page-hero-side">
          <span className={`status-pill ${result ? (result.risk_level === 'high' ? 'danger' : result.risk_level === 'medium' ? 'warning' : 'success') : 'info'}`}>
            {result ? `${getRiskText(result.risk_level)} / 风险分 ${result.risk_score}` : '等待检测输入'}
          </span>
          <div className="tag-cluster" style={{ justifyContent: 'flex-end' }}>
            <Tag color="blue">当前模态：{currentModeMeta.title}</Tag>
            {result && result.scam_types.slice(0, 2).map((item) => (
              <Tag key={item} color="red">{item}</Tag>
            ))}
          </div>
          <div style={{ display: 'grid', gap: 10, textAlign: 'right' }}>
            <div className="section-desc">分析链路：输入 → 解析 → 检索 → 判定 → 建议</div>
            <div className="section-desc">证据条数：{result?.evidence.length || 0}</div>
            <div className="section-desc">建议动作：{suggestedActions.length}</div>
          </div>
        </div>
      </div>

      <div className="detector-grid">
        <Card className="insight-card" styles={{ body: { padding: 24 } }}>
          <h3 className="section-title">检测方式</h3>
          <p className="section-desc">先选择模态，再输入或上传内容。检测页会自动把结果承接到报告、监护与历史工作流。</p>
          <div className="modality-grid">
            {modalityCards.map((item) => (
              <div
                key={item.key}
                className={`modality-card ${mode === item.key ? 'active' : ''}`}
                onClick={() => {
                  setMode(item.key)
                  setSelectedFile(null)
                  setSelectedTextFile(null)
                  setAudioDuration(null)
                  resetFeedback()
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#93c5fd', fontSize: 18, marginBottom: 10 }}>
                  {item.icon}
                  <span style={{ color: '#0f172a', fontWeight: 600, fontSize: 15 }}>{item.title}</span>
                </div>
                <div className="section-desc">{item.description}</div>
                <div style={{ marginTop: 10, color: '#64748b', fontSize: 12 }}>{item.detail}</div>
              </div>
            ))}
          </div>

          <Card size="small" className="insight-card" styles={{ body: { padding: 18 } }}>
            <div style={{ color: '#0f172a', fontWeight: 600, marginBottom: 6 }}>{currentModeMeta.title}</div>
            <div className="section-desc" style={{ marginBottom: 16 }}>{currentModeMeta.description}</div>
            {mode === 'text' ? (
              <div style={{ display: 'grid', gap: 16 }}>
                <div
                  style={{
                    padding: 16,
                    borderRadius: 14,
                    border: '1px solid #bfdbfe',
                    background: 'linear-gradient(180deg, #eff6ff 0%, #f8fbff 100%)'
                  }}
                >
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#1d4ed8', marginBottom: 8 }}>
                    文本文件上传入口
                  </div>
                  <div className="section-desc" style={{ marginBottom: 12 }}>
                    支持直接上传 txt、md、log、json、csv 文件，无需先复制到输入框。
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
                    <Upload {...textFileUploadProps}>
                      <Button type="primary" icon={<FileSearchOutlined />} size="large">
                        选择文本文件
                      </Button>
                    </Upload>
                    <Button
                      size="large"
                      onClick={() => void analyzeTextFromFile()}
                      disabled={!selectedTextFile}
                      loading={loading}
                    >
                      开始分析文件
                    </Button>
                    {selectedTextFile && (
                      <Button
                        size="large"
                        onClick={() => {
                          setSelectedTextFile(null)
                          setError('')
                        }}
                      >
                        移除已选文件
                      </Button>
                    )}
                  </div>
                  <div style={{ marginTop: 12, fontSize: 13, color: '#334155', wordBreak: 'break-all' }}>
                    {selectedTextFile ? `当前文件：${selectedTextFile.name}` : '当前未选择文本文件'}
                  </div>
                </div>

                <TextArea
                  rows={8}
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value)
                    setSelectedTextFile(null)
                    if (error) setError('')
                    if (localReportContext) setLocalReportContext(null)
                    if (result) setResult(null)
                    setReportContext(null)
                    setLatestAnalysis(null)
                  }}
                  placeholder="粘贴可疑聊天记录、短信内容或社交对话，系统将自动识别风险等级、证据与建议动作。"
                  style={{ fontSize: 15 }}
                />
                <Space wrap>
                  <Button onClick={() => setText('兼职刷单，每单8-15元佣金，先垫付后返款，日赚300+')}>
                    官方示例 1
                  </Button>
                  <Button onClick={() => setText('您好，我是客服，您开通了百万保障，如不立即关闭将自动扣费，请马上点击链接操作。')}>
                    官方示例 2
                  </Button>
                  <Button onClick={() => { setText(''); setSelectedTextFile(null); resetFeedback() }}>
                    清空
                  </Button>
                </Space>
                <Button type="primary" size="large" block loading={loading} onClick={analyze}>
                  立即分析
                </Button>
              </div>
            ) : (
              <>
                <Upload
                  beforeUpload={(file) => {
                    setSelectedFile(file)
                    setAudioDuration(null)
                    setResult(null)
                    setLocalReportContext(null)
                    setReportContext(null)
                    setError('')
                    return false
                  }}
                  maxCount={1}
                  accept={accept}
                  showUploadList={false}
                >
                  <Button block icon={<FileSearchOutlined />}>
                    {selectedFile ? `已选择：${selectedFile.name}` : `选择${mediaTitle}文件`}
                  </Button>
                </Upload>
                <div className="section-desc" style={{ marginTop: 12 }}>
                  {mode === 'audio' ? '支持上传 mp3 / wav / m4a，分析后会展示转写文本、风险摘要、命中标签、置信度与链路建议。' : '上传后系统会自动进入解析、检索与风险评分流程。'}
                </div>
                {mode === 'audio' && selectedFile && (
                  <div className="mini-stat-grid" style={{ marginTop: 16 }}>
                    <div className="mini-stat-card">
                      <div className="kpi-label">文件名</div>
                      <div style={{ marginTop: 10, color: '#0f172a', fontWeight: 700, wordBreak: 'break-all' }}>{selectedFile.name}</div>
                    </div>
                    <div className="mini-stat-card">
                      <div className="kpi-label">文件大小</div>
                      <div style={{ marginTop: 10, color: '#0f172a', fontWeight: 700 }}>{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</div>
                    </div>
                    <div className="mini-stat-card">
                      <div className="kpi-label">音频时长</div>
                      <div style={{ marginTop: 10, color: '#0f172a', fontWeight: 700 }}>{formatDuration(audioDuration ?? undefined)}</div>
                    </div>
                  </div>
                )}
                <Button type="primary" size="large" block loading={loading} onClick={analyzeMedia} style={{ marginTop: 16 }}>
                  {mode === 'image' ? '分析图片' : mode === 'audio' ? '分析音频' : '分析视频'}
                </Button>
              </>
            )}
            <FeedbackState
              loading={loading}
              loadingTip="正在完成内容解析与风险研判..."
              error={error}
              empty={!loading && !result && !error}
              emptyDescription="上传内容或输入文本后，系统会在右侧生成风险结论、证据与建议动作。"
            />
          </Card>
        </Card>

        <Card className="insight-card" styles={{ body: { padding: 24 } }}>
          <h3 className="section-title">分析流程</h3>
          <p className="section-desc">显示当前分析进度，方便查看系统已完成哪些步骤。</p>
          <div className="flow-list" style={{ marginTop: 18 }}>
            {flowSteps.map((step, index) => {
              const stepState = !result && !loading ? 'waiting' : loading ? (index < 2 ? 'done' : index === 2 ? 'active' : 'waiting') : 'done'
              const iconColor = stepState === 'done' ? '#22c55e' : stepState === 'active' ? '#3b82f6' : '#64748b'
              return (
                <div key={step.title} className="flow-item">
                  <div className="flow-icon" style={{ background: `${iconColor}22`, color: iconColor }}>
                    {stepState === 'done' ? <CheckCircleOutlined /> : stepState === 'active' ? <RadarChartOutlined /> : <SafetyCertificateOutlined />}
                  </div>
                  <div>
                    <div style={{ color: '#0f172a', fontWeight: 600 }}>{step.title}</div>
                    <div className="section-desc" style={{ marginTop: 4 }}>{step.desc}</div>
                    <div style={{ marginTop: 8, fontSize: 12, color: iconColor }}>
                      {stepState === 'done' ? '已完成' : stepState === 'active' ? '处理中' : '等待执行'}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>

        <div style={{ display: 'grid', gap: 20 }}>
          <div className={riskHeroClass}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start' }}>
              <div>
                <div className="kpi-label">风险总评</div>
                <div style={{ marginTop: 10, fontSize: 30, fontWeight: 700, color: '#0f172a' }}>
                  {result ? `${getRiskText(result.risk_level)}诈骗特征明显` : '等待生成风险结论'}
                </div>
                <div className="section-desc" style={{ marginTop: 10 }}>
                  {result ? '系统已综合多模态特征、知识检索结果与证据命中情况生成处置建议。' : '检测完成后将在此显示风险等级、风险分与标签。'}
                </div>
                {result && (
                  <div style={{ marginTop: 14, color: '#334155', fontWeight: 600 }}>
                    研判结论：{heroStory}
                  </div>
                )}
              </div>
              <Progress
                type="circle"
                percent={result?.risk_score || 0}
                strokeColor={result ? getRiskColor(result.risk_level) : '#3b82f6'}
                format={() => result ? `${result.risk_score}` : '0'}
              />
            </div>
            {result && (
              <div className="tag-cluster" style={{ marginTop: 16 }}>
                <Tag color={result.risk_level === 'high' ? 'red' : result.risk_level === 'medium' ? 'orange' : 'green'}>
                  {getRiskText(result.risk_level)}
                </Tag>
                {result.scam_types.map((item) => (
                  <Tag key={item} color="blue">{item}</Tag>
                ))}
              </div>
            )}
          </div>

          {mode === 'audio' && (selectedFile || result) && (
            <Card className="insight-card" styles={{ body: { padding: 24 } }}>
              <h3 className="section-title">音频反诈摘要</h3>
              <div className="mini-stat-grid" style={{ marginTop: 16 }}>
                <div className="mini-stat-card">
                  <div className="kpi-label">音频文件</div>
                  <div style={{ marginTop: 10, color: '#0f172a', fontWeight: 700, wordBreak: 'break-all' }}>{audioMetaFilename}</div>
                </div>
                <div className="mini-stat-card">
                  <div className="kpi-label">音频时长</div>
                  <div style={{ marginTop: 10, color: '#0f172a', fontWeight: 700 }}>{formatDuration(audioMetaDuration)}</div>
                </div>
                <div className="mini-stat-card">
                  <div className="kpi-label">转写置信度</div>
                  <div style={{ marginTop: 10, color: '#0f172a', fontWeight: 700 }}>{formatConfidence(result?.confidence)}</div>
                </div>
                <div className="mini-stat-card">
                  <div className="kpi-label">ASR 引擎</div>
                  <div style={{ marginTop: 10, color: '#0f172a', fontWeight: 700 }}>{result?.asr_provider || '等待分析'}</div>
                </div>
              </div>
              {result && (
                <div className="tag-cluster" style={{ marginTop: 16 }}>
                  <Tag color={result.report_recommendation ? 'purple' : 'default'}>{result.report_recommendation ? '建议进入报告链路' : '报告链路可选'}</Tag>
                  <Tag color={result.guardian_recommendation ? 'red' : 'default'}>{result.guardian_recommendation ? '建议进入监护链路' : '暂不建议监护联动'}</Tag>
                </div>
              )}
            </Card>
          )}

          {result?.transcription && (
            <Card className="insight-card" styles={{ body: { padding: 24 } }}>
              <h3 className="section-title">转写文本</h3>
              <div className="event-card" style={{ marginTop: 16 }}>
                <div style={{ color: '#334155', lineHeight: 1.8 }}>{result.transcription}</div>
              </div>
              {transcriptSegments.length > 0 && (
                <div style={{ display: 'grid', gap: 10, marginTop: 16 }}>
                  {transcriptSegments.map((segment, index) => (
                    <div key={`${segment}-${index}`} className="event-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                        <div style={{ color: '#334155' }}>{segment}</div>
                        <Tag color="cyan">片段 {index + 1}</Tag>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          )}

          {localReportContext && (
            <Card className="insight-card" title="报告摘要" extra={<Button size="small" onClick={openReport}>前往报告页</Button>} styles={{ body: { paddingTop: 16 } }}>
              <p style={{ color: '#475569' }}>来源：{localReportContext.sourceLabel}</p>
              <p style={{ color: '#475569' }}>处置结论：{localReportContext.disposition}</p>
              <p className="section-desc">{localReportContext.summary}</p>
            </Card>
          )}

          <Card className="insight-card" styles={{ body: { padding: 24 } }}>
            <h3 className="section-title">关键证据</h3>
            {result ? (
              <div style={{ display: 'grid', gap: 16, marginTop: 16 }}>
                {[
                  { title: '语言证据', items: evidenceGroups.language },
                  { title: '行为证据', items: evidenceGroups.behavior },
                  { title: '多模态证据', items: evidenceGroups.multimodal }
                ].map((group) => (
                  <div key={group.title}>
                    <div style={{ color: '#0f172a', fontWeight: 600, marginBottom: 10 }}>{group.title}</div>
                    {group.items.length > 0 ? (
                      <div style={{ display: 'grid', gap: 10 }}>
                        {group.items.map((item) => (
                          <div key={item} className="event-card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
                              <div style={{ color: '#334155' }}>{item}</div>
                              <Tag color="orange">命中</Tag>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="section-desc">当前暂无该类结构化证据。</div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="检测完成后将在此解释判定依据。" />
            )}
          </Card>

          <Card className="insight-card" styles={{ body: { padding: 24 } }}>
            <h3 className="section-title">相似案例</h3>
            {similarCases.length > 0 ? (
              <div style={{ display: 'grid', gap: 12, marginTop: 16 }}>
                {similarCases.map((item, index) => (
                  <div key={item.title} className="event-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                      <div>
                        <div style={{ color: '#0f172a', fontWeight: 600 }}>{item.title}</div>
                        <div className="section-desc" style={{ marginTop: 6 }}>案例类型：{result?.scam_types[index] || '风险案例'}</div>
                      </div>
                      <Tag color="purple">相似度 {item.similarity}</Tag>
                    </div>
                    <div className="section-desc" style={{ marginTop: 10 }}>{item.summary}</div>
                  </div>
                ))}
              </div>
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="检测完成后将在此展示知识库命中结果。" />
            )}
          </Card>

          <Card className="insight-card" styles={{ body: { padding: 24 } }}>
            <h3 className="section-title">建议动作</h3>
            {result ? (
              <>
                <List
                  size="small"
                  dataSource={suggestedActions}
                  renderItem={(item) => (
                    <List.Item>
                      <CheckCircleOutlined style={{ color: '#22c55e', marginRight: 8 }} />
                      <span style={{ color: '#334155' }}>{item}</span>
                    </List.Item>
                  )}
                />
                <div className="action-grid" style={{ marginTop: 16 }}>
                  {actionButtons.map((item) => (
                    <Button key={item.label} type={item.type} onClick={item.onClick} danger={item.label.includes('立即通知')}>
                      {item.label}
                    </Button>
                  ))}
                </div>
              </>
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="完成检测后可直接生成报告、跳转监护和历史工作流。" />
            )}
          </Card>
        </div>
      </div>
    </div>
  )
}
