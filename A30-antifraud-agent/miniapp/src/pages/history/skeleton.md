# 历史页页面骨架

## 页面目标
- 调用 `miniappClient.getHistory()`
- 展示最近检测记录列表
- 预留统计摘要区
- 覆盖加载态、空态、失败态

## 建议页面状态
```ts
interface HistoryPageState {
  loading: boolean
  errorMessage: string
  items: HistoryItem[]
}
```

## 建议交互流
1. 页面加载时自动请求历史记录
2. 加载中显示占位提示
3. 无记录时展示空态
4. 请求失败时展示错误提示
5. 提供下拉刷新或按钮刷新入口

## 建议骨架结构
```text
HistoryPage
├── Hero / 页面说明
├── SummaryCard / 摘要信息占位
├── ErrorBanner / 错误提示
├── LoadingState / 加载态
├── EmptyState / 空态
└── HistoryList / 历史记录列表
```

## 示例伪代码
```ts
const state: HistoryPageState = {
  loading: false,
  errorMessage: '',
  items: [],
}

async function loadHistory() {
  state.loading = true
  state.errorMessage = ''
  try {
    state.items = await miniappClient.getHistory()
  } catch (error) {
    state.items = []
    state.errorMessage = '历史记录加载失败。'
  } finally {
    state.loading = false
  }
}
```
