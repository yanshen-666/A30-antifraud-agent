# 灵盾反诈卫士 - A30 多模态反诈智能体

> 当前已进入 **Web 产品化重构 + 多模态反诈链路完善 + 多端工程化推进阶段**。

## 项目简介

灵盾反诈卫士是一个面向诈骗内容识别与风险提示的多模态智能系统，当前支持：
- 文本检测
- 图片检测
- 音频检测
- 视频检测
- 用户画像调节
- 监护人联动
- 聊天会话管理
- 知识库增强（RAG）

目前项目已经形成四层结构：
- **Web 管理端**：React + TypeScript + Ant Design
- **Mobile 原型端**：Vue 3 + TypeScript
- **Miniapp 原型端**：微信小程序 TypeScript 原型，覆盖 Detect / History / Profile / Guardian / Report / Chat / Knowledge 页面
- **shared 契约层**：统一 endpoints、types、`ApiEnvelope<T>`

---

## 当前状态（2026-04-16）

### 已完成
- Web 已完成一轮工作台级界面重构：顶栏、侧边栏、模块导航、首页、分析台、检测、历史、报告等页面已调整为更亮、更产品化的展示风格
- Web 已补齐左侧模块导航、入口分组与品牌区重构，整体风格由偏后台/演示稿转为更适合对外展示的产品界面
- Web 风险事件与安全报告页已补齐分页、筛选交互优化与更醒目的关键操作入口，缓解长页面问题
- Web 聊天分析台已补齐会话中心、多模态上传、结构化分析消息展示与最近一次分析上下文承接
- Web 已补充全局 `ReportContext` 状态，并打通 Detect / History -> Report 的最小摘要承接
- Web 已新增 `latestAnalysis` 跨页上下文，在音频分析后可向聊天页传递最近一次转写与风险结果
- 本地联调环境已重新验证恢复：backend / frontend 可正常启动，前端目录写权限异常已处理，聊天与文本分析已恢复可用
- 已定位并处理 backend / temp 写权限问题，数据库落库、聊天消息持久化与上传临时文件写入已恢复
- 已定位音频 ASR 当前真实阻塞：DashScope Paraformer SDK 当前要求 `sample_rate` 必填，且双声道音频会被拒绝（`only single channel stream is allowed, actual=2`）
- 已修正 `backend/app/services/audio.py` 中 `sample_rate` 传参逻辑：wav 读取真实采样率，非 wav 默认传 16000
- 当前音频链路已推进到“输入音频兼容性”阶段，后续需补齐自动单声道预处理
- Web 音频检测页已补齐文件名、时长、转写文本、分段、置信度、风险摘要、命中标签与监护/报告建议展示
- 后端已接入音频反诈分析链路：音频上传 -> ASR 转写 -> 文本清洗/分段 -> 复用文本风控分析 -> 结构化结果返回
- 后端音频检测接口已补齐检测记录落库与监护通知衔接
- 聊天接口已补齐 `context` 契约，后端会把最近一次多模态分析结果注入对话上下文
- shared 已补齐音频分析与聊天上下文所需类型字段
- 后端配置已显式支持加载 `backend/.env` 与 `backend/.env.local`
- 音频服务已切换为 DashScope / Paraformer 官方 SDK 本地文件识别链路，真实音频样本已完成转写与反诈分析验证
- FastAPI 自动化测试已继续扩充并覆盖更多异常路径
- miniapp 已收口为根级 `app.ts` 单一默认 client 入口，默认 `baseUrl` 已切到局域网联调地址 `http://192.168.41.61:8000`
- miniapp 开发者工具工程已切换真实 AppID `wx06bfd5cf17a86e14`，并保留 `project.private.config.json` 作为本地私有覆盖入口
- miniapp `src/pages/*` 已按原生小程序页面结构落地，可直接以 `miniapp/` 作为开发者工具导入目录
- miniapp 已补齐构建产物生成链路，导入前可通过 `npm run readiness:check` 生成 `app.js` 与页面脚本
- miniapp 已进入微信开发者工具联调阶段，文本检测、历史、画像、监护、报告、聊天、知识库页面已具备联调用原型
- miniapp 当前仍在继续收口 `wx.request` / `wx.uploadFile` 请求实现、媒体上传链路与超时问题，不应误记为与 Web / Mobile 完全同成熟度
- miniapp 当前 tabBar 已收口为 5 项，知识库改由页面内入口进入
- miniapp API client 已切换为更贴近微信运行时的原生请求实现
- miniapp Detect 页已支持文本检测、示例填充、清空、快捷跳转
- miniapp Detect 页已增加图片 / 音频 / 视频上传入口占位，且底层 API client 已支持真实上传调用
- miniapp Detect 结果已支持驱动 History / Profile / Guardian / Report 页的上下文承接与建议动作
- miniapp History 页已支持风险筛选、单条记录动作，以及到 Profile / Guardian / Report / Chat 的跨页联动
- miniapp Report 页已支持真实可用的复制摘要与小程序分享指引
- miniapp Profile / Guardian 页已支持承接检测 / 历史上下文后的建议动作
- miniapp Chat 页已支持会话加载、消息发送与快速分析
- miniapp Knowledge 页已支持知识库统计查看与刷新
- miniapp 已增加 tabBar 主导航与统一成功 / 错误 / 空态反馈原型
- miniapp 编译产物已补齐 `shared` 相对 require 路径重写，`app.js` 与页面脚本可直接加载共享编译文件
- Mobile / Web / Miniapp 已完成一轮反馈文案收口
- 已定位并修复 shared `API_ENDPOINTS` 导出格式与 Vite ESM 加载不兼容问题，避免 Web / Mobile 因命名导出缺失而白屏
- 已完成一轮联调环境启动：backend / frontend / mobile 均可本机启动，miniapp `readiness:check` 可通过
- miniapp auth 恢复链路已切到 `ensureGuestSession`：Profile / Guardian 首屏与回到页面时都会先恢复游客态，再继续加载业务数据
- miniapp Profile / Guardian 已增加 `connectionErrorMessage`，可在后端拒绝连接、超时、网络失败时显示更明确的连接提示
- miniapp 微信登录 / 绑定手机号已补齐 401 失效提示，避免 auth 恢复失败时只剩笼统错误文案

### 当前阻塞
- miniapp 真实联调仍被后端连接失败阻塞：当前默认地址 `miniapp/app.ts` 指向 `http://192.168.41.61:8000`，若该局域网服务未启动或当前机器不可达，会在游客态恢复、画像、监护等首屏请求阶段触发 `ERR_CONNECTION_REFUSED`
- Miniapp API client 仍未统一收口底层 `wx.request` / `wx.uploadFile` 网络失败语义，部分页面仍会把连接问题折叠为通用失败提示
- 后端 schema migration 的实际落库与执行说明尚未在仓库文档中形成单独章节，当前只体现为代码与运行结果，后续需要补齐成明确迁移步骤，避免联调环境数据库结构漂移

### 下一步
- 重启 backend 服务，验证 DashScope / Paraformer 实际转写结果是否恢复，并检查音频分析结果是否已返回真实 transcript / confidence / segments
- 继续验证 Web Chat 对最近一次音频分析上下文的承接是否在真实联调中稳定生效
- 先确认 `miniapp/app.ts` 中局域网地址对应的后端服务已启动且微信开发者工具所在环境可访问，再继续 auth recovery 联调
- 在 miniapp API client 统一映射连接失败 / 超时 / 网络错误，避免各页面继续各自拼接错误文案
- 继续补齐 miniapp Detect / Chat 等剩余页面的连接失败提示收口，统一与 Profile / Guardian 当前语义一致
- 补一份 backend schema migration 执行说明，明确当前数据库结构变更如何在新旧联调库上落地
- 连接恢复后重新验证游客态恢复、微信登录、手机号绑定、画像加载、监护数据加载的完整闭环

### 当前推进顺序
1. **B：跨端产品化继续完善**
2. **C：后端进一步工程化**
3. **A：微信小程序真实联调与原型深化**

---

## 技术栈

### Web 前端
- React 18
- TypeScript
- Vite
- Ant Design

### Mobile 前端
- Vue 3
- TypeScript
- Vite
- Vue Router
- Pinia

### Miniapp 前端
- 微信小程序原生页面
- TypeScript
- 自定义轻量声明文件
- shared 契约复用

### Shared
- endpoint 常量
- 类型契约
- `ApiEnvelope<T>`

### 后端
- FastAPI
- Pydantic
- SQLite
- RAG 检索系统
- 多 router 结构

---

## 目录结构

```text
A30-antifraud-agent/
├── backend/
│   ├── app/
│   │   ├── main.py
│   │   ├── routers/
│   │   ├── schemas/
│   │   ├── services/
│   │   └── models/
│   └── tests/
├── frontend/
│   └── src/
│       ├── api/
│       ├── components/
│       ├── config/
│       └── types/
├── mobile/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── modules/
│       ├── store.ts
│       └── router.ts
├── miniapp/
│   ├── app.ts
│   └── src/
│       ├── api/
│       ├── global.d.ts
│       └── pages/
├── shared/
│   ├── api/
│   └── types/
└── docs/
```

---

## 快速启动

### 启动前先确认
- 已安装 **Python 3.10+**
- 已安装 **Node.js 18+**（推荐 18 或 20）
- 所有命令都要在各自子目录执行，不要在仓库根目录或 `system32` 里执行

项目目录：
```bash
cd D:/projects/A30-antifraud-agent
```

### 1. 启动后端
首次启动先安装依赖：
```bash
cd backend
python -m pip install -r requirements.txt
```

如需音频转写，请在 `backend/.env` 或 `backend/.env.local` 中配置其一：
```env
ALIYUN_PARAFORMER_API_KEY=your_key
# 或
DASHSCOPE_API_KEY=your_key
ALIYUN_PARAFORMER_MODEL=paraformer-realtime-v2
```

启动服务：
```bash
cd backend
python -m uvicorn app.main:app --host 0.0.0.0 --reload --port 8000
```

如果在仓库根目录启动，也可以用：
```bash
cd D:/projects/A30-antifraud-agent
python -m uvicorn backend.app.main:app --host 0.0.0.0 --reload --port 8000
```

启动成功后访问：
- API 文档：http://localhost:8000/docs

### 2. 启动 Web 前端
首次启动先安装依赖：
```bash
cd frontend
npm install
```

开发模式启动：
```bash
cd frontend
npm run dev
```

默认访问地址：
- http://localhost:5173

如果前端启动不了，优先按下面检查：
1. 必须在 `D:/projects/A30-antifraud-agent/frontend` 目录执行，不要在仓库根目录执行。
2. 先执行一次 `npm install`，依赖没装时 `vite` 不会启动。
3. Node 版本过低会启动失败，先执行：
   ```bash
   node -v
   npm -v
   ```
4. 如果 5173 端口被占用，Vite 会提示端口变化，按终端输出访问实际地址。
5. 如果要连别的后端地址，可这样启动：
   ```bash
   cd frontend
   VITE_API_BASE_URL=http://localhost:8000 npm run dev
   ```

### 3. 启动 Mobile 原型端
首次启动先安装依赖：
```bash
cd mobile
npm install
```

启动：
```bash
cd mobile
npm run dev
```

默认访问地址：
- http://localhost:5174

### 4. 启动 Miniapp 原型
先安装依赖并生成脚本产物：
```bash
cd miniapp
npm install
npm run readiness:check
```

然后在微信开发者工具中导入：
- 项目目录：`D:/projects/A30-antifraud-agent/miniapp`

注意：
- `miniapp/app.ts` 中默认后端地址不是 `localhost`，而是局域网地址。
- 真机或开发者工具联调时，要确认这个地址对当前设备可访问。

### 5. 一键启动说明
仓库里有 `start.bat`，但它默认只负责打开 backend 和 frontend 窗口。
如果前端窗口打开后立即报错，通常不是脚本本身问题，而是：
- 没有先在 `frontend/` 下执行 `npm install`
- Node 版本不满足要求
- 命令不是在正确目录执行

推荐先手动按上面的步骤各启动一次，确认环境没问题后再用 `start.bat`。

---

## 构建与测试

### Web 构建
```bash
cd frontend
npm run build
```

### Mobile 构建
```bash
cd mobile
npm run build
```

### Miniapp 类型检查
```bash
cd miniapp
npm run typecheck
```

### Backend 语法检查
```bash
cd backend
python -m compileall app
```

### Backend 自动化测试
```bash
cd backend
python -m pytest tests/test_api.py
```

---

## 核心文档

- `docs/多端改造方案.md` - 多端职责划分、已完成工作流与后续收尾方向
- `docs/三阶段推进计划.md` - B / C / A 当前推进顺序与下一步优先级
- `快速开发指南.md` - 开发入口、关键文件与当前优先级
- `测试指南.md` - 启动、构建、自动化测试与功能验证
- `项目进度.md` - 当前状态、已完成闭环与下一步重点

---

## 当前重点

### B：跨端产品化继续完善
- 继续补齐 Web / Mobile / Miniapp 的真实业务闭环
- 继续统一历史、画像、监护人、报告的跨页联动体验
- 继续收口空态、错误态、操作反馈与导出体验
- 继续验证 shared 契约层在 Web / Mobile / Miniapp 三端的模块格式兼容性，避免再次出现运行时导入白屏

### C：后端工程化继续完善
- 继续扩充测试覆盖
- 补齐更多 update / delete 类真实接口能力
- 增加业务异常体系并保持接口文档与实现一致
- 继续统一缺失资源与参数错误的 4xx 返回契约

### A：微信小程序真实联调
- 继续稳定微信开发者工具中的文本检测、历史、画像、监护、报告、聊天与知识库主链路
- 继续完善跨页上下文、建议动作与原型反馈
- 保持 miniapp API client 与 shared 契约一致
- 联调时同步校验 `miniapp/app.ts` 的 `DEFAULT_MINIAPP_BASE_URL` 与当前局域网地址一致
- 继续排查图片 / 音频 / 视频上传链路在微信环境中的超时与可达性问题
- 文档与进度同步时，明确区分 miniapp 的“主链路已联调”与“媒体上传仍在继续收口”，避免误写成与其他端完全一致
- 继续验证 Web / Mobile 白屏修复后的页面恢复情况，并收口剩余类型或构建问题

---

## 结论
项目已从早期原型进入：

> **可持续开发、可继续补齐跨端工作流、并能持续工程化迭代的中期状态**

接下来会按既定顺序继续推进：**先 B、再 C、最后 A**。
