#!/usr/bin/env node
// 抖音解析健康检查：打线上接口，判断 cookie 是否还活着
//
// 用法（在项目根目录执行）:
//   node .agents/skills/douyin-cookie/check.mjs
//   node .agents/skills/douyin-cookie/check.mjs "https://v.douyin.com/xxxxxx/"
//
// 建议用**最近新发布**的视频测试 —— 老视频可能命中缓存，
// 缓存里还留着旧的 uri，会掩盖 cookie 已经失效的事实。
//
// 为什么用 curl 而不是 Node 的 fetch：
//   在需要通过代理访问 vercel.app 的网络环境下，Node 的 fetch 默认不读取
//   HTTP_PROXY / HTTPS_PROXY 环境变量，会走直连导致 "fetch failed"。
//   curl 天然尊重代理环境变量，因此这里调用系统 curl。
//   注：Windows PowerShell 中 `curl` 是 Invoke-WebRequest 别名，若手动排查
//   或直接调用命令行工具，请使用 `curl.exe`。

import { execFileSync } from 'node:child_process';

const ENDPOINT =
  process.env.VIDEO_PARSE_ENDPOINT || 'https://9943website.vercel.app/api/video-parse';

// 没有参数时用的默认测试链接
const DEFAULT_URL = 'https://v.douyin.com/r9Lkw8DtyhE/';
const url = process.argv[2] || DEFAULT_URL;

const log = (s) => process.stdout.write(s + '\n');
const ok = (s) => log('\x1b[32m' + s + '\x1b[0m');
const bad = (s) => log('\x1b[31m' + s + '\x1b[0m');
const warn = (s) => log('\x1b[33m' + s + '\x1b[0m');

log(`接口: ${ENDPOINT}`);
log(`测试链接: ${url}`);
log('请求中（未命中缓存时会开无头浏览器，可能要 10~30 秒）...\n');

const t0 = Date.now();
let raw;
let httpCode = '';
try {
  raw = execFileSync(
    'curl',
    [
      '-sS',
      '--max-time', '180',
      '-X', 'POST', ENDPOINT,
      '-H', 'Content-Type: application/json',
      '--data-binary', JSON.stringify({ url }),
      '-w', '\n%{http_code}',
    ],
    { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 },
  );
  // 末尾那行是 curl 追加的 http 状态码
  const idx = raw.lastIndexOf('\n');
  httpCode = raw.slice(idx + 1).trim();
  raw = raw.slice(0, idx);
} catch (err) {
  bad(`✗ 请求失败: ${err.message.split('\n')[0]}`);
  log('  检查：若当前网络需要代理，请确认 HTTP_PROXY / HTTPS_PROXY 与代理服务已启用；Windows 下确认 curl.exe 在 PATH 中');
  process.exit(1);
}

const ms = Date.now() - t0;
log(`耗时: ${ms}ms   HTTP: ${httpCode}`);

let data;
try {
  data = JSON.parse(raw);
} catch {
  bad('✗ 响应不是 JSON（可能撞上了 Cloudflare 挑战页或访问保护）');
  log(`  响应片段: ${raw.slice(0, 160)}`);
  process.exit(1);
}

log(`响应: ${JSON.stringify(data).slice(0, 200)}\n`);

if (data.success) {
  ok('✓ 抖音解析正常');
  if (data.videoUrl) log(`  直链: ${String(data.videoUrl).slice(0, 110)}`);
  log(ms < 2000 ? '  （毫秒级 = 命中缓存，说明缓存层正常）' : '  （未命中缓存，走了浏览器）');
  process.exit(0);
}

if (data.error && String(data.error).includes('不支持的平台')) {
  bad('✗ 平台识别失败 —— 这不是 cookie 问题，检查链接格式');
  process.exit(1);
}

bad('✗ 抖音解析失败');
log(`  错误信息: ${data.error || '(无)'}\n`);
warn('最可能的原因: DY_COOKIES 过期了');
log('  续期步骤见: .agents/skills/douyin-cookie/SKILL.md');
log('  速览（在项目根目录执行；注意线上和本地要各配一次）:');
log('    线上: vercel env rm DY_COOKIES production --yes');
log('          vercel env add DY_COOKIES production');
log('          vercel deploy --prod');
log('    本地: 同样写进 .env.local（Next dev 会自动重载）');
log('    然后重跑本脚本验证');
process.exit(1);
