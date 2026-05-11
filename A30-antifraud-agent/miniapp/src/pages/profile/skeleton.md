# 画像页页面骨架

## 页面目标
- 调用 `miniappClient.getCurrentProfile()`
- 调用 `miniappClient.getProfiles()`
- 展示当前画像与画像列表
- 为后续切换画像保留交互位置

## 建议页面状态
```ts
interface ProfilePageState {
  loading: boolean
  errorMessage: string
  currentProfile: UserProfile | null
  profiles: UserProfile[]
}
```

## 建议交互流
1. 页面进入时并行拉取当前画像与画像列表
2. 当前画像为空时展示空态提示
3. 列表为空时展示引导文案
4. 请求失败时统一展示错误提示
5. 后续再补充切换/创建动作

## 建议骨架结构
```text
ProfilePage
├── Hero / 页面说明
├── CurrentProfileCard / 当前画像
├── ErrorBanner / 错误提示
├── LoadingState / 加载态
├── EmptyState / 空态
└── ProfileList / 画像列表
```

## 示例伪代码
```ts
const state: ProfilePageState = {
  loading: false,
  errorMessage: '',
  currentProfile: null,
  profiles: [],
}

async function loadProfiles() {
  state.loading = true
  state.errorMessage = ''
  try {
    const [currentProfile, profiles] = await Promise.all([
      miniappClient.getCurrentProfile(),
      miniappClient.getProfiles(),
    ])
    state.currentProfile = currentProfile
    state.profiles = profiles
  } catch (error) {
    state.currentProfile = null
    state.profiles = []
    state.errorMessage = '画像数据加载失败。'
  } finally {
    state.loading = false
  }
}
```
