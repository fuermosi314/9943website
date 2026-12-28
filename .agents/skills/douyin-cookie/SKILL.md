---
name: douyin-cookie
description: 抖音解析失效时的排查与修复流程（cookie 续期）。当「视频去水印」工具的抖音解析开始报错、返回空、或用户反馈"抖音解析失败"时使用。也用于定期健康检查。
---

# 抖音解析 cookie 续期

## 为什么需要这个技能

抖音解析依赖一个**登录态抖音账号的 cookie**（环境变量 `DY_COOKIES`）。
cookie 有效期约 7～30 天，过期后抖音会静默返回空响应，解析就会失败。

**这是这个功能唯一的周期性维护点**——签名不需要维护（见下方"不需要做的事"）。

## 快速判断：是 cookie 过期还是别的问题

在项目根目录执行：

```bash
node .agents/skills/douyin-cookie/check.mjs "https://v.douyin.com/xxxxxx/"
```

（Windows PowerShell 同样运行上述 `node` 命令；脚本内部会调用系统 `curl`，在 Windows 上即 `curl.exe`。）

- **成功** → 一切正常，不用管
- **失败** → 大概率 cookie 过期，走下面的续期流程
- 提示"未配置 DY_COOKIES" → 环境变量丢了

建议用**最近新发布**的视频测试（老视频可能命中缓存，会用旧数据掩盖 cookie 失效）。

## 续期流程（约两分钟）

### 1. 导出 cookie

1. 浏览器打开 `https://www.douyin.com`，确认**已登录**（右上角有头像）
2. `F12` → **Network（网络）** 标签 → `F5` 刷新
3. 点任意一个发往 `www.douyin.com` 的请求
4. **Headers → Request Headers** 里找到 `cookie:` 那一行
5. 复制冒号后面**整串**（形如 `ttwid=...; sessionid=...; UIFID=...`）

> 用 `Cookie-Editor` 插件 Export JSON 也行，但脚本吃的是**单行 Cookie 头**格式。
> 用 JSON 的话需要转换。

### 2. 更新环境变量

在项目根目录执行：

```bash
# 先删旧的（同名变量会冲突）
vercel env rm DY_COOKIES production --yes

# 再加新的（把 <粘贴> 换成上面复制的那串）
vercel env add DY_COOKIES production
```

> ⚠️ 加之前先确认 `.vercel/project.json` 里的 `projectName` 是 **`9943website`**。
> 这个项目一度关联错到别的空壳项目上，导致所有 env 操作作用在没人访问的地方。

### 3. 重新部署

环境变量改动**不会**自动应用到已有部署，必须重新部署（在项目根目录执行）：

```bash
vercel deploy --prod
```

（或者往 git 推一次触发自动部署——但**推送前先问用户**。）

### 4. 验证

在项目根目录执行：

```bash
node .agents/skills/douyin-cookie/check.mjs "https://v.douyin.com/新视频链接/"
```

### ⚠️ 两套环境，各配一次（很容易漏）

`DY_COOKIES` 要在**两个地方**都配，它们是独立的：

| 环境 | 配置位置 | 什么时候用 |
|---|---|---|
| **Vercel（线上）** | `vercel env add DY_COOKIES` | 正式域名 `www.fuermosi.top` |
| **本地 dev 服务器** | 项目根目录 `.env.local` | 局域网调试（`http://<本机IP>:3000`） |

**漏配本地的后果**：局域网地址上**每个未缓存的视频都必然失败**，
而已缓存的视频却正常（缓存是 Upstash 共享的）—— 于是表现为
「**首次都不行、第二次就好**」，极易被误判成线上问题。

更新 cookie 时**两处都要改**。`.env.local` 已被 `.gitignore` 忽略，写进去安全。
本地改完 Next.js dev 会自动重载，不必重启。

### 排查第一步：先问"你测的是哪个地址"

线上和本地是两个独立环境，故障表现可能完全不同。**先确认访问的是哪个**，
再决定查哪一边，能省掉大量弯路（2026-10-13 就因为没有先问这个而绕远了）。

判据：
- 地址是 IP:3000 → 本地，查 `.env.local`
- 地址是 `www.fuermosi.top` → 线上，查 Vercel 环境变量 + 运行日志

## 不需要做的事（重要，别重复劳动）

- **不要试图"修签名"**。`a_bogus` 由 `bdms.js` 生成，那个文件从 CDN 重新下载即可，
  而且当前实现根本不依赖自己生成它——浏览器会自己算。
- **不要重新逆向任何东西**。这条链已经跑通并验证过，失效几乎总是 cookie 的问题。

## 排查表

| 现象 | 原因 | 处理 |
|---|---|---|
| `解析失败，视频可能已删除或账号登录态已过期` | cookie 过期 | 走上面的续期流程 |
| 日志 `[douyin] 未配置 DY_COOKIES` | 环境变量丢了/名字写错 | 重新 `vercel env add` |
| 日志 `[douyin] 缓存不可用` | Upstash 抖动 | 不用管，会自动降级为直接解析，只是慢 |
| 函数超时（504） | 浏览器冷启动慢 | 已配 `maxDuration: 180`；持续超时再排查 |
| 换了 cookie 仍失败 | 账号被风控/异地登录 | 换个小号重试 |

## 背景：为什么必须用浏览器 + 登录（别重新踩一遍）

2026-10 实测结论：

- 原来用的 `iesdouyin.com/web/api/v2/aweme/iteminfo/` **已全球下线**（返回 200 空响应）
- 替代接口 `/aweme/v1/web/aweme/detail/` 需要 **secsdk 签名**（`x-secsdk-web-signature`），
  该签名的实现只存在于浏览器运行时，纯 HTTP 复现不了 → 实测 403 `Uifid Not Found`
- 未登录时该接口返回 **200 空 body**，**与 IP 无关**
  （中国大陆 IP 与美国数据中心 IP 实测表现完全一致）
- 所以：**无头 Chromium + 登录 cookie**，让浏览器自己算签名

去水印那一步反而完全免费且不需要鉴权：
`aweme/v1/play/?video_id={uri}&ratio=1080p&line=0` → 无水印 MP4，且直链**永久有效**。
正因为永久有效，`aweme_id → uri` 可以永久缓存，热门视频对抖音零请求。

完整技术细节见 `PROJECT.md` §7.4。
