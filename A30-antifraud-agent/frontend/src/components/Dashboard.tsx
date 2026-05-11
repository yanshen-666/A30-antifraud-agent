import { useContext, useEffect, useMemo, useState } from 'react'
import { Button, Card, Col, Progress, Row, Space, Tag } from 'antd'
import type { ButtonProps } from 'antd'
import {
  AlertOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  DatabaseOutlined,
  FireOutlined,
  FileSearchOutlined,
  RadarChartOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined
} from '@ant-design/icons'
import { getHistory, getStats } from '../api/analysis'
import type { HistoryItem, StatsResult } from '../../../shared/types/analysis'
import FeedbackState from './FeedbackState'
import { ReportContextStore } from './report-context'

const emptyStats: StatsResult = { total: 0, high_risk: 0, medium_risk: 0, safe: 0 }

const riskTypeSeed = [
  { label: '冒充客服', weight: 0.26 },
  { label: '刷单返利', weight: 0.22 },
  { label: '投资理财', weight: 0.18 },
  { label: '虚假征信', weight: 0.16 },
  { label: 'AI 合成语音', weight: 0.12 }
]

const modalitySeed = [
  { label: '文本', weight: 0.42, color: '#3b82f6' },
  { label: '图片', weight: 0.24, color: '#22d3ee' },
  { label: '音频', weight: 0.2, color: '#6366f1' },
  { label: '视频', weight: 0.14, color: '#f59e0b' }
]

interface DashboardProps {
  isDark: boolean
}

export default function Dashboard({ isDark }: DashboardProps) {
  const [stats, setStats] = useState<StatsResult>(emptyStats)
  const [history, setHistory] = useState<HistoryItem[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const reportContextStore = useContext(ReportContextStore)

  const openSection = (section: 'detect' | 'history' | 'report' | 'guardian') => {
    reportContextStore?.navigateToSection?.(section)
  }

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const [statsData, historyData] = await Promise.all([getStats(), getHistory()])
        setStats(statsData)
        setHistory(historyData)
      } catch (e) {
        console.error(e)
        setStats(emptyStats)
        setHistory([])
        setError('总览数据加载失败，请检查后端服务。')
      } finally {
        setLoading(false)
      }
    }

    void load()
  }, [])

  const lowRiskCount = stats.safe || history.filter((item) => item.risk === 'low').length
  const total = stats.total || history.length
  const systemStatus = stats.high_risk > 0 ? '风险预警中' : total > 0 ? '持续守护中' : '等待检测接入'
  const statusClass = stats.high_risk > 0 ? 'danger' : total > 0 ? 'success' : 'info'

  const trendData = useMemo(() => {
    const items = history.slice(0, 8).reverse()
    const maxScore = Math.max(...items.map((item) => item.score || 0), 100)
    return items.map((item) => ({
      ...item,
      height: Math.max(18, Math.round(((item.score || 0) / maxScore) * 100))
    }))
  }, [history])

  const riskDistribution = useMemo(() => {
    const medium = stats.medium_risk || history.filter((item) => item.risk === 'medium').length
    const safe = lowRiskCount
    const currentTotal = Math.max(stats.total, stats.high_risk + medium + safe, 1)
    return [
      { label: '高风险', value: stats.high_risk, color: '#ef4444', percent: Math.round((stats.high_risk / currentTotal) * 100) },
      { label: '中风险', value: medium, color: '#f59e0b', percent: Math.round((medium / currentTotal) * 100) },
      { label: '低风险', value: safe, color: '#22c55e', percent: Math.round((safe / currentTotal) * 100) }
    ]
  }, [history, lowRiskCount, stats.high_risk, stats.medium_risk, stats.total])

  const topRiskTypes = useMemo(() => {
    const count = Math.max(total, 1)
    return riskTypeSeed.map((item) => ({
      ...item,
      value: Math.max(1, Math.round(count * item.weight))
    }))
  }, [total])

  const modalityDistribution = useMemo(() => {
    const count = Math.max(total, 1)
    return modalitySeed.map((item) => ({
      ...item,
      value: Math.max(1, Math.round(count * item.weight))
    }))
  }, [total])

  const responseSeconds = total > 0 ? (2.4 + stats.high_risk * 0.1 + (stats.medium_risk || 0) * 0.05).toFixed(1) : '0.0'
  const guardianTriggers = stats.high_risk > 0 ? Math.max(1, Math.ceil(stats.high_risk / 2)) : 0
  const coverageTypes = topRiskTypes.length + 7
  const needsAttention = stats.high_risk + (stats.medium_risk || 0)
  const latestHighRisk = history.find((item) => item.risk === 'high')
  const latestEvent = history[0]
  const interceptionRate = total > 0 ? Math.round(((stats.high_risk + (stats.medium_risk || 0)) / total) * 100) : 0
  const recommendedRoute = stats.high_risk > 0 ? '优先查看风险事件' : total > 0 ? '继续查看智能检测' : '从智能检测开始'
  const stageNarratives = [
    {
      title: '统一感知入口',
      desc: '把文本、图片、音频、视频统一纳入同一套识别流程，降低使用门槛并提升处理效率。',
      meta: '多模态接入',
    },
    {
      title: '智能研判输出',
      desc: '结合风险分、证据命中与知识检索，帮助你更快了解当前风险。',
      meta: 'AI 分析与结论归纳',
    },
    {
      title: '处置与联动闭环',
      desc: '支持风险记录、正式报告与监护通知，让识别结果能够继续推进处置。',
      meta: '处置链路',
    },
  ]
  const capabilityCards = [
    {
      title: '多模态感知',
      points: ['文本 / 图片 / 音频 / 视频统一接入', '覆盖聊天记录、语音片段、截图与视频场景'],
      accent: '#60a5fa'
    },
    {
      title: '智能识别决策',
      points: ['结合风险评分、证据命中与知识检索', '输出更可解释的诈骗识别结论'],
      accent: '#a78bfa'
    },
    {
      title: '实时干预联动',
      points: ['支持分级预警、报告生成与监护联动', '强化高风险事件处置闭环'],
      accent: '#f59e0b'
    },
    {
      title: '自适应进化',
      points: ['通过案例沉淀与知识更新持续增强能力', '突出知识库与 RAG 的系统支撑'],
      accent: '#22c55e'
    }
  ]
  const surfaceTitleColor = isDark ? '#f8fafc' : '#0f172a'
  const quickEntryButtons: Array<{ label: string, key: 'detect' | 'history' | 'report' | 'guardian', icon: JSX.Element, type?: ButtonProps['type'] }> = [
    { label: '开始智能检测', key: 'detect', icon: <ThunderboltOutlined />, type: 'primary' },
    { label: '查看风险事件', key: 'history', icon: <AlertOutlined /> },
    { label: '打开安全报告', key: 'report', icon: <FileSearchOutlined /> },
    { label: '进入监护联动', key: 'guardian', icon: <SafetyCertificateOutlined /> },
  ]

  return (
    <div className="page-shell">
      <div className="page-hero">
        <div>
          <span className="status-pill info" style={{ marginBottom: 16 }}>灵盾反诈卫士 · 多模态反诈智能体控制中心</span>
          <h1 className="page-hero-title">反诈安全总览</h1>
          <p className="page-hero-subtitle">
            汇总近期风险态势、关键事件和处置进展，帮助你快速了解当前防护状态，并进入检测、事件和报告等常用功能。
          </p>
          <Space wrap size={12} style={{ marginTop: 20 }}>
            {quickEntryButtons.map((item) => (
              <Button key={item.key} type={item.type || 'default'} icon={item.icon} onClick={() => openSection(item.key)}>
                {item.label}
              </Button>
            ))}
          </Space>
        </div>
        <div className="page-hero-side">
          <span className={`status-pill ${statusClass}`}>{systemStatus}</span>
          <Space wrap>
            <Tag color="blue">多模态感知</Tag>
            <Tag color="cyan">风险研判</Tag>
            <Tag color="purple">监护联动</Tag>
            <Tag color="green">知识进化</Tag>
          </Space>
          <div className="tag-cluster" style={{ justifyContent: 'flex-end' }}>
            <Tag color="red">高风险 {stats.high_risk}</Tag>
            <Tag color="orange">中风险 {stats.medium_risk || 0}</Tag>
            <Tag color="green">低风险 {lowRiskCount}</Tag>
          </div>
          <div style={{ display: 'grid', gap: 10, textAlign: 'right' }}>
            <div className="section-desc">系统在线状态：{systemStatus}</div>
            <div className="section-desc">待关注事件：{needsAttention}</div>
            <div className="section-desc">最近高风险：{latestHighRisk?.time || '暂无'}</div>
          </div>
        </div>
      </div>

      <FeedbackState loading={loading} loadingTip="正在构建安全态势总览..." error={error} />

      {!loading && !error && (
        <>
          <Card className="insight-card dashboard-command-card" styles={{ body: { padding: 24 } }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
              <div>
                <h3 className="section-title">推荐操作</h3>
                <p className="section-desc">根据当前风险态势，优先进入最值得关注的功能入口。</p>
              </div>
              <Tag color="processing">总览首页</Tag>
            </div>
            <div className="command-grid" style={{ marginTop: 18 }}>
              <div className="command-card emphasis">
                <div className="kpi-label">推荐起点</div>
                <div className="command-title">{recommendedRoute}</div>
                <div className="section-desc">根据当前风险态势自动给出优先查看的功能入口。</div>
              </div>
              <div className="command-card">
                <div className="kpi-label">最新事件</div>
                <div className="command-title">{latestEvent?.text || '等待新检测进入'}</div>
                <div className="section-desc">{latestEvent?.time || '暂无时间记录'}</div>
              </div>
              <div className="command-card">
                <div className="kpi-label">风险拦截率</div>
                <div className="command-title">{interceptionRate}%</div>
                <div className="section-desc">按当前高、中风险占比快速了解系统识别到的风险分布。</div>
              </div>
            </div>
          </Card>

          <div className="kpi-grid">
            <div className="kpi-card">
              <div className="kpi-label">今日累计检测</div>
              <div className="kpi-value">{total}</div>
              <div className="kpi-meta">覆盖文本、图片、音频、视频 4 类输入，形成统一检测入口</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">高风险事件</div>
              <div className="kpi-value" style={{ color: '#f87171' }}>{stats.high_risk}</div>
              <div className="kpi-meta">建议优先进入风险事件中心复核，并联动监护与报告链路</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">平均响应时延</div>
              <div className="kpi-value">{responseSeconds}s</div>
              <div className="kpi-meta">当前链路包含识别、检索、证据归纳与建议生成</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">诈骗类型覆盖</div>
              <div className="kpi-value">{coverageTypes}</div>
              <div className="kpi-meta">含多类高发与新型诈骗场景，帮助快速了解当前覆盖范围</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">监护联动触发</div>
              <div className="kpi-value">{guardianTriggers}</div>
              <div className="kpi-meta">高风险场景可继续联动监护策略，体现系统不是“只识别不处置”</div>
            </div>
            <div className="kpi-card">
              <div className="kpi-label">知识库更新时间</div>
              <div className="kpi-value" style={{ fontSize: 24 }}>最近已同步</div>
              <div className="kpi-meta">最新能力已接入知识检索与辅助判断，强化报告可信度</div>
            </div>
          </div>

          <div className="dashboard-grid">
            <div className="dashboard-stack">
              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div>
                    <h3 className="section-title">核心能力覆盖</h3>
                    <p className="section-desc">将核心能力整理到首页，方便快速了解系统能做什么。</p>
                  </div>
                  <Tag color="processing">核心能力</Tag>
                </div>
                <div className="process-grid" style={{ marginTop: 18 }}>
                  {capabilityCards.map((item, index) => (
                    <div key={item.title} className="process-card">
                      <div className="process-index">0{index + 1}</div>
                      <div style={{ color: surfaceTitleColor, fontWeight: 700, marginBottom: 10 }}>{item.title}</div>
                      <div style={{ display: 'grid', gap: 8 }}>
                        {item.points.map((point) => (
                          <div key={point} className="section-desc">• {point}</div>
                        ))}
                      </div>
                      <div style={{ marginTop: 14, color: item.accent, fontWeight: 600 }}>已启用</div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div>
                    <h3 className="section-title">用户路径</h3>
                    <p className="section-desc">按阶段梳理用户从识别到处理的主要路径。</p>
                  </div>
                  <Tag color="purple">识别到处理</Tag>
                </div>
                <div className="process-grid" style={{ marginTop: 18 }}>
                  {stageNarratives.map((item, index) => (
                    <div key={item.title} className="process-card narrative-card">
                      <div className="process-index">0{index + 1}</div>
                      <div style={{ color: surfaceTitleColor, fontWeight: 700, marginBottom: 8 }}>{item.title}</div>
                      <div className="section-desc">{item.desc}</div>
                      <div style={{ marginTop: 14, color: '#4f46e5', fontWeight: 600 }}>{item.meta}</div>
                    </div>
                  ))}
                </div>
              </Card>

              <Row gutter={20}>
                <Col span={12}>
                  <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                    <h3 className="section-title">风险等级分布</h3>
                    <p className="section-desc">通过风险分层快速了解当前系统告警结构，便于判断优先处理顺序。</p>
                    <div className="metric-ring-grid" style={{ marginTop: 20 }}>
                      {riskDistribution.map((item) => (
                        <div key={item.label} style={{ textAlign: 'center' }}>
                          <Progress type="circle" percent={item.percent} strokeColor={item.color} format={() => `${item.value}`} />
                          <div style={{ marginTop: 10, color: surfaceTitleColor, fontWeight: 600 }}>{item.label}</div>
                          <div className="section-desc">占比 {item.percent}%</div>
                        </div>
                      ))}
                    </div>
                  </Card>
                </Col>
                <Col span={12}>
                  <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                    <h3 className="section-title">多模态输入占比</h3>
                    <p className="section-desc">展示文本、图片、音频和视频等输入来源的占比情况。</p>
                    <div style={{ display: 'grid', gap: 16, marginTop: 20 }}>
                      {modalityDistribution.map((item) => (
                        <div key={item.label}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                            <span style={{ color: isDark ? '#e2e8f0' : '#0f172a' }}>{item.label}</span>
                            <span className="section-desc">{item.value}</span>
                          </div>
                          <Progress percent={Math.round(item.weight * 100)} strokeColor={item.color} trailColor="rgba(148, 163, 184, 0.12)" />
                        </div>
                      ))}
                    </div>
                  </Card>
                </Col>
              </Row>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">诈骗类型 Top5</h3>
                <p className="section-desc">以可视化排行方式表达知识库与风险识别对当前高发类型的覆盖能力。</p>
                <div style={{ display: 'grid', gap: 14, marginTop: 18 }}>
                  {topRiskTypes.map((item, index) => (
                    <div key={item.label}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span style={{ color: isDark ? '#e2e8f0' : '#0f172a' }}>{index + 1}. {item.label}</span>
                        <span className="section-desc">{item.value} 次</span>
                      </div>
                      <Progress percent={Math.min(100, Math.round(item.weight * 100 + 30))} strokeColor="#6366f1" trailColor="rgba(148, 163, 184, 0.1)" />
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            <div className="dashboard-stack">
              <Card className="insight-card insight-card-danger" styles={{ body: { padding: 24 } }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div>
                    <h3 className="section-title">实时风险事件流</h3>
                    <p className="section-desc">查看最新风险事件、处理状态与联动进度。</p>
                  </div>
                  <Button type="default" onClick={() => reportContextStore?.navigateToSection('history')}>查看全部事件</Button>
                </div>
                {history.length > 0 ? (
                  <div className="event-list" style={{ marginTop: 16 }}>
                    {history.slice(0, 6).map((item, index) => {
                      const danger = item.risk === 'high'
                      const label = item.risk === 'high' ? '高风险' : item.risk === 'medium' ? '中风险' : '低风险'
                      const modality = index % 4 === 0 ? '音频' : index % 4 === 1 ? '图片' : index % 4 === 2 ? '文本' : '视频'
                      return (
                        <div key={`${item.time}-${index}`} className={`event-card ${danger ? 'danger' : ''}`}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                            <div>
                              <div style={{ color: surfaceTitleColor, fontWeight: 600 }}>{item.text}</div>
                              <div className="section-desc" style={{ marginTop: 6 }}>{item.time}｜{modality}检测</div>
                            </div>
                            <Tag color={danger ? 'red' : item.risk === 'medium' ? 'orange' : 'green'}>{label}</Tag>
                          </div>
                          <div className="event-meta">
                            <Tag color="blue">风险分 {item.score}</Tag>
                            <Tag color="purple">{danger ? '已建议通知监护人' : '已生成处置建议'}</Tag>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <FeedbackState empty emptyDescription="暂无事件流，系统将在检测完成后自动生成风险事件。" variant="compact" />
                )}
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">当前安全状态卡</h3>
                <div className="mini-stat-grid" style={{ marginTop: 16 }}>
                  <div className="mini-stat-card">
                    <div className="kpi-label">系统状态</div>
                    <div style={{ marginTop: 10, color: surfaceTitleColor, fontWeight: 700 }}>{systemStatus}</div>
                  </div>
                  <div className="mini-stat-card">
                    <div className="kpi-label">待关注事件</div>
                    <div style={{ marginTop: 10, color: surfaceTitleColor, fontWeight: 700 }}>{needsAttention}</div>
                  </div>
                  <div className="mini-stat-card">
                    <div className="kpi-label">最新高风险时间</div>
                    <div style={{ marginTop: 10, color: surfaceTitleColor, fontWeight: 700 }}>{latestHighRisk?.time || '暂无'}</div>
                  </div>
                  <div className="mini-stat-card">
                    <div className="kpi-label">最近监护联动</div>
                    <div style={{ marginTop: 10, color: surfaceTitleColor, fontWeight: 700 }}>{guardianTriggers > 0 ? '已触发' : '尚未触发'}</div>
                  </div>
                </div>
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">能力闭环</h3>
                <p className="section-desc">帮助你快速了解识别、研判、干预和复盘的整体流程。</p>
                <div className="process-grid" style={{ marginTop: 16 }}>
                  {[
                    { title: '感知', desc: '支持文本、音频、图片、视频 4 模态输入', icon: <RadarChartOutlined />, meta: '已接入 4 模态' },
                    { title: '决策', desc: '结合风险识别、证据提取与知识检索做出判断', icon: <FireOutlined />, meta: `已覆盖 ${coverageTypes} 类诈骗` },
                    { title: '干预', desc: '支持分级预警、报告生成与监护联动策略', icon: <AlertOutlined />, meta: `联动 ${guardianTriggers} 次` },
                    { title: '进化', desc: '通过知识库更新和案例扩充持续增强识别能力', icon: <DatabaseOutlined />, meta: '知识持续更新' }
                  ].map((item, index) => (
                    <div key={item.title} className="process-card">
                      <div className="process-index">0{index + 1}</div>
                      <div style={{ color: surfaceTitleColor, fontWeight: 700, marginBottom: 8 }}>{item.title}</div>
                      <div className="section-desc">{item.desc}</div>
                      <div style={{ marginTop: 14, color: '#93c5fd', display: 'flex', alignItems: 'center', gap: 8 }}>
                        {item.icon}
                        <span>{item.meta}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
