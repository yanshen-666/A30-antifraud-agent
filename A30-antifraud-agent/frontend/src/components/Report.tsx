import { useEffect, useMemo, useState } from 'react'
import { Button, Card, Dropdown, Empty, List, Pagination, Table, Tag, message } from 'antd'
import {
  CheckCircleOutlined,
  CopyOutlined,
  DownloadOutlined,
  FileTextOutlined,
  ReloadOutlined,
  ShareAltOutlined,
  WarningOutlined
} from '@ant-design/icons'
import { getReport } from '../api/report'
import type { ReportData } from '../../../shared/types/report'
import FeedbackState from './FeedbackState'
import { useReportContextStore } from './report-context'

export default function Report() {
  const [report, setReport] = useState<ReportData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [timelinePage, setTimelinePage] = useState(1)
  const [evidencePage, setEvidencePage] = useState(1)
  const [advicePage, setAdvicePage] = useState(1)
  const { reportContext } = useReportContextStore()

  useEffect(() => {
    void loadReport()
  }, [])

  useEffect(() => {
    setTimelinePage(1)
  }, [report?.timeline, reportContext])

  useEffect(() => {
    setEvidencePage(1)
  }, [reportContext?.evidenceList])

  useEffect(() => {
    setAdvicePage(1)
  }, [report?.advice, reportContext?.adviceList])

  const loadReport = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await getReport(7)
      setReport(data)
    } catch {
      setReport(null)
      setError('报告加载失败，请确认后端服务是否可用。')
      message.error('报告加载失败')
    } finally {
      setLoading(false)
    }
  }

  const currentReportContext = reportContext
  const scamData = Object.entries(report?.scam_types || {}).map(([type, count]) => ({
    type,
    count
  }))
  const hasExportableContent = Boolean(report || currentReportContext)

  const exportText = useMemo(() => {
    const lines: string[] = []

    if (currentReportContext) {
      lines.push(
        '反诈报告摘要',
        `风险等级：${currentReportContext.risk}`,
        `风险分：${currentReportContext.score}`,
        `来源：${currentReportContext.sourceLabel}`,
        `生成时间：${currentReportContext.generatedAt}`,
        `处置结论：${currentReportContext.disposition}`,
        `建议摘要：${currentReportContext.recommendation}`,
        `证据摘要：${currentReportContext.evidenceSummary}`,
        `建议动作：${currentReportContext.followUpAction}`,
        '',
        '报告内容',
        currentReportContext.summary
      )

      if (currentReportContext.evidenceList.length > 0) {
        lines.push('', '证据列表', ...currentReportContext.evidenceList.map((item) => `- ${item}`))
      }

      if (currentReportContext.adviceList.length > 0) {
        lines.push('', '建议列表', ...currentReportContext.adviceList.map((item) => `- ${item}`))
      }
    }

    if (report) {
      lines.push(
        '',
        '最近7天统计',
        `生成时间：${report.generated_at}`,
        `统计周期：${report.period}`,
        `总检测次数：${report.summary.total}`,
        `高风险：${report.summary.high_risk}`,
        `中风险：${report.summary.medium_risk}`,
        `低风险：${report.summary.low_risk}`
      )

      if (Object.keys(report.scam_types || {}).length > 0) {
        lines.push('', '诈骗类型统计', ...Object.entries(report.scam_types || {}).map(([k, v]) => `- ${k}：${v}`))
      }

      if (report.timeline.length > 0) {
        lines.push('', '风险事件时间线', ...report.timeline.map((item) => `- ${item.time}｜${item.risk}｜${item.text}`))
      }

      if (report.advice.length > 0) {
        lines.push('', '安全建议', ...report.advice.map((item, index) => `${index + 1}. ${item}`))
      }
    }

    return lines.join('\n')
  }, [currentReportContext, report])

  const copySummary = async () => {
    if (!hasExportableContent) {
      message.warning('当前暂无可导出的报告内容，请先从检测页或历史页生成报告。')
      return
    }

    try {
      await navigator.clipboard.writeText(exportText)
      message.success('报告内容已复制到剪贴板，可直接粘贴到备忘录或聊天中保存。')
    } catch {
      message.error('复制失败，请稍后重试。')
    }
  }

  const shareGuide = () => {
    if (!hasExportableContent) {
      message.warning('当前暂无可分享的报告内容，请先生成报告。')
      return
    }

    message.info('请先复制摘要或导出文件，再通过浏览器或聊天工具继续分享当前报告。Web 端暂不支持原生一键转发。')
  }

  const exportJSON = () => {
    if (!report) return
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `安全报告_${new Date().toISOString().split('T')[0]}.json`
    a.click()
    message.success('导出成功')
  }

  const exportTXT = () => {
    if (!hasExportableContent) {
      message.warning('当前暂无可导出的报告内容，请先从检测页或历史页生成报告。')
      return
    }

    const blob = new Blob([exportText], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `安全报告_${new Date().toISOString().split('T')[0]}.txt`
    a.click()
    message.success('已导出文本报告，可继续分享或归档。')
  }

  const exportCSV = () => {
    if (!report?.timeline.length) {
      message.warning('当前暂无可导出的时间线内容，请先刷新统计报告。')
      return
    }
    let csv = '时间,内容,风险等级,风险分数\n'
    report.timeline.forEach((item) => {
      csv += `"${item.time}","${item.text}","${item.risk}","${item.score || 0}"\n`
    })
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `安全报告_${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    message.success('已导出时间线 CSV，可用于继续分析或留档。')
  }

  const summaryRiskClass = currentReportContext
    ? currentReportContext.risk === 'high'
      ? 'high'
      : currentReportContext.risk === 'medium'
        ? 'medium'
        : 'low'
    : report && report.summary.high_risk > 0
      ? 'high'
      : report && report.summary.medium_risk > 0
        ? 'medium'
        : 'low'
  const reportStatusText = hasExportableContent ? '报告内容已可导出' : '等待检测或历史页生成报告'
  const reportStory = currentReportContext
    ? `当前已基于${currentReportContext.sourceLabel}生成正式报告，可直接查看风险结论、证据摘要与后续建议。`
    : report
      ? `当前已汇总 ${report.summary.total} 次检测结果，并形成可导出、可留存的阶段性安全报告。`
      : '报告中心将承接检测页与历史页结果，统一输出正式报告、证据摘要与时间线记录。'
  const reportHighlights = [
    {
      label: '输出状态',
      value: hasExportableContent ? '已就绪' : '待生成',
      meta: hasExportableContent ? '支持复制、分享指引与多格式导出' : '检测或历史页生成内容后即可承接'
    },
    {
      label: '报告来源',
      value: currentReportContext?.sourceLabel || '统计报告',
      meta: '支持检测结果、历史筛选结果与周期统计汇总'
    },
    {
      label: '证据条数',
      value: currentReportContext?.evidenceList.length ?? report?.timeline.length ?? 0,
      meta: '用于突出报告并非只有结论，而是具备证据支撑'
    },
    {
      label: '导出方式',
      value: report ? 'JSON / TXT / CSV' : 'TXT',
      meta: '满足答辩展示、归档留存与后续分析需要'
    }
  ]

  const reportFlow = [
    {
      title: '承接检测结果',
      desc: currentReportContext ? `已接收来自${currentReportContext.sourceLabel}的报告上下文。` : '等待检测页或历史页推送正式报告内容。',
      state: currentReportContext ? 'done' : 'waiting'
    },
    {
      title: '汇总关键证据',
      desc: currentReportContext?.evidenceSummary || '将在此提炼诈骗话术、行为特征与关键命中证据。',
      state: currentReportContext?.evidenceList.length ? 'done' : hasExportableContent ? 'active' : 'waiting'
    },
    {
      title: '生成处置建议',
      desc: currentReportContext?.recommendation || (report?.advice[0] || '将整合建议动作、后续跟进与归档说明。'),
      state: hasExportableContent ? 'active' : 'waiting'
    },
    {
      title: '导出正式报告',
      desc: '支持复制摘要、分享指引与多格式导出，承接答辩展示与留档场景。',
      state: hasExportableContent ? 'active' : 'waiting'
    }
  ]

  const timelineHighlights = (report?.timeline || []).slice(0, 3).map((item, index) => ({
    ...item,
    title: index === 0 ? '最近一次风险事件' : `风险事件 ${index + 1}`,
    status: item.risk === 'high' ? '建议立即重点处置' : item.risk === 'medium' ? '建议继续核验' : '建议留档观察'
  }))

  const timelinePageSize = 4
  const timelineTotal = report?.timeline.length || 0
  const pagedTimeline = useMemo(() => {
    const timeline = report?.timeline || []
    const start = (timelinePage - 1) * timelinePageSize
    return timeline.slice(start, start + timelinePageSize)
  }, [report?.timeline, timelinePage])
  const timelineTotalPages = Math.max(1, Math.ceil(timelineTotal / timelinePageSize))

  const evidenceItems = currentReportContext?.evidenceList || []
  const evidencePageSize = 4
  const pagedEvidence = useMemo(() => {
    const start = (evidencePage - 1) * evidencePageSize
    return evidenceItems.slice(start, start + evidencePageSize)
  }, [evidenceItems, evidencePage])
  const evidenceTotalPages = Math.max(1, Math.ceil(evidenceItems.length / evidencePageSize))

  const adviceItems = currentReportContext?.adviceList.length ? currentReportContext.adviceList : (report?.advice || [])
  const advicePageSize = 4
  const pagedAdvice = useMemo(() => {
    const start = (advicePage - 1) * advicePageSize
    return adviceItems.slice(start, start + advicePageSize)
  }, [adviceItems, advicePage])
  const adviceTotalPages = Math.max(1, Math.ceil(adviceItems.length / advicePageSize))

  const distributionCards = report ? [
    { label: '总检测次数', value: report.summary.total, meta: '统计周期内已纳入分析中心的检测总量' },
    { label: '高风险事件', value: report.summary.high_risk, meta: '优先进入重点干预与报告展示链路' },
    { label: '中风险事件', value: report.summary.medium_risk, meta: '建议继续复核与结合知识证据说明' },
    { label: '低风险事件', value: report.summary.low_risk, meta: '可作为留档与系统稳定运行证明' }
  ] : []

  return (
    <div className="page-shell">
      <div className="page-hero">
        <div>
          <span className="status-pill info" style={{ marginBottom: 16 }}>灵盾反诈卫士 · 正式报告中心</span>
          <h1 className="page-hero-title">风险结论与处置报告中枢</h1>
          <p className="page-hero-subtitle">{reportStory}</p>
        </div>
        <div className="page-hero-side">
          <span className={`status-pill ${hasExportableContent ? 'success' : 'info'}`}>
            {reportStatusText}
          </span>
          <div className="tag-cluster">
            <Tag color="blue">正式输出</Tag>
            <Tag color="purple">证据汇总</Tag>
            <Tag color="red">处置建议</Tag>
            <Tag color="green">留档导出</Tag>
          </div>
          <div style={{ display: 'grid', gap: 10, textAlign: 'right' }}>
            <div className="section-desc">当前来源：{currentReportContext?.sourceLabel || '最近统计报告'}</div>
            <div className="section-desc">证据数量：{currentReportContext?.evidenceList.length ?? report?.timeline.length ?? 0}</div>
            <div className="section-desc">时间线页数：第 {timelinePage} / {timelineTotalPages} 页</div>
          </div>
        </div>
      </div>

      <Card className="insight-card" styles={{ body: { padding: 24 } }}>
        <FeedbackState
          loading={loading}
          loadingTip="正在加载报告数据..."
          error={error}
          empty={!loading && !report && !error && !currentReportContext}
          emptyDescription="暂无可用报告。请先从检测页或历史页生成内容。"
        />
        {!loading && !error && (report || currentReportContext) && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap', marginBottom: 18 }}>
              <div>
                <h3 className="section-title">报告操作台</h3>
                <p className="section-desc">导出、复制与分享动作集中在顶部，避免被长内容区挤到页面下方。</p>
              </div>
              <div className="action-grid" style={{ minWidth: 320 }}>
                <Button type="primary" size="large" icon={<DownloadOutlined />} disabled={!hasExportableContent} onClick={exportTXT}>
                  立即导出报告
                </Button>
                <Button size="large" icon={<CopyOutlined />} onClick={() => void copySummary()} disabled={!hasExportableContent}>复制摘要</Button>
                <Button size="large" icon={<ShareAltOutlined />} onClick={shareGuide} disabled={!hasExportableContent}>分享指引</Button>
                <Dropdown menu={{
                  items: [
                    { key: 'json', label: '导出JSON', onClick: exportJSON },
                    { key: 'txt', label: '导出TXT', onClick: exportTXT },
                    { key: 'csv', label: '导出CSV', onClick: exportCSV }
                  ]
                }}>
                  <Button icon={<FileTextOutlined />} disabled={!hasExportableContent}>更多导出方式</Button>
                </Dropdown>
                <Button icon={<ReloadOutlined />} onClick={loadReport} loading={loading}>刷新统计</Button>
              </div>
            </div>

            <div className="kpi-grid" style={{ marginTop: 8, marginBottom: 0 }}>
              {reportHighlights.map((item) => (
                <div key={item.label} className="kpi-card">
                  <div className="kpi-label">{item.label}</div>
                  <div className="kpi-value" style={typeof item.value === 'string' && item.value.length > 10 ? { fontSize: 22 } : undefined}>{item.value}</div>
                  <div className="kpi-meta">{item.meta}</div>
                </div>
              ))}
            </div>

            <div className="dashboard-grid" style={{ marginTop: 20 }}>
              <div className="dashboard-stack">
                <div className={`risk-hero ${summaryRiskClass}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start' }}>
                    <div>
                      <div className="kpi-label">报告总评</div>
                      <div style={{ marginTop: 10, fontSize: 30, fontWeight: 700, color: '#0f172a' }}>
                        {currentReportContext ? currentReportContext.disposition : '最近统计报告已生成'}
                      </div>
                      <div className="section-desc" style={{ marginTop: 10 }}>
                        {currentReportContext ? currentReportContext.summary : '当前展示最近统计周期内的风险事件、诈骗类型与安全建议。'}
                      </div>
                    </div>
                    <WarningOutlined style={{ fontSize: 28, color: summaryRiskClass === 'high' ? '#f87171' : summaryRiskClass === 'medium' ? '#fbbf24' : '#4ade80' }} />
                  </div>
                  <div className="tag-cluster" style={{ marginTop: 16 }}>
                    {(currentReportContext?.riskTags.length ? currentReportContext.riskTags : [
                      `风险等级 ${summaryRiskClass}`,
                      `证据 ${currentReportContext?.evidenceList.length ?? report?.timeline.length ?? 0} 条`,
                      `导出 ${hasExportableContent ? '就绪' : '待生成'}`
                    ]).map((item) => (
                      <Tag key={item} color="blue">{item}</Tag>
                    ))}
                  </div>
                </div>

                <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                  <h3 className="section-title">报告生成流程</h3>
                  <p className="section-desc">让报告页从“导出面板”升级成可讲解的结论产出中心，突出从检测结果到正式报告的完整链路。</p>
                  <div className="flow-list" style={{ marginTop: 18 }}>
                    {reportFlow.map((step) => {
                      const iconColor = step.state === 'done' ? '#22c55e' : step.state === 'active' ? '#3b82f6' : '#64748b'
                      return (
                        <div key={step.title} className="flow-item">
                          <div className="flow-icon" style={{ background: `${iconColor}22`, color: iconColor }}>
                            {step.state === 'done' ? <CheckCircleOutlined /> : step.state === 'active' ? <WarningOutlined /> : <FileTextOutlined />}
                          </div>
                          <div>
                            <div style={{ color: '#0f172a', fontWeight: 600 }}>{step.title}</div>
                            <div className="section-desc" style={{ marginTop: 6 }}>{step.desc}</div>
                            <div style={{ marginTop: 8, fontSize: 12, color: iconColor }}>
                              {step.state === 'done' ? '已完成' : step.state === 'active' ? '进行中' : '待生成'}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </Card>
              </div>

              <div className="dashboard-stack">
                <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                    <div>
                      <h3 className="section-title">关键证据</h3>
                      <p className="section-desc">分页展示证据摘要，避免一次性拉长整页。</p>
                    </div>
                    <div className="tag-cluster">
                      <Tag color="blue">第 {evidencePage} / {evidenceTotalPages} 页</Tag>
                      <Tag color="purple">共 {evidenceItems.length} 条</Tag>
                    </div>
                  </div>
                  {evidenceItems.length ? (
                    <>
                      <div className="event-list" style={{ marginTop: 16 }}>
                        {pagedEvidence.map((item, index) => (
                          <div key={`${item}-${index}`} className="event-card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' }}>
                              <div style={{ color: '#334155' }}>{item}</div>
                              <Tag color="blue">证据命中</Tag>
                            </div>
                          </div>
                        ))}
                      </div>
                      <Pagination
                        style={{ marginTop: 18, justifyContent: 'flex-end' }}
                        current={evidencePage}
                        pageSize={evidencePageSize}
                        total={evidenceItems.length}
                        onChange={setEvidencePage}
                        showSizeChanger={false}
                      />
                    </>
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无单条证据列表。" />
                  )}
                </Card>

                <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                    <div>
                      <h3 className="section-title">建议动作 / 处置结论</h3>
                      <p className="section-desc">分页承接建议项，避免和时间线一起形成过长页面。</p>
                    </div>
                    <div className="tag-cluster">
                      <Tag color="green">第 {advicePage} / {adviceTotalPages} 页</Tag>
                      <Tag color="cyan">共 {adviceItems.length} 条</Tag>
                    </div>
                  </div>
                  {adviceItems.length ? (
                    <>
                      <List
                        style={{ marginTop: 16 }}
                        size="small"
                        dataSource={pagedAdvice}
                        renderItem={(item) => (
                          <List.Item>
                            <CheckCircleOutlined style={{ color: '#22c55e', marginRight: 8 }} />
                            <span style={{ color: '#334155' }}>{item}</span>
                          </List.Item>
                        )}
                      />
                      <Pagination
                        style={{ marginTop: 18, justifyContent: 'flex-end' }}
                        current={advicePage}
                        pageSize={advicePageSize}
                        total={adviceItems.length}
                        onChange={setAdvicePage}
                        showSizeChanger={false}
                      />
                    </>
                  ) : (
                    <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无安全建议。" />
                  )}
                </Card>

                {distributionCards.length > 0 && (
                  <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                    <h3 className="section-title">统计摘要卡</h3>
                    <div className="mini-stat-grid" style={{ marginTop: 16 }}>
                      {distributionCards.map((item) => (
                        <div key={item.label} className="mini-stat-card">
                          <div className="kpi-label">{item.label}</div>
                          <div style={{ marginTop: 10, color: '#0f172a', fontWeight: 700 }}>{item.value}</div>
                          <div className="section-desc" style={{ marginTop: 8 }}>{item.meta}</div>
                        </div>
                      ))}
                    </div>
                  </Card>
                )}
              </div>
            </div>
          </>
        )}
      </Card>

      {(report || currentReportContext) && (
        <div className="dashboard-grid" style={{ marginTop: 20 }}>
          <div className="dashboard-stack">
            <Card className="insight-card" styles={{ body: { padding: 24 } }}>
              <h3 className="section-title">诈骗类型统计</h3>
              {scamData.length > 0 ? (
                <Table
                  style={{ marginTop: 16 }}
                  dataSource={scamData}
                  columns={[
                    { title: '诈骗类型', dataIndex: 'type', key: 'type' },
                    { title: '检测次数', dataIndex: 'count', key: 'count' }
                  ]}
                  rowKey="type"
                  pagination={false}
                />
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无诈骗类型统计。" />
              )}
            </Card>

            <Card className="insight-card" styles={{ body: { padding: 24 } }}>
              <h3 className="section-title">重点时间线卡</h3>
              {timelineHighlights.length > 0 ? (
                <div className="event-list" style={{ marginTop: 16 }}>
                  {timelineHighlights.map((item, index) => {
                    const riskColor = item.risk === 'high' ? '#ef4444' : item.risk === 'medium' ? '#f59e0b' : '#22c55e'
                    return (
                      <div key={`${item.time}-${index}`} className="event-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                          <div>
                            <div style={{ color: '#0f172a', fontWeight: 600 }}>{item.title}</div>
                            <div className="section-desc" style={{ marginTop: 6 }}>{item.time}</div>
                          </div>
                          <Tag color={item.risk === 'high' ? 'red' : item.risk === 'medium' ? 'orange' : 'green'}>{item.risk}</Tag>
                        </div>
                        <div style={{ marginTop: 10, color: '#334155' }}>{item.text}</div>
                        <div style={{ marginTop: 10, fontSize: 12, color: riskColor }}>{item.status}｜风险分 {item.score || 0}</div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无重点时间线内容。" />
              )}
            </Card>
          </div>

          <div className="dashboard-stack">
            <Card className="insight-card" styles={{ body: { padding: 24 } }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                <div>
                  <h3 className="section-title">风险事件时间线</h3>
                  <p className="section-desc">分页保留时间线结构，避免长列表和上方内容叠加后过长。</p>
                </div>
                <div className="tag-cluster">
                  <Tag color="blue">第 {timelinePage} / {timelineTotalPages} 页</Tag>
                  <Tag color="purple">共 {timelineTotal} 条</Tag>
                </div>
              </div>
              {timelineTotal > 0 ? (
                <>
                  <div className="flow-list" style={{ marginTop: 16 }}>
                    {pagedTimeline.map((item, index) => {
                      const iconColor = item.risk === 'high' ? '#ef4444' : item.risk === 'medium' ? '#f59e0b' : '#22c55e'
                      return (
                        <div key={`${item.time}-${index}`} className="flow-item">
                          <div className="flow-icon" style={{ background: `${iconColor}22`, color: iconColor }}>
                            <WarningOutlined />
                          </div>
                          <div>
                            <div style={{ color: '#0f172a', fontWeight: 600 }}>{item.time}</div>
                            <div className="section-desc" style={{ marginTop: 6 }}>{item.text}</div>
                            <div style={{ marginTop: 8, color: iconColor, fontSize: 12 }}>风险等级：{item.risk} / 分数：{item.score || 0}</div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                  <Pagination
                    style={{ marginTop: 18, justifyContent: 'flex-end' }}
                    current={timelinePage}
                    pageSize={timelinePageSize}
                    total={timelineTotal}
                    onChange={setTimelinePage}
                    showSizeChanger={false}
                  />
                </>
              ) : (
                <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无风险事件时间线。" />
              )}
            </Card>
          </div>
        </div>
      )}
    </div>
  )
}
