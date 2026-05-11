# 监护人页页面骨架

## 页面目标
- 调用 `miniappClient.getGuardians()`
- 调用 `miniappClient.getNotifications()`
- 展示监护人列表与通知历史
- 为后续新增监护人预留入口

## 建议页面状态
```ts
interface GuardianPageState {
  loading: boolean
  errorMessage: string
  guardians: Guardian[]
  notifications: NotificationItem[]
}
```

## 建议交互流
1. 页面进入时并行请求监护人和通知记录
2. 数据为空时展示空态文案
3. 请求失败时展示错误提示
4. 后续再接新增监护人表单

## 建议骨架结构
```text
GuardianPage
├── Hero / 页面说明
├── ErrorBanner / 错误提示
├── LoadingState / 加载态
├── GuardianList / 监护人列表
├── EmptyState / 空态
└── NotificationList / 通知历史
```

## 示例伪代码
```ts
const state: GuardianPageState = {
  loading: false,
  errorMessage: '',
  guardians: [],
  notifications: [],
}

async function loadGuardianSection() {
  state.loading = true
  state.errorMessage = ''
  try {
    const [guardians, notifications] = await Promise.all([
      miniappClient.getGuardians(),
      miniappClient.getNotifications(),
    ])
    state.guardians = guardians
    state.notifications = notifications
  } catch (error) {
    state.guardians = []
    state.notifications = []
    state.errorMessage = '监护人数据加载失败。'
  } finally {
    state.loading = false
  }
}
```
