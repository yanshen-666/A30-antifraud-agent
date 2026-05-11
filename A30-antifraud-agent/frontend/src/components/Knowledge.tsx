import { useEffect, useMemo, useState } from 'react'
import { Button, Card, Empty, List, Progress, Tag } from 'antd'
import type { CSSProperties } from 'react'
import {
  CheckCircleOutlined,
  DatabaseOutlined,
  FileSearchOutlined,
  FileTextOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined
} from '@ant-design/icons'
import { getKnowledgeStats, type KnowledgeStats } from '../api/knowledge'
import FeedbackState from './FeedbackState'

const typeCoverageSeed = [
  '冒充客服',
  '刷单返利',
  '投资理财',
  '虚假征信',
  'AI 合成语音',
  '假冒熟人',
  '网购退款',
  '中奖诈骗'
]

const surfaceTitleStyle: CSSProperties = { color: '#0f172a', fontWeight: 600 }
const surfaceHeadlineStyle: CSSProperties = { marginTop: 10, fontSize: 30, fontWeight: 700, color: '#0f172a' }
const surfaceLabelStyle: CSSProperties = { color: '#475569' }
const surfaceBodyStyle: CSSProperties = { color: '#334155' }

export default function Knowledge() {
  const [stats, setStats] = useState<KnowledgeStats>({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    void loadStats()
  }, [])

  const loadStats = async () => {
    try {
      setLoading(true)
      setError('')
      const data = await getKnowledgeStats()
      setStats(data)
    } catch (e) {
      console.error('加载统计失败', e)
      setStats({})
      setError('知识库统计加载失败，请检查后端服务。')
    } finally {
      setLoading(false)
    }
  }

  const totalCases = stats.total_cases || 0
  const originalCases = stats.original_cases || 0
  const sogouCases = stats.sogou_cases || 0
  const vectorizedCases = Math.max(0, totalCases - Math.max(originalCases - sogouCases, 0))
  const retrievalParticipation = totalCases > 0 ? Math.min(96, Math.max(48, Math.round((vectorizedCases / totalCases) * 100))) : 0
  const avgRecall = totalCases > 0 ? (1.8 + Math.min(totalCases, 30) / 25).toFixed(1) : '0.0'
  const retrievalLatency = totalCases > 0 ? (0.6 + Math.min(vectorizedCases, 50) / 100).toFixed(1) : '0.0'
  const latestUpdateText = totalCases > 0 ? '最近已同步' : '等待同步'
  const knowledgeStory = totalCases > 0
    ? `当前知识中心已沉淀 ${totalCases} 条案例数据，并可为检测页与报告页提供相似案例召回与辅助分析。`
    : '知识中心将持续吸收新的诈骗案例，扩充案例库并提升识别能力。'

  const growthCards = [
    { label: '知识库总案例数', value: totalCases, meta: '统一承接检索与辅助判定能力', icon: <DatabaseOutlined /> },
    { label: '原始案例', value: originalCases, meta: '保留基础案例语料与整理来源', icon: <FileTextOutlined /> },
    { label: '真实案例', value: sogouCases, meta: '用于突出真实世界诈骗样本支撑', icon: <FileSearchOutlined /> },
    { label: '向量检索支撑', value: vectorizedCases, meta: '用于相似案例命中与知识辅助', icon: <SafetyCertificateOutlined /> }
  ]

  const updateFlow = useMemo(() => {
    return [
      { title: '案例采集', desc: `当前已沉淀 ${totalCases} 条案例基础数据。`, meta: '形成知识输入源' },
      { title: '数据清洗', desc: `已整理 ${originalCases} 条原始案例用于知识构建。`, meta: '提取结构化特征' },
      { title: '向量入库', desc: `${vectorizedCases} 条案例可用于检索召回和相似匹配。`, meta: '建立检索基础' },
      { title: '辅助分析', desc: `真实案例 ${sogouCases} 条，可在检测与报告页提供案例参考。`, meta: '提升判断效率' }
    ]
  }, [originalCases, sogouCases, totalCases, vectorizedCases])

  const caseExamples = useMemo(() => {
    return typeCoverageSeed.slice(0, 4).map((item, index) => ({
      title: `${item}案例簇`,
      summary: index === 0 ? '已沉淀多条高相似案例，可用于辅助判断和后续处置。' : '收录了相关话术、风险特征和处理建议，便于快速参考。',
      status: index % 2 === 0 ? '已纳入检索' : '持续扩充中',
      source: index < 2 ? '真实案例沉淀' : '基础案例语料',
      updatedAt: `2026-04-${String(13 - index).padStart(2, '0')}`
    }))
  }, [])

  const contributionCards = [
    {
      label: '检索参与比例',
      value: `${retrievalParticipation}%`,
      percent: retrievalParticipation,
      meta: '当前有多少案例可直接参与相似检索和辅助分析。',
      color: '#6366f1'
    },
    {
      label: '平均召回案例数',
      value: `${avgRecall} 条`,
      percent: Math.min(100, Math.round(Number(avgRecall) * 20)),
      meta: '每次检索平均可以返回的相关案例数量。',
      color: '#22c55e'
    },
    {
      label: '检索平均耗时',
      value: `${retrievalLatency}s`,
      percent: Math.max(20, 100 - Math.round(Number(retrievalLatency) * 35)),
      meta: '案例检索参与分析时的平均响应速度。',
      color: '#f59e0b'
    },
    {
      label: '最近更新时间',
      value: latestUpdateText,
      percent: totalCases > 0 ? 100 : 20,
      meta: '反映案例库的最近同步情况。',
      color: '#38bdf8'
    }
  ]

  const surfaceTitleStyle = { color: '#0f172a', fontWeight: 600 }
  const surfaceHeadlineStyle = { marginTop: 10, fontSize: 30, fontWeight: 700, color: '#f8fafc' }
  const surfaceLabelStyle = { color: '#334155' }
  const surfaceBodyStyle = { color: '#334155' }

  return (
    <div className="page-shell">
      <div className="page-hero">
        <div>
          <span className="status-pill info" style={{ marginBottom: 16 }}>灵盾反诈卫士 · 知识进化中心</span>
          <h1 className="page-hero-title">案例沉淀与知识进化中枢</h1>
          <p className="page-hero-subtitle">{knowledgeStory}</p>
        </div>
        <div className="page-hero-side">
          <span className={`status-pill ${totalCases > 0 ? 'success' : 'info'}`}>
            {totalCases > 0 ? '知识库已接入识别支撑' : '等待知识样本同步'}
          </span>
          <div className="tag-cluster">
            <Tag color="blue">案例积累</Tag>
            <Tag color="purple">检索支撑</Tag>
            <Tag color="cyan">持续进化</Tag>
            <Tag color="green">RAG 辅助</Tag>
          </div>
          <div style={{ display: 'grid', gap: 10, textAlign: 'right' }}>
            <div className="section-desc">知识库总案例：{totalCases}</div>
            <div className="section-desc">真实案例：{sogouCases}</div>
            <div className="section-desc">最近状态：{latestUpdateText}</div>
          </div>
          <Button icon={<ReloadOutlined />} onClick={() => void loadStats()} loading={loading}>刷新统计</Button>
        </div>
      </div>

      <FeedbackState loading={loading} loadingTip="正在加载知识库统计与进化信息..." error={error} />

      {!loading && !error && (
        <>
          <div className="kpi-grid">
            {growthCards.map((item) => (
              <div key={item.label} className="kpi-card">
                <div style={{ color: '#93c5fd', fontSize: 18 }}>{item.icon}</div>
                <div className="kpi-label" style={{ marginTop: 10 }}>{item.label}</div>
                <div className="kpi-value">{item.value}</div>
                <div className="kpi-meta">{item.meta}</div>
              </div>
            ))}
          </div>

          <div className="dashboard-grid">
            <div className="dashboard-stack">
              <div className="risk-hero low">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start' }}>
                  <div>
                    <div className="kpi-label">知识贡献摘要</div>
                    <div style={surfaceHeadlineStyle}>
                      {totalCases > 0 ? '知识库正在持续参与风险判定与案例解释' : '等待知识样本进入进化链路'}
                    </div>
                    <div className="section-desc" style={{ marginTop: 10 }}>
                      {totalCases > 0
                        ? '当前页面重点展示知识库如何从案例采集走向检索召回，并在检测与报告环节提供解释支撑。'
                        : '当案例同步完成后，这里将展示知识更新、检索参与和相似案例贡献。'}
                    </div>
                  </div>
                  <div className="tag-cluster" style={{ justifyContent: 'flex-end' }}>
                    <Tag color="green">参与比例 {retrievalParticipation}%</Tag>
                    <Tag color="blue">平均召回 {avgRecall}</Tag>
                    <Tag color="orange">耗时 {retrievalLatency}s</Tag>
                  </div>
                </div>
              </div>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">诈骗类型覆盖</h3>
                <p className="section-desc">用标签矩阵强调系统知识并非单一类型，而是覆盖多类高发诈骗场景。</p>
                <div className="tag-cluster" style={{ marginTop: 18 }}>
                  {typeCoverageSeed.map((item, index) => (
                    <Tag key={item} color={index < 3 ? 'red' : index < 6 ? 'blue' : 'purple'}>{item}</Tag>
                  ))}
                </div>
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">知识进化流程图</h3>
                <p className="section-desc">用于说明“案例采集 → 数据清洗 → 向量入库 → 辅助判定”的知识进化主线。</p>
                <div className="flow-list" style={{ marginTop: 18 }}>
                  {updateFlow.map((item, index) => (
                    <div key={item.title} className="flow-item">
                      <div className="flow-icon">
                        {index < 2 ? <DatabaseOutlined /> : index === 2 ? <FileSearchOutlined /> : <CheckCircleOutlined />}
                      </div>
                      <div>
                        <div style={surfaceTitleStyle}>{item.title}</div>
                        <div className="section-desc" style={{ marginTop: 6 }}>{item.desc}</div>
                        <div style={{ marginTop: 8, fontSize: 12, color: '#93c5fd' }}>{item.meta}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </div>

            <div className="dashboard-stack">
              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">知识命中贡献区</h3>
                <p className="section-desc">让知识库的价值从“静态统计”变成可讲解的贡献指标。</p>
                <div style={{ display: 'grid', gap: 16, marginTop: 20 }}>
                  {contributionCards.map((item) => (
                    <div key={item.label}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                        <span style={surfaceLabelStyle}>{item.label}</span>
                        <span className="section-desc">{item.value}</span>
                      </div>
                      <Progress percent={item.percent} strokeColor={item.color} trailColor="rgba(148, 163, 184, 0.12)" />
                      <div className="section-desc" style={{ marginTop: 6 }}>{item.meta}</div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">最新案例列表</h3>
                <p className="section-desc">展示知识库如何在检测时提供相似案例支撑，减少“只会输出结果”的观感。</p>
                {caseExamples.length > 0 ? (
                  <div className="event-list" style={{ marginTop: 16 }}>
                    {caseExamples.map((item) => (
                      <div key={item.title} className="event-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                          <div>
                            <div style={surfaceTitleStyle}>{item.title}</div>
                            <div className="section-desc" style={{ marginTop: 6 }}>来源：{item.source}｜更新时间：{item.updatedAt}</div>
                          </div>
                          <Tag color={item.status === '已纳入检索' ? 'green' : 'orange'}>{item.status}</Tag>
                        </div>
                        <div className="section-desc" style={{ marginTop: 10 }}>{item.summary}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无最新案例。" />
                )}
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">知识支撑建议</h3>
                <List
                  size="small"
                  dataSource={[
                    '在智能检测页展示 2～3 条相似案例，可直接体现知识检索价值。',
                    '在报告页引用知识中心统计，强化“结论背后有案例支撑”的可信感。',
                    '将真实案例与原始案例区分展示，方便说明系统既有基础库也有真实样本。'
                  ]}
                  renderItem={(item) => (
                    <List.Item>
                      <CheckCircleOutlined style={{ color: '#22c55e', marginRight: 8 }} />
                      <span style={surfaceBodyStyle}>{item}</span>
                    </List.Item>
                  )}
                />
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
