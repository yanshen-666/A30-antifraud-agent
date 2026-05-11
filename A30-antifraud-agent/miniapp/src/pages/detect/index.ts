import type { AnalyzeResult } from 'shared/types/analysis'
import { buildDetectReportContext } from 'shared/types/report'
import {
  getLatestAnalyzeResult,
  setLatestActionContext,
  miniappClient,
  setLatestAnalyzeResult,
  setLatestDetectNavigationContext,
  setLatestReportContext,
} from '../../../app'

type MediaTempFile = {
  size?: number
  duration?: number
  tempFilePath?: string
  fileType?: string
}

type MessageFileItem = {
  name?: string
  size?: number
  path?: string
  type?: string
}

type ChooseMessageFileResult = {
  tempFiles?: MessageFileItem[]
}

type ChooseMediaResult = {
  tempFiles?: MediaTempFile[]
}

type MiniappUploadFile = File & {
  path: string
}

type WechatChooseApi = {
  chooseMessageFile?: (options: {
    count: number
    type: 'file'
    extension: string[]
    success: (result: ChooseMessageFileResult) => void
    fail: () => void
  }) => void
  chooseMedia?: (options: {
    count: number
    mediaType: Array<'image' | 'video'>
    sourceType: Array<'album' | 'camera'>
    success: (result: ChooseMediaResult) => void
    fail: () => void
  }) => void
}

const riskLabelMap: Record<string, string> = {
  high: '高风险',
  medium: '中风险',
  low: '低风险'
}

const historyActionTextMap: Record<string, string> = {
  high: '查看高风险历史',
  medium: '查看中风险历史',
  low: '查看低风险历史',
}

const profileActionTextMap: Record<string, string> = {
  high: '查看干预画像',
  medium: '核对当前画像',
  low: '确认当前画像',
}

const guardianActionTextMap: Record<string, string> = {
  high: '处理监护通知',
  medium: '查看通知策略',
  low: '确认监护配置',
}

const uploadEntryMap = {
  image: {
    title: '图片检测',
    analyzingMessage: '已选择图片，正在分析中...',
    successMessage: (fileName: string, fileSize: string, durationText = '') => `已完成图片分析：${fileName}${fileSize}${durationText}`,
    emptyName: '未命名图片',
  },
  audio: {
    title: '音频检测',
    analyzingMessage: '已选择音频，正在分析中...',
    successMessage: (fileName: string, fileSize: string, durationText = '') => `已完成音频分析：${fileName}${fileSize}${durationText}`,
    emptyName: '未命名音频',
  },
  video: {
    title: '视频检测',
    analyzingMessage: '已选择视频，正在分析中...',
    successMessage: (fileName: string, fileSize: string, durationText = '') => `已完成视频分析：${fileName}${fileSize}${durationText}`,
    emptyName: '未命名视频',
  },
} as const

const uploadEntryList = [
  { key: 'image', label: '图片检测' },
  { key: 'audio', label: '音频检测' },
  { key: 'video', label: '视频检测' },
] as const

const defaultResultState = {
  result: null,
  scamTypeCount: 0,
  evidenceCount: 0,
  adviceCount: 0,
  hasReasoning: false,
  hasExtractedText: false,
  guardianNotifiedText: '未知',
  detectSummary: '',
  historyActionText: '查看历史',
  profileActionText: '用户画像',
  guardianActionText: '监护人',
  uploadActionMessage: '',
  selectedUploadType: '',
  uploadActionTitle: '媒体检测',
  insightSummary: '支持文本输入与图片 / 音频 / 视频真实分析',
  keyRiskTag: '待识别',
  nextActionText: '等待检测后生成后续动作',
  resultHeroTitle: '等待生成风险结论',
  processSteps: [
    { index: '01', title: '输入线索', desc: '提交文本或选择媒体文件', stateClass: 'step-waiting', stateText: '待执行' },
    { index: '02', title: '内容解析', desc: '进行文本提取、OCR 或音视频解析', stateClass: 'step-waiting', stateText: '待执行' },
    { index: '03', title: '风险研判', desc: '输出风险等级、证据与建议', stateClass: 'step-waiting', stateText: '待执行' },
    { index: '04', title: '继续联动', desc: '承接到历史、报告、画像与监护页', stateClass: 'step-waiting', stateText: '待执行' },
  ],
}

type UploadEntryKey = keyof typeof uploadEntryMap

type UploadEntryItem = {
  key: UploadEntryKey
  label: string
}

type DetectPageData = {
  text: string
  loading: boolean
  errorMessage: string
  result: AnalyzeResult | null
  scamTypeCount: number
  evidenceCount: number
  adviceCount: number
  hasReasoning: boolean
  hasExtractedText: boolean
  guardianNotifiedText: string
  detectSummary: string
  historyActionText: string
  profileActionText: string
  guardianActionText: string
  uploadActionMessage: string
  selectedUploadType: string
  uploadActionTitle: string
  uploadEntryList: UploadEntryItem[]
  riskLabelMap: Record<string, string>
  insightSummary: string
  keyRiskTag: string
  nextActionText: string
  resultHeroTitle: string
  processSteps: Array<{
    index: string
    title: string
    desc: string
    stateClass: string
    stateText: string
  }>
}

type DetectInputDetail = {
  value: string
}

type UploadPlaceholderDataset = {
  uploadType?: UploadEntryKey
}

type DetectPageMethods = {
  onLoad(): void
  handleInput(event: WechatMiniprogram.CustomEvent<DetectInputDetail>): void
  handleSubmit(): Promise<void>
  handleFillExample(): void
  handleClear(): void
  handleChooseMedia(event: WechatMiniprogram.CustomEvent<Record<string, never>, UploadPlaceholderDataset>): void
  chooseUploadSource(uploadType: UploadEntryKey): void
  analyzeSelectedMedia(uploadType: UploadEntryKey, file: MiniappUploadFile, durationText?: string): Promise<void>
  goToHistory(): void
  goToProfile(): void
  goToGuardian(): void
  goToReport(): void
  goToChat(): void
  goToKnowledge(): void
  applyAnalyzeResult(result: AnalyzeResult | null): void
}

Page<DetectPageData, DetectPageMethods>({
  data: {
    text: '',
    loading: false,
    errorMessage: '',
    ...defaultResultState,
    uploadEntryList: [...uploadEntryList],
    riskLabelMap,
  },

  onLoad() {
    this.applyAnalyzeResult(getLatestAnalyzeResult())
  },

  applyAnalyzeResult(result) {
    if (!result) {
      this.setData({
        ...defaultResultState,
      })
      return
    }

    const riskLevel = result.risk_level
    const riskLabel = riskLabelMap[riskLevel] || riskLevel
    const scoreText = String(result.risk_score)
    const suggestedHistoryFilter = riskLevel === 'high' || riskLevel === 'medium' || riskLevel === 'low' ? riskLevel : 'all'
    const detectSummary = `本次识别为${riskLabel}，风险分 ${scoreText}，建议继续联动历史、画像与监护人页面。`
    const profileHint = riskLevel === 'high'
      ? '优先核验更保守画像，减少误操作风险。'
      : riskLevel === 'medium'
        ? '建议核对当前画像是否覆盖提醒偏好。'
        : '当前风险较低，可继续保持现有画像。'
    const guardianHint = result.guardian_notified === true
      ? '监护通知已触发，可继续查看通知记录。'
      : riskLevel === 'high'
        ? '建议尽快确认监护通知链路。'
        : riskLevel === 'medium'
          ? '可先检查通知策略是否需要提升。'
          : '当前可维持现有监护配置。'
    const processSteps = [
      { index: '01', title: '输入线索', desc: '已接收当前文本或媒体文件。', stateClass: 'step-done', stateText: '已完成' },
      { index: '02', title: '内容解析', desc: result.extracted_text || result.transcription ? '已生成结构化文本内容，可继续作为判定依据。' : '已完成基础内容解析并进入风险判定。', stateClass: 'step-done', stateText: '已完成' },
      { index: '03', title: '风险研判', desc: `当前判定为${riskLabel}，风险分 ${scoreText}。`, stateClass: riskLevel === 'high' ? 'step-danger' : riskLevel === 'medium' ? 'step-active' : 'step-done', stateText: riskLevel === 'high' ? '重点处理' : riskLevel === 'medium' ? '建议复核' : '已完成' },
      { index: '04', title: '继续联动', desc: result.guardian_notified === true ? '监护通知已触发，可继续查看报告、历史与通知留痕。' : '可继续跳转历史、画像、监护与报告页形成闭环。', stateClass: 'step-active', stateText: '进行中' },
    ]
    const nextActionText = result.guardian_notified === true
      ? '优先查看监护通知与报告留痕'
      : riskLevel === 'high'
        ? '建议立即查看监护页并生成正式报告'
        : riskLevel === 'medium'
          ? '建议继续查看历史类似事件并核对画像'
          : '可继续查看报告摘要与知识支撑'
    const resultHeroTitle = result.reasoning || `${riskLabel}诈骗特征已识别`

    setLatestDetectNavigationContext({
      source: 'detect',
      risk: riskLevel,
      score: scoreText,
      guardianNotified: result.guardian_notified === true ? 'true' : result.guardian_notified === false ? 'false' : 'unknown',
      suggestedHistoryFilter,
      profileHint,
      guardianHint,
      summary: detectSummary,
    })
    setLatestReportContext(buildDetectReportContext(result))
    setLatestActionContext(null)

    this.setData({
      result,
      scamTypeCount: result.scam_types.length,
      evidenceCount: result.evidence.length,
      adviceCount: result.advice.length,
      hasReasoning: Boolean(result.reasoning),
      hasExtractedText: Boolean(result.extracted_text || result.transcription),
      guardianNotifiedText: result.guardian_notified === true ? '已通知' : result.guardian_notified === false ? '未通知' : '未知',
      detectSummary,
      historyActionText: historyActionTextMap[riskLevel] || '查看历史',
      profileActionText: profileActionTextMap[riskLevel] || '用户画像',
      guardianActionText: guardianActionTextMap[riskLevel] || '监护人',
      insightSummary: result.evidence[0] || detectSummary,
      keyRiskTag: result.scam_types[0] || '综合风险',
      nextActionText,
      resultHeroTitle,
      processSteps,
    })
  },

  handleInput(event: WechatMiniprogram.CustomEvent<DetectInputDetail>) {
    this.setData({
      text: event.detail.value,
      errorMessage: '',
    })
  },

  handleFillExample() {
    this.setData({
      text: '您好，您的银行卡因异常交易已被冻结，请立即点击链接完成身份验证并支付保证金解除限制。',
      errorMessage: '',
    })
  },

  handleClear() {
    setLatestAnalyzeResult(null)
    setLatestActionContext(null)
    setLatestDetectNavigationContext(null)
    setLatestReportContext(null)
    this.setData({
      text: '',
      loading: false,
      errorMessage: '',
      ...defaultResultState,
    })
  },

  handleChooseMedia(event: WechatMiniprogram.CustomEvent<Record<string, never>, UploadPlaceholderDataset>) {
    const { uploadType } = event.currentTarget.dataset
    const nextType = uploadType === 'image' || uploadType === 'audio' || uploadType === 'video' ? uploadType : 'image'

    this.chooseUploadSource(nextType)
  },

  chooseUploadSource(uploadType) {
    const entry = uploadEntryMap[uploadType]
    const chooseApi = wx as typeof wx & WechatChooseApi

    if (uploadType === 'audio') {
      if (!chooseApi.chooseMessageFile) {
        this.setData({
          selectedUploadType: uploadType,
          uploadActionTitle: entry.title,
          uploadActionMessage: '当前环境暂不支持音频文件选择。',
          errorMessage: '',
        })
        return
      }

      chooseApi.chooseMessageFile({
        count: 1,
        type: 'file',
        extension: ['mp3', 'wav', 'm4a', 'aac'],
        success: (result: ChooseMessageFileResult) => {
          const file = result.tempFiles?.[0]
          const path = file?.path
          if (!path) {
            this.setData({
              selectedUploadType: uploadType,
              uploadActionTitle: entry.title,
              uploadActionMessage: '未获取到音频文件，请重新选择。',
              errorMessage: '音频选择失败，请重试。',
            })
            return
          }

          const uploadFile = {
            path,
            name: file?.name || entry.emptyName,
            size: file?.size || 0,
            type: file?.type || 'audio/*',
          } as MiniappUploadFile

          void this.analyzeSelectedMedia(uploadType, uploadFile)
        },
        fail: () => {
          this.setData({
            selectedUploadType: uploadType,
            uploadActionTitle: entry.title,
            uploadActionMessage: '已取消音频选择，可重新选择文件继续分析。',
            errorMessage: '',
          })
        },
      })
      return
    }

    if (!chooseApi.chooseMedia) {
      this.setData({
        selectedUploadType: uploadType,
        uploadActionTitle: entry.title,
        uploadActionMessage: `当前环境暂不支持${uploadType === 'image' ? '图片' : '视频'}选择。`,
        errorMessage: '',
      })
      return
    }

    chooseApi.chooseMedia({
      count: 1,
      mediaType: uploadType === 'image' ? ['image'] : ['video'],
      sourceType: ['album', 'camera'],
      success: (result: ChooseMediaResult) => {
        const file = result.tempFiles?.[0]
        const path = file?.tempFilePath
        if (!path) {
          this.setData({
            selectedUploadType: uploadType,
            uploadActionTitle: entry.title,
            uploadActionMessage: `未获取到${uploadType === 'image' ? '图片' : '视频'}文件，请重新选择。`,
            errorMessage: `${uploadType === 'image' ? '图片' : '视频'}选择失败，请重试。`,
          })
          return
        }

        const uploadFile = {
          path,
          name: `${uploadType}-${Date.now()}.${uploadType === 'image' ? 'jpg' : 'mp4'}`,
          size: file?.size || 0,
          type: file?.fileType || (uploadType === 'image' ? 'image/*' : 'video/*'),
        } as MiniappUploadFile

        const durationText = typeof file?.duration === 'number' && file.duration > 0 ? `，时长 ${file.duration} 秒` : ''
        void this.analyzeSelectedMedia(uploadType, uploadFile, durationText)
      },
      fail: () => {
        this.setData({
          selectedUploadType: uploadType,
          uploadActionTitle: entry.title,
          uploadActionMessage: `已取消${uploadType === 'image' ? '图片' : '视频'}选择，可重新打开入口继续分析。`,
          errorMessage: '',
        })
      },
    })
  },

  async analyzeSelectedMedia(uploadType, file, durationText = '') {
    const entry = uploadEntryMap[uploadType]
    const fileSize = file.size ? `，大小 ${(file.size / 1024 / 1024).toFixed(2)} MB` : ''

    this.setData({
      loading: true,
      errorMessage: '',
      selectedUploadType: uploadType,
      uploadActionTitle: entry.title,
      uploadActionMessage: entry.analyzingMessage,
    })

    try {
      const result = uploadType === 'image'
        ? await miniappClient.analyzeImage(file)
        : uploadType === 'audio'
          ? await miniappClient.analyzeAudio(file)
          : await miniappClient.analyzeVideo(file)

      setLatestAnalyzeResult(result)
      this.applyAnalyzeResult(result)
      this.setData({
        uploadActionMessage: uploadType === 'video'
          ? entry.successMessage(file.name || entry.emptyName, fileSize, durationText)
          : entry.successMessage(file.name || entry.emptyName, fileSize),
      })
      wx.showToast({ title: '分析完成', icon: 'success' })
    } catch (error) {
      console.error(error)
      const errorMessage = error instanceof Error && error.message.includes('timeout')
        ? `${entry.title}超时，请稍后重试。`
        : `${entry.title}失败，请检查后端服务。`
      setLatestAnalyzeResult(null)
      this.setData({
        ...defaultResultState,
        selectedUploadType: uploadType,
        uploadActionTitle: entry.title,
        uploadActionMessage: `${entry.title}失败，请稍后重试。`,
        errorMessage,
      })
    } finally {
      this.setData({ loading: false })
    }
  },

  goToHistory() {
    const risk = this.data.result?.risk_level || 'unknown'
    const score = this.data.result ? String(this.data.result.risk_score) : ''
    wx.navigateTo({ url: `/src/pages/history/index?from=detect&risk=${risk}&score=${score}` })
  },

  goToProfile() {
    const risk = this.data.result?.risk_level || 'unknown'
    wx.navigateTo({ url: `/src/pages/profile/index?from=detect&risk=${risk}` })
  },

  goToGuardian() {
    const risk = this.data.result?.risk_level || 'unknown'
    const notified = this.data.result?.guardian_notified === true ? 'true' : this.data.result?.guardian_notified === false ? 'false' : 'unknown'
    wx.navigateTo({ url: `/src/pages/guardian/index?from=detect&risk=${risk}&guardianNotified=${notified}` })
  },

  goToReport() {
    wx.navigateTo({ url: '/src/pages/report/index?from=detect' })
  },

  goToChat() {
    wx.navigateTo({ url: '/src/pages/chat/index?from=detect' })
  },

  goToKnowledge() {
    wx.navigateTo({ url: '/src/pages/knowledge/index?from=detect' })
  },

  async handleSubmit() {
    const text = this.data.text.trim()
    if (!text) {
      setLatestAnalyzeResult(null)
      this.setData({
        ...defaultResultState,
        errorMessage: '请输入待分析的文本内容',
      })
      return
    }

    this.setData({
      loading: true,
      errorMessage: '',
    })

    try {
      const result = await miniappClient.analyzeText(text)
      setLatestAnalyzeResult(result)
      this.applyAnalyzeResult(result)
    } catch (error) {
      console.error(error)
      setLatestAnalyzeResult(null)
      this.setData({
        ...defaultResultState,
        errorMessage: '分析失败，请检查后端服务。',
      })
    } finally {
      this.setData({ loading: false })
    }
  },
})
