import { useEffect, useMemo, useState } from 'react'
import { Button, Card, Empty, List, Pagination, Segmented, Space, Tag } from 'antd'
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  FileSearchOutlined,
  FileTextOutlined,
  RadarChartOutlined,
  SafetyCertificateOutlined,
  WarningOutlined
} from '@ant-design/icons'
import { getHistory, getStats } from '../api/analysis'
import type { HistoryItem, RiskLevel, StatsResult } from '../../../shared/types/analysis'
import { buildHistoryAggregateReportContext, buildHistoryItemReportContext, type ReportContext } from '../../../shared/types/report'
import FeedbackState from './FeedbackState'
import { useReportContextStore } from './report-context'

function buildAggregateInput(records: HistoryItem[]) {
  const highRiskCount = records.filter((item) => item.risk === 'high').length
  const mediumRiskCount = records.filter((item) => item.risk === 'medium').length
  const lowRiskCount = records.filter((item) => item.risk === 'low').length
  const risk: RiskLevel = highRiskCount > 0 ? 'high' : mediumRiskCount > 0 ? 'medium' : 'low'
  const maxScore = records.reduce((currentMax, item) => Math.max(currentMax, item.score), 0)

  return {
    risk,
    score: maxScore,
    summary: `当前筛选结果共 ${records.length} 条记录，其中高风险 ${highRiskCount} 条、中风险 ${mediumRiskCount} 条、低风险 ${lowRiskCount} 条。`,
    sourceLabel: 'Web 历史筛选报告',
    generatedAt: '来自历史页筛选操作',
    evidenceSummary: '当前报告基于历史记录筛选结果自动汇总生成。',
    riskTags: [
      `高风险 ${highRiskCount}`,
      `中风险 ${mediumRiskCount}`,
      `低风险 ${lowRiskCount}`
    ],
    evidenceList: records.slice(0, 5).map((item) => `${item.time}｜${item.text}`)
  }
}

const filterOptions: Array<{ label: string, value: 'all' | RiskLevel }> = [
  { label: '全部', value: 'all' },
  { label: '高风险', value: 'high' },
  { label: '中风险', value: 'medium' },
  { label: '低风险', value: 'low' }
]

export default function History() {
  const [records, setRecords] = useState<HistoryItem[]>([])
  const [stats, setStats] = useState<StatsResult>({ total: 0, high_risk: 0, medium_risk: 0, safe: 0 })
  const [activeFilter, setActiveFilter] = useState<'all' | RiskLevel>('all')
  const [page, setPage] = useState(1)
  const [reportContext, setLocalReportContext] = useState<ReportContext | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const { setReportContext, openReport } = useReportContextStore()

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError('')
      try {
        const [history, statsData] = await Promise.all([getHistory(), getStats()])
        setRecords(history)
        setStats(statsData)
      } catch {
        setRecords([])
        setStats({ total: 0, high_risk: 0, medium_risk: 0, safe: 0 })
        setError('历史记录加载失败，请确认后端服务是否可用。')
      } finally {
        setLoading(false)
      }
    }

    void load()
  }, [])

  const filteredRecords = useMemo(() => {
    if (activeFilter === 'all') {
      return records
    }

    return records.filter((item) => item.risk === activeFilter)
  }, [activeFilter, records])

  useEffect(() => {
    setPage(1)
  }, [activeFilter])

  const pageSize = 4
  const pagedRecords = useMemo(() => {
    const start = (page - 1) * pageSize
    return filteredRecords.slice(start, start + pageSize)
  }, [filteredRecords, page])

  const totalPages = Math.max(1, Math.ceil(filteredRecords.length / pageSize))
  const totalCount = stats.total || records.length
  const highRiskCount = stats.high_risk || records.filter((item) => item.risk === 'high').length
  const mediumRiskCount = stats.medium_risk || records.filter((item) => item.risk === 'medium').length
  const lowRiskCount = stats.safe || records.filter((item) => item.risk === 'low').length
  const filterLabel = activeFilter === 'high' ? '高风险' : activeFilter === 'medium' ? '中风险' : activeFilter === 'low' ? '低风险' : '全部'
  const latestRecord = filteredRecords[0] || records[0]
  const pageStart = filteredRecords.length === 0 ? 0 : (page - 1) * pageSize + 1
  const pageEnd = Math.min(page * pageSize, filteredRecords.length)

  const trendItems = useMemo(() => {
    return filteredRecords.slice(0, 4).map((item, index) => ({
      ...item,
      title: index === 0 ? '最新事件' : `历史事件 ${index + 1}`,
      status: item.risk === 'high' ? '建议重点干预' : item.risk === 'medium' ? '建议继续复核' : '建议观察留档'
    }))
  }, [filteredRecords])

  const summaryCards = [
    { label: '累计事件', value: totalCount, meta: '已纳入风险追踪中心统一管理' },
    { label: '高风险事件', value: highRiskCount, meta: '优先进入监护与报告链路', color: '#f87171' },
    { label: '当前视图数量', value: filteredRecords.length, meta: `当前查看${filterLabel}记录` },
    { label: '当前页范围', value: filteredRecords.length > 0 ? `${pageStart}-${pageEnd}` : '--', meta: `第 ${page} / ${totalPages} 页事件范围` },
    { label: '最近事件时间', value: latestRecord?.time?.slice(11, 16) || '--:--', meta: latestRecord ? '最新事件已进入追踪视图' : '等待事件进入' },
    { label: '可生成报告', value: filteredRecords.length > 0 ? '已就绪' : '等待事件', meta: '支持从筛选结果和单条事件快速生成正式输出' }
  ]
  const heroStatusText = filteredRecords.length > 0 ? `${filterLabel}事件视图已生成` : records.length > 0 ? '历史事件已接入' : '等待事件进入'
  const heroStatusClass = activeFilter === 'high' ? 'danger' : activeFilter === 'medium' ? 'warning' : records.length > 0 ? 'success' : 'info'
  const eventStory = latestRecord
    ? `当前聚焦 ${filterLabel} 风险事件，可围绕最近一条“${latestRecord.text}”继续查看报告、复核线索与后续处置。`
    : '系统会把检测结果自动沉淀为风险事件，支持筛选、追踪、归档与报告输出。'

  const generateAggregateReport = () => {
    const nextReportContext = buildHistoryAggregateReportContext(buildAggregateInput(filteredRecords))
    setLocalReportContext(nextReportContext)
    setReportContext(nextReportContext)
    openReport()
  }

  return (
    <div className="page-shell">
      <div className="page-hero">
        <div>
          <span className="status-pill info" style={{ marginBottom: 16 }}>灵盾反诈卫士 · 风险事件中心</span>
          <h1 className="page-hero-title">案件追踪与归档中心</h1>
          <p className="page-hero-subtitle">{eventStory}</p>
        </div>
        <div className="page-hero-side">
          <span className={`status-pill ${heroStatusClass}`}>{heroStatusText}</span>
          <Space wrap>
            <Tag color="red">风险复核</Tag>
            <Tag color="purple">报告联动</Tag>
            <Tag color="blue">历史留档</Tag>
            <Tag color="cyan">事件归档</Tag>
          </Space>
          <div className="tag-cluster" style={{ justifyContent: 'flex-end' }}>
            <Tag color="red">高风险 {highRiskCount}</Tag>
            <Tag color="orange">中风险 {mediumRiskCount}</Tag>
            <Tag color="green">低风险 {lowRiskCount}</Tag>
          </div>
          <div style={{ display: 'grid', gap: 10, textAlign: 'right' }}>
            <div className="section-desc">当前视图：{filterLabel}</div>
            <div className="section-desc">筛选结果：{filteredRecords.length} 条</div>
            <div className="section-desc">当前页：第 {page} / {totalPages} 页</div>
          </div>
        </div>
      </div>

      <FeedbackState
        loading={loading}
        loadingTip="正在加载风险事件与筛选数据..."
        error={error}
        empty={!loading && records.length === 0 && !error}
        emptyDescription="暂无风险事件，系统将在检测完成后自动进入追踪视图。"
      />

      {!loading && !error && records.length > 0 && (
        <>
          <div className="kpi-grid">
            {summaryCards.map((item) => (
              <div key={item.label} className="kpi-card">
                <div className="kpi-label">{item.label}</div>
                <div className="kpi-value" style={item.color ? { color: item.color } : undefined}>{item.value}</div>
                <div className="kpi-meta">{item.meta}</div>
              </div>
            ))}
          </div>

          <div className="dashboard-grid" style={{ marginTop: 20 }}>
            <div className="dashboard-stack">
              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div>
                    <h3 className="section-title">筛选与报告操作台</h3>
                    <p className="section-desc">筛选结果变化时，页面会自动回到第一页，并保留清晰的页码与摘要，避免高低风险切换过于突兀。</p>
                  </div>
                  <div className="action-grid" style={{ minWidth: 280 }}>
                    <Button type="primary" size="large" icon={<FileTextOutlined />} onClick={generateAggregateReport}>
                      生成筛选报告
                    </Button>
                    <Button size="large" onClick={() => setActiveFilter('high')} disabled={activeFilter === 'high'}>
                      快速查看高风险
                    </Button>
                  </div>
                </div>
                <Segmented
                  style={{ marginTop: 18 }}
                  block
                  value={activeFilter}
                  onChange={(value) => setActiveFilter(value as 'all' | RiskLevel)}
                  options={filterOptions}
                />
                <div className="mini-stat-grid" style={{ marginTop: 18 }}>
                  <div className="mini-stat-card">
                    <div className="kpi-label">高风险</div>
                    <div style={{ marginTop: 10, color: '#f87171', fontWeight: 700 }}>{highRiskCount}</div>
                  </div>
                  <div className="mini-stat-card">
                    <div className="kpi-label">中风险</div>
                    <div style={{ marginTop: 10, color: '#fbbf24', fontWeight: 700 }}>{mediumRiskCount}</div>
                  </div>
                  <div className="mini-stat-card">
                    <div className="kpi-label">低风险</div>
                    <div style={{ marginTop: 10, color: '#4ade80', fontWeight: 700 }}>{lowRiskCount}</div>
                  </div>
                  <div className="mini-stat-card">
                    <div className="kpi-label">当前页</div>
                    <div style={{ marginTop: 10, color: '#0f172a', fontWeight: 700 }}>{page}/{totalPages}</div>
                  </div>
                </div>
                <div className="mini-stat-grid" style={{ marginTop: 16 }}>
                  <div className="mini-stat-card">
                    <div className="kpi-label">当前视图</div>
                    <div style={{ marginTop: 10, color: '#0f172a', fontWeight: 700 }}>{filterLabel}</div>
                    <div className="section-desc" style={{ marginTop: 8 }}>已筛选 {filteredRecords.length} 条事件</div>
                  </div>
                  <div className="mini-stat-card">
                    <div className="kpi-label">当前页范围</div>
                    <div style={{ marginTop: 10, color: '#0f172a', fontWeight: 700 }}>{filteredRecords.length > 0 ? `${pageStart}-${pageEnd}` : '--'}</div>
                    <div className="section-desc" style={{ marginTop: 8 }}>每页展示 {pageSize} 条，阅读更稳定</div>
                  </div>
                </div>
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                  <div>
                    <h3 className="section-title">风险事件列表</h3>
                    <p className="section-desc">按分页查看风险等级、内容摘要、时间和后续动作，避免长列表把核心操作挤到页面下方。</p>
                  </div>
                  <div className="tag-cluster">
                    <Tag color="blue">第 {page} 页</Tag>
                    <Tag color="purple">共 {totalPages} 页</Tag>
                    <Tag color="cyan">当前显示 {pagedRecords.length} 条</Tag>
                  </div>
                </div>
                <div className="event-list" style={{ marginTop: 18 }}>
                  {pagedRecords.map((item, index) => {
                    const danger = item.risk === 'high'
                    const riskText = item.risk === 'high' ? '高风险' : item.risk === 'medium' ? '中风险' : '低风险'
                    return (
                      <div key={`${item.time}-${index}`} className={`event-card ${danger ? 'danger' : ''}`}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
                          <div>
                            <div style={{ color: '#0f172a', fontWeight: 600 }}>{item.text}</div>
                            <div className="section-desc" style={{ marginTop: 8 }}>{item.time}</div>
                          </div>
                          <Tag color={danger ? 'red' : item.risk === 'medium' ? 'orange' : 'green'}>{riskText}</Tag>
                        </div>
                        <div className="event-meta">
                          <Tag color="blue">风险分 {item.score}</Tag>
                          <Tag color="purple">{danger ? '优先进入监护联动' : item.risk === 'medium' ? '建议继续复核' : '建议观察留档'}</Tag>
                        </div>
                        <Button
                          size="small"
                          type={danger ? 'primary' : 'default'}
                          style={{ marginTop: 14 }}
                          onClick={() => {
                            const nextReportContext = buildHistoryItemReportContext(item, 'Web 历史单条记录生成')
                            setLocalReportContext(nextReportContext)
                            setReportContext(nextReportContext)
                            openReport()
                          }}
                        >
                          查看事件报告
                        </Button>
                      </div>
                    )
                  })}
                </div>
                <Pagination
                  style={{ marginTop: 18, justifyContent: 'flex-end' }}
                  current={page}
                  pageSize={pageSize}
                  total={filteredRecords.length}
                  onChange={setPage}
                  showSizeChanger={false}
                />
              </Card>
            </div>

            <div className="dashboard-stack">
              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">事件处理流程</h3>
                <p className="section-desc">按“检测 → 识别 → 预警 → 联动 → 报告 → 归档”组织处理过程，流程区固定保持在右侧上方，切换筛选时也更易继续阅读。</p>
                {trendItems.length > 0 ? (
                  <div className="flow-list" style={{ marginTop: 18 }}>
                    {trendItems.map((item) => {
                      const iconColor = item.risk === 'high' ? '#ef4444' : item.risk === 'medium' ? '#f59e0b' : '#22c55e'
                      return (
                        <div key={`${item.time}-${item.title}`} className="flow-item">
                          <div className="flow-icon" style={{ background: `${iconColor}22`, color: iconColor }}>
                            {item.risk === 'high' ? <WarningOutlined /> : item.risk === 'medium' ? <RadarChartOutlined /> : <SafetyCertificateOutlined />}
                          </div>
                          <div>
                            <div style={{ color: '#0f172a', fontWeight: 600 }}>{item.title}</div>
                            <div className="section-desc" style={{ marginTop: 4 }}>{item.time}</div>
                            <div style={{ marginTop: 8, color: '#334155' }}>{item.text}</div>
                            <div style={{ marginTop: 8, fontSize: 12, color: iconColor }}>{item.status}</div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无可展示的追踪时间线。" />
                )}
              </Card>

              {reportContext && (
                <Card className="insight-card" title="筛选报告摘要" extra={<Button size="small" onClick={openReport}>前往报告页</Button>} styles={{ body: { paddingTop: 16 } }}>
                  <p style={{ color: '#475569' }}>来源：{reportContext.sourceLabel}</p>
                  <p style={{ color: '#475569' }}>处置结论：{reportContext.disposition}</p>
                  <p className="section-desc">{reportContext.summary}</p>
                  <div className="tag-cluster" style={{ marginTop: 12 }}>
                    {reportContext.riskTags.map((item) => (
                      <Tag key={item} color="blue">{item}</Tag>
                    ))}
                  </div>
                </Card>
              )}

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">后续动作建议</h3>
                {filteredRecords.length > 0 ? (
                  <List
                    size="small"
                    dataSource={[
                      `优先复核 ${highRiskCount} 条高风险事件并确认是否需要监护联动。`,
                      `当前 ${filterLabel} 视图共 ${filteredRecords.length} 条记录，建议优先导出筛选报告。`,
                      '结合画像页与监护页继续安排后续防护与干预。'
                    ]}
                    renderItem={(item) => (
                      <List.Item>
                        <CheckCircleOutlined style={{ color: '#22c55e', marginRight: 8 }} />
                        <span style={{ color: '#334155' }}>{item}</span>
                      </List.Item>
                    )}
                  />
                ) : (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无可展示的动作建议。" />
                )}
                <div className="action-grid" style={{ marginTop: 16 }}>
                  <Button type="primary" icon={<FileTextOutlined />} onClick={generateAggregateReport}>
                    生成汇总报告
                  </Button>
                  <Button icon={<FileSearchOutlined />}>查看重点事件</Button>
                  <Button icon={<ClockCircleOutlined />}>持续观察趋势</Button>
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
