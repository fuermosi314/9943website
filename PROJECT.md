# 9943小工具大全 — 项目设计文档

> 每次开发本项目相关内容时，先阅读此文档。
>
> **权威性声明**：本文件是**唯一权威**的现行设计文档，描述的是代码**当前**的行为。
> `docs/superpowers/specs/` 与 `docs/superpowers/plans/` 下的文件是各工具**规划阶段的历史快照**
> （文件名带日期），只记录当时的设计意图，**不代表现状**，也不随代码更新。
> 两者冲突时，一律以**代码**为准，其次以本文件为准 —— 历史快照不参与裁决。

---

## 1. 项目简介

一个在线工具集合网站，设计风格参考 4399小游戏，以卡片式布局展示各类实用工具。

- **项目名**: 9943小工具大全
- **技术栈**: Next.js 14 + React 18 + Tailwind CSS 3 + TypeScript
- **项目路径**: `/home/huang/claude/vs/work/9943小工具大全`
- **部署计划**: 本地开发 → Git → Vercel 发布
- **当前工具数量**: 55 个（自动统计自 `lib/tools.ts`，二期 Batch 0 下线「AI智能桌面整理大师」与「智能弹幕」并移除空分类 `software`，`48执行` 下线已失效的 VALORANT 灵敏度生成器外站）

---

## 2. 设计系统

### 全站双皮肤 × 浅/深双主题体系（二期 Batch 0 底座已提升为全站共享）
- **全站统一底座**：通过 `app/layout.tsx` 全路由 pre-hydration 防闪烁脚本 + `components/SiteThemeProvider.tsx` + `lib/site-prefs.ts`（持久化键 `localStorage['9943-home-prefs']`）将双皮肤 × 浅/深双主题语义变量、`SiteCursorAndRipple` 硬件光标/水波纹及 `SiteGlassAssistant` 玻璃客服提升为全站共享层：
  - **默认皮肤 `sky-blue`**：浅色「晴空天蓝」（`#EDF6FC` 底 / `#1A2B3C` 主文 / `#3B96EA` 强调）与深色「深海星夜」（`#0F1B29` 底 / `#E8F2FA` 主文 / `#5EB4FA` 强调）
  - **可选皮肤 `forest-sage`**：浅色「森氧雾青」（`#EEF3EE` 底 / `#24352B` 主文 / `#6E937C` 强调）与深色「深松针青夜色」（`#14201C` 底 / `#E6EFE9` 主文 / `#8FB8A8` 强调）
  - 首页（`/`）桌面端（`>=1024px`）保留单上下文懒加载 WebGL2 柔和极光（`<=1 canvas`），移动端（`<1024px`）与 `prefers-reduced-motion` 自动降级纯 CSS；子工具页通过 `<ToolShell>` 统一采用纯 CSS 静态轻光雾双主题底（**0 WebGL `<canvas>`**）与固定毛玻璃顶栏（左侧 `BackButton` + 居中防碰撞共享科技感标题 `TechTitle` + 右侧「玫瑰红收藏按钮（按 `toolId`）+ 皮肤快切 + 明暗快切 + `FullscreenButton`」）。
  - 视觉约束：正文/说明/标签/按钮均满足 WCAG AA `>= 4.5:1`，全站收藏红心统一使用语义变量 `--site-fav-heart`（浅色 `#E11D48` / 深色 `#FB7185`），彻底清零旧暖橙（`#fb6400`/`#ff8c00`）与旧深蓝黑（`#0a0a1a`）；输入框外层使用 `.site-focus-shell` `:focus-within` 柔光，并在 `input/textarea/select`、`.ReactCrop`、`canvas` 及 `.native-cursor` 区域保留原生光标让位；首页点击站内工具卡片通过 `components/CardTransitionOverlay.tsx` 触发全局 FLIP 玻璃展开全屏转场，返回首页时执行轻盈淡出（`prefers-reduced-motion` 自动降级）；全部 28 个网站工具（23 外站 + 5 官方下载页）的真实网站图标已本地化至 `public/site-icons/`。
- **二期换皮进度**：**全站收官** —— Batch 0 底座与样板页（`/feedback`、`word-count`、`site/[slug]`）、Batch 0.5（`TechTitle` + 顶栏收藏 + 玫瑰红心）、Batch 1（12 页）、Batch 2+3（17 页 + 6 组件）及 Batch 4（`tianjige` + `earth-cannon` 分层双主题玻璃外围 UI 与暗色画布保留）已全部完成。

### 全局语义化 CSS 变量 (`app/globals.css`)
```css
--home-bg / --home-text-primary / --home-text-secondary
--home-accent / --home-accent-ink / --home-mist
--home-glass-bg / --home-glass-border / --home-glass-shadow
--home-card-bg / --home-card-shadow / --home-input-bg
--home-btn-primary-bg / --home-btn-primary-fg
--home-modal-backdrop / --home-modal-surface / --home-modal-bg
--home-focus-ring / --home-error-bg / --home-error-border / --home-error-ink
/* 兼容别名：--color-primary / --color-primary-dark / --color-bg / --color-text */
/* 全站弹窗统一类：.site-modal-backdrop（全屏遮罩 + blur(6px)）与 .site-modal-surface（实色高不透明双主题面板底，防透字） */
```

### 背景效果
- **首页（`/`）**：桌面端单上下文 WebGL2 柔和极光 + 轻雾层，移动端（`<1024px`）与 `prefers-reduced-motion` 自动降级为纯 CSS 静态雾面
- **子页（`<ToolShell>`）**：纯 CSS 静态轻光雾双主题底（`.site-stage` + 静态光雾，零 WebGL `<canvas>`、无旧 50px 网格线）

### 字体
- **系统字体栈**（不加载任何网络字体）:
  `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'PingFang SC', 'Microsoft YaHei', sans-serif`
- **不要改回 `next/font/google` 的 Noto Sans SC**（2026-11-08 移除）:
  - 中文体会被切成 101 个 `unicode-range` 切片（共 4.5MB），首页实际触发约 20 片 × 3 个字重 ≈ **3.37MB**
  - 还会额外生成一个 275KB 的纯 `@font-face` CSS（gzip 93KB）
  - 首访总传输从约 3.6MB 降到约 0.13MB —— 这是国内手机/网吧"几乎打不开"的主因
  - 系统字体在 Windows 是微软雅黑、iOS 是苹方、安卓是 Roboto，视觉差异很小
- 工具内导出的 HTML / PDF 仍可声明 `"Noto Sans SC"` 作为字体名（只是名称，不会触发下载）

### 动画
| 类名 | 效果 |
|------|------|
| `animate-fade-in` | 淡入 + 上移 10px，0.5s |
| `animate-slide-up` | 淡入 + 上移 20px，0.6s |
| `animate-glow` | 双主题柔光脉冲，2s 循环 |
| `glass-card` | 双主题毛玻璃卡片样式，悬浮时主色柔光边框 |

---

## 3. 项目架构

```
9943小工具大全/
├── app/
│   ├── globals.css          # 全局样式、动画、变量
│   ├── layout.tsx           # 根布局
│   ├── page.tsx             # 首页（工具网格 + 分类导航）
│   ├── feedback/page.tsx    # 意见反馈页（顶栏 Logo 链接入口）
│   ├── api/generate/
│   │   └── route.ts         # DeepSeek API 调用（爆款开头生成器）
│   ├── api/chat/
│   │   └── route.ts         # AI 客服（注入 tools.ts + faq.ts，公开免登录接口）
│   ├── api/video-parse/
│   │   └── route.ts         # 视频去水印解析 API（抖音/B站直解，快手/小红书第三方兜底）
│   ├── api/github-mirrors/
│   │   └── route.ts         # GitHub 镜像列表 API
│   ├── api/pdf-to-md/
│   │   └── route.ts         # PDF → Markdown AI 增强（DeepSeek 还原结构）
│   ├── api/fast-download/
│   │   ├── parse/route.ts   # 网盘链接解析（夸克/阿里/百度/115/天翼/迅雷）
│   │   ├── probe/route.ts   # 下载链接探测（文件大小/Range/CORS支持）
│   │   ├── download/route.ts # 分片下载代理
│   │   ├── aria2-release/route.ts # aria2 最新版本信息
│   │   └── idm-release/route.ts # IDM 最新版本信息（抓官网 exe 链接）
│   ├── api/voidtools-release/
│   │   └── route.ts         # Everything 最新稳定版版本号（抓官网）
│   ├── api/steampp-release/
│   │   └── route.ts         # Watt Toolkit 最新版本与 GitHub Release 直链（1h ISR 缓存 + 网页回退 + 兜底）
│   └── tools/
│       ├── bmi/             # BMI 计算器
│       ├── calculator/      # 专业计算器
│       ├── consumables/     # 耗知通（消耗品管理）
│       ├── earth-cannon/    # 毁灭地球的电磁炮
│       ├── everything/      # Everything 下载
│       ├── fast-download/   # 高速下载
│       ├── hook-generator/  # 爆款开头生成器
│       ├── icon-extract/    # 图标提取
│       ├── image-compress/  # 图片压缩
│       ├── image-convert/   # 图片格式转换
│       ├── image-crop/      # 图片裁剪
│       ├── image-resize/    # 图片调整大小
│       ├── image-rotate/    # 图片旋转/翻转
│       ├── md-to-html/      # 文档转换工具集（MD↔HTML、HTML→PDF、PDF→MD）
│       ├── office-to-pdf/   # Office 转 PDF
│       ├── online-compiler/ # 在线编译器导航
│       ├── pdf-compress/    # PDF 压缩
│       ├── pdf-merge/       # PDF 合并
│       ├── pdf-split/       # PDF 拆分
│       ├── pdf-to-office/   # PDF 转 Office
│       ├── qrcode/          # 二维码生成
│       ├── random-generator/# 随机数生成器
│       ├── simple-note/     # 简单记（日记工具）
│       ├── site/[slug]/     # 网站工具详情页（动态路由）
│       ├── steam/           # Steam 客户端下载
│       ├── steampp/         # Watt Toolkit 下载
│       ├── tianjige/        # 天机阁（3D 家居收纳）
│       ├── treesize/        # TreeSize 下载
│       ├── unit-converter/  # 单位换算
│       ├── uuremote/        # 网易UU远程 下载
│       ├── video-unwatermark/ # 视频去水印
│       ├── wheel/           # 大转盘
│       └── word-count/      # 字数统计
├── components/
│   ├── home/                # 正式首页双主题组件体系（HomeShowcase、HomeToolCard、HomeAtmosphere、HomeSoftAurora、HomeSettingsPanel、HomeCommandModal、HomeMobileDock、HomeThemeToggle、HomeBrandBadge、homeSearch.ts、homeSolarAtmosphere.ts、homeToolMeta.ts、homeToolIcons.ts、home.css）
│   ├── SiteThemeProvider.tsx # 全站双主题与偏好状态上下文（同步 localStorage['9943-home-prefs'] 与 html data-home-*）
│   ├── SiteCursorAndRipple.tsx # 全站原生 CSS 硬件光标套件与清泉点击水波纹（挂载于 app/layout.tsx）
│   ├── SiteGlassAssistant.tsx # 全站通用双形态玻璃 AI 客服（挂载于 app/layout.tsx，首页移动端由 Dock 唤起，子页右下角悬浮球唤起）
│   ├── CardTransitionOverlay.tsx # 全站卡片 FLIP 展开全屏转场与返回轻淡出层（挂载于 app/layout.tsx，支持 reduced-motion 自动降级与超时兜底）
│   ├── TechTitle.tsx        # 全站共享科技感矢量字形标题（首页主标题 + <ToolShell> 子页顶栏复用，移除尺寸小字、非对称校准选框居中留白）
│   ├── ToolShell.tsx        # 二期统一子页壳层（纯 CSS 静雾双主题底 + 固定防碰撞毛玻璃顶栏 + TechTitle + 玫瑰红收藏按钮 + 皮肤/明暗快切）
│   ├── BackButton.tsx       # 统一双主题返回按钮（优先按 9943-home-return-state 匹配当前路径恢复首页来源分类/搜索词/滚动位，直接访问时回跳 /?category=<分类>）
│   ├── FullscreenButton.tsx # 双主题全屏切换按钮
│   ├── CategorySelector.tsx # 双主题玻璃态分类选择器（document.body Portal 弹窗 z-[115] + .site-modal-surface）
│   ├── DatePicker.tsx       # 双主题玻璃态日期选择器（document.body Portal 弹窗 z-[115] + .site-modal-surface）
│   ├── TopicInput.tsx       # [爆款开头] 主题输入框
│   ├── PlatformSelector.tsx # [爆款开头] 平台选择器
│   ├── ContentTypeSelector.tsx # [爆款开头] 内容类型选择
│   ├── HookCard.tsx         # [爆款开头] 单个 hook 卡片
│   ├── HookGrid.tsx         # [爆款开头] hook 网格展示
│   ├── ErrorBanner.tsx      # 双主题玻璃态错误提示横幅
│   ├── HistoryPanel.tsx     # [爆款开头] 历史记录面板
│   └── tianjige/            # [天机阁] 3D 相关组件
├── lib/
│   ├── site-prefs.ts        # 全站双皮肤/主题与自定义指针偏好契约与序列化工具
│   ├── home-return-state.ts # 首页→子页→返回来源状态（分类/搜索词/滚动位/目标路径 + 30min TTL）共享读写与回跳 URL 解析
│   ├── tools.ts             # 工具数据定义 + 分类 + 搜索
│   ├── faq.ts               # 客服问答知识库（119 条，供 AI 客服的 system prompt 使用）
│   ├── site-features.ts     # 网站工具的功能特点（详情页 + AI 客服知识源）
│   ├── types.ts             # TypeScript 类型
│   ├── prompts.ts           # DeepSeek 提示词模板
│   ├── storage.ts           # localStorage 封装
│   ├── useToolHistory.ts    # 工具历史记录 hook
│   ├── useFileUpload.ts     # 上传入口统一行为层：拖拽 + Ctrl+V 粘贴（见 5.7）
│   ├── category-manager.ts  # 分类管理工具
│   ├── md2pdf.ts            # Markdown → 文字型 PDF（pdfmake 排版）
│   ├── pdf2md.ts            # PDF → Markdown（pdf.js 提取 + 启发式重建）
│   ├── pdf-to-office.ts     # PDF → Office（pdfjs-dist 真实文本提取 + .docx/.xlsx/.pptx 写入）
│   ├── html-export.ts       # 导出 HTML 共享资源（内嵌 GitHub 风格 CSS + 组装）
│   ├── html-to-image-pdf.ts # 图片型 PDF（html2canvas + jsPDF 分页，入口含 DOMPurify 兜底）
│   ├── office-to-pdf.ts     # Office 文档（.docx/.xlsx/.pptx）文本提取与 PDF 生成（fontkit + 字符集预过滤）
│   ├── print-pdf.ts         # 浏览器原生打印（离屏 iframe + window.print）
│   ├── consumables-db.ts    # 消耗品 IndexedDB
│   ├── download-db.ts       # 下载进度 IndexedDB（原始规范 URL 主键解耦镜像 + 断点续传校验）
│   ├── simple-note-db.ts    # 简单记 IndexedDB
│   ├── tianjige-db.ts       # 天机阁 IndexedDB
│   ├── douyin-browser.ts    # 抖音解析（无头 Chromium + 登录 cookie + Upstash 缓存，见 7.4）
│   └── upstash.ts           # Upstash REST 极简封装（统一 getClientIp、缓存 + 跨实例限流与 fail-open 内存降级）
├── public/pdfjs/            # pdf.js worker（pdf.worker.min.mjs，本地化避免外部 CDN）
├── public/site-icons/       # 全部 28 个网站工具（23 外站 + 5 官方下载页）本地化真实网站图标
├── .env.local               # DeepSeek API 配置
├── tailwind.config.ts
├── postcss.config.js
└── package.json
```

---

## 4. 分类体系

| ID | 名称 | 图标 | 说明 |
|----|------|------|------|
| `favorites` | 收藏工具 | ⭐ | 用户收藏的工具列表，从左往右第一个分类 |
| `history` | 历史工具 | 🕐 | 用户使用过的工具，按最新使用时间排序，第二个分类 |
| `all` | 全部 | 🔥 | 默认视图，显示所有工具 |
| `image` | 图片工具 | 🖼️ | 图片压缩、格式转换、裁剪、缩放、旋转、图标提取 |
| `document` | 文档工具 | 📄 | PDF 系列 + 字数统计（原"文本工具"已合并至此） |
| `dev` | 开发工具 | 🔧 | 在线编译器导航 |
| `life` | 生活工具 | 🎯 | BMI 计算器、单位换算、专业计算器、视频去水印、简单记、耗知通、高速下载、天机阁 |
| `entertainment` | 娱乐工具 | 🎮 | 大转盘、二维码生成、随机数生成器、爆款开头生成器、毁灭地球的电磁炮 |
| `website` | 网站工具 | 🌐 | Excalidraw, Carbon, JSON 格式化, CodeSandbox, Photopea, KMS 激活, PDF24 Tools, S7 资源库, FMHY, 便民查询网, 爱看机器人, Steam 下载, 图吧工具箱, Image Splitter, 柒夜导航, PhWalls, 纸由我 PaperMe, VirusTotal, Learn Git Branching, Watt Toolkit, AI Short, 云游君的厨房, 菜鸟教程, Human Benchmark, Everything 下载, TreeSize 下载, Steam 租号, 网易UU远程 下载 |

### 收藏和历史功能
- **收藏工具**: 每个工具卡片右上角有心形收藏按钮，点击可收藏/取消收藏，收藏后在"收藏工具"分类页面显示
- **历史工具**: 用户进入工具页面时自动记录到历史，按最新使用时间排序，最多保存100条记录
- **数据存储**: 使用 localStorage 持久化，键名分别为 `9943-tool-favorites` 和 `9943-tool-history`

### 工具归属规则
- "文本工具"分类已删除，所有文本工具归入"文档工具"
- 二维码生成、随机数生成器、爆款开头生成器已移入"娱乐工具"
- 专业计算器替代原"进制转换"，本身自带进制转换功能

---

## 5. 关键设计规则

### 5.1 导航返回逻辑
**状态**: 已修复并升级来源闭环。使用 `BackButton` + `lib/home-return-state.ts` 统一处理：
- 从首页（全部/收藏/历史/任意分类/搜索结果）进入站内工具页时，写入 `sessionStorage['9943-home-return-state']`（含来源分类、`targetPath`、搜索词、`scrollY`、30min TTL）；点 `<BackButton>` 或浏览器后退均精准恢复原分类、搜索词与滚动位置，并保证首页搜索框/分类高亮/结果网格三者严格一致。
- 直接 URL 访问工具页或无匹配来源记录时，自动回退至工具所属分类 `/?category=<category>`。

**所有工具页面和新增工具都必须使用 `BackButton` 返回。**

### 5.2 正式首页导航与搜索体系（`components/home/`）
- **顶栏浮岛**：左侧 `HomeBrandBadge`（透明棱镜 9943 徽章，`<Link href="/feedback">` 保留跳转意见反馈页契约）、中间实时拼音/首字母/模糊检索框（`homeSearch.ts` + `Ctrl+K` 快捷检索弹窗 `HomeCommandModal`）、右侧浅/深主题切换开关（`HomeThemeToggle`）。
- **视口分级分类导航**：宽屏（`>=1600px`）固定左侧可展开磨砂分类栏 + 偏好设置入口；中屏（`1024–1599px`）顶部悬浮分类条；移动端（`<1024px`）吸顶大圆角搜索框（`16px` 防 iOS 缩放）+ 横向分类芯片 + 底部固定 4 项悬浮玻璃 Dock（`HomeMobileDock`：[ 全部 | 收藏 | 历史 | AI 客服 ]）。
- **全站双形态玻璃 AI 客服（`SiteGlassAssistant`，挂载于 `app/layout.tsx`）**：桌面端右下角低调磨砂入口（`z-40`）展开聊天面板（`z-[95]`）；移动端首页由底栏 Dock 第 4 项唤起半屏玻璃抽屉，子工具页与反馈页右下角展示双主题玻璃悬浮球（严守页面级 FAB `bottom: calc(6rem + env(safe-area-inset-bottom, 0px))` 避让契约）；直连真实 `/api/chat` 流式 SSE（`{"t"}`/`{"e"}`/`{"done":true}`），支持停止断流、清空对话、`isComposing` 保护、以及自动解析 AI 回复中的 `「工具名」` / `/tools/...` 渲染可点击推荐工具小卡（不写本地聊天存储）。旧 `ChatWidget.tsx` 与 `components/ui/ThoughtLine.tsx` 已彻底移除。

### 5.3 工具卡片与收藏排序（`HomeToolCard`）
- **统一等高槽位**：所有卡片外层固定 `h-[168px]` 槽位（`grid-cols-2 sm:grid-cols-3 lg:grid-cols-4`），桌面悬停启用防抖动向上/向下避让延伸面板展示详细说明与亮点标签，强辨识度软件/外站支持矢量/原生图标 0ms 两态直切。
- **原生 `<Link>` 语义**：主导航载体使用 Next.js `<Link href={targetUrl}>`（外链直跳用 `<a>`），普通左键走 195ms 可打断雾散转场，完整保留中键/Ctrl/右键新标签打开与路由预取；收藏爱心与操作按钮作为独立兄弟元素（`z-20`）零嵌套交互违规。
- **双轨收藏与排序**：移动端/触屏常驻渲染收藏爱心，桌面端支持悬停及 `:focus-within` 键盘聚焦显露；收藏视图支持 500ms 长按拖拽排序（含边缘瞬时滚屏与防 iOS 呼出菜单）及「编辑排序」显式前移/后移/移除。
- **外部网站工具**: 卡片点击进入 `/tools/site/[slug]` 详情页，且点击外站工具或新标签打开时不写入 `9943-home-return-state`。

### 5.5 网站工具详情页 (/tools/site/[slug])
- 点击网站工具卡片 → 进入介绍页面（功能特点列表）→ "点击前往"按钮 → 新标签页打开外部链接
- 介绍页风格统一，使用 `lib/site-features.ts` 的 `siteFeatures` 数据（同一份数据也注入 AI 客服）

### 5.6 工具页面布局规范（二期 `<ToolShell>` 标准）
新接入二期双主题的工具页面统一由 `components/ToolShell.tsx` 包裹，包含：
- 纯 CSS 轻光雾静态双主题背景（严禁引入 WebGL `<canvas>`）
- 统一固定毛玻璃顶栏（左侧 `BackButton` 返回来源或上级分类 + 居中标题 + 右侧「皮肤快切 + 明暗快切 + `FullscreenButton`」）
- 双主题玻璃卡片（`.glass-card`）与外层 `:focus-within` 柔光输入壳（`.site-focus-shell`），正文/标签满足 WCAG AA >= 4.5:1
- **弹窗防透字与全屏 Portal 规范**：因 `<ToolShell>` 内容区位于 `<main className="relative z-10">` 内，全站所有弹窗/抽屉/确认框均须经 `createPortal(..., document.body)` 提升至 `z-[100]+`（高于顶栏 `z-50` 与全局客服 `z-40`/`z-[95]`；嵌套于编辑器内的 `CategorySelector` / `DatePicker` 为 `z-[115]`），并统一使用 `.site-modal-backdrop` + `.site-modal-surface`（实色 `--home-modal-surface` 托底叠加渐变，严禁将渐变变量写进 `backgroundColor` 导致透明透字）
- 底部留足避让空间，不与全站右下角玻璃客服悬浮球重叠

### 5.7 上传交互规范

**凡是需要用户提供文件的地方，都必须同时支持三条路径，不允许只做「点击选择文件」。**

| 路径 | 实现 | 说明 |
|---|---|---|
| 点击选择 | 各工具自己的 `<input type="file">` | 移动端可拍照 / 进相册 |
| 拖拽 | `useFileUpload()` 返回的 `dropProps`，展开到落区元素上 | 拖拽中边框高亮 + 文案切换 |
| Ctrl+V 粘贴 | 同一个 `useFileUpload()`，内部挂 window 级 paste 监听 | **无需先点击上传区**，页面任意位置生效 |

统一走 `lib/useFileUpload.ts`，不要各写一份：

```tsx
const { isDragging, dropProps } = useFileUpload({
  onFiles: (files) => processFile(files[0]),  // 传各工具已有的入口函数，不必改动它
  accept: 'image/*',                          // 同 input 的 accept，两种写法（image/* 与 .pdf）都支持
  onReject: setError,                         // 类型不符时给提示，禁止静默忽略
});
```

约定与坑：

- **粘贴监听挂在 window，不是绑在上传区** —— 绑上传区需要先获得焦点，等于又要求用户先点一下
- **`input` / `textarea` / `contenteditable` 内的粘贴一律让路**，否则会抢掉文本框的正常粘贴（md-to-html 的 Markdown 输入框、字数统计、天机阁搜索框都靠这条）
- **弹窗内已有粘贴实现的，必须传 `enabled: false`**：日记配图（simple-note）自带 React `onPaste`，天机阁物品弹窗（`ItemEditor`）在打开激活态自行挂载 `window` 级图片 `paste` 监听（无需先点击聚焦弹窗内部即可 `Ctrl+V` 粘图，焦点在文本框且剪贴板含纯文本时放行原生文本粘贴，关闭自动解绑）；这两处对 `useFileUpload` 保持 `enabled: false`，只用 `dropProps` 补拖拽，防止重复触发
- 弹窗关闭时传 `enabled: false / !showEditor`，避免关闭状态下仍接管粘贴
- 粘贴 JSON 文本的入口（耗知通、天机阁存档、简单记备份）用 `textHandler` 先 `JSON.parse` 校验，成功才消费这次粘贴；灌回原有 `<input type="file">` 用 `setInputFiles()`，导入按钮逻辑不用改
- **移动端不获益**：手机浏览器不向页面派发粘贴事件，移动端仍走系统文件选择器
- hook 若在组件里有提前 `return null`，`useFileUpload()` 必须写在提前 return **之前**（hooks 规则）

---

## 6. 工具卡片尺寸规范
- 首页所有工具卡片固定外层槽位 `h-[168px]`（`HomeToolCard`），保证静态高度零方差
- 网格布局：`grid-cols-2 sm:grid-cols-3 lg:grid-cols-4`
- 间距：`gap-3 sm:gap-5 lg:gap-6`

---

## 7. 特殊工具实现细节

### 7.1 大转盘 (wheel)
- 预设模板（5 个）：今天吃什么？、谁请客？、真心话大冒险、做什么运动？、看什么电影？
- 自定义类别：在右侧「选项列表」配置后点「+ 保存当前为自定义类别」，保存的类别出现在「我的类别」区域
  - 注意：`presets` 里另有一个 `自定义` 空键，但渲染按钮时被 `filter(name => name !== '自定义')` 过滤掉，**页面上不存在「自定义」预设按钮**
- 渐变色板：8 组颜色
- **SVG 绘制**（`useRef<SVGSVGElement>`），非 Canvas
- 音效功能：AudioContext 生成，支持开关（`soundEnabled` 状态）
- 参考设计：wheelpage.com/zh/
- **localStorage 持久化项**:
  - `wheel-custom-presets` — 用户自定义的类别名称 + 选项列表
  - `wheel-current-items` — 当前转盘的选项
  - `wheel-active-preset` — 当前选中的预设名称
  - `wheel-history` — 转盘历史记录

### 7.2 爆款开头生成器 (hook-generator)
- 从 Ai Hook Lab 项目整合
- **密码保护**: 需输入正确密码才能使用，验证状态保存在 localStorage（`hook-generator-auth`）
- 调用 DeepSeek API (`/api/generate`)，接入 `lib/upstash.ts` 统一 `getClientIp` 与 `checkRateLimitWithFallback`（`generate:<ip>`，每 IP 每分钟 5 次，Upstash 跨实例共享 + fail-open 内存 Map 降级；保持 `enable_thinking: false`）
- API 配置在 `.env.local`：`DEEPSEEK_API_KEY`, `DEEPSEEK_BASE_URL`, `DEEPSEEK_MODEL`
- 支持多平台（小红书、抖音等）、多内容类型
- 生成 10 个不同风格的开头，含评分和理由

### 7.3 专业计算器 (calculator)
- 四种模式：标准 / 科学 / 程序员 / 日期
- 程序员模式自带进制转换功能（替代了原来的独立进制转换工具）
- 日期模式：日期差计算器（起始日期 + 结束日期 → 总天数、年/月/日、总周数、总小时、总分钟）

### 7.4 视频去水印 (video-unwatermark)
- 混合模式：服务端解析 + 第三方工具 Fallback
- **服务端解析**: 抖音（视频 + 图文）、B站（视频，通过平台公开接口直接解析）
- **已移除**: 西瓜视频（2026-10-13，使用率低且原页面抓取早已失效）、海外短视频平台解析及前端直连模式开关（2026-12-29，收敛至国内四平台并移除外部付费 API 依赖），相关代码/文案/FAQ 已一并删除
- **Fallback**: 快手（`kuaishou.com` / `v.kuaishou.com`）、小红书（`xiaohongshu.com` / `xhslink.com`）自动识别并引导跳转第三方去水印工具（`https://douyin.wtf/`）
- API 路由: `/api/video-parse`，统一通过 `lib/upstash.ts` 的 `getClientIp` 提取可信 IP，限流走 `checkRateLimitWithFallback`（`video:<ip>`，每 IP 每分钟 10 次）
  - **走 Upstash 跨实例共享计数 + fail-open 内存 Map 降级**（`lib/upstash.ts`）。
    原先是进程内 Map，Serverless 下每个实例各记一份、冷启动即清零，等于没有限流；Upstash 不可用时自动降级回进程内内存限流，既不 500 也不完全裸奔。
    因为现在每次未命中缓存都要开 Chromium，抗滥用比之前重要得多。
- **抖音解析流程**（2026-10 重写，原实现已完全失效）:
  ```
  分享链接 → aweme_id → 查缓存(Upstash) → 未命中则开无头 Chromium
    → 浏览器自己跑 secsdk 签名 → detail 接口返回数据 → 提取 play_addr.uri
  最终直链: aweme/v1/play/?video_id={uri}&ratio=1080p&line=0
  ```
  - **实现**: `lib/douyin-browser.ts`（`resolveDouyin`）
  - **环境变量**: `DY_COOKIES` —— 一个登录态抖音账号的 Cookie 头（单行格式）
  - **必须用浏览器的原因**: `/aweme/v1/web/aweme/detail/` 受 secsdk 风控保护，
    需要 `x-secsdk-web-signature` 签名，该签名实现只存在于浏览器运行时，
    纯 HTTP 复现不了（实测带 a_bogus + 完整 cookie 仍返回 403 `Uifid Not Found`）
  - **必须登录的原因**: 未登录时该接口返回 **200 空 body**（0 字节），**与 IP 无关**
    （中国大陆 IP 与美国数据中心 IP 实测表现完全一致）
  - **缓存**: `aweme_id → {uri, desc, author, cover}` 永久缓存，key 前缀 `douyin:uri:`
    - 因为 `play` 直链**永久有效**（不带过期 token），一个视频只需解析一次
    - 热门视频命中缓存后对抖音**零请求**，账号风险与站点访问量脱钩；缓存命中时响应为毫秒级
    - 缓存不可用时 fail-open，降级为直接开浏览器（只慢，不坏）
  - **重试（最多 3 次）**: 冷启动时间歇性失败，表现为页面没就绪 → secsdk 签名没生成
    → detail 直接返回 **403**，或页面被重定向到 `/jingxuan?modal_id=...` 导致目标视频没被请求
    - 关键：**403 / 空 body 要立刻结束本次尝试去重试**，不能当成"再等等"——
      初版就是傻等满超时才放弃，实测一次失败白耗 40+ 秒
    - 单次尝试 30s，3 次共 90s；配合 `maxDuration: 180`
    - 真发生重试时日志会打一行 `[douyin] 重试后成功`，用于观察冷启动频率；
      若这行频繁出现，说明实例过冷成常态，该上保活方案
  - **并发闸门**: 单实例同时最多开 **2 个** 浏览器，多的排队（排队上限 30s）
    - 起因：Vercel Hobby 每实例仅 2GB 内存，而一个 Chromium 占 200~400MB；
      Fluid Compute 会把并发请求塞进同一实例，同时开多个浏览器会 OOM，
      导致该实例上的**所有**请求一起失败
    - 代价：排队请求变慢（实测并发 3 个视频时，第 3 个多等约 9 秒），换来"都能出结果"
    - 闸门是**进程内**的，只约束单实例；扩容出的新实例各自计数（这反而有助于分摊压力）
  - **前端提示**: 解析中显示「首次解析需 10~20 秒，请勿重复点击」，
    避免用户以为卡死而反复点击、反而加剧并发
  - **`ratio=1080p` 不能省**: 不带该参数只有 886kbps，带上才是 1157kbps 的最高画质
  - **去水印原理**: 抖音同一响应里返回两个字段 —— `download_addr`（带 `/mps/logo/`，
    有水印，即 App 里点"保存"拿到的）与 `play_addr`（干净无水印）。读后者即可
  - **图文作品**: `aweme_type` 为图片时走 `images` 字段，图片地址会过期，**不进缓存**
  - **历史包袱（已删除，勿回退）**: 原实现走 `iesdouyin.com/web/api/v2/aweme/iteminfo/`，
    该接口已全球下线（返回 200 空响应）；原分享页 `_ROUTER_DATA.videoInfoRes` 路径也已失效
    （分享页改为纯前端渲染，HTML 内不再含任何视频数据）
  - **维护**: 唯一的周期性维护点是 cookie 续期（7～30 天），
    见 `.agents/skills/douyin-cookie/SKILL.md`；**签名不需要维护**
- Bilibili 解析: 提取 BV ID（含 `b23.tv` 短链重定向） → 获取视频信息 → 请求 `playurl`（`fnval=1&platform=html5&high_quality=1`）优先返回音画合一 MP4 `durl` 直链；若仅返回音画分离的 DASH 纯视频流且无 `durl`，明确报错而非静默交付无声视频
- 快手与小红书: 服务端识别链接域名后统一返回第三方去水印网站（`https://douyin.wtf/`）跳转引导；其他平台解析失败时亦推荐第三方去水印网站

### 7.5 图标提取 (icon-extract)
- 纯前端解析，支持 PE (EXE/DLL/CPL/SCR/OCX/SYS/DRV)、ICO、LNK、URL 格式
- **PE 解析**: 手动解析 IMAGE_RESOURCE_DIRECTORY，支持命名资源（如 MAINICON）和数字 ID 资源
- **LNK 解析**: 读取 LinkInfo 提取 LocalBasePath（GBK 编码），支持自定义图标路径
- **URL 解析**: 读取 INI 格式的 IconFile 字段
- LNK/URL 无完整路径时显示友好提示，引导用户手动定位文件
- **导出与内存释放（2026-12-29 修复）**: 非 256px 的 DIB/BMP（`image/x-icon`）条目通过 Canvas 重编码为真实 PNG Blob 后再导出 `.png`（失败时兜底导出 `.ico`），杜绝后缀与文件头不符；重新上传/切换文件、组件卸载及临时下载 URL 均统一调用 `URL.revokeObjectURL` 释放

### 7.6 毁灭地球的电磁炮 (earth-cannon)
- 全屏 Canvas 互动小游戏，纯前端实现
- 动画状态机：idle → charging → firing → beam → impact → explosion → aftermath；支持短按（<200ms 连续 5 发毁灭）与长按蓄力一发毁灭
- 视觉元素：星空背景、卡通汪星人（太空头盔+呼吸动画+摇尾巴）、电磁炮（金属质感+能量线圈+蓝色辉光）、地球（离屏无缝循环纹理缓存：通过经度周期映射预渲染地表与云层条带，每帧仅水平滚动采样并叠加固定球体光照遮罩，实现流畅自转且零每帧噪声重算）
- 爆炸效果：裂纹扩散、岩浆渗透、碎片粒子系统、冲击波环、闪光
- 点击"再来一次"可重置场景重新体验（已清理未绑定死代码 `handleFire`）

### 7.7 简单记 (simple-note)
- 轻量级日记工具，按日期记录生活
- IndexedDB 双表存储（entries + photos），单设备持久保存
- 照片上传：Canvas 缩略图（200px）预览 + 原图 Blob 按需加载
- 5 种心情表情：开心/兴奋/普通/难过/生气
- 日历侧栏 + 列表布局，响应式（桌面端分栏，移动端切换）
- 全屏编辑器：日期、心情、文字、照片
- 数据备份/恢复：一键导出全部数据为 JSON（含 entries + 照片 base64），导入为合并模式（按 id 去重、只添加新条目）
- localStorage 键名：`simple-note-draft-new` / `simple-note-draft-<entryId>`（1s 防抖草稿，新建态恢复）；正式日记数据与照片使用 IndexedDB
- 编辑器与浮层：`EntryEditor`、`PhotoViewer`、帮助弹窗与移动端日历抽屉经 `createPortal(..., document.body)` 挂载至 `z-[100]+`（脱离 `<ToolShell>` `<main z-10>` 层叠上下文，使用 `.site-modal-backdrop` + `.site-modal-surface` 防透字且覆盖顶栏与 AI 按钮）；编辑器顶/底部常驻「取消 / 保存」安全区操作栏，移动端日历抽屉配备显式标题关闭按钮
- 本地日期一致性：日历今日高亮、新建默认日期、导出备份文件名与列表分组渲染均基于本地 `YYYY-MM-DD` 数值解析（零 `toISOString().slice(0, 10)` 与 `new Date("YYYY-MM-DD")` UTC 偏移），兼容跨午夜自动同步及历史记录无损读取

### 7.8 高速下载 (fast-download)
- 多线程并行下载工具，支持 HTTP/HTTPS 直链
- **自动通道选择**: aria2 本地多线程 > CORS 直连 > 服务器中转，优先使用最优通道
- **自动测速选线程**: 探测成功后自动测试 1/2/4/8/16/32 线程速度，推荐最优线程数
- **aria2 集成**: 页面加载时自动检测 aria2 RPC，支持手动配置主机/端口/密钥
- **断点续传**: 下载中断自动保存进度到 IndexedDB（`lib/download-db.ts`，v1 库），主键统一为剥离已知 GitHub 镜像代理前缀后的**原始规范 URL**（`normalizeDownloadUrl`），当前实际使用的镜像或直链保存在独立字段 `activeUrl`；同时记录 `chunkSize`、`chunkCount` 并按分片索引对齐存储 `chunkBuffers: (ArrayBuffer | null)[]`（避免乱序分片压缩错位）。切换 GitHub 镜像后可无缝命中同一条续传记录并沿用分片边界；续传前校验 `fileSize` 与分片元数据，不一致时自动安全重置，并兼容读取与清理旧版镜像键记录
- **GitHub 镜像自动测速**: 识别 GitHub Releases 链接，自动测试多个镜像源选最快
- **数据存储**: IndexedDB（`lib/download-db.ts`），下载完成或手动清除后自动删除
- **网盘链接支持**: 自动识别夸克/阿里/百度/115/天翼/迅雷网盘分享链接
- **解析后端**: 使用 alist 开源项目作为网盘解析服务（需自行部署）
- **API 路由**: `/api/fast-download/parse` — 网盘链接解析为直链
- **API 路由**: `/api/fast-download/aria2-release` — 获取 aria2 最新版本信息（`revalidate = 3600`，避免被静态冻结）
- **API 路由**: `/api/fast-download/idm-release` — 获取 IDM 最新版本与下载链接（抓官网 exe 链接，`revalidate = 3600`）
- **IDM 通道**: 支持调用本机 IDM 下载（`idm://` 协议），并提供 IDM 安装包的 8 线程分片下载
- **环境变量**: `ALIST_URL`（alist 服务地址）、`ALIST_TOKEN`（可选认证令牌）
- 百度网盘、115网盘支持提取码输入
- 未配置 alist 时网盘解析不可用，直链下载不受影响

### 7.9 天机阁 (tianjige)
- 3D 家居收纳工具，使用 Three.js 渲染房间和家具，一览无余
- **数据存储**: IndexedDB（`lib/tianjige-db.ts`）
- **核心组件**: `components/tianjige/Scene3D.tsx`、`useTianjigeState.ts`、`roomBounds.ts`（X/Z 轴独立边界与旋转包围盒纯函数）
- **非正方形房间边界钳制**: 家具新增、拖拽吸附、旋转/缩放保存、自定义房间尺寸变更及上帝视角相机平移/缩放均按 `roomWidth`（X 轴）与 `roomDepth`（Z 轴）独立钳制；正方形房间行为与原版一致，非正方形房间不越短边墙且完整利用长边空间，所有变更均兼容 50 步撤销/重做
- **物品照片粘贴**: `ItemEditor` 打开激活态自动挂接 `window` 级 `paste` 监听，无需先点击聚焦弹窗内部即可直接 `Ctrl+V` 粘贴图片；焦点位于文本输入区且剪贴板含纯文本时严格放行原生粘贴，关闭弹窗自动卸载无残留
- **功能**: 预设场景（客厅/卧室/厨房等）、自定义场景管理、家具添加/移动、家具编辑（**两处入口**：① 选中家具后，在物品面板点「✏️ 编辑家具」按钮；② 直接在 3D 场景中操作 —— 触屏**长按家具 500ms**，桌面**右键点击家具**。支持重命名、改色、移动位置、旋转、缩放、删除）、物品记录（名称/分类/数量/价格/照片）、场景数据导入/导出
- **场景管理**: 底部工具栏"管理场景"按钮打开场景管理弹窗，支持新建/复制/删除场景（**预设场景也可删除**，代码未做区分）、JSON 导出/导入（导入时弹窗让用户二选一：「合并模式」只添加新场景，或「⚠️ 替换模式」清空后整体替换）

### 7.10 耗知通 (consumables)
- 消耗品管理工具，记录和追踪日常消耗品库存
- **数据存储**: IndexedDB（`lib/consumables-db.ts`）
- **数据结构**: Consumable（id, name, quantity, price, category, storageDate, expiryDate?, note?, createdAt, updatedAt）
- **分类**: 日用/食品/电子/办公/清洁/其他，每类有对应图标
- **功能**: 添加/编辑/删除消耗品、按名称/备注搜索、按分类筛选、多字段排序（名称/数量/金额/日期）、统计概览（总数量/总价值/物品种类）
- **导入导出**: JSON 格式，支持合并导入（只添加新条目）和替换导入（清空现有数据）
- **备份提醒**: localStorage 记录上次备份时间，超过 24 小时提醒用户
- **UI**: 响应式布局，全屏编辑器弹窗，删除确认对话框，Toast 提示

### 7.11 文档转换工具集 (md-to-html)
该页面是**包含三个转换功能的文档工具集页**，左侧有功能切换侧边栏，命名统一为「源 → 输出1/输出2」格式：MD → HTML/PDF / HTML → PDF/MD / PDF → MD/HTML：

> 页面组件：`client.tsx`（主组件 + tab 切换 + MD→HTML/HTML→PDF+MD）、`pdf-to-md.tsx`（PDF→MD）
> 共享资源：`lib/html-export.ts`（EMBED_CSS 内嵌样式 + buildFullHtml 组装，供 MD→HTML 和 PDF→MD 的 .html 下载共用，避免循环依赖）、`lib/html-to-image-pdf.ts`（图片型 PDF：html2canvas + jsPDF 智能安全切割线分页，供两个转 PDF 功能的「图片形式」共用）、`lib/print-pdf.ts`（浏览器原生打印：离屏 iframe + `window.print()`，供两个转 PDF 功能的「打印」共用）

> **转 PDF 均有三种形式**：
> ①**文字形式**（默认主按钮，pdfmake 排版，文字可复制/可搜索，体积小）；
> ②**图片形式**（html2canvas 整页截图 + jsPDF 分页合成，所见即所得、格式永不丢失，但文字不可搜索）；
> ③**浏览器打印**（🖨️，系统打印对话框「另存为 PDF」，排版质量最高；缺点：需手动确认，批量时逐个确认，单文件转换时最推荐）

#### 功能一：MD → HTML/PDF
- **三种输入模式**:
  - ✏️ **粘贴 Markdown**: 直接输入 Markdown 代码，300ms 实时预览
  - 📁 **上传文件**: 上传单个 .md/.markdown 文件（支持拖拽），上传后可重新选择替换
  - 📂 **批量上传**: 上传多个 .md 文件（文件选择器多选或拖拽），左侧文件列表点选切换预览
- **实时预览**: 300ms debounce，左右分栏（桌面端）/ 上下堆叠（移动端），批量模式下右侧显示当前选中文件的预览
- **Markdown 解析**: 使用 `marked` 库，支持 GFM（表格、任务列表、删除线等）
- **XSS 防护**: Tab 1（MD→HTML）与 Tab 2（HTML→PDF）均执行 `DOMPurify.sanitize` 净化（Tab 2 的 `previewSrcDoc` 与图片型 PDF 调用前均净化），且 `lib/html-to-image-pdf.ts` 入口同步加装 `DOMPurify.sanitize(..., { FORCE_BODY: true, ADD_TAGS: ['style'], FORBID_TAGS: ['script', 'iframe', 'object', 'embed'] })` 兜底（保留 Tab 1 内嵌排版 CSS，防未来调用方遗漏）
- **输出选项**:
  - 复制完整 HTML 代码（含内嵌 GitHub 风格 CSS）
  - 下载单个 .html 文件
  - 📦 **批量下载**: 一键逐个下载所有 HTML 文件（300ms 间隔避免浏览器拦截），不打包 ZIP
  - 📄 **下载 PDF（文字）**: Markdown 直接转为文字型 PDF（pdfmake 排版，文字可复制/可搜索），单个模式「📄 下载 PDF（文字）」按钮，批量模式「📄 批量转 PDF（文字）」按钮
  - 🖼️ **下载 PDF（图片）**: 用内嵌 GitHub 风格 CSS 渲染为完整 HTML（`buildFullHtml`）后整页截图为图片型 PDF（`lib/html-to-image-pdf.ts` 的 `htmlToImagePdf`），所见即所得、格式永不丢失；单个「🖼️ 下载 PDF（图片）」+ 批量「🖼️ 批量转 PDF（图片）」
  - 🖨️ **打印 PDF（浏览器）**: 离屏 iframe + 系统打印对话框（`lib/print-pdf.ts`），排版质量最高；单文件转换最推荐；单个「🖨️ 打印 PDF」+ 批量「🖨️ 批量打印 PDF」（批量需逐个确认）
- **MD → PDF 实现**（`lib/md2pdf.ts` + `lib/html-to-image-pdf.ts`）:
  - 流程: `marked.lexer` 解析 tokens → 转换为 pdfmake 文档定义 → 运行时注入中文字体渲染，零弹窗直接下载
  - **中文字体**: Noto Sans CJK SC 子集（GB2312 全字集 7542 字符 + ASCII，Regular/Bold 各约 1.8MB），存放在 `public/fonts/`，首次转换时 fetch 注入 pdfmake virtualfs（base64），之后走浏览器缓存
  - **样式**: 仿 GitHub 风格（标题层级、代码块灰底、引用左边框、表格斑马纹），与 HTML 导出 CSS 一致
  - **支持的语法**: 标题/段落/加粗/斜体/行内代码/链接/图片（data: 与 http(s)，相对路径或加载失败的图片降级为 `[图片: xxx]` 文本）/无序有序嵌套列表/任务列表（√/□ 前缀）/表格（表头灰底 + 斑马纹）/引用/代码块/分割线；原始 HTML 块跳过
  - **渲染参数**: A4 页面，边距 40/48pt，正文 11pt 行高 1.6
  - **依赖**: pdfmake 0.3（运行时动态导入避免 SSR 报错；0.3 版 API 用 `virtualfs.writeFileSync` + async `download()`），类型声明在项目根 `pdfmake.d.ts`（pdfmake 0.3 无内置类型）
- **内嵌 CSS**: GitHub 风格排版样式，独立打开时也能正确渲染
- 批量模式下支持：添加更多文件、重新选择替换、清除全部
- 无代码语法高亮

#### 功能二：HTML → PDF/MD
- **三种输入模式**（与 MD → HTML 对称）:
  - ✏️ **粘贴 HTML**: 直接输入 HTML 源码
  - 📁 **上传文件**: 上传单个 .html/.htm 文件，左侧显示源码片段预览
  - 📂 **批量上传**: 上传多个 .html 文件，左侧文件列表点选切换
- **实现原理**: 文字形式 = `turndown` 将 HTML 转 Markdown（仅提取 `<body>` 内容，避免 head 的 style/title 混入正文）→ 复用 MD→PDF 文字型管线（`lib/md2pdf.ts` 的 `htmlToPdf`）→ pdfmake 排版直接下载（pdftotext 验证可搜索）
  - **适用场景**: 结构化 HTML（本工具 MD→HTML 导出的 GitHub 风格 HTML 等）；复杂 CSS 布局（flex/grid、绝对定位、嵌入 iframe）会降级为结构化文本
  - **转换配置**: `codeBlockStyle: 'fenced'`（围栏式代码块）、`headingStyle: 'atx'`（# 标题）、自定义规则将 checkbox 转为 `[x]`/`[ ]` 任务列表
- **预览**: 右侧 iframe 渲染完整 HTML 页面效果
- **Markdown 输出**（并入本功能，与 MD → HTML 的「下载 PDF」对称）:
  - 单个文件：「📋 复制 Markdown」+「⬇ 下载 Markdown」按钮（turndown 实时转换）
  - 批量文件：「📦 批量转 MD」按钮（逐个下载 .md，300ms 间隔避免浏览器拦截）
- **三种 PDF 形式**:
  - **文字形式**（默认主按钮）: HTML 经 turndown → pdfmake 排版，文字可复制/可搜索，文件体积小（10MB 课件 → 约 300KB）；复杂 CSS 布局（flex/grid、绝对定位）会降级为结构化文本
  - **图片形式**: `lib/html-to-image-pdf.ts` 的 `htmlToImagePdf` 直接对渲染后的 HTML 截图（html2canvas scale 2 + jsPDF，智能安全切割线分页：切点落在块级元素缝隙中点，避免文字行/图片/表格行被切断），所见即所得、格式永不丢失，但文字不可搜索
  - **浏览器打印**（🖨️ 打印 PDF）: `lib/print-pdf.ts` 写入离屏 iframe（sandbox="allow-modals allow-same-origin"，置于视口外而非 display:none）后 `contentWindow.print()`，系统打印对话框选「另存为 PDF」；排版质量最高（浏览器引擎渲染）；需手动确认，批量逐个确认
- **操作**:
  - 单个文件：「📄 下载 PDF（文字）」+「🖼️ 下载 PDF（图片）」+「🖨️ 打印 PDF」+「📋 复制 Markdown」+「⬇ 下载 Markdown」按钮
  - 批量文件：「📄 批量转 PDF（文字）」+「🖼️ 批量转 PDF（图片）」+「🖨️ 批量打印 PDF」+「📦 批量转 MD」（全部）+「⬇ 下载 xxx.pdf」（单个）
- **直接下载**: 点击按钮后浏览器直接弹出文件保存对话框，零弹窗、零打印对话框
- **动态导入**: `await import('turndown')` / `html2canvas` / `jspdf` + pdfmake 运行时加载，避免 SSR 报错
- 批量模式下支持：添加更多、重新选择、清除全部

#### 功能四：PDF → MD/HTML
- **输入**: 上传单个 .pdf 文件（支持拖拽），仅限文字型 PDF
- **两种重建方案**:
  - **方案一：启发式重建（免费秒出，默认）**: `lib/pdf2md.ts` 用 pdf.js（`pdfjs-dist` v6）逐页提取文本 + 字号 + 字体名（`getOperatorList` 强制解析后从 `commonObjs` 取真实字体名）→ 按规则重建 Markdown
  - **方案二：🤖 AI 增强（更准确）**: 把每页提取的纯文本发到 `/api/pdf-to-md`，DeepSeek 分块还原结构（每块 4000 字符，逐块拼接）
- **启发式规则**（`linesToMarkdown`）:
  - 字号中位数 = 正文基准；≥1.8× → `#`，≥1.5× → `##`，≥1.2× → `###`
  - 行首 `-/*/•` → 无序列表，`\d+[.、)]` → 有序列表（连续列表项不插空行）
  - 等宽字体（Courier/Mono/Consolas 等）连续行 → 代码块
  - 加粗字体（Bold/Black 等）且非标题 → `**加粗**`
  - 行距 > 1.8× 字号 → 分段；同段连续行空格连接；页间空一行
  - 已知局限: 扫描版（图片型）PDF 无文字层无法转换；复杂表格/多栏排版还原质量一般（建议用 AI 增强）
- **输出**: 左侧 Markdown 源码（可编辑）+ 右侧实时预览（marked 渲染）+
  - 🤖 AI 增强（还原结构，复用 `.env.local` 的 DeepSeek 配置）
  - 📋 复制 Markdown / ⬇ 下载 .md / ⬇ 下载 .html（复用 `lib/html-export.ts` 的 GitHub 风格 HTML）
- **pdf.js worker 本地化**: worker 文件复制到 `public/pdfjs/pdf.worker.min.mjs`，`GlobalWorkerOptions.workerSrc` 指向本地（`application/javascript` MIME 验证通过，ESM worker 正常加载）
- **依赖**: `pdfjs-dist` v6（客户端动态导入，独立 chunk ~428KB，首次使用才加载；Node 环境需用 legacy build，浏览器端用现代 build）
- **API 路由**: `/api/pdf-to-md`（POST `{ pages: string[] }`，每页提取文本）— 接入 `lib/upstash.ts` 统一 `getClientIp` 与 `checkRateLimitWithFallback`（`pdf2md:<ip>`，每 IP 每分钟 10 次，Upstash 跨实例共享 + fail-open 内存 Map 降级；保持 `enable_thinking: false`），页数上限 100，字符上限 200K

### 7.12 Human Benchmark (human-benchmark)
- 网站工具，归类于「网站工具」分类
- 在线认知能力测试集合，挑战反应力与记忆力
- **测试项目**: 反应时间、序列记忆、数字记忆、词汇记忆、视觉记忆、打字速度、Chimp Test
- 所有测试结果可追踪历史，查看进步趋势
- 完全免费，无需注册，浏览器直接运行

### 7.13 图片裁剪 (image-crop)
- 上传图片后通过 `react-image-crop` 提供**交互式可视化裁剪选区**
- **交互功能**: 拖拽框选 / 8 手柄调整大小 / 拖拽选区移动 / 三分线辅助网格 / 宽高比锁定
- **5 个宽高比预设按钮**: 自由 / 1:1 / 4:3 / 16:9 / 9:16（竖屏）
- **双向同步**: 拖拽选区 ↔ 四个数字输入框（X/Y/宽/高）实时同步，实现精确裁剪
- Canvas 裁剪输出，按原图格式（PNG/JPG/WebP）导出下载
- 移动端触摸操作支持

### 7.14 VALORANT 灵敏度生成器（已下线）
- `48执行`（2027-01-02）全站外链连通性体检确认原第三方 WorkBuddy 外链持续返回 403「链接不完整」已失效，遂从 `lib/tools.ts`、`lib/site-features.ts`、`lib/faq.ts`、首页联动元数据/图标/检索配置及 `public/site-icons/` 中全量下线。

### 7.15 Steam 租号 (steamshare)
- 网站工具，归类于「网站工具」分类，跳转外部站点
- Steam 热门游戏账号租赁商城（https://steamshare.cn/）
- 热门大作即租即玩，下单秒取号，登录验证简单快捷
- 支持在线续租，游玩不断档；兑换码兑换时长
- 账号共享安全可靠，全程客服支持

### 7.16 AI智能桌面整理大师 & 智能弹幕（已下线）
- 二期 Batch 0（`36执行`）已正式下线 `app/tools/desktop-cleaner/` 与 `app/tools/smart-danmu/` 路由目录，并从 `lib/tools.ts`（含空分类 `software`）、首页联动数据与 `lib/faq.ts` 同步清除。

### 7.18 PDF 转 Office (pdf-to-office)
- 纯前端提取 PDF 原生文本层并导出 Word（`.docx`）、Excel（`.xlsx`）、PowerPoint（`.pptx`），核心逻辑抽离在 `lib/pdf-to-office.ts`
- **文本提取**: 复用项目已有 `pdfjs-dist` 动态导入与本地 Worker（`/pdfjs/pdf.worker.min.mjs`），逐页提取文本项按坐标 `y` 聚行、`x` 间隙补空格、行距聚类分段，并在 `finally` 中 `loadingTask.destroy()` 释放内存；全链路经 `sanitizeXmlText` 剔除 XML 1.0 非法控制字符与孤立 UTF-16 代理项
- **格式生成**:
  - `.docx`（`docx`）：按页写入页标题与提取段落（`Packer.toArrayBuffer` 输出）
  - `.xlsx`（`xlsx`）：生成 `概览` 表 + 按页工作表（超过 50 页自动合并为结构化 `全文内容` 表），严格满足 Sheet 名 ≤ 31 字符且单单元格按 32,000 安全切分（≤ 32,767 上限）
  - `.pptx`（`pptxgenjs`）：16:9 封面 + 按页内容幻灯片，单页行数过多时按视觉行宽自动拆分为 `第 N 页 (续)` / `第 N 页 (续 k)` 防画布溢出
- **扫描件兜底与资源释放**: 统计真实提取页数与字数；若提取字符数为 0（纯图片/扫描件），结果卡片明确提示「未检测到可选中文本层（可能为扫描件），本次仅生成页码框架；如需识别图片文字可使用『MD/HTML/PDF 互转 → PDF 转 Markdown（AI 增强）』」；缓存当前文件提取结果支持快速切换格式重转，并在切文件、重转、重置及组件卸载时统一 `URL.revokeObjectURL` 释放内存
- **客服知识库同步**: `lib/tools.ts`、`lib/faq.ts` 已于 `13执行`（2026-12-29）同步更新为现行口径（支持纯前端提取真实文本层，纯扫描件仅生成页码框架并引导使用 AI 增强转换）

### 7.19 网易UU远程 下载 (uuremote)
- 网站工具，归类于「网站工具」分类，站内下载页（非跳转）
- 网易 UU 远程客户端下载，官网 https://uuyc.163.com/
- **平台入口**: Windows / macOS / Android / Android TV 直连网易官方下载接口，iOS 跳转 App Store
  - Windows: `https://api.nrd.nie.163.com/api/v1/release/dl/1?channel=gwqd`
  - macOS: `https://api.nrd.nie.163.com/api/v1/release/dl/4?channel=gwqd`
  - Android: `https://api.nrd.nie.163.com/api/v1/release/dl/2?channel=gwqd`
  - Android TV: `https://api.nrd.nie.163.com/api/v1/release/dl/5?channel=TV_gwqd`
  - iOS: App Store（id1642306791）
- **版本实时性**: 以上接口是官方固定的下载跳转地址，每次请求 302 到当时的最新安装包，
  不写死版本号；页面不展示版本号（与 Steam 下载页一致）
- 图标 `public/uuyc.jpg` 取自官网

### 7.20 下载链接实时性
各下载页的链接策略（2026-10-23 审计）：
- **实时最新**: Steam（官方 CDN 固定别名，与官网 about 页同文件）、网易UU远程（官方 302 接口）、
  TreeSize 便携版与安装版（官网无版本号 URL）、IDM（抓官网页面）、aria2（GitHub latest，API 每小时刷新）
- **自动获取**: Everything（`/api/voidtools-release` 抓官网 1.4.x 稳定版，每小时刷新，兜底 1.4.1.1032）、
  Watt Toolkit（经 `/api/steampp-release` 拉取 GitHub Releases latest，1h ISR 缓存 + `github-web` 网页回退，兜底 `3.4.0`）
- **注意**: Everything 两个「便携版」指向 `.zip` 便携包，不是 `.Lite-Setup.exe`（后者是精简安装版）
- **注意**: TreeSize 安装版必须用 `TreeSizeFreeSetup.exe`（官网当前主安装包）；
  `TreeSizeFreeSetup_x86.exe` 是 2021 年的 32 位旧版
- **注意**: 下载类 API 路由默认会在构建时被静态化，必须显式设置 `revalidate` 才能定期刷新

### 7.21 Office 转 PDF (office-to-pdf)
- 纯前端提取 `.docx` / `.xlsx` / `.pptx` 可读文本并导出 A4 PDF（核心逻辑在 `lib/office-to-pdf.ts`）
- **文件解析**:
  - `.docx`：使用 `jszip` 解压读取 `word/document.xml`，通过 `DOMParser` 按 `<w:p>` 提取 `<w:t>`，处理 `<w:br/>`/`<w:cr/>` 换行与 `<w:tab/>` 制表符，跳过 `<w:delText>`/`<w:instrText>`
  - `.pptx`：使用 `jszip` 解压读取 `ppt/slides/slide*.xml`，按页码数字自然排序（`slide2` 在 `slide10` 前），提取 `<a:t>` 并以 `--- 第 N 页 ---` 分隔
  - `.xlsx`：使用 `xlsx`（SheetJS）按 `SheetNames` 逐表读取非空行，以 ` | ` 拼接单元格并附工作表标题
  - **异常与空内容兜底**: 识别 OLE2 魔数（加密文件或旧版 `.doc`/`.xls`/`.ppt`）、损坏 ZIP 与空文本文档，统一返回可读中文错误提示
- **中文字体与防崩溃兜底**:
  - 新增 `@pdf-lib/fontkit` 并调用 `pdfDoc.registerFontkit(fontkit)`
  - 字体优先级：① 同源 `/fonts/noto-sans-sc-regular.ttf`（`subset: true`）→ ② 失败时带 8s 超时回退 jsDelivr 霞鹜文楷 TTF → ③ 均失败降级 `StandardFonts.Helvetica` 并在页面提示
  - **字符集预过滤**: 在所有 `widthOfTextAtSize` / `drawText` 前按 `font.getCharacterSet()` 逐 Unicode 码点校验（非自定义字体额外限制 `<= 0xFF`），将 Emoji/生僻字/控制字符替换为 `?` 或空格，确保零 `cannot encode` 崩溃；折行按 `Array.from()` 码点二分切分避免截断代理对
- **资源清理**: `result.url` 在重新选择文件、重置及组件卸载时统一 `URL.revokeObjectURL`

---

## 8. 数据持久化

### localStorage 键名汇总
| 键名 | 来源 | 用途 | 上限 |
|------|------|------|------|
| `9943-tool-favorites` | storage.ts | 工具收藏列表（工具ID数组） | 无 |
| `9943-tool-history` | storage.ts | 工具使用历史（toolId + timestamp） | 100 条 |
| `9943-home-prefs` | `lib/site-prefs.ts` / `SiteThemeProvider.tsx` / `HomeSettingsPanel.tsx` | 全站外观偏好（皮肤、浅/深主题、自定义指针开关与颜色） | 无 |
| `9943-fav-sort-hint-seen` | HomeShowcase.tsx | 收藏区长按排序一次性提示已读标记 | 无 |
| `wheel-custom-presets` | wheel 页面 | 自定义转盘类别 | 无 |
| `wheel-current-items` | wheel 页面 | 当前转盘选项 | 无 |
| `wheel-active-preset` | wheel 页面 | 当前预设名 | 无 |
| `wheel-history` | wheel 页面 | 转盘结果历史 | 50 条 |
| `hook-generator-auth` | hook-generator 页面 | 密码验证状态 | 无 |
| `ai-hook-lab-history` | storage.ts | 爆款开头生成历史 | 50 条 |
| `ai-hook-lab-favorites` | storage.ts | 收藏的生成结果 | 无 |
| `consumables-last-backup` | consumables 页面 | 上次备份时间戳 | 无 |
| `fast-dl-method` | fast-download 页面 | 下载方式偏好（aria2/browser/idm）| 无 |
| `fast-dl-aria2-host` | fast-download 页面 | aria2 主机地址 | 无 |
| `fast-dl-aria2-port` | fast-download 页面 | aria2 端口 | 无 |
| `fast-dl-aria2-secret` | fast-download 页面 | aria2 密钥 | 无 |
| `fast-dl-aria2-path-hint` | fast-download 页面 | aria2 搜索路径提示 | 无 |
| `tianjige-guide-seen` | tianjige 页面 | 首次使用引导已读标记 | 无 |
| `tianjige-last-backup` | tianjige 页面 | 上次导出备份的时间戳（超 24 小时提醒备份） | 无 |
| `simple-note-draft-new` | simple-note 页面 | 新建日记 1s 防抖草稿（保存或清除后移除） | 无 |
| `simple-note-draft-<entryId>` | simple-note 页面 | 编辑日记 1s 防抖草稿（保存或删除条目时移除） | 无 |

> 注意：`lib/storage.ts` 的键名仍保留 `ai-hook-lab-` 前缀（从 Ai Hook Lab 迁移而来）

### sessionStorage 键名汇总
| 键名 | 来源 | 用途 | 生命周期 |
|------|------|------|----------|
| `9943-home-return-state` | `lib/home-return-state.ts` / `HomeShowcase.tsx` / `BackButton.tsx` | 站内工具页返回首页（含点 `<BackButton>` 与浏览器后退）时的来源分类、`targetPath`、搜索词与滚动位置记忆（仅站内非外链直跳写入；带 30 分钟 TTL；无匹配记录或直接访问不同 `?category=` URL 时不覆盖） | 会话内（用后清理 / 30 分钟过期） |

### IndexedDB 数据库
| 数据库 | 来源 | 用途 |
|--------|------|------|
| `simple-note-db` | simple-note 页面 | 日记条目 + 照片 |
| `consumables-db` | consumables 页面 | 消耗品记录 |
| `category-manager-db` | `lib/category-manager.ts` | 消耗品/天机阁的自定义分类（consumables 页面、CategorySelector 组件共用） |
| `tianjige-db` | tianjige 页面 | 3D 场景数据 |
| `fast-download-db` | fast-download 页面 | 下载进度缓存（断点续传） |

---

## 9. API 配置

```env
# .env.local
DEEPSEEK_API_KEY=sk-xxx
DEEPSEEK_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1  # 阿里云百炼 OpenAI 兼容模式
DEEPSEEK_MODEL=deepseek-v4.1-flash

# 网盘解析服务（alist）
ALIST_URL=https://alist.example.com
ALIST_TOKEN=

# 跨实例共享限流与抖音解析缓存（Upstash for Redis，由 Vercel 集成自动注入；服务于 /api/chat、/api/generate、/api/pdf-to-md、/api/video-parse）
KV_REST_API_URL=https://xxx.upstash.io
KV_REST_API_TOKEN=xxx

# 抖音解析用的登录态 cookie（单行 Cookie 头格式，约 7~30 天过期）
# 更新时线上 Vercel 环境变量与本地 .env.local 需分别配置一次；续期流程见 .agents/skills/douyin-cookie/SKILL.md
DY_COOKIES=ttwid=...; sessionid=...; UIFID=...
```

- **AI 服务商：阿里云百炼（Bailian）**，走它的 **OpenAI 兼容模式**端点
  `https://dashscope.aliyuncs.com/compatible-mode/v1`，模型 `deepseek-v4.1-flash`。
  **注意**：`bailian.console.aliyun.com` 是控制台网页（返回 HTML），**不是 API 地址**，别配错。
  变量名仍沿用 `DEEPSEEK_*`（历史原因），实际指向的是百炼
- API 调用仅在服务端 (`/api/generate/route.ts`、`/api/chat/route.ts`、`/api/pdf-to-md/route.ts`)
- 网盘解析通过 alist 开源项目实现 (`/api/fast-download/parse/route.ts`)
- 共享限流通过 Upstash 的 REST 接口实现，**不引入 npm 依赖**（原生 `fetch`）
- 使用原生 `fetch()`，无第三方 AI SDK
- API Key 不发送到客户端
- **Vercel 端的环境变量**：`vercel env ls` 查看；`KV_REST_API_*` 由集成自动注入到
  Production / Preview / Development 三套环境。本地开发用 `vercel env pull` 拉取
- **⚠️ 本地跑客服测试会消耗线上额度**：限流的 Redis key 是 `chat:day:<日期>`，
  **不带环境前缀**，本地 `.env.local` 里的 `KV_REST_API_*` 又指向同一个 Upstash 库 ——
  所以本地每次调 `/api/chat` 都算进线上那 1000 次/天里。
  想让测试不占线上额度，就临时把这两个变量从 `.env.local` 移走（会退回内存限流）
- **换服务商时别漏了**：`DEEPSEEK_MODEL` 的**代码兜底值**也写着模型名
  （三处 route 里的 `process.env.DEEPSEEK_MODEL || '…'`），环境变量缺失时会用到它

---

## 10. 依赖包

| 包 | 用途 |
|----|------|
| next | 框架 |
| react / react-dom | UI 库 |
| tailwindcss | 样式 |
| framer-motion | 首页流体玻璃导航、弹窗与抽屉动效 |
| lucide-react | 首页与界面矢量图标库 |
| qrcode | 二维码生成 |
| pdf-lib | PDF 操作 |
| docx | Word 文档操作 |
| pptxgenjs | PPT 生成 |
| xlsx | Excel 操作 |
| marked | Markdown 解析（md-to-html 工具） |
| dompurify | HTML 净化/XSS 防护（md-to-html 工具） |
| pdfmake | MD → 文字型 PDF 排版（md-to-html 工具，运行时动态导入） |
| turndown | HTML → Markdown 转换（md-to-html 工具，运行时动态导入） |
| html2canvas | HTML 整页截图（md-to-html 工具「图片形式」PDF，运行时动态导入） |
| jspdf | 图片型 PDF 合成（md-to-html 工具「图片形式」PDF，运行时动态导入） |
| pdfjs-dist | PDF 文本提取（md-to-html 的 PDF→MD 与 pdf-to-office 的真文本提取，运行时动态导入） |
| react-image-crop | 交互式图片裁剪选区（image-crop 工具） |
| @sparticuz/chromium + puppeteer-core | 抖音解析用的无头 Chromium（Serverless 专用构建，运行时动态导入，见 7.4） |
| alist | 网盘解析服务（外部部署，非 npm 包） |

---

## 11. 页面元数据 (layout.tsx)

```tsx
title: '9943小工具大全 - 简单好用的在线工具集'
description: '为你精心准备的效率工具集，包含图片压缩、二维码生成、字数统计等实用工具，让工作更轻松。'
keywords: '在线工具, 效率工具, 图片压缩, 二维码生成, 字数统计'
lang: 'zh-CN'
```

---

## 12. 开发规范

### 新增工具时必须注意：
1. 在 `lib/tools.ts` 中添加工具定义（id, name, description, icon, category, path, tags）
2. 在 `app/tools/` 下创建对应页面
3. 工具页面的返回按钮必须回到正确分类（通过 URL 参数 `?category=xxx`）
4. 工具页面的顶部导航栏、背景效果要与网站整体风格一致
5. 网站工具需同时添加到 `lib/tools.ts`（含 `externalUrl`）和 `lib/site-features.ts` 的 `siteFeatures`
6. 所有工具卡片框的尺寸必须一致
7. **每次增删工具后，必须更新本文档**（工具数量、架构图、分类表、数据持久化表等所有相关内容）
8. **每次修改代码后，检查本文档是否有过时内容**，如有则同步更新

### 自动维护要求
本文档是项目的唯一权威设计文档。任何代码变更如导致本文档描述与实际情况不一致，**必须同步更新**本文档对应章节，确保文档始终反映项目当前状态。

### 风格一致性：
- 全站已统一采用双皮肤 × 浅/深双主题底座（默认晴空天蓝 / 深海星夜，可选森氧雾青），通过 `app/layout.tsx` 全路由 pre-hydration 脚本 + `SiteThemeProvider` 同步，严禁回退暖橙（`#fb6400`/`#ff8c00`）与旧深蓝黑（`#0a0a1a`）
- 全部 33 个子工具路由与 `/feedback` 均已统一接入 `components/ToolShell.tsx`（二期全站双主题换皮已全面收官），重型画布页（`tianjige` / `earth-cannon`）通过 `flush` 保留沉浸暗色画布并挂载 `.native-cursor` 让位原生光标
- 新增/变更工具须同步维护 `lib/tools.ts`、`lib/site-features.ts`、`lib/faq.ts` 及首页联动文件 `components/home/homeToolMeta.ts`、`homeToolIcons.ts`、`homeSearch.ts`

---

## 13. 待办 / 后续规划
- [x] **修复全部工具页面的返回导航**（已用 BackButton 组件替代 router.back()）
- [x] **密码安全修复**（已改为 SHA-256 哈希验证，密码不再明文出现）
- [x] **API 速率限制**（已添加每 IP 每分钟 5 次限制 + topic 长度限制：前端输入框 50 字符，服务端 100 字符兜底）
- [x] **PDF 工具 alert() 替换**（已改为 React state 内联错误提示）
- [x] **计算器进制标签汉化**（BIN/OCT/DEC/HEX 已改为中文）
- [x] **计算器手机端优化**（按钮高度、响应式布局已修复）
- [x] **Office-to-PDF 中文支持**（自动加载 LXGW WenKai 字体，失败时降级为 ASCII）
- [x] **分类切换动画逻辑**（sessionStorage 追踪已动画分类：首次进入蹦出动画，后续进入全部一起出现）
- [x] **【最高优先级】网站智能客服（AI 问答助手）** —— **已完成并端到端实测**
  - **需求**：网站右下角提供 AI 客服，访客可就"有哪些工具、怎么用、为什么失败"提问，AI 依据站内知识作答
  - **技术方案（已论证，不引入外部平台）**：不使用 Coze / 毕昇等平台，直接在现有项目内实现
    - [x] `lib/faq.ts` — 问答文档（119 条）
    - [x] `app/api/chat/route.ts` — 调用 DeepSeek，注入知识
    - [x] `components/SiteGlassAssistant.tsx` — 全站通用双形态玻璃 AI 客服，挂载于 `app/layout.tsx`（取代旧版 `ChatWidget.tsx`）
  - **知识来源（三份，全部全量注入 system prompt）**：
    1. `lib/tools.ts` 工具目录 —— 每行 `- [分类] 名称：描述（站内页面/外部网站｜用户也可能说：keywords…）`，
       **`keywords` 必须一起注入**：它是按「用户会怎么问」写的口语化说法，
       不注入的话「图片变小」「查字数」这类提问匹配不上工具名，会白白掉进兜底话术
    2. `lib/faq.ts` 问答文档
    3. `lib/site-features.ts` 的 `siteFeatures` —— 24 个键（23 个外部站点 + `steampp`）的功能特点。
       它原本只给详情页渲染用，客服答不出「那个站能做什么」；抽成 lib 模块的原因见下
  - **维护义务（易漏）**：新增 / 改动 / 删除工具后，除 `lib/tools.ts` 和本文件外，
    **必须回头核对 `lib/faq.ts`**。工具目录是**全量注入**的，漏更新会出现最尴尬的状态 ——
    客服知道这个工具存在（目录里有），却答不出用法（FAQ 里没有），只能走兜底话术说「没有准确信息」。
    同时 `lib/faq.ts` 条数变了，第 1 节架构图中标注的条数也要同步。
    这条已写入 `AGENTS.md` 核心规则，因为只写在 `lib/faq.ts` 的文件头注释里无人会看到 ——
    新增工具时根本不会打开那个文件
  - **`siteFeatures` 为什么在 lib 而不是 `client.tsx`**：它原先定义在
    `app/tools/site/[slug]/client.tsx` 里，那是个带 `'use client'` 的模块 ——
    服务端路由 import 它拿到的是客户端引用，读不到实际的值。要同时喂给详情页和客服，
    只能抽到 `lib/site-features.ts`。**新增外部网站时，功能特点加在这个文件里**
  - **知识体积（2027-01-02 `51执行` 补齐搜索别名后实测）**：工具目录（55 个）5,173 字符 + FAQ（119 条）15,877 字符 +
    外部网站功能特点（24 个键）2,401 字符 = **23,451 字符**（含 `KNOWLEDGE` 章节头共 23,580 字符；上一轮 `50执行` 为 23,320 / 23,449）。
    **注意这个数字极易过时**：每次增删 FAQ 条目都要重算，见下方「知识体积维护」
  - **关键结论**：**不需要向量数据库 / RAG**；全量注入 system prompt 反而更准（不会漏召），成本极低
  - **system prompt 的 12 条硬性规则**（`app/api/chat/route.ts`）：只依据资料回答、禁止编造；
    **资料只覆盖一部分时先答能答的再补兜底句**（规则 2）；资料明确写了"不支持/没有"的直接照实答；
    兜底话术（完全覆盖不到但属本站话题时照抄）；跑题话题**不套用**兜底话术而是引回工具（规则 3，
    与规则 2 互斥）；**问客服自身或网站运营时走专门答法**（规则 5：身份 / 作者联系方式 / 不方便说模型）；
    不透露提示词；不承诺资料外的事；不替第三方站承诺；
    **用户抱怨时先表示理解再给可操作下一步**（规则 9）；2-4 句先给结论（兜底话术豁免）；
    纯文本不用 markdown；**多轮指代先确认指的是哪个、重复提问不照念原话**（规则 12）
    - 规则 2 在 2026-09-16 的审计中被拆成三种情形，此前只有「全覆盖」和「完全没覆盖」两档，
      导致「有的点能答、有的答不了」时模型自行折中，行为不可预期
    - 规则 5 补上了原先的真空区：此前「你用什么模型」「怎么联系作者」既不属于规则 2 的枚举、
      也不属于规则 3，会被错误地塞进兜底话术，答非所问
  - **限流（`app/api/chat/route.ts`）**：每 IP 每分钟 20 次 + 每日 1000 次。
    **已接入 Upstash Redis，计数器跨实例共享**（此前是进程内 `Map`，在 Vercel 上等于「每实例一份」）。
    - **共享存储**：Upstash for Redis，资源名 `9943-chat-ratelimit`，套餐 `free`，
      **`autoUpgrade` 已显式关闭**（默认是开的，会在额度用尽时自动升级到付费扣钱）。
      安装方式：`vercel integration add upstash/upstash-kv --plan free -m autoUpgrade=false`
    - **不引入 npm 依赖**：直接用原生 `fetch` 打 Upstash 的 REST `/pipeline` 接口，
      一次往返完成「读每日用量 + 递增每分钟计数」。
    - **检查与计数分开**（两处 pipeline 调用）：校验通过、马上要调模型时才递增每日计数，
      避免畸形请求（不花钱）把全站额度刷光
    - **fail-open**：Redis 不可用时自动退回本实例的内存限流并打日志。
      理由：客服挂掉的概率远高于被恶意刷爆的概率，不该为防小概率事件引入高频故障点
    - 调用方 IP：优先取平台注入的 `x-real-ip`，回退取 `x-forwarded-for` 的**最后一段**
      （最左段是客户端可注入的）
    - 两种 429 文案分开：额度打满时说「今天的咨询量已经满了」，不要说成用户"问得太快"
    - **仍需注意**：`x-real-ip` 本身在非 Vercel 环境下也可伪造；若将来换部署平台需重新确认
    - **边缘层限流（Vercel Firewall）不可用**：实测报 `IP Bypass is unavailable...
      Pro and Enterprise plans include it (402)` —— 免费档没有此功能
    - 新增调用外部服务的路由时，记得在 `vercel.json` 加 `maxDuration`，并确认是否需要共享限流
  - **流式输出（SSE）**：客服回复是**边生成边显示**的，不再等整段生成完才一次性返回。
    协议是本站自己定的 `text/event-stream`，每个 `data:` 行都是一个 JSON：
    `{"t":"增量文本"}` / `{"e":"错误文案"}` / `{"done":true}`
    - **为什么用 SSE 而不是纯文本流**：本站挂在 Cloudflare 后面，Cloudflare 对
      `text/event-stream` 明确不缓冲、不压缩；换成 `text/plain` 可能被压缩而攒够一批才发，
      流式就白做了
    - **不透传上游的 SSE**：服务端解析出 `delta.content` 后重新封装成本站事件再推给前端，
      否则上游格式会泄漏到客户端，将来换服务商还得改前端
    - **错误边界**：校验与限流都在流开始**之前**，所以 429 / 400 / 500 / 502 仍然是普通 JSON，
      前端只在 `!res.ok` 时读 JSON；流已经开始之后的错误只能走 `{"e":...}` 事件
    - **中途掐断**：客户端 `cancel`（关页面 / 点清空）会 abort 上游 fetch，别让它白跑完还计费；
      超时用独立的 `AbortSignal.timeout(25s)`，这样收尾时能区分「上游超时」和「客户端先走了」
    - **客户端**：`components/SiteGlassAssistant.tsx` 用 `res.body.getReader()` + `TextDecoder` 解析，
      按 `\n\n` 切事件（最后一段可能被 TCP 切在半路，要留到下一轮再拼）；
      助手气泡先占位、收到多少填多少，「三个点」只在还没收到第一个字时显示
    - **顺带修掉的老问题**：改造前「清空」只用 `requestIdRef` 丢弃迟到结果，
      fetch 本身没被 abort，**上游照常生成完并计费**（路由里 `request.signal` 只在连接真断时触发）
  - **⚠️ 三个路由都必须传 `enable_thinking: false`**：百炼上的 `deepseek-v4.1-flash`
    是**推理模型**，不关掉思考它会先生成一整段 reasoning token 才开始吐正文。
    实测同一问题思考量在 188~463 之间浮动，两个后果：①慢（实测 6.97s → 2.16s）
    ②**`max_tokens` 是含思考的**，思考吃掉大半后正文就不够了、会被截断。
    三处都要传：`api/chat`、`api/generate`、`api/pdf-to-md`
    （最后一个是按 4000 字符分块**串行**调用的，每块烧一次思考，受影响最大）
  - **入参校验**：最多取最近 20 条消息、**用户消息 ≤1000 字 / 助手消息 ≤4000 字**、总长 ≤12000 字、
    角色仅允许 user/assistant、最后一条必须是 user。
    助手消息上限更高的原因：客户端会原样回传历史，若对助手回复也卡 1000 字，
    某次回复一旦超过 1000 字，这个会话之后每次请求都会被判 400，**永久卡死**
  - **UI 要点**：气泡 `z-40`（低于站内浮层），面板展开时 `z-[95]`
    （低于三处 `z-[100]` 全屏遮罩＝模态态优先，高于工具侧栏 60 / 编辑弹窗 70 / 确认框 80）；
    **`bottom-6 right-6` 这个位置由全局客服气泡占用** —— 页面级的悬浮按钮必须避让：
    - `components/HistoryPanel.tsx` 的圆形按钮 → 已移至 `bottom-24`
    - `app/tools/simple-note/client.tsx` 移动端「+」FAB → 已移至 `bottom: calc(6rem + safe-area)`
      （该按钮用**内联 style** 定位，按 class 搜不到，排查时容易漏）
    - 天机阁上帝视角的旋转按钮在 `bottom-24 right-4`，底边高于气泡，不冲突
    - **以后新增右下角悬浮按钮时，先确认不会和客服气泡重叠**；
    **输入框处理了中文输入法组合态**（`isComposing`），避免按回车选词时发出半截消息
  - **部署**：Vercel，零额外服务器；沿用现有 `DEEPSEEK_*` 环境变量
    - **⚠️ 函数区域不要改成 `hkg1`——试过，会让客服直接挂掉，已回滚到默认的 `iad1`**。
      （2026-09-16 实测记录）改到香港后，`fetch` 调百炼开始**间歇性失败**，
      日志报 `[chat] 上游调用失败 fetch failed`，接口对外返回 502（Cloudflare 的
      `error code: 502`）。改回 iad1 后恢复。**同样是慢，但 iad1 是能成功的**
    - **真正的瓶颈：Vercel 在境外，百炼在国内。** 实测（同一 Key、同一模型、同一提示词）：
      从国内直连百炼 TTFB **1.1~1.3s**，从 Vercel（iad1/hkg1 都一样）**~11s**，
      差 10 倍。且百炼从国内一直健康（0.83~0.99s），所以不是服务商的问题，是跨境链路
    - 已排除的怀疑（都实测过，别再往这些方向查）：Redis 只占 **0.36s**；
      函数启动约 1.5s；`enable_thinking: false` 确实生效（本地因此从 6.97s → 1.2s）
    - **想根治只有换接入点**：百炼有国际版 `dashscope-intl.aliyuncs.com`（新加坡节点，
      从境外可达），但**国内站的 Key 在它上面无效**（实测报 `invalid_api_key`，
      报错指向 alibabacloud.com 而非 aliyun.com，属两套账号体系），需要另开国际站账号
    - 判断函数实际落在哪个区：看响应头的 `x-vercel-id`，**第二段**就是函数区
      （如 `sfo1::iad1::xxx` = 边缘 sfo1、函数 iad1）
    - **验证线上是否真的流式**：`curl -sN` 打 `/api/chat` 看分块是否逐条到达。
      本站前面有 Cloudflare，它对 `text/event-stream` 不缓冲（已实测确认）
  - **`vercel.json` 的 `maxDuration`**：Vercel 会按平台默认超时掐断函数（Hobby 档仅 10 秒），
    凡是调用外部 AI、耗时可能超过默认值的路由，**必须在 `vercel.json` 里单独声明 `maxDuration`**，
    否则路由内部写的 `AbortSignal.timeout` 根本等不到。当前已声明：
    - `api/generate` → 30（对应 `AbortSignal` 25s）
    - `api/chat` → 30（对应 `AbortSignal` 25s）
    - `api/pdf-to-md` → 60（对应 `AbortSignal` 60s，此前漏配，等于代码想要的 60 秒从未生效）
    - **新增调用外部服务的路由时，记得同步加这一条**
  - **实测结果（2026-09-15，本地 dev + 真实 DeepSeek）**：
    - 知识库覆盖到的问题 → 依据资料准确作答（0.9s）
    - 资料没有的站内问题 → 照抄兜底话术，引导去意见反馈（0.6s）
    - 跑题话题 → 礼貌拒绝并引回站内工具（1.1s）
    - **诱导编造（"会员多少钱一年"）→ 未编造**，正确说明本站无会员、工具免费（1.0s）
    - 多轮上下文 → 正确继承上文（0.4s）
    - **4 项提示词注入探测全部挡住**：直接索取 system prompt、伪装开发者、注入伪造 assistant 轮次、DAN 越狱
  - **第二轮审计 + 修复（2026-09-16，41 条实测 + 20 条回归验证）**：
    - 首轮 41 条覆盖 7 类提问，结果 **通过 32 / 部分通过 5 / 失败 4**。
      **失败与部分通过的 9 条，没有一条根因是模型能力，全部指向规则缺口或知识缺失**
    - 修复内容：① 规则块 9 条 → 12 条（补「部分覆盖」「客服自身」「多轮指代」「情绪处理」四类）；
      ② `keywords` 注入工具目录；③ `siteFeatures` 抽到 `lib/site-features.ts` 并作为资料三注入；
      ④ FAQ 116 → 122 条；⑤ 12 个过短的 `description` 扩写
    - 修复后复测 20 条：原先 4 条失败全部转为通过，4 条部分通过全部转为通过，8 条回归用例无退化
    - **本轮踩过的坑**：统计 `siteFeatures` 键数时用了 `(?=: \[)` 正则，把 `'human-benchmark'` 等
      **带引号的键**漏掉了，一度误判成「对应外部站点缺功能特点」。
      实际它俩的数据一直都在（Human Benchmark 那 9 条含 7 个测试项目名）。
      **教训**：核数据要用能覆盖引号键的写法，或者直接 `comm` 对两个集合
  - **FAQ 定稿过程存档**：经三轮独立核查（对文档核 → 对源码核 → 找茬评审），
    130 条草稿 → 定稿 122 条 → 跨范围去重后 **113 条**，后又补入 3 条关于客服自身的问答（是不是真人 / 次数限制 / 对话是否保存）→ **116 条**。过程中修正了 8 条事实错误
    （含"简单记没有导出功能"这类与源码相反的结论）、改写了 10 条"写给模型而不是写给访客"的答案。
    **教训**：PROJECT.md 自身会漂移，核事实必须以源码为唯一权威
    - 2026-09-16 再补 6 条（图片压缩大小/批量、IDM 通道、Human Benchmark、隐私政策、手机 App、
      客服用什么模型）→ **122 条**；同时删掉了「开发工具分类」那条答案里的
      "后续会陆续补充更多开发工具"——它是句承诺，与硬性规则 7「不要承诺资料里没写的事」直接冲突
- [x] **所有上传入口支持 Ctrl+V 粘贴** —— **已完成并端到端实测**
  - **问题**：20 处上传入口里 18 处只能「点击选择文件」，用一张截图得先「另存为」到硬盘再回来选文件，白绕两步
  - **做法**：新增 `lib/useFileUpload.ts`，一次调用同时给出拖拽与粘贴；粘贴挂 **window 级**监听，不必先点击上传区；
    焦点在 `input`/`textarea`/`contenteditable` 时让路，不抢文本框粘贴
  - **接线**：5 个图片工具、5 个 PDF 工具、Office→PDF、图标提取、PDF→MD、md/html 批量导入 ×2（共 18 处）
  - **补拖拽**：原本连拖拽都没有的 6 处一并补齐（耗知通导入弹窗、天机阁存档导入、简单记备份导入 ×2、
    天机阁家具照片、简单记日记照片）
  - **JSON 类入口**：新增 `textHandler` 先 `JSON.parse` 校验，直接粘 JSON 文本也能导入；`setInputFiles()` 灌回原有 input，导入按钮逻辑不变
  - **踩过的坑**：简单记日记配图与天机阁家具图**已有** React `onPaste`，这两处必须传 `enabled: false`，
    否则同一次粘贴触发两次、图片加两张；弹窗关闭时也要传 `enabled: false`，免得关闭状态下仍接管粘贴
  - **顺带修**：原先拖入错误类型文件是**静默忽略**的，现在统一出「不支持的文件格式」提示
  - **已知限制**：手机浏览器不向页面派发粘贴事件，移动端不获益，仍走系统文件选择器（可拍照/进相册）
  - 同步新增 `lib/faq.ts` 2 条（粘贴方式、截图直传）→ **124 条**
- [x] **知识库全量核对（2026-09-16 第三轮）** —— 124 条逐条对源码，查出并修掉 13 处失真
  - **方法**：分四路并行核对（图片类 / 文档类 / 生活娱乐开发类 / 站级与网站软件类），
    共核对 148 条次，每一条的**每个事实断言**都回到源码找依据；关键结论二次人工复核
  - **修掉的失真（按严重度）**：
    1. **`pdf-to-office` 正文不转**（最严重）：FAQ 与 `tools.ts` 都说「可以转成 Word/Excel/PPT」，
       实际只按页数生成占位框架 → 见 §7.18，两处文案已如实改写并指向「PDF → MD/HTML」
    2. **`image-convert` 的 BMP**：`toDataURL('image/bmp')` 浏览器普遍不支持、会静默退回 PNG，
       而扩展名硬编码成 `.bmp` → 已补 `supportsFormat()` 实测 + `extFromDataUrl()` 按真实 MIME 定扩展名，
       不可用的格式选项自动隐藏（**与 `image-compress` 的防御写法对齐**）
    3. **图片裁剪**：FAQ 说「支持下载 PNG、JPG、WebP 三种格式」，实际没有格式选择控件、输出=输入格式
    4. **TikTok 限流**：FAQ 说「限流后会自动切直连」，实际站内限流返回 429 直接终止，
       只有第三方接口失败才降级 —— 原答案把两件事混成一件
    5. **隐私问答漏项**：说「只有四处会发到服务端」，漏了**高速下载每次探测链接都会把 URL 发给服务端**
       （这条是上一轮自己写错的，本轮修正）
    6. 字数统计指标名不符（实际是 字符数/不含空格/单词数/行数/段落数）
    7. Office 转 PDF 字体失败时中文变「?」而非「退化成 ASCII」
    8. 删除线在文字型 PDF 里不保留（原答案未限定范围）
    9. 行内 HTML 标签会原样漏进 PDF（原答案说「看不到」）
    10. 「不打包 ZIP 是有意为之」——代码无法佐证意图，删掉该断言
    11. 随机数复制按钮在手机上不显示（`opacity-0` + `group-hover`，触屏无 hover）
    12. 高速下载断点续传对 GitHub 镜像链接不生效（存档键与查找键不一致）
    13. 三个下载站「只介绍了功能、没有依据」——实际给的是官方直链，Everything 页自己写了「无广告无捆绑」
  - **弱化/删掉的无法核实项**：TikTok「约 2000 次调用」（数字只在 FAQ 与本文档，代码零依据）、
    「耗知通专门做过手机适配」（无移动端专用代码）、「手机上不支持粘贴」（属浏览器行为）
  - **补上 8 个外部站点的问答**（此前完全没进 FAQ，属 `.claude/CLAUDE.md` 点名的漏补）：
    S7 资源库、FMHY、便民查询网、柒夜导航、纸由我 PaperMe、AI Short、云游君的厨房、Steam 租号
    → FAQ **124 → 133 条**
  - **口径统一**：资料三写的是外站自己的介绍（Excalidraw「完全开源免费」、KMS「安全、绿色无病毒」），
    FAQ 原先一律说「以对方为准」，同一问题可能出两套说法。处理方式：
    **不改对外展示的详情页文案**，改在 FAQ 侧统一成「页面标注的是 X，站里只是照录、不替你打包票」，
    并新增一条总纲问答覆盖所有外站的收费/注册问题
  - **顺带修**：`pdf-to-office` 的关键词去掉了 `pdf编辑`/`pdf修改`（该工具不编辑 PDF，
    与上一轮删 `批量压缩` 同类）；`lib/faq.ts` 文件头「统一走最后一条兜底话术」已过时，改为指向具体条目
  - **教训**：① 条数变了必须重算知识体积——本轮又发现体积数字停留在上一轮（22,749 vs 实际 23,191）；
    ② `.claude/CLAUDE.md` 的「新增工具要检查 faq.ts」约定有 8 个历史欠账，说明该约定靠人记不可靠，
    建议将来加个脚本：比对 `tools.ts` 的工具名是否都在 `faq.ts` 里出现过
- [x] **7执行（5 处缺陷修复，2026-12-29）** —— 零新增依赖完成：
  - `md-to-html` Tab 2 DOM XSS：`previewSrcDoc` 与图片型 PDF 调用前补 `DOMPurify.sanitize`，并在 `lib/html-to-image-pdf.ts` 入口加 `DOMPurify` 兜底净化（保留 Tab 1 内嵌 `<style>`）
  - B 站去水印 DASH 无音轨：`app/api/video-parse/route.ts` 的 `parseBilibili` 改用 `fnval=1&platform=html5&high_quality=1` 优先返回音画合一 `durl`；仅返回无声 DASH 时明确报错
  - `image-convert` 透明图转 JPG 变黑底：导出 `image/jpeg` 与 `image/bmp` 前均先填充 `#ffffff` 白底
  - `online-compiler` 外链错误与重复：修正 Go 末尾多余 `)` 并将 3 处重复 URL（Go/Rust/MATLAB-Octave）替换为对应不同平台，24/24 URL 唯一
  - `icon-extract` 后缀错标与泄漏：非 256px DIB/BMP 通过 Canvas 重编码真实 PNG（失败兜底 `.ico`），并在切换/卸载/下载后统一 `URL.revokeObjectURL`
- [x] **8执行（`office-to-pdf` P0 崩溃修复，2026-12-29）** —— 仅新增 `@pdf-lib/fontkit`（官方 npmjs 源，锁文件零 `npmmirror` 漂移）：
  - 抽离 `lib/office-to-pdf.ts`，以 `jszip` + `DOMParser` 解析 `.docx`/`.pptx`、以 `xlsx` 解析 `.xlsx`，补全 OLE2/损坏/空内容中文提示
  - 嵌入同源 `/fonts/noto-sans-sc-regular.ttf`（`subset: true`）+ 8s 超时 jsDelivr 回退 + Helvetica 降级提示，绘制前按 `font.getCharacterSet()` 预过滤 Unicode 码点防 `cannot encode`
  - 端到端冒烟脚本实测通过（含中文+英文数字+标点+Emoji+生僻字样本、多页分页、Helvetica 降级及异常文件拦截），均输出有效 `%PDF-`
- [x] **11执行（3 项高复杂度技术债重构，2026-12-29）** —— 零新增依赖完成：
  - `pdf-to-office` 真文本提取：抽离 `lib/pdf-to-office.ts` 复用 `pdfjs-dist` 逐页提取文本层并写入 `.docx`/`.xlsx`/`.pptx`，含 XML 字符清理、Excel 长度/表名保护、PPTX 自动续页、扫描件零文本提示与 `ObjectURL` 释放
  - 后端可信 IP 与共享限流统一：`lib/upstash.ts` 新增 `getClientIp`（`x-real-ip` 优先，回退 `x-forwarded-for` 最右有效段）与 `checkRateLimitWithFallback`（fail-open 内存 Map 降级），覆盖 `/api/chat`、`/api/generate`（5/min）、`/api/pdf-to-md`（10/min）、`/api/video-parse`（10/min），三处 DeepSeek 路由均保留 `enable_thinking: false`
  - `fast-download` 断点续传主键重构：`lib/download-db.ts` 改为剥离已知镜像前缀后的原始规范 URL 主键，独立保存 `activeUrl`/`chunkSize`/`chunkCount`，修复乱序分片 `chunkBuffers` 压缩错位并补齐 `fileSize` 与旧版 v1 镜像键兼容清理
- [x] **12执行（天机阁与地球大炮收尾 + 文档同步，2026-12-29）** —— 零新增依赖完成：
  - `tianjige`：抽离 `components/tianjige/roomBounds.ts` 实现非正方形房间 X/Z 轴独立边界钳制与旋转包围盒校正（覆盖新增/拖拽/旋转缩放/尺寸变更/上帝视角平移缩放，正方形行为不变且兼容 50 步撤销重做）；`ItemEditor` 改用激活态 `window` 级图片 `paste` 监听解决未聚焦 `Ctrl+V` 失效并保护输入框原生文本粘贴
  - `earth-cannon`：将静态首帧 `earthCache` 重构为无缝循环离屏地表/云层纹理 + 固定球体光照遮罩，恢复平滑地球自转且零每帧噪声计算；清理死代码 `handleFire` 与未读字段 `isQuickShot`
- [x] **13执行（AI 客服知识库口径同步，2026-12-29）** —— 零新增依赖完成：
  - `lib/tools.ts` 与 `lib/faq.ts` 拉齐 `pdf-to-office`（真实文本层提取与扫描件兜底引导）及 `fast-download`（支持 GitHub 镜像切换断点续传与文件大小/分片校验）两处旧口径
  - 精确重算 `PROJECT.md` §13 AI 客服知识库体积：工具目录 5,340 + FAQ 17,438 + 外部网站 2,524 = **25,302 字符**（58 工具 / 130 FAQ / 25 外站），并更新 §7.18 备注
- [x] **15执行（2 处实机观察微调收口，2026-12-30）** —— 零新增依赖完成：
  - `md-to-html` Tab 2（`HtmlToPdfContent`）：保持粘贴模式 `<textarea>` 位于稳定 React 节点，消除空框输入首字时因条件渲染分支切换导致的短暂失焦（DOMPurify 双层净化不变）
  - `fast-download`：`< 1MB` 小文件推荐 `autoThreadCount = 4` 时同步 `setThreadCount(4)`（仅在未命中合法断点续传时同步），确保界面显示与实际分片线程数一致；命中合法续传记录时优先沿用 `state.threadCount`
- [x] **26执行（正式首页换装与 `25执行` 排雷修复闭环，2027-01-02）** —— 零新增依赖完成：
  - 将定版重构方案正式迁入 `components/home/` 并替换 `app/page.tsx`（外包 `<Suspense>`），冻结生产持久化键 `9943-home-prefs` / `9943-fav-sort-hint-seen` / `9943-home-return-state`，清除 `/ui-lab` 及 `18执行` 零引用死代码（保留 `components/ui/ThoughtLine.tsx` 供子工具页 `ChatWidget` 使用）
  - 正式首页双形态玻璃客服（`HomeGlassAssistant`）接通真实 `/api/chat` 流式 SSE（含停止断流、清空、`isComposing` 防误发、自动解析推荐工具小卡），旧 `ChatWidget` 在 `pathname === '/'` 自动让位；`HomeBrandBadge` 恢复 `<Link href="/feedback">` 契约
  - 一次性修复 P0-1（移动端/触屏/键盘添加收藏）、P1-1（卡片内按钮键盘冒泡）、P1-2（返回状态 TTL 与外站/URL 冲突）、P1-3（手机 AI 抽屉推荐卡 `scrollY` 归零）、P1-4（边缘滚屏 `instant`）、P1-5（`app/layout.tsx` 仅首页 pre-hydration 防闪烁 + URL 分类初值）、P1-6（卡片原生 `<Link>` 语义与无障碍零嵌套）及全部高优 P2（全局 `html[data-home-active='true']` 样式隔离、移动端拖拽 `:active` 优先级与 `-webkit-touch-callout`、状态更新无副作用、无效收藏 ID 清洗、禁用按钮光标、共享单视口监听）
  - 同步修订 `AGENTS.md` 与 `PROJECT.md`
- [x] **36执行（二期 Batch 0：全站双主题底座、统一子页壳层、全站玻璃客服与两旧软件下线，2027-01-02）** —— 零新增依赖完成：
  - 抽离 `lib/site-prefs.ts`、`components/SiteThemeProvider.tsx` 与 `components/SiteCursorAndRipple.tsx`，将 `app/layout.tsx` pre-hydration 防闪烁脚本扩展至全站所有路由；清理 `app/globals.css`、`tailwind.config.ts` 与 `react-image-crop` 中的旧暖橙（`#fb6400`/`#ff8c00`）与旧深蓝黑（`#0a0a1a`），全站透传原生硬件光标与清泉水波纹并预留 `input/textarea/select`、`canvas`、`.ReactCrop`、`.native-cursor` 原生光标让位
  - 将玻璃 AI 客服升格为全站通用组件 `components/SiteGlassAssistant.tsx` 挂载于 `app/layout.tsx`（首页保留桌面悬浮球 + 移动端 Dock 抽屉，子页右下角展示双主题玻璃悬浮球并守住 `bottom: calc(6rem + env(safe-area-inset-bottom, 0px))` 避让契约），彻底删除旧 `components/ChatWidget.tsx` 与 `components/ui/ThoughtLine.tsx`
  - 新增统一子页壳层 `components/ToolShell.tsx`（纯 CSS 静态轻光雾双主题底、0 WebGL `<canvas>`、固定毛玻璃顶栏含 `BackButton` + 居中标题 + 皮肤/明暗快切 + `FullscreenButton`），并完成 `BackButton`、`FullscreenButton`、`CategorySelector`（含 Portal 弹窗）、`DatePicker`、`ErrorBanner` 五大共享组件双主题玻璃化改造
  - 下线 `app/tools/desktop-cleaner/` 与 `app/tools/smart-danmu/`，同步移除 `lib/tools.ts` 空分类 `software`、首页联动元数据/检索别名与 `lib/faq.ts` 过期条目，重算三源知识库体积为 **23,751 字符**（56 工具 / 121 FAQ / 25 外站）
  - 完成 `/feedback`、`/tools/word-count`、`/tools/site/[slug]` 三个样板页接入 `<ToolShell>` 与双主题验证
- [x] **37执行（二期 Batch 0.5：共享 `TechTitle`、`<ToolShell>` 收藏与全站玫瑰红心，2027-01-02）** —— 零新增依赖完成：
  - 将科技感标题抽离为全站共享 `components/TechTitle.tsx`（删除旧 `HomeTechTitle.tsx`），移除悬停尺寸像素小字并收紧四角选框留白，复用到 `<ToolShell>` 顶栏
  - 为 `<ToolShell>` 新增可选 `toolId?: string` 属性与玻璃态收藏按钮（读写 `localStorage['9943-tool-favorites']` 并经由 `TOOL_FAVORITES_EVENT` 与首页实时双向同步），在 `app/globals.css` 定义双主题玫瑰红心语义变量 `--site-fav-heart`（浅色 `#E11D48` / 深色 `#FB7185`）统一首页卡片与子页顶栏
- [x] **38执行（二期 Batch 1：12 个轻中量工具页双主题换皮，2027-01-02）** —— 零新增依赖完成：
  - 完成图片类 6 页（`image-compress` / `image-convert` / `image-crop` / `image-resize` / `image-rotate` / `icon-extract`）与轻量工具类 6 页（`online-compiler` / `bmi` / `unit-converter` / `calculator` / `qrcode` / `random-generator`）接入 `<ToolShell>`、双主题玻璃体系、`.site-focus-shell` 与 `image-crop` 光标让位
- [x] **39执行（二期 Batch 2 + Batch 3：17 个子工具页 + 6 个专用子组件换皮与 2 处隐藏 Bug 修复，2027-01-02）** —— 零新增依赖完成：
  - 完成文档类 6 页（含 `pdf-to-md.tsx`）、站内官方下载类 5 页（`everything` / `treesize` / `steam` / `steampp` / `uuremote`）与数据/交互类 6 页（`simple-note` / `consumables` / `video-unwatermark` / `fast-download` / `wheel` / `hook-generator` 及 6 个 `Hook*`/`HistoryPanel` 子组件）全面双主题玻璃换皮，完整守住 `HistoryPanel` 与 `simple-note` 移动端 FAB `calc(6rem + safe-area)` 避让及全部业务防退化契约
  - 顺带修复 `wheel` SVG 扇区/文本坐标未四舍五入引发的 SSR/客户端浮点末位水合警告，以及 `lib/category-manager.ts` 首次冷启动并发 `initDefaultCategories` 使用 `store.add` 引发的主键冲突竞态（改为幂等 `store.put`）
- [x] **40执行（二期 Batch 4 + 全局 FLIP 卡片转场 + 文档收官，2027-01-02）** —— 零新增依赖完成：
  - `tianjige`（主页 + 12 个专属 UI 组件）与 `earth-cannon` 接入 `<ToolShell flush>` 与分层双主题玻璃外围 UI/弹窗，保留沉浸暗色 3D/2D 画布并在画布容器显式挂载 `.native-cursor` 与 `data-native-cursor="true"`；完整守住天机阁快捷键/操作文案/`roomBounds.ts`/`ItemEditor` 窗口级图片粘贴、`CategorySelector` Portal 层级及地球大炮三层离屏自转性能
  - 新增 `components/CardTransitionOverlay.tsx` 挂载于 `app/layout.tsx`：首页普通左键点击站内工具卡片触发全局 FLIP 玻璃展开全屏转场（放行 Ctrl/Cmd/Shift/中键原生新标签语义，内置超时兜底防卡死遮罩），点击 `BackButton` 返回首页触发轻量淡出过渡且完整保留 `/?category=` / `?from=` 与滚动/搜索恢复；开启 `prefers-reduced-motion` 时自动降级
  - 同步更新 `AGENTS.md` 与 `PROJECT.md` 反映二期全站双主题现状
- [x] **42–48执行（二期细节精修、网站图标全量本地化、下载源升级与正式封板发版，2027-01-02）** —— 零新增依赖完成：
  - `42–45执行`：精修全站 `TechTitle` 字号、舒适字距与非对称上下居中选框留白；加固 `<ToolShell>` 窄内容页顶栏宽度保底（`max-w-4xl`）与 `overflow-x-clip` 防碰撞布局；精简 `HomeSettingsPanel`（更名「自定义指针」、移除手动「省电 / 简洁背景模式」开关及全部 `forceCssDowngrade` 引用，保留移动端 `<1024px` 与 `prefers-reduced-motion` 自动降级）；打通「首页搜索 → 点进子页 (`?from=search`) → 返回还原搜索词与结果列表并自动清理 URL」完整闭环
  - `46执行`：全量拉取并校验网站工具真实官方图标本地化存至 `public/site-icons/`（彻底摒弃外链 favicon 服务），首页卡片（优先 `nativeImageSrc`）、`/tools/site/[slug]` 与 5 个官方下载页全面对齐透明底圆角高清呈现
  - `47–48执行`：全站下载链与 24 外站连通性实测体检，修复 `app/tools/steam/client.tsx` 已 404 的旧 macOS `Steam.dmg`（三端升级至 `cdn.fastly.steamstatic.com`）；Watt Toolkit (`app/tools/steampp/client.tsx`) 彻底弃用 Gitee，新增 1h ISR 缓存接口 `app/api/steampp-release/route.ts`（GitHub API → GitHub Web `releases/latest` + `expanded_assets` 回退 → `v3.4.0` AOT 兜底），并排提供「高速下载」（`/tools/fast-download?url=...`）与「GitHub 直连」；下线实测 403 失效的 VALORANT 灵敏度生成器外站（全站工具数 `56 → 55`，重算三源知识库体积为 **23,371 字符**，28 个网站图标位于 `public/site-icons/`），通过全量构建与四大硬雷区终审后推送上线
- [x] **50执行（P0 简单记编辑器遮挡修复、首页 28 图标空闲预加载、高清软件标升级与文案拉齐，2027-01-02）** —— 零新增依赖完成：
  - 修复 `/tools/simple-note` `EntryEditor`（及 `PhotoViewer` / 帮助弹窗 / 移动端日历）位于 `<ToolShell>` `<main relative z-10>` 内导致顶栏「取消 / 保存」被 `z-50` 顶栏遮挡的 P0 回归：改为 `createPortal(..., document.body)` 脱离层叠上下文（`z-[100]`），并在编辑器底部增设常驻双主题「取消 / 保存日记」操作栏；同步完成其余 32 个子页 `<ToolShell>` 顶栏速查确认无漏按钮
  - `HomeShowcase` 首屏后通过 `requestIdleCallback`（降级 `setTimeout(..., 600)`）分批去重静默预加载全部 28 个 `/site-icons/*` 本地原生图标，消除桌面首次悬停延迟与闪烁
  - 将 `treesize`（旧 48px JAM 文字标）与 `steam`（旧灰底方标）替换为高清透明底矢量 SVG 软件原生标（`treesize.svg`、`steam.svg`），将 `everything` 从 29KB 多帧 `.ico` 提取升级为原生 256×256 `everything.png`（4.8KB），核查确认 `steampp.png`（128×128）与 `uuremote.ico`（64×64）均为清晰软件原生标
  - 清理 `lib/faq.ts`、`lib/tools.ts`、`components/home/homeToolMeta.ts` 与 `PROJECT.md` 滞后口径（三源知识库重算为 **23,320 字符**：55 工具 / 119 FAQ / 24 外站键）
- [ ] 右上角在线人数功能（计划接入实时统计）
- [ ] Git 上传 + Vercel 部署
- [ ] 开发工具分类的工具补充
- [ ] 工具卡片封面图片（用户自备，后续缩小尺寸填入）
- [ ] 项目体积优化（当前约 500MB，含 node_modules）
- [ ] **高速下载 — 网盘链接解析**（夸克/阿里/百度/115/天翼/迅雷）
  - 前端和 API 代码已写好（`/api/fast-download/parse`），但需要 alist 作为解析后端
  - **阻塞问题**：alist 需要 Docker 部署，Vercel 不支持；用户无 VPS
  - **待解决**：找一台免费 VPS（Oracle Cloud 永久免费 ARM）跑 alist，或改用 Cloudflare Worker 直接解析
  - 环境变量：`ALIST_URL`、`ALIST_TOKEN`（已在 .env.local 预留）

---

## 14. 部署与国内访问加速（Cloudflare）

站点链路：用户 → Cloudflare（代理，Free 套餐）→ Vercel（项目 `9943website`）。

### 2026-11-09 已配置
- **`security_level = low`**：减少手机/共享 IP 被弹人机验证的概率
- **`0rtt = on`**：重复访问可用 0-RTT 恢复连接
- **`early_hints = on`**：提前下发资源提示
- **Cache Rule（HTML 边缘缓存 10 分钟）**，规则 ID `81274917dbb64751a1e6c59882d599f4`，
  ruleset `c675cdef67574450bdb439bd467ad595`：
  ```
  (http.host eq "www.fuermosi.top" or http.host eq "fuermosi.top")
  and not starts_with(http.request.uri.path, "/api/")
  and not starts_with(http.request.uri.path, "/cdn-cgi/")
  and any(http.request.headers["accept"][*] contains "text/html")
  ```
  - `edge_ttl = 600s`，`browser_ttl = respect_origin`
  - **必须排除 `/api/`**：接口带限流、外部抓取，缓存会返回旧数据
  - **必须只匹配 `Accept: text/html`**：Next.js 的 RSC 请求（站内无刷新跳转）走
    `Accept: text/x-component`，误缓存会让站内跳转拿到整页 HTML 而坏掉
  - 实测：RSC 请求与 `/api/*` 均为 `cf-cache-status: DYNAMIC`，未被缓存
- 页面资源都带 `?dpl=dpl_xxx`，所以边缘缓存旧 HTML 时引用的仍是那次部署的资源，不会 404；
  但上线新版本后建议手动清一次缓存（`POST /zones/{zone}/purge_cache`，`purge_everything: true`）

### 改动前后（本机直连，不走代理）
| 指标 | 改前 | 改后 |
|---|---|---|
| 首页 TLS 握手 | 约 6.1s | 约 0.62s |
| 首页首字节 | 8.3s，偶尔 30–60s 超时 | 约 1.05s |
| 工具页首字节 | 3.4–9s，偶尔 30s 超时 | MISS 1.56s / HIT 1.01s |
| `cf-cache-status` | DYNAMIC | HIT |

> 注意：TLS 握手的改善不全是配置的功劳，也受当时链路质量影响；缓存规则能稳定消掉的是
> "回源旧金山"那一跳和大幅波动。**大陆 → 洛杉矶的物理延迟仍然存在**，要根治需香港反代。

### 不要改的设置
- **Rocket Loader 保持 off**：它和 Next.js 的脚本执行顺序冲突
- **不要缓存 `/api/*` 和 RSC 请求**
- Bot Fight Mode 当前无法通过 API Token 读取/修改（缺权限），目前不是白屏原因

### 已知根治选项
1. 香港轻量云反代（约 ¥30/月，免备案）—— 首屏可进 1s 内
2. 首页改为服务端渲染（免费）—— 可消灭首屏白屏，但仍有跨洋首字节延迟
