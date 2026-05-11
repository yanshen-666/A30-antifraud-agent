# Miniapp 骨架说明

当前目录已补齐基础入口文件，并已将页面实现对齐到根级 `app.ts` 入口，且已进入微信开发者工具真实联调阶段。

## 当前已包含
- `app.json`：全局页面注册与窗口配置
- `app.ts`：小程序入口与全局 client 暴露
- `app.wxss`：全局样式
- `sitemap.json`：已补齐基础 allow 规则，便于正式工程导入前保持配置完整
- `tsconfig.json`：小程序 TypeScript 配置
- `src/global.d.ts`：全局类型引用
- `src/types/wechat-miniprogram.d.ts`：最小化小程序类型声明
- `src/api/client.ts`：小程序 API client 实现
- `src/app.ts`：供页面层复用的 client 导出
- `src/pages/`：检测 / 历史 / 画像 / 监护人 / 报告页面原型
- `project.config.json`：开发者工具项目配置（含体验页启动条件）
- `.gitignore`：小程序工程常见产物忽略规则
- `src/pages/*/skeleton.md`：页面骨架说明

## 当前目标
- 对齐 shared 契约
- 持续补齐页面原型交互
- 完善 Detect / History / Report 跨页报告链路
- 继续收口微信开发者工具联调中的媒体上传链路

## 当前能力补充
- Report 页已支持风险标签、证据列表、建议列表等结构化摘要展示
- History 页支持页面级查看报告，也支持对单条历史记录直接生成报告摘要
- Report 页已补充导出 / 分享占位动作，便于后续对接真实链路
- shared 已统一下沉 `ReportContext` 摘要上下文契约，便于多端复用
- mobile 已补齐检测结果与历史记录进入 Report 页的最小摘要链路，并完成第一轮反馈态文案收口
- web 已补充报告摘要对齐块，并支持检测结果 / 历史记录的最小摘要展示，同时完成第一轮反馈态文案收口
- miniapp 已完成报告页空态收口，以及 detect / history / profile / guardian / report 第一轮反馈态与操作文案统一
- miniapp 已完成真实 AppID、局域网联调地址、脚本产物生成链路与开发者工具导入配置收口
- miniapp 文本检测、历史、画像、监护、报告、知识库与聊天主链路已联调通过
- miniapp 当前 tabBar 已收口为 5 项，知识库改由页面内入口进入
- miniapp API client 已切换为更贴近微信原生运行时的请求实现
- miniapp API client 已补齐 guest session 自动恢复、token storage 持久化与 delete 请求 Authorization 透传
- miniapp History / Guardian / Report / Knowledge 已接入 `ensureGuestSession()` 统一鉴权恢复
- miniapp Profile 已重构为“个人中心”，突出账号、微信登录、手机号绑定与连接状态
- backend 已补齐旧 SQLite 结构自动迁移：`user_profiles.account_user_id`、`guardians.account_user_id`、`chat_sessions.account_user_id`
- miniapp Profile / Chat 仍在继续真实联调；当前主要阻塞为开发者工具疑似仍加载旧编译产物，Profile 页请求偶发未携带 Authorization
- miniapp 图片 / 音频 / 视频上传链路仍在继续联调，当前主要问题为 timeout
- miniapp 当前真实状态应视为“已进入微信开发者工具联调阶段，但仍在继续收口请求实现、上传链路和联调稳定性”，不要误记为与 Web / Mobile 的实现成熟度完全一致

## 微信开发者工具接入
1. 打开微信开发者工具，选择“导入项目”。
2. 项目目录选择 `D:/projects/A30-antifraud-agent/miniapp`。
3. 当前仓库已切到真实 AppID `wx06bfd5cf17a86e14`；如需游客模式或其他成员本地调试，可在 `project.private.config.json` 中覆盖本地开发差异。
4. 导入后优先查看 `project.config.json` 中预置的体验页启动条件，可直接进入 Detect / History / Profile / Guardian / Report / Chat / Knowledge。
5. A 阶段运行时配置暂时只保留单一默认源：`app.ts` 中的 `DEFAULT_MINIAPP_BASE_URL`。`src/app.ts` 仅透传根级 `app.ts` 的 client 与上下文导出，不再单独维护 baseUrl。
6. 如需联调后端，请先本地启动 `backend` 服务，并确认 `app.ts` 中 `DEFAULT_MINIAPP_BASE_URL` 指向当前可访问的接口地址。
7. 导入前可先运行 `npm run readiness:check`；当前该检查会先执行 `npm run build` 生成小程序所需 `app.js` 与 `src/pages/*/index.js` 脚本产物，再执行 `typecheck`。
8. 进入项目后先执行一次“编译”，再按页面验证文本检测、跨页联动、tabBar、报告页摘要与上传入口。
9. 页面级 smoke check 至少覆盖 Detect / History / Profile / Guardian / Report / Chat / Knowledge 七页；当前文本检测、历史、画像、监护、报告、知识库与聊天主链路已联通。
10. 当前仓库已提供 `project.private.config.json` 作为本地开发者工具私有配置入口；建议把真实机器差异、模拟器偏好等保留在该文件，不要写回共享配置。
11. 真正接入前，优先检查 `project.config.json` 的 `appid`、`miniprogramRoot`、体验页条件，以及 `app.json` 页面注册是否与 `src/pages/` 保持一致。
12. 当前仓库中的 `src/pages/*` 已按原生小程序页面结构落地（`index.ts` / `index.wxml` / `index.wxss` / `index.json`），开发者工具应直接导入 `miniapp/` 目录，而不是指向其他端工程或仓库根目录。
13. 当前页面路径使用 `src/pages/*`，且 `app.json` 也以同样路径注册页面，因此在现有仓库结构下应继续保持 `project.config.json` 的 `miniprogramRoot` 为 `.`，不要误改到 `./src`。
14. 真机或正式联调时不要继续依赖 `localhost`；应将 `app.ts` 中的 `DEFAULT_MINIAPP_BASE_URL` 改为开发者工具或手机可访问的 LAN / HTTPS 地址，并按微信侧要求配置通信域名与证书。
