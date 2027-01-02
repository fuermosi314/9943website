import type { Metadata, Viewport } from 'next';
import ChatWidget from '@/components/ChatWidget';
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
  themeColor: '#0a0a1a',
};

// 极简 pre-hydration 主题防闪烁脚本：仅当 pathname === '/' 时读取 9943-home-prefs 并提前写入 html data-*，零副作用、绝不污染 35 个深色子工具页
const HOME_PRE_HYDRATION_SCRIPT = `(function(){try{if(location.pathname!=='/')return;var r=document.documentElement;r.dataset.homeActive='true';var skin='sky-blue',theme='light';var raw=localStorage.getItem('9943-home-prefs');if(raw){var p=JSON.parse(raw);if(p&&p.skin==='forest-sage')skin='forest-sage';if(p&&p.theme==='dark')theme='dark';}r.dataset.homeSkin=skin;r.dataset.homeTheme=theme;}catch(e){}})();`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: HOME_PRE_HYDRATION_SCRIPT }} />
      </head>
      <body className="antialiased">
        {children}
        {/* 子工具页与反馈页在线客服（正式首页 / 由 HomeGlassAssistant 承接，ChatWidget 自动让位） */}
        <ChatWidget />
      </body>
    </html>
  );
}
