import type { Metadata, Viewport } from 'next';
import SiteThemeProvider from '@/components/SiteThemeProvider';
import SiteCursorAndRipple from '@/components/SiteCursorAndRipple';
import SiteGlassAssistant from '@/components/SiteGlassAssistant';
import CardTransitionOverlay from '@/components/CardTransitionOverlay';
import './globals.css';

export const metadata: Metadata = {
  title: '9943小工具大全 - 简单好用的在线工具集',
  description: '为你精心准备的效率工具集，包含图片压缩、二维码生成、字数统计等实用工具，让工作更轻松。',
  keywords: '在线工具, 效率工具, 图片压缩, 二维码生成, 字数统计',
  icons: { icon: '/favicon.png' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#EDF6FC' },
    { media: '(prefers-color-scheme: dark)', color: '#0F1B29' },
  ],
};

// 全站 pre-hydration 双主题防闪烁脚本：覆盖所有路由，首帧即读取 localStorage['9943-home-prefs'] 写入 html data-home-skin / data-home-theme
const SITE_PRE_HYDRATION_SCRIPT = `(function(){try{var r=document.documentElement;var skin='sky-blue',theme='light';var raw=localStorage.getItem('9943-home-prefs');if(raw){var p=JSON.parse(raw);if(p&&p.skin==='forest-sage')skin='forest-sage';if(p&&p.theme==='dark')theme='dark';}r.dataset.homeSkin=skin;r.dataset.homeTheme=theme;}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SITE_PRE_HYDRATION_SCRIPT }} />
      </head>
      <body className="antialiased">
        <SiteThemeProvider>
          {children}
          {/* 全站统一卡片 FLIP 展开与返回轻淡出转场层 */}
          <CardTransitionOverlay />
          {/* 全站统一硬件光标与清泉点击水波纹 */}
          <SiteCursorAndRipple />
          {/* 全站统一双形态玻璃 AI 客服（首页移动端由 Dock 唤起，其余路由右下角悬浮球唤起） */}
          <SiteGlassAssistant />
        </SiteThemeProvider>
      </body>
    </html>
  );
}
