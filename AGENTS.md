# 9943小工具大全 — 项目规范

本文件为跨机通用的仓库级常驻规则，适用于 `9943website` 的所有开发、排查与文档维护任务。

## 1. 文档权威与工作流（先读后做、做完必写）

- **改动前**：按需阅读 `PROJECT.md` 中与当前任务相关的章节，理解现有设计与约束后再动手。
- **改动后**：凡涉及新增/删除工具、修改分类、调整样式、修复 Bug、新增或变更 API、组件、`lib/` 文件或持久化键名，必须同步更新 `PROJECT.md` 所有受影响章节（第 1 节工具数量、架构图、分类表、实现细节、数据持久化表、环境变量表等）。
- **权威性防漂移**：`docs/superpowers/specs/` 与 `docs/superpowers/plans/` 仅作历史规划快照，不随代码维护。文档与实现冲突时，以**源码为唯一权威**，其次以 `PROJECT.md` 为准；历史快照不参与裁决。

## 2. 常用命令

- `npm run dev` — 启动开发服务器（`http://localhost:3000`）
- `npm run build` — 生产构建校验

## 3. UI 与数据联动规范

- **视觉一致性**：全站（首页、`/feedback`、`/tools/site/[slug]` 及全部站内子工具页，共 55 个工具）已统一为去暖橙双皮肤 × 浅/深双主题玻璃体系（默认「晴空天蓝 / 深海星夜」，可选「森氧雾青 / 深松针青夜色」），由 `app/layout.tsx` 全路由 pre-hydration 脚本 + `SiteThemeProvider` + `lib/site-prefs.ts` 驱动；所有首页工具卡片容器槽位高度必须一致，全局共享 `SiteGlassAssistant` 玻璃客服、`SiteCursorAndRipple` 硬件光标/水波纹与 `CardTransitionOverlay`（首页卡片 FLIP 全屏展开 + 返回轻淡出）；子页统一经由 `<ToolShell>`（纯 CSS 静态轻光雾底、`TechTitle`、玫瑰红收藏按钮 `--site-fav-heart`、皮肤/明暗快切与 `FullscreenButton`）渲染，重型画布页（`tianjige` / `earth-cannon`）保留沉浸暗色画布并在画布容器挂载 `.native-cursor` 与 `data-native-cursor="true"` 让位给原生光标。
- **导航约束**：工具页面返回必须回到上级分类（`/?category=<id>`），禁止跳回“全部工具”。
- **多份数据全量联动**：新增或变更工具必须在 `lib/tools.ts` 注册/更新，外部网站工具还需在 `lib/site-features.ts` 维护 features，并核对 `lib/faq.ts` 是否需补充或更新问答（这三份数据会全量注入 AI 客服 system prompt，任一份漏更都会导致客服答错或掉入兜底话术）；同时须同步更新首页展示与检索配置 `components/home/homeToolMeta.ts`、`components/home/homeToolIcons.ts`、`components/home/homeSearch.ts`。
- **天机阁 / 3D 工具多处文案联动**：操作说明分散在 `components/tianjige/FirstGuide.tsx`、`components/tianjige/Scene3D.tsx`、`components/tianjige/SceneManager.tsx`、`PROJECT.md`、`lib/faq.ts`，修改交互时必须逐处核对同步。
- **软件工具自动版本**：软件下载类工具须动态拉取 GitHub latest release，禁止硬编码版本号与下载链接。
- **GitHub 镜像维护**：下载镜像代理列表统一在 `app/api/github-mirrors/route.ts` 维护。

## 4. 线上配置与性能硬雷区

1. **Vercel 函数区域**：保持 `iad1`，严禁改为 `hkg1`。
2. **Next.js 14 文件追踪配置**：`next.config.js` 中的 `outputFileTracingIncludes` 与 `serverComponentsExternalPackages` 必须留在 `experimental` 下（放到顶层会被静默忽略）。修改后优先本地 `npm run build` 并检查 `.next/server/app/<路由>/route.js.nft.json`，确认目标文件已进入追踪产物。
3. **DeepSeek 路由思考模式**：`/api/generate`、`/api/chat`、`/api/pdf-to-md` 三处路由必须保持 `enable_thinking: false`。
4. **字体栈**：严禁改回 `next/font/google`（如 `Noto Sans SC`），保持系统字体栈，防止首访加载体积暴涨。

## 5. 部署与线上检测约束

- **严禁自动 `git push`**：本地完成并 `commit` 后，必须先向用户说明改动内容并征得确认，再执行推送（推送会触发 Vercel 自动部署）。
- **核对 Vercel 项目关联**：线上项目名为 `9943website`（域名 `www.fuermosi.top` / `fuermosi.top`），与 `package.json` 的 `name: "9943-tools"` 不一致。执行任何 Vercel CLI 命令前，先核对 `.vercel/project.json` 中的 `projectName` 是否为 `9943website`。
- **线上检测注意**：
  - 裸域 `fuermosi.top` 会 307 重定向到 `www.fuermosi.top`，调用 POST API 必须直打 `www` 域名（POST 不会跟随 307）。
  - 首页为纯客户端渲染（CSR），不能通过检索首页 HTML 判断改动是否上线。
  - 命令行请求 `www.fuermosi.top` 可能遇到 Cloudflare 403 挑战页（正常机器人防护，不代表站点故障）。

## 6. 运维与安全红线

- **共享生产 Redis**：`/api/chat` 与 `/api/video-parse` 共用无前缀的生产 Upstash Redis。本地开发与测试**严禁**对这两个接口发送会消耗配额或污染缓存的写入型 POST 请求。
- **检索排除凭据**：执行搜索、统计或日志排查时，必须显式排除 `.env*` 及密钥/凭据文件，严禁在输出中回显任何明文密钥或 Cookie。
- **抖音解析排查**：视频去水印的抖音解析失效绝大多数是 `DY_COOKIES` 过期，先使用 `.agents/skills/douyin-cookie/check.mjs` 排查（详见 `.agents/skills/douyin-cookie/SKILL.md`）。更新 cookie 时线上 Vercel 环境变量与本地 `.env.local` 需**分别配置一次**。
