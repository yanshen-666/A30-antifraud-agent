import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import { Layout, ConfigProvider, theme, Segmented, Spin, Button, Space, Tag, Menu } from 'antd'
import {
  MessageOutlined,
  DashboardOutlined,
  UserOutlined,
  SettingOutlined,
  FileTextOutlined,
  DatabaseOutlined,
  IdcardOutlined,
  ArrowRightOutlined,
  SafetyCertificateOutlined,
  ThunderboltOutlined,
  AlertOutlined,
} from '@ant-design/icons'
import type { AnalyzeResult } from '../../shared/types/analysis'
import type { ReportContext } from '../../shared/types/report'
import { ReportContextStore } from './components/report-context'
import { getAuthToken, setAuthToken } from './api/client'
import { getAccountMe, loginGuest } from './api/account'

const Chat = lazy(() => import('./components/Chat'))
const Dashboard = lazy(() => import('./components/Dashboard'))
const Account = lazy(() => import('./components/Account'))
const Profile = lazy(() => import('./components/Profile'))
const Guardian = lazy(() => import('./components/Guardian'))
const Report = lazy(() => import('./components/Report'))
const Knowledge = lazy(() => import('./components/Knowledge'))
const Settings = lazy(() => import('./components/Settings'))
const Detector = lazy(() => import('./components/Detector'))
const History = lazy(() => import('./components/History'))

const { Header, Content, Sider } = Layout

type ThemeMode = 'system' | 'light' | 'dark'
type AppSection = 'chat' | 'dashboard' | 'detect' | 'history' | 'report' | 'knowledge' | 'account' | 'profile' | 'guardian' | 'settings'

type NavigationItem = {
  key: AppSection
  label: string
  shortLabel: string
  icon: JSX.Element
  description: string
  badge?: string
}

const primaryNavigation: NavigationItem[] = [
  {
    key: 'dashboard',
    label: '首页总览',
    shortLabel: '首页',
    icon: <DashboardOutlined />,
    description: '品牌级首页与态势总览',
    badge: 'Overview',
  },
  {
    key: 'chat',
    label: 'AI 分析台',
    shortLabel: '分析台',
    icon: <MessageOutlined />,
    description: '对话、研判与多模态分析入口',
    badge: 'AI',
  },
  {
    key: 'detect',
    label: '智能检测',
    shortLabel: '检测',
    icon: <ThunderboltOutlined />,
    description: '文本、图片、音频、视频统一检测',
    badge: 'Core',
  },
  {
    key: 'history',
    label: '风险事件',
    shortLabel: '事件',
    icon: <AlertOutlined />,
    description: '查看历史记录与风险处置进度',
    badge: 'Flow',
  },
  {
    key: 'report',
    label: '安全报告',
    shortLabel: '报告',
    icon: <FileTextOutlined />,
    description: '承接正式报告与统计结果',
    badge: 'Output',
  },
]

const supportNavigation: NavigationItem[] = [
  {
    key: 'knowledge',
    label: '知识中枢',
    shortLabel: '知识',
    icon: <DatabaseOutlined />,
    description: '案例知识与检索能力支撑',
    badge: 'RAG',
  },
  {
    key: 'profile',
    label: '反诈画像',
    shortLabel: '画像',
    icon: <UserOutlined />,
    description: '用户画像与策略模板管理',
    badge: 'User',
  },
  {
    key: 'guardian',
    label: '监护联动',
    shortLabel: '监护',
    icon: <SafetyCertificateOutlined />,
    description: '守护对象与通知链路闭环',
    badge: 'Safe',
  },
  {
    key: 'account',
    label: '账号中心',
    shortLabel: '账号',
    icon: <IdcardOutlined />,
    description: '账号与身份信息查看',
    badge: 'ID',
  },
  {
    key: 'settings',
    label: '系统设置',
    shortLabel: '设置',
    icon: <SettingOutlined />,
    description: '主题与系统参数配置',
    badge: 'Config',
  },
]

const navLookup = [...primaryNavigation, ...supportNavigation].reduce<Record<AppSection, NavigationItem>>((acc, item) => {
  acc[item.key] = item
  return acc
}, {} as Record<AppSection, NavigationItem>)

function App() {
  const [current, setCurrent] = useState<AppSection>('dashboard')
  const [themeMode, setThemeMode] = useState<ThemeMode>('light')
  const [isDark, setIsDark] = useState(false)
  const [reportContext, setReportContext] = useState<ReportContext | null>(null)
  const [latestAnalysis, setLatestAnalysis] = useState<AnalyzeResult | null>(null)

  useEffect(() => {
    const ensureAccountSession = async () => {
      if (getAuthToken()) {
        try {
          await getAccountMe()
          return
        } catch {
          // fall through and create a fresh guest session
        }
      }

      try {
        const session = await loginGuest({ device_id: 'web-default-device', display_name: 'Web 用户' })
        setAuthToken(session.token)
        window.dispatchEvent(new Event('storage'))
      } catch (error) {
        console.error('初始化游客会话失败', error)
      }
    }

    void ensureAccountSession()
  }, [])

  useEffect(() => {
    if (themeMode === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
      setIsDark(mediaQuery.matches)
      const handler = (e: MediaQueryListEvent) => setIsDark(e.matches)
      mediaQuery.addEventListener('change', handler)
      return () => mediaQuery.removeEventListener('change', handler)
    } else {
      setIsDark(themeMode === 'dark')
    }
  }, [themeMode])

  useEffect(() => {
    document.body.classList.toggle('theme-dark', isDark)
    document.body.classList.toggle('theme-light', !isDark)
    return () => {
      document.body.classList.remove('theme-dark')
      document.body.classList.remove('theme-light')
    }
  }, [isDark])

  const openReport = () => setCurrent('report')
  const navigateToSection = (section: Extract<AppSection, 'detect' | 'history' | 'report' | 'profile' | 'guardian' | 'chat'>) => {
    setCurrent(section)
  }

  const reportContextStore = useMemo(() => ({
    reportContext,
    setReportContext,
    latestAnalysis,
    setLatestAnalysis,
    openReport,
    navigateToSection
  }), [latestAnalysis, reportContext])

  const currentNav = navLookup[current]

  const shellStats = useMemo(() => [
    { label: '产品定位', value: '多模态反诈助手' },
    { label: '核心流程', value: '识别 · 研判 · 处置 · 复盘' },
    { label: '当前模块', value: currentNav.label },
  ], [currentNav.label])

  const quickActions = [
    { label: '开始智能检测', key: 'detect' as AppSection },
    { label: '进入 AI 分析台', key: 'chat' as AppSection },
    { label: '查看风险事件', key: 'history' as AppSection },
    { label: '打开安全报告', key: 'report' as AppSection },
    { label: '查看知识中枢', key: 'knowledge' as AppSection },
    { label: '进入监护联动', key: 'guardian' as AppSection },
  ]

  const renderContent = () => {
    switch (current) {
      case 'chat': return <Chat isDark={isDark} />
      case 'dashboard': return <Dashboard isDark={isDark} />
      case 'detect': return <Detector openHistory={() => setCurrent('history')} openProfile={() => setCurrent('profile')} openGuardian={() => setCurrent('guardian')} openChat={() => setCurrent('chat')} />
      case 'history': return <History />
      case 'report': return <Report />
      case 'knowledge': return <Knowledge />
      case 'account': return <Account />
      case 'profile': return <Profile />
      case 'guardian': return <Guardian />
      case 'settings': return <Settings />
      default: return <Chat isDark={isDark} />
    }
  }

  const bgColor = isDark ? '#0b1220' : '#f5f8ff'
  const headerBg = isDark ? 'rgba(11, 18, 32, 0.78)' : 'rgba(255, 255, 255, 0.88)'
  const siderBg = isDark ? 'rgba(15, 23, 42, 0.9)' : 'rgba(255, 255, 255, 0.78)'
  const shellTone = isDark ? 'dark' : 'light'

  return (
    <ReportContextStore.Provider value={reportContextStore}>
      <ConfigProvider theme={{ algorithm: isDark ? theme.darkAlgorithm : theme.defaultAlgorithm }}>
        <Layout style={{ minHeight: '100vh', background: bgColor }}>
          <Header className={`app-topbar ${isDark ? 'app-topbar-dark' : 'app-topbar-light'}`} style={{ background: headerBg }}>
            <div className="app-topbar-left">
              <button
                type="button"
                className={`brand-lockup brand-lockup-${isDark ? 'dark' : 'light'}`}
                onClick={() => setCurrent('dashboard')}
              >
                <span className={`brand-mark brand-mark-${isDark ? 'dark' : 'light'}`}>灵</span>
                <span className="brand-copy">
                  <span className={`brand-kicker brand-kicker-${isDark ? 'dark' : 'light'}`}>LINGDUN AI SAFETY</span>
                  <span className={`brand-title brand-title-${isDark ? 'dark' : 'light'}`}>灵盾反诈卫士</span>
                </span>
              </button>
            </div>
            <div className="app-topbar-right">
              <div className={`theme-switch-wrap ${isDark ? 'theme-switch-wrap-dark' : 'theme-switch-wrap-light'}`}>
                <Segmented
                  options={[
                    { label: '跟随系统', value: 'system' },
                    { label: '浅色', value: 'light' },
                    { label: '深色', value: 'dark' }
                  ]}
                  value={themeMode}
                  onChange={(v) => setThemeMode(v as ThemeMode)}
                />
              </div>
            </div>
          </Header>

          <Layout style={{ background: bgColor }}>
            <Sider width={272} className={`app-sider ${isDark ? 'app-sider-dark' : 'app-sider-light'}`} style={{ background: siderBg }}>
              <div className={`app-sider-inner ${isDark ? 'app-sider-inner-dark' : 'app-sider-inner-light'}`}>
                <div className={`app-sider-hero app-sider-hero-${isDark ? 'dark' : 'light'}`}>
                  <span className="status-pill info">产品导航</span>
                  <div className="app-sider-title">模块入口</div>
                  <div className="app-sider-desc">围绕识别、研判、处置与守护四类任务，快速进入当前需要的功能区。</div>
                  <div className="app-sider-hero-tags">
                    <Tag color="blue">识别</Tag>
                    <Tag color="purple">研判</Tag>
                    <Tag color="cyan">处置</Tag>
                    <Tag color="green">守护</Tag>
                  </div>
                </div>
                <div className="app-sider-group-label">主工作流</div>
                <Menu
                  mode="inline"
                  selectedKeys={[current]}
                  onClick={(e) => setCurrent(e.key as AppSection)}
                  className={`app-side-menu ${isDark ? 'app-side-menu-dark' : 'app-side-menu-light'}`}
                  items={primaryNavigation.map((item) => ({
                    key: item.key,
                    icon: <span className="app-side-menu-icon">{item.icon}</span>,
                    label: (
                      <span className="app-side-menu-copy">
                        <span className="app-side-menu-title-row">
                          <span className="app-side-menu-title-text">{item.label}</span>
                          {item.badge && <span className="app-side-menu-badge">{item.badge}</span>}
                        </span>
                        <span className="app-side-menu-desc">{item.description}</span>
                      </span>
                    ),
                  }))}
                />
                <div className="app-sider-group-label" style={{ marginTop: 18 }}>支撑模块</div>
                <Menu
                  mode="inline"
                  selectedKeys={[current]}
                  onClick={(e) => setCurrent(e.key as AppSection)}
                  className={`app-side-menu app-side-menu-secondary ${isDark ? 'app-side-menu-dark' : 'app-side-menu-light'}`}
                  items={supportNavigation.map((item) => ({
                    key: item.key,
                    icon: <span className="app-side-menu-icon">{item.icon}</span>,
                    label: (
                      <span className="app-side-menu-copy">
                        <span className="app-side-menu-title-row">
                          <span className="app-side-menu-title-text">{item.label}</span>
                          {item.badge && <span className="app-side-menu-badge">{item.badge}</span>}
                        </span>
                        <span className="app-side-menu-desc">{item.description}</span>
                      </span>
                    ),
                  }))}
                />
                <div className={`app-sider-footnote ${isDark ? 'app-sider-footnote-dark' : 'app-sider-footnote-light'}`}>
                  <div className="app-sider-footnote-label">当前模块</div>
                  <div className="app-sider-footnote-value">{currentNav.label}</div>
                  <div className="app-sider-footnote-desc">{currentNav.description}</div>
                </div>
              </div>
            </Sider>

            <Content style={{ background: bgColor }}>
              <div className={`app-shell page-shell app-shell-${shellTone}`}>
                <section className={`workspace-hero workspace-hero-${shellTone}`}>
                  <div className="workspace-hero-main">
                    <span className="status-pill info">灵盾反诈卫士 · 工作台</span>
                    <h1 className={`workspace-title workspace-title-${shellTone}`}>集中识别风险、查看线索并处理关键事件</h1>
                    <p className={`workspace-desc workspace-desc-${shellTone}`}>
                      通过顶部品牌区、左侧功能导航和中间主内容区，帮助你快速完成风险检测、事件追踪、报告查看和日常防护设置。
                    </p>
                    <Space wrap size={12} style={{ marginTop: 20 }}>
                      {quickActions.map((item) => (
                        <Button key={item.key} type={item.key === 'detect' ? 'primary' : 'default'} icon={<ArrowRightOutlined />} onClick={() => setCurrent(item.key)}>
                          {item.label}
                        </Button>
                      ))}
                    </Space>
                    <div className="workspace-stat-grid">
                      {shellStats.map((item) => (
                        <div key={item.label} className={`workspace-stat-card workspace-stat-card-${shellTone}`}>
                          <div className="workspace-stat-label">{item.label}</div>
                          <div className={`workspace-stat-value workspace-stat-value-${shellTone}`}>{item.value}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="workspace-hero-side">
                    <div className={`workspace-highlight-card workspace-highlight-card-${shellTone}`}>
                      <div className="workspace-highlight-label">当前模块</div>
                      <div className={`workspace-highlight-title workspace-highlight-title-${shellTone}`}>{currentNav.label}</div>
                      <div className={`workspace-highlight-desc workspace-highlight-desc-${shellTone}`}>{currentNav.description}</div>
                      <div className="tag-cluster" style={{ marginTop: 18 }}>
                        <Tag color="blue">风险识别</Tag>
                        <Tag color="purple">智能分析</Tag>
                        <Tag color="cyan">日常守护</Tag>
                      </div>
                    </div>
                  </div>
                </section>

                <div className={`app-content-shell app-content-shell-${shellTone}`}>
                  <Suspense fallback={<div style={{ display: 'flex', justifyContent: 'center', paddingTop: 80 }}><Spin size="large" /></div>}>
                    {renderContent()}
                  </Suspense>
                </div>
              </div>
            </Content>
          </Layout>
        </Layout>
      </ConfigProvider>
    </ReportContextStore.Provider>
  )
}

export default App
