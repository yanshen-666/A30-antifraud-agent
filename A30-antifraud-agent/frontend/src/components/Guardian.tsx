import { useEffect, useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { Alert, Button, Card, Form, Input, List, Select, Space, Table, Tag, message, Modal, Popconfirm } from 'antd'
import {
  CheckCircleOutlined,
  ReloadOutlined,
  SafetyCertificateOutlined,
  WarningOutlined
} from '@ant-design/icons'
import { createGuardian, deleteGuardian, getGuardians, getNotifications, getRiskEvents, updateGuardian } from '../api/guardian'
import type { Guardian as GuardianItem, GuardianInput, NotificationItem, RiskEventItem } from '../../../shared/types/guardian'
import FeedbackState from './FeedbackState'

const levelLabelMap: Record<string, string> = {
  high: '仅高风险',
  all: '所有风险'
}

const surfaceTitleStyle: CSSProperties = { color: '#0f172a', fontWeight: 600 }
const surfaceHeadlineStyle: CSSProperties = { marginTop: 10, fontSize: 30, fontWeight: 700, color: '#0f172a' }
const surfaceBodyStyle: CSSProperties = { color: '#334155' }
const surfaceEmphasisStyle: CSSProperties = { marginTop: 10, color: '#0f172a', fontWeight: 700 }

export default function Guardian() {
  const [guardians, setGuardians] = useState<GuardianItem[]>([])
  const [notifications, setNotifications] = useState<NotificationItem[]>([])
  const [riskEvents, setRiskEvents] = useState<RiskEventItem[]>([])
  const [editingGuardian, setEditingGuardian] = useState<GuardianItem | null>(null)
  const [loading, setLoading] = useState(false)
  const [initialLoading, setInitialLoading] = useState(false)
  const [error, setError] = useState('')
  const [actionMessage, setActionMessage] = useState('')
  const [loadWarnings, setLoadWarnings] = useState<string[]>([])
  const [form] = Form.useForm()

  useEffect(() => {
    void loadData()
  }, [])

  const loadGuardians = async () => {
    const data = await getGuardians()
    setGuardians(data)
  }

  const loadNotifications = async () => {
    const data = await getNotifications()
    setNotifications(data)
  }

  const loadRiskEvents = async () => {
    const data = await getRiskEvents()
    setRiskEvents(data)
  }

  const loadData = async () => {
    setInitialLoading(true)
    setError('')
    setLoadWarnings([])

    const results = await Promise.allSettled([
      loadGuardians(),
      loadNotifications(),
      loadRiskEvents()
    ])

    const warnings: string[] = []

    if (results[0].status === 'rejected') {
      console.error('加载监护人失败', results[0].reason)
      setGuardians([])
      warnings.push('监护人列表加载失败')
    }

    if (results[1].status === 'rejected') {
      console.error('加载通知记录失败', results[1].reason)
      setNotifications([])
      warnings.push('通知记录加载失败')
    }

    if (results[2].status === 'rejected') {
      console.error('加载风险事件失败', results[2].reason)
      setRiskEvents([])
      warnings.push('风险事件加载失败')
    }

    if (warnings.length === 3) {
      setError('监护模块数据全部加载失败，请确认后端服务和登录状态。')
    } else {
      setLoadWarnings(warnings)
    }

    setInitialLoading(false)
  }

  const addNewGuardian = async (values: GuardianInput) => {
    setLoading(true)
    setError('')
    try {
      const res = await createGuardian(values)
      if (res.status === 'ok') {
        setActionMessage(`已新增监护人：${values.name}。`)
        message.success('添加成功')
        form.resetFields()
        await loadData()
      }
    } catch (e) {
      setError('添加监护人失败，请稍后重试。')
      message.error('添加失败')
    } finally {
      setLoading(false)
    }
  }

  const saveGuardianEdit = async (values: GuardianInput) => {
    if (!editingGuardian) return
    setLoading(true)
    try {
      await updateGuardian(editingGuardian.id, values)
      setEditingGuardian(null)
      form.resetFields()
      message.success('监护人已更新')
      await loadData()
    } catch (e) {
      message.error('更新失败')
    } finally {
      setLoading(false)
    }
  }

  const removeGuardian = async (guardianId: number) => {
    setLoading(true)
    try {
      await deleteGuardian(guardianId)
      message.success('监护人已删除')
      await loadData()
    } catch (e) {
      message.error('删除失败')
    } finally {
      setLoading(false)
    }
  }

  const totalNotifications = notifications.length
  const successNotifications = notifications.filter((item) => item.status === 'sent' || item.status === 'success').length
  const pendingNotifications = notifications.filter((item) => item.status !== 'sent' && item.status !== 'success').length
  const latestNotification = notifications[0]
  const latestSentNotification = notifications.find((item) => item.status === 'sent' || item.status === 'success')
  const heroStatusText = totalNotifications > 0 ? '监护联动记录已接入' : guardians.length > 0 ? '监护关系已配置' : '等待配置监护关系'
  const heroStatusClass = totalNotifications > 0 ? 'warning' : guardians.length > 0 ? 'success' : 'info'
  const guardianStory = latestNotification
    ? `最近一次联动已触达 ${latestNotification.guardian_name}，可继续查看通知时间线和协同处置记录。`
    : guardians.length > 0
      ? '当前已完成监护关系配置，可在高风险诈骗场景下自动进入家庭协同干预链路。'
      : '系统可在高风险诈骗场景下自动联动监护人，帮助重点人群获得及时干预。'
  const overviewCards = [
    { label: '今日通知数', value: totalNotifications, meta: '已记录进入监护链路的通知行为' },
    { label: '最近一次通知', value: latestNotification?.time?.slice(11, 16) || '--:--', meta: latestNotification ? '最新联动事件已形成留痕' : '等待通知进入' },
    { label: '通知成功率', value: totalNotifications > 0 ? `${Math.round((successNotifications / totalNotifications) * 100)}%` : '0%', meta: '通知执行效果一目了然' },
    { label: '当前联动策略', value: guardians.some((item) => item.level === 'all') ? '分级联动' : '高风险优先', meta: '可按风险级别配置通知范围' }
  ]

  const guardianHighlights = guardians.slice(0, 3).map((item) => ({
    ...item,
    summary: item.level === 'all'
      ? '已配置为全量风险联动对象，可覆盖更完整的日常守护场景。'
      : '当前仅接收高风险通知，适合突出精准干预与减少打扰。'
  }))

  const strategyCards = [
    {
      title: '高风险联动',
      desc: '优先通知本人并联动监护人，进入重点事件处置链路。',
      meta: '建议立即通知',
      color: '#ef4444'
    },
    {
      title: '中风险联动',
      desc: '优先提醒本人继续核实，必要时升级为监护协同处理。',
      meta: '建议视情况通知',
      color: '#f59e0b'
    },
    {
      title: '低风险联动',
      desc: '当前以留档和观察为主，不主动打扰正常沟通。',
      meta: '建议仅记录',
      color: '#22c55e'
    }
  ]

  const guardianColumns = [
    { title: '姓名', dataIndex: 'name', key: 'name' },
    { title: '电话', dataIndex: 'phone', key: 'phone' },
    {
      title: '通知级别',
      dataIndex: 'level',
      key: 'level',
      render: (value: string) => <Tag color={value === 'all' ? 'blue' : 'red'}>{levelLabelMap[value] || value}</Tag>
    },
    {
      title: '操作',
      key: 'actions',
      render: (_: unknown, record: GuardianItem) => (
        <Space>
          <Button size="small" onClick={() => {
            setEditingGuardian(record)
            form.setFieldsValue({ name: record.name, phone: record.phone, level: record.level })
          }}>
            编辑
          </Button>
          <Popconfirm title="确认删除该监护人？" onConfirm={() => removeGuardian(record.id)} okText="删除" cancelText="取消">
            <Button size="small" danger>删除</Button>
          </Popconfirm>
        </Space>
      )
    }
  ]

  const notificationColumns = [
    { title: '时间', dataIndex: 'time', key: 'time', width: 170 },
    { title: '监护人', dataIndex: 'guardian_name', key: 'guardian_name' },
    { title: '消息摘要', dataIndex: 'message', key: 'message', ellipsis: true },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (value: string) => <Tag color={value === 'sent' || value === 'success' ? 'green' : 'orange'}>{value === 'sent' || value === 'success' ? '已发送' : value}</Tag>
    }
  ]


  return (
    <div className="page-shell">
      <div className="page-hero">
        <div>
          <span className="status-pill info" style={{ marginBottom: 16 }}>灵盾反诈卫士 · 家庭守护联动中心</span>
          <h1 className="page-hero-title">高风险干预与监护协同中心</h1>
          <p className="page-hero-subtitle">{guardianStory}</p>
        </div>
        <div className="page-hero-side">
          <span className={`status-pill ${heroStatusClass}`}>{heroStatusText}</span>
          <Space wrap>
            <Tag color="red">风险干预</Tag>
            <Tag color="blue">家庭协同</Tag>
            <Tag color="purple">通知留痕</Tag>
            <Tag color="cyan">策略分级</Tag>
          </Space>
          <div className="tag-cluster" style={{ justifyContent: 'flex-end' }}>
            <Tag color="blue">监护人 {guardians.length}</Tag>
            <Tag color="green">成功通知 {successNotifications}</Tag>
            <Tag color="orange">待确认 {pendingNotifications}</Tag>
          </div>
          <div style={{ display: 'grid', gap: 10, textAlign: 'right' }}>
            <div className="section-desc">最近触达对象：{latestNotification?.guardian_name || '暂无'}</div>
            <div className="section-desc">最近状态：{latestNotification ? (latestNotification.status === 'sent' || latestNotification.status === 'success' ? '已发送' : latestNotification.status) : '暂无'}</div>
            <div className="section-desc">联动模式：{guardians.some((item) => item.level === 'all') ? '分级联动已开启' : '高风险优先联动'}</div>
          </div>
        </div>
      </div>

      <FeedbackState loading={initialLoading} loadingTip="正在加载监护关系与通知记录..." error={error} />

      {!initialLoading && loadWarnings.length > 0 && (
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message={`部分数据加载失败：${loadWarnings.join('、')}。`}
        />
      )}

      {!initialLoading && !error && (
        <>
          <div className="kpi-grid">
            {overviewCards.map((item) => (
              <div key={item.label} className="kpi-card">
                <div className="kpi-label">{item.label}</div>
                <div className="kpi-value" style={item.label === '通知成功率' ? { fontSize: 28 } : undefined}>{item.value}</div>
                <div className="kpi-meta">{item.meta}</div>
              </div>
            ))}
          </div>

          <div className="dashboard-grid">
            <div className="dashboard-stack">
              <Card
                className="insight-card"
                styles={{ body: { padding: 24 } }}
                title="新增监护关系"
                extra={<Button icon={<ReloadOutlined />} onClick={() => void loadData()} loading={initialLoading}>刷新</Button>}
              >
                <p className="section-desc" style={{ marginBottom: 16 }}>创建监护关系后，系统即可在高风险场景下生成联动记录并承接后续干预。</p>
                <Form form={form} onFinish={editingGuardian ? saveGuardianEdit : addNewGuardian} layout="vertical" initialValues={{ level: 'high' }}>
                  <div className="two-column-grid">
                    <Form.Item name="name" label="监护人姓名" rules={[{ required: true }]}>
                      <Input placeholder="例如：张阿姨 / 家庭联系人" />
                    </Form.Item>
                    <Form.Item name="phone" label="联系方式" rules={[{ required: true }]}>
                      <Input placeholder="请输入联系电话" />
                    </Form.Item>
                  </div>
                  <Form.Item name="level" label="通知级别" rules={[{ required: true }]}>
                    <Select placeholder="选择通知级别">
                      <Select.Option value="high">仅高风险</Select.Option>
                      <Select.Option value="all">所有风险</Select.Option>
                    </Select>
                  </Form.Item>
                  <Button type="primary" htmlType="submit" loading={loading}>
                    {editingGuardian ? '保存修改' : '添加监护人'}
                  </Button>
                  {editingGuardian && (
                    <Button style={{ marginLeft: 8 }} onClick={() => {
                      setEditingGuardian(null)
                      form.resetFields()
                    }}>
                      取消编辑
                    </Button>
                  )}
                </Form>
                {actionMessage && <Alert style={{ marginTop: 16 }} type="success" showIcon message={actionMessage} />}
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">联动流程</h3>
                <p className="section-desc">查看从风险命中到监护协同的处理过程，方便了解当前联动状态。</p>
                <div className="flow-list" style={{ marginTop: 18 }}>
                  {[
                    { title: '风险命中', desc: '检测页识别出身份伪装、转账诱导等高风险信号。', state: totalNotifications > 0 ? 'done' : guardians.length > 0 ? 'active' : 'waiting' },
                    { title: '本人提醒', desc: '系统先向当前用户给出处置建议与风险提示。', state: totalNotifications > 0 ? 'done' : guardians.length > 0 ? 'active' : 'waiting' },
                    { title: '通知监护人', desc: '命中联动规则后，生成通知记录并触达对应监护对象。', state: successNotifications > 0 ? 'done' : pendingNotifications > 0 ? 'active' : guardians.length > 0 ? 'waiting' : 'waiting' },
                    { title: '协助干预', desc: '监护人与用户协同核验，形成家庭守护闭环。', state: successNotifications > 0 ? 'active' : 'waiting' }
                  ].map((step) => {
                    const iconColor = step.state === 'done' ? '#22c55e' : step.state === 'active' ? '#3b82f6' : '#64748b'
                    return (
                      <div key={step.title} className="flow-item">
                        <div className="flow-icon" style={{ background: `${iconColor}22`, color: iconColor }}>
                          {step.state === 'done' ? <CheckCircleOutlined /> : step.state === 'active' ? <WarningOutlined /> : <SafetyCertificateOutlined />}
                        </div>
                        <div>
                          <div style={{ color: '#0f172a', fontWeight: 600 }}>{step.title}</div>
                          <div className="section-desc" style={{ marginTop: 4 }}>{step.desc}</div>
                          <div style={{ marginTop: 8, fontSize: 12, color: iconColor }}>
                            {step.state === 'done' ? '已完成' : step.state === 'active' ? '进行中' : '待触发'}
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">联动策略区</h3>
                <p className="section-desc">用分级策略说明不同风险等级对应的通知动作，便于清晰展示联动闭环。</p>
                <div className="process-grid" style={{ marginTop: 18 }}>
                  {strategyCards.map((item, index) => (
                    <div key={item.title} className="process-card">
                      <div className="process-index">0{index + 1}</div>
                      <div style={surfaceTitleStyle}>{item.title}</div>
                      <div className="section-desc" style={{ marginTop: 8 }}>{item.desc}</div>
                      <div style={{ marginTop: 14, color: item.color, display: 'flex', alignItems: 'center', gap: 8 }}>
                        {item.color === '#ef4444' ? <WarningOutlined /> : <SafetyCertificateOutlined />}
                        <span>{item.meta}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">监护人列表</h3>
                <FeedbackState
                  empty={guardians.length === 0}
                  emptyDescription="暂无监护人，建议先配置家庭联系人以展示联动能力。"
                  variant="compact"
                />
                {guardians.length > 0 && (
                  <Table dataSource={guardians} columns={guardianColumns} rowKey="id" pagination={false} style={{ marginTop: 16 }} />
                )}
              </Card>
            </div>

            <div className="dashboard-stack">
              <div className="risk-hero medium">
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start' }}>
                  <div>
                    <div className="kpi-label">联动价值摘要</div>
                    <div style={surfaceHeadlineStyle}>
                      {successNotifications > 0 ? '高风险事件已进入家庭协同处置链路' : guardians.length > 0 ? '系统已具备家庭守护联动能力' : '等待配置监护关系'}
                    </div>
                    <div className="section-desc" style={{ marginTop: 10 }}>
                      {successNotifications > 0
                        ? '系统已形成从识别、提醒到通知留痕的完整链路，适合展示“不是只识别不处置”的产品能力。'
                        : guardians.length > 0
                          ? '当前已可在风险命中后触发监护通知，建议结合检测页高风险结果联动演示。'
                          : '完成监护关系配置后，可在高风险场景下自动生成通知记录并展示协同能力。'}
                    </div>
                  </div>
                  <div className="tag-cluster" style={{ justifyContent: 'flex-end' }}>
                    <Tag color="blue">已绑定 {guardians.length}</Tag>
                    <Tag color="green">已发送 {successNotifications}</Tag>
                    <Tag color="orange">待确认 {pendingNotifications}</Tag>
                  </div>
                </div>
              </div>

              <Card className="insight-card insight-card-danger" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">联动状态总览</h3>
                <div className="mini-stat-grid" style={{ marginTop: 16 }}>
                  <div className="mini-stat-card">
                    <div className="kpi-label">当前通知模式</div>
                    <div style={surfaceEmphasisStyle}>{guardians.some((item) => item.level === 'all') ? '分级联动已开启' : '高风险优先联动'}</div>
                  </div>
                  <div className="mini-stat-card">
                    <div className="kpi-label">最近一次通知</div>
                    <div style={surfaceEmphasisStyle}>{latestNotification?.time || '暂无'}</div>
                  </div>
                  <div className="mini-stat-card">
                    <div className="kpi-label">最近触达对象</div>
                    <div style={surfaceEmphasisStyle}>{latestNotification?.guardian_name || '暂无'}</div>
                  </div>
                  <div className="mini-stat-card">
                    <div className="kpi-label">最新状态</div>
                    <div style={surfaceEmphasisStyle}>{latestNotification ? (latestNotification.status === 'sent' || latestNotification.status === 'success' ? '已发送' : latestNotification.status) : '暂无'}</div>
                  </div>
                </div>
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">重点监护关系</h3>
                {guardianHighlights.length > 0 ? (
                  <div className="event-list" style={{ marginTop: 16 }}>
                    {guardianHighlights.map((item) => (
                      <div key={item.id} className="event-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                          <div>
                            <div style={surfaceTitleStyle}>{item.name}</div>
                            <div className="section-desc" style={{ marginTop: 6 }}>{item.phone}</div>
                          </div>
                          <Tag color={item.level === 'all' ? 'blue' : 'red'}>{levelLabelMap[item.level] || item.level}</Tag>
                        </div>
                        <div className="section-desc" style={{ marginTop: 10 }}>{item.summary}</div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <FeedbackState empty emptyDescription="尚未配置重点监护关系。" variant="compact" />
                )}
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">风险事件</h3>
                <FeedbackState
                  empty={riskEvents.length === 0}
                  emptyDescription="暂无风险事件，命中高风险后将在此展示留痕。"
                  variant="compact"
                />
                {riskEvents.length > 0 && (
                  <div className="event-list" style={{ marginTop: 16 }}>
                    {riskEvents.slice(0, 5).map((item) => (
                      <div key={item.id} className="event-card">
                        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                          <div>
                            <div style={surfaceTitleStyle}>{item.source_filename || item.source}</div>
                            <div className="section-desc" style={{ marginTop: 6 }}>{item.created_at}｜风险分 {item.risk_score}</div>
                          </div>
                          <Tag color={item.risk_level === 'high' ? 'red' : item.risk_level === 'medium' ? 'orange' : 'green'}>{item.risk_level}</Tag>
                        </div>
                        <div className="section-desc" style={{ marginTop: 10 }}>{item.evidence.slice(0, 2).join('；') || '暂无证据摘要'}</div>
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="insight-card" styles={{ body: { padding: 24 } }}>
                <h3 className="section-title">通知呈现区</h3>
                <FeedbackState
                  empty={notifications.length === 0}
                  emptyDescription="暂无通知记录，检测命中高风险后将在此展示联动轨迹。"
                  variant="compact"
                />
                {notifications.length > 0 && (
                  <>
                    <div className="event-list" style={{ marginTop: 16 }}>
                      {notifications.slice(0, 3).map((item, index) => {
                        const sent = item.status === 'sent' || item.status === 'success'
                        return (
                          <div key={`${item.time}-${item.guardian_name}-${index}`} className="event-card">
                            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}>
                              <div>
                                <div style={surfaceTitleStyle}>{index === 0 ? '最近一次联动通知' : `联动记录 ${index + 1}`}</div>
                                <div className="section-desc" style={{ marginTop: 6 }}>{item.time}｜通知对象：{item.guardian_name}</div>
                              </div>
                              <Tag color={sent ? 'green' : 'orange'}>{sent ? '已完成触达' : '等待确认'}</Tag>
                            </div>
                            <div style={{ marginTop: 12, ...surfaceBodyStyle }}>{item.message}</div>
                          </div>
                        )
                      })}
                    </div>
                    <Table dataSource={notifications} columns={notificationColumns} rowKey={(record, index) => `notif-${index}`} pagination={false} style={{ marginTop: 16 }} />
                    <List
                      style={{ marginTop: 16 }}
                      size="small"
                      dataSource={notifications.slice(0, 3)}
                      renderItem={(item) => (
                        <List.Item>
                          <CheckCircleOutlined style={{ color: '#22c55e', marginRight: 8 }} />
                          <span style={surfaceBodyStyle}>{item.time}｜{item.guardian_name}｜{item.message}</span>
                        </List.Item>
                      )}
                    />
                  </>
                )}
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
