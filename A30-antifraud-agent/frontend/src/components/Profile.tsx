import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { Alert, Button, Card, Form, Input, List, Popconfirm, Select, Space, Tag, message } from 'antd'
import {
  CheckCircleOutlined,
  DeleteOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
  WarningOutlined
} from '@ant-design/icons'
import { createProfile, deleteProfile as removeProfile, getCurrentProfile, getProfiles, switchProfile as switchUserProfile } from '../api/profile'
import type { ProfileInput, UserProfile } from '../../../shared/types/profile'
import FeedbackState from './FeedbackState'

const ageLabels: Record<string, string> = { student: '学生', adult: '成年人', elder: '老年人' }
const occLabels: Record<string, string> = { student: '学生', office: '上班族', retired: '退休人员', freelance: '自由职业', business: '企业主' }
const riskLabels: Record<string, string> = { low: '保守', medium: '中等', high: '激进' }
const surfaceTitleStyle: CSSProperties = { color: '#0f172a', fontWeight: 600 }
const surfaceHeadlineStyle: CSSProperties = { marginTop: 10, fontSize: 30, fontWeight: 700, color: '#0f172a' }
const surfaceBodyStyle: CSSProperties = { color: '#334155' }

export default function Profile() {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(false)
  const [error, setError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [currentProfile, setCurrentProfile] = useState<UserProfile | null>(null)
  const [profiles, setProfiles] = useState<UserProfile[]>([])

  useEffect(() => {
    void loadData()
  }, [])

  const loadData = async () => {
    setInitialLoading(true)
    setError('')
    try {
      const [current, all] = await Promise.all([
        getCurrentProfile(),
        getProfiles()
      ])

      if (current?.age_group) {
        setCurrentProfile(current)
      } else {
        setCurrentProfile(null)
      }
      if (Array.isArray(all)) {
        setProfiles(all)
      } else {
        setProfiles([])
      }
    } catch (e) {
      console.error('加载失败', e)
      setCurrentProfile(null)
      setProfiles([])
      setError('画像数据加载失败，请确认后端是否已启动。')
    } finally {
      setInitialLoading(false)
    }
  }

  const saveProfile = async (values: ProfileInput) => {
    setLoading(true)
    setError('')
    try {
      await createProfile(values)
      setActionMessage(`已创建画像：${values.name}。`)
      message.success('保存成功')
      form.resetFields()
      await loadData()
    } catch (e) {
      setError('保存画像失败，请稍后重试。')
      message.error('保存失败')
    } finally {
      setLoading(false)
    }
  }

  const switchProfile = async (id: number) => {
    setError('')
    try {
      await switchUserProfile(id)
      const target = profiles.find((item) => item.id === id)
      setActionMessage(`已切换到画像：${target?.name || '未命名画像'}。`)
      message.success('切换成功')
      await loadData()
    } catch (e) {
      setError('切换画像失败，请稍后重试。')
      message.error('切换失败')
    }
  }

  const deleteProfile = async (id: number) => {
    setError('')
    try {
      await removeProfile(id)
      setActionMessage('已删除画像。')
      message.success('删除成功')
      await loadData()
    } catch (e) {
      setError('删除画像失败，请稍后重试。')
      message.error('删除失败')
    }
  }

  const currentInsights = useMemo(() => {
    if (!currentProfile) return []

    if (currentProfile.age_group === 'student') {
      return ['系统将对兼职刷单、游戏交易、冒充客服等场景提升敏感度。', '更适合加强话术诱导与转账诱导的提醒阈值。']
    }
    if (currentProfile.age_group === 'elder') {
      return ['系统将对冒充熟人、冒充客服、保健投资等话术提高识别敏感度。', '更适合高频提醒与更强的监护联动建议。']
    }
    return ['系统采用均衡阈值，对高风险诱导和异常转账场景保持稳定识别。', '适合通用场景下的持续守护与复核。']
  }, [currentProfile])

  const templateCards = [
    { title: '学生防护模板', desc: '强化兼职刷单、游戏交易、社交诱导等识别场景。', value: 'student' },
    { title: '成年人通用模板', desc: '适合通用场景，强调综合平衡的风险识别能力。', value: 'adult' },
    { title: '老年高敏模板', desc: '更关注冒充熟人、冒充客服、保健投资等典型风险。', value: 'elder' }
  ]

  const topRiskTypes = currentProfile?.age_group === 'student'
    ? ['兼职刷单', '游戏交易', '社交诱导']
    : currentProfile?.age_group === 'elder'
      ? ['熟人冒充', '客服退款', '保健投资']
      : ['转账诱导', '身份伪装', '投资理财']
  const profileStatusText = currentProfile ? '当前画像已生效' : '等待创建画像模板'
  const profileStory = currentProfile
    ? `当前系统正围绕${currentProfile.name || '已启用画像'}进行风险识别阈值适配，可更精准地突出${topRiskTypes.join('、')}等高关联诈骗场景。`
    : '系统支持按年龄段、职业与风险偏好构建个性化画像模板，让防护策略更贴合不同用户群体。'
  const sensitivityCards = [
    {
      label: '当前防护模板',
      value: currentProfile ? (ageLabels[currentProfile.age_group] || currentProfile.age_group) : '待配置',
      meta: currentProfile ? '画像已参与当前风险识别链路' : '创建模板后可进入个性化策略状态'
    },
    {
      label: '敏感度策略',
      value: currentProfile?.risk_preference === 'low' ? '高敏守护' : currentProfile?.risk_preference === 'high' ? '均衡提醒' : '标准模式',
      meta: currentProfile ? '依据风险偏好自动调整提醒强度' : '等待风险偏好设置'
    },
    {
      label: '重点风险类型',
      value: topRiskTypes[0] || '待识别',
      meta: '用于突出当前画像最需关注的高发诈骗方向'
    },
    {
      label: '模板数量',
      value: profiles.length,
      meta: profiles.length > 0 ? '可切换不同人群模板进行防护展示' : '建议创建学生 / 成年人 / 老年模板'
    }
  ]

  const profileInfluenceSteps = [
    {
      title: '识别人群标签',
      desc: currentProfile
        ? `当前画像已识别为${ageLabels[currentProfile.age_group] || currentProfile.age_group} / ${occLabels[currentProfile.occupation] || currentProfile.occupation}。`
        : '等待创建并启用画像模板。',
      state: currentProfile ? 'done' : 'waiting'
    },
    {
      title: '匹配重点风险',
      desc: currentProfile
        ? `系统将优先关注${topRiskTypes.join('、')}等高关联诈骗场景。`
        : '启用画像后将自动匹配更高关联的风险类型。',
      state: currentProfile ? 'active' : 'waiting'
    },
    {
      title: '调整提醒强度',
      desc: currentProfile
        ? `当前按${riskLabels[currentProfile.risk_preference] || currentProfile.risk_preference}策略输出提示与干预建议。`
        : '等待风险偏好配置后自动调节敏感度。',
      state: currentProfile ? 'active' : 'waiting'
    },
    {
      title: '联动后续策略',
      desc: '识别结果可继续承接到检测、报告与监护联动工作流。',
      state: currentProfile ? 'active' : 'waiting'
    }
  ]

  const templateHighlights = profiles.slice(0, 3).map((item) => ({
    ...item,
    summary: item.age_group === 'student'
      ? '适合展示兼职刷单、游戏交易与社交诱导类高敏防护。'
      : item.age_group === 'elder'
        ? '适合展示熟人冒充、客服退款与保健投资类重点守护。'
        : '适合演示通用场景下的均衡识别与稳定提醒。'
  }))

  return (
    <div className="page-shell">
      <div className="page-hero">
        <div>
          <span className="status-pill info" style={{ marginBottom: 16 }}>灵盾反诈卫士 · 个性化防护中心</span>
          <h1 className="page-hero-title">画像驱动的个性化防护中枢</h1>
          <p className="page-hero-subtitle">{profileStory}</p>
        </div>
        <div className="page-hero-side">
          <span className={`status-pill ${currentProfile ? 'success' : 'info'}`}>
            {profileStatusText}
          </span>
          <Space wrap>
            <Tag color="blue">个性化防护</Tag>
            <Tag color="purple">阈值适配</Tag>
            <Tag color="cyan">角色模板</Tag>
            <Tag color="green">策略联动</Tag>
          </Space>
          <div className="tag-cluster" style={{ justifyContent: 'flex-end' }}>
            {topRiskTypes.map((item) => (
              <Tag key={item} color="red">{item}</Tag>
            ))}
          </div>
          <div style={{ display: 'grid', gap: 10, textAlign: 'right' }}>
            <div className="section-desc">当前画像：{currentProfile?.name || '未配置'}</div>
            <div className="section-desc">职业标签：{currentProfile ? (occLabels[currentProfile.occupation] || currentProfile.occupation) : '待配置'}</div>
            <div className="section-desc">模板总数：{profiles.length}</div>
          </div>
        </div>
      </div>

      <FeedbackState loading={initialLoading} loadingTip="正在加载画像配置与当前模板..." error={error} />

      {!initialLoading && !error && (
        <>
          <div className="kpi-grid">
            {sensitivityCards.map((item) => (
              <div key={item.label} className="kpi-card">
                <div className="kpi-label">{item.label}</div>
                <div className="kpi-value" style={typeof item.value === 'string' && item.value.length > 6 ? { fontSize: 28 } : undefined}>{item.value}</div>
                <div className="kpi-meta">{item.meta}</div>
              </div>
            ))}
          </div>

          <div className="dashboard-grid">
            <div className="dashboard-stack">
              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">创建画像模板</h3>
                <p className="section-desc" style={{ marginBottom: 16 }}>创建新的角色画像后，可用于切换不同用户人群下的防护策略展示。</p>
                <Form form={form} layout="vertical" onFinish={saveProfile} initialValues={{ age_group: 'adult', occupation: 'office', risk_preference: 'medium' }}>
                  <Form.Item name="name" label="画像名称" rules={[{ required: true }]}>
                    <Input placeholder="如：学生模板、老年高敏模板" />
                  </Form.Item>
                  <div className="two-column-grid">
                    <Form.Item name="age_group" label="年龄段" rules={[{ required: true }]}>
                      <Select placeholder="选择年龄段">
                        <Select.Option value="student">学生（18岁以下）</Select.Option>
                        <Select.Option value="adult">成年人（18-60岁）</Select.Option>
                        <Select.Option value="elder">老年人（60岁以上）</Select.Option>
                      </Select>
                    </Form.Item>
                    <Form.Item name="occupation" label="职业" rules={[{ required: true }]}>
                      <Select placeholder="选择职业">
                        <Select.Option value="student">学生</Select.Option>
                        <Select.Option value="office">上班族</Select.Option>
                        <Select.Option value="retired">退休人员</Select.Option>
                        <Select.Option value="freelance">自由职业</Select.Option>
                        <Select.Option value="business">企业主</Select.Option>
                      </Select>
                    </Form.Item>
                  </div>
                  <Form.Item name="risk_preference" label="风险偏好" rules={[{ required: true }]}>
                    <Select placeholder="选择风险偏好">
                      <Select.Option value="low">保守（高敏感度）</Select.Option>
                      <Select.Option value="medium">中等（平衡）</Select.Option>
                      <Select.Option value="high">激进（低敏感度）</Select.Option>
                    </Select>
                  </Form.Item>
                  <Button type="primary" htmlType="submit" loading={loading}>创建画像</Button>
                </Form>
                {actionMessage && <Alert style={{ marginTop: 16 }} type="success" showIcon message={actionMessage} />}
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">模板卡化展示</h3>
                <div className="process-grid" style={{ marginTop: 16 }}>
                  {templateCards.map((item, index) => (
                    <div key={item.title} className="process-card">
                      <div className="process-index">0{index + 1}</div>
                      <div style={{ color: '#0f172a', fontWeight: 700 }}>{item.title}</div>
                      <div className="section-desc" style={{ marginTop: 8 }}>{item.desc}</div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">画像策略流程</h3>
                <p className="section-desc">把画像从“基础配置”升级成可讲解的个性化防护链路，突出系统会因人而异地调整识别与提醒方式。</p>
                <div className="flow-list" style={{ marginTop: 18 }}>
                  {profileInfluenceSteps.map((step) => {
                    const iconColor = step.state === 'done' ? '#22c55e' : step.state === 'active' ? '#3b82f6' : '#64748b'
                    return (
                      <div key={step.title} className="flow-item">
                        <div className="flow-icon" style={{ background: `${iconColor}22`, color: iconColor }}>
                          {step.state === 'done' ? <CheckCircleOutlined /> : step.state === 'active' ? <WarningOutlined /> : <SafetyCertificateOutlined />}
                        </div>
                        <div>
                          <div style={surfaceTitleStyle}>{step.title}</div>
                          <div className="section-desc" style={{ marginTop: 6 }}>{step.desc}</div>
                          <div style={{ marginTop: 8, fontSize: 12, color: iconColor }}>
                            {step.state === 'done' ? '已完成' : step.state === 'active' ? '进行中' : '待启用'}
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
                <h3 className="section-title">当前画像总览卡</h3>
                {currentProfile ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#3b82f6' }}>
                      <UserOutlined />
                      <span style={surfaceTitleStyle}>{currentProfile.name || '默认画像'}</span>
                    </div>
                    <div className="tag-cluster" style={{ marginTop: 16 }}>
                      <Tag color="blue">{ageLabels[currentProfile.age_group] || currentProfile.age_group}</Tag>
                      <Tag color="green">{occLabels[currentProfile.occupation] || currentProfile.occupation}</Tag>
                      <Tag color="orange">{riskLabels[currentProfile.risk_preference] || currentProfile.risk_preference}</Tag>
                    </div>
                    <List
                      style={{ marginTop: 16 }}
                      size="small"
                      dataSource={currentInsights}
                      renderItem={(item) => (
                        <List.Item>
                          <CheckCircleOutlined style={{ color: '#22c55e', marginRight: 8 }} />
                          <span style={surfaceBodyStyle}>{item}</span>
                        </List.Item>
                      )}
                    />
                  </>
                ) : (
                  <FeedbackState empty emptyDescription="暂无当前画像，请先创建并切换模板。" variant="compact" />
                )}
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">画像影响逻辑</h3>
                <p className="section-desc">展示画像如何影响识别阈值和干预敏感度，让页面更适合讲解“个性化防护”能力。</p>
                <div className="flow-list" style={{ marginTop: 16 }}>
                  {profileInfluenceSteps.map((step) => (
                    <div key={step.title} className="flow-item">
                      <div className="flow-icon"><SafetyCertificateOutlined /></div>
                      <div>
                        <div style={surfaceTitleStyle}>{step.title}</div>
                        <div className="section-desc" style={{ marginTop: 6 }}>{step.desc}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">重点模板推荐</h3>
                {templateHighlights.length > 0 ? (
                  <div className="event-list" style={{ marginTop: 16 }}>
                    {templateHighlights.map((item) => (
                      <div key={item.id} className="event-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                          <div>
                            <div style={surfaceTitleStyle}>{item.name || '默认画像'}</div>
                            <div className="section-desc" style={{ marginTop: 6 }}>
                              {ageLabels[item.age_group] || item.age_group}｜{occLabels[item.occupation] || item.occupation}｜{riskLabels[item.risk_preference] || item.risk_preference}
                            </div>
                          </div>
                          <Tag color={currentProfile?.id === item.id ? 'green' : 'blue'}>{currentProfile?.id === item.id ? '当前生效' : '可切换'}</Tag>
                        </div>
                        <div className="section-desc" style={{ marginTop: 10 }}>{item.summary}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <FeedbackState empty emptyDescription="创建画像后，这里会展示适合讲解的重点模板卡。" variant="compact" />
                )}
              </Card>

              <Card
                className="insight-card"
                styles={{ body: { padding: 24 } }}
                title="画像列表"
                extra={<Button icon={<ReloadOutlined />} onClick={() => void loadData()} loading={initialLoading}>刷新</Button>}
              >
                <FeedbackState
                  empty={profiles.length === 0}
                  emptyDescription="暂无画像配置，可先创建学生、成年人、老年模板。"
                  variant="compact"
                />
                {profiles.length > 0 && (
                  <List
                    dataSource={profiles}
                    renderItem={(item: UserProfile) => (
                      <List.Item
                        actions={[
                          <Button
                            key="switch"
                            type={currentProfile?.id === item.id ? 'primary' : 'default'}
                            size="small"
                            disabled={currentProfile?.id === item.id}
                            onClick={() => switchProfile(item.id)}
                          >
                            {currentProfile?.id === item.id ? '当前画像' : '切换'}
                          </Button>,
                          <Popconfirm key="delete" title="确定删除该画像吗？" onConfirm={() => deleteProfile(item.id)}>
                            <Button danger size="small" icon={<DeleteOutlined />} />
                          </Popconfirm>
                        ]}
                      >
                        <List.Item.Meta
                          title={item.name || '默认配置'}
                          description={
                            <div className="tag-cluster">
                              <Tag color="blue">{ageLabels[item.age_group] || item.age_group}</Tag>
                              <Tag color="green">{occLabels[item.occupation] || item.occupation}</Tag>
                              <Tag color="orange">{riskLabels[item.risk_preference] || item.risk_preference}</Tag>
                            </div>
                          }
                        />
                      </List.Item>
                    )}
                  />
                )}
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
