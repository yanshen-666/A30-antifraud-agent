# 检测页页面骨架

## 页面目标
- 支持输入可疑文本
- 调用 `miniappClient.analyzeText()`
- 展示风险等级、风险分数、诈骗类型、关键证据与建议
- 覆盖默认态、分析中、失败态、结果态

## 建议页面状态
```ts
interface DetectPageState {
  text: string
  loading: boolean
  errorMessage: string
  result: AnalyzeResult | null
}
```

## 建议交互流
1. 页面初始展示输入框与提交按钮
2. 文本为空时按钮禁用，并展示默认引导文案
3. 提交后显示 `loading`
4. 成功后渲染结果卡片
5. 失败后展示统一错误提示

## 建议骨架结构
```text
DetectPage
├── Hero / 页面说明
├── Textarea / 输入区
├── SubmitButton / 提交按钮
├── ErrorBanner / 错误提示
├── EmptyState / 默认态
└── ResultCard / 结果态
```

## 示例伪代码
```ts
const state: DetectPageState = {
  text: '',
  loading: false,
  errorMessage: '',
  result: null,
}

async function submitDetect() {
  if (!state.text.trim()) return
  state.loading = true
  state.errorMessage = ''
  try {
    state.result = await miniappClient.analyzeText(state.text)
  } catch (error) {
    state.result = null
    state.errorMessage = '分析失败，请检查后端服务。'
  } finally {
    state.loading = false
  }
}
```
