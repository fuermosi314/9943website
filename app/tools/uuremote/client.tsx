'use client';
import { useToolHistory } from '@/lib/useToolHistory';
import ToolShell from '@/components/ToolShell';

const platforms = [
  {
    name: 'Windows',
    icon: '🪟',
    url: 'https://api.nrd.nie.163.com/api/v1/release/dl/1?channel=gwqd',
    desc: '适用于 Windows 10/11',
    color: 'from-blue-500 to-blue-600',
  },
  {
    name: 'macOS',
    icon: '🍎',
    url: 'https://api.nrd.nie.163.com/api/v1/release/dl/4?channel=gwqd',
    desc: '适用于 macOS 11.0+ · .pkg',
    color: 'from-slate-500 to-slate-600',
  },
  {
    name: 'Android',
    icon: '🤖',
    url: 'https://api.nrd.nie.163.com/api/v1/release/dl/2?channel=gwqd',
    desc: 'Android 手机/平板 · .apk',
    color: 'from-emerald-500 to-teal-600',
  },
  {
    name: 'iOS',
    icon: '📱',
    url: 'https://apps.apple.com/cn/app/uu%E8%BF%9C%E7%A8%8B/id1642306791',
    desc: '前往 App Store 下载',
    color: 'from-sky-500 to-sky-600',
    external: true,
  },
  {
    name: 'Android TV',
    icon: '📺',
    url: 'https://api.nrd.nie.163.com/api/v1/release/dl/5?channel=TV_gwqd',
    desc: '电视/盒子 · .apk',
    color: 'from-violet-500 to-purple-600',
  },
];

export default function UURemotePage() {
  useToolHistory('uuremote');
  return (
    <ToolShell title="网易UU远程 下载" toolId="uuremote" category="website" maxWidth="2xl">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-8">
          <div
            className="w-20 h-20 mx-auto mb-4 flex items-center justify-center"
            data-testid="tool-hero-icon"
            data-icon-kind="native-image"
          >
            <img src="/site-icons/uuremote.ico" alt="网易UU远程" className="w-20 h-20 object-contain rounded-2xl drop-shadow-sm" />
          </div>
          <h2 className="text-2xl font-bold text-[var(--home-text-primary)] mb-2">网易UU远程 客户端下载</h2>
          <p className="text-[var(--home-text-secondary)] text-sm">免费远程控制软件，真 4K、真免费</p>
        </div>

        <div className="space-y-4">
          {platforms.map((p) => (
            <a
              key={p.name}
              href={p.url}
              target={p.external ? '_blank' : undefined}
              rel={p.external ? 'noopener noreferrer' : undefined}
              download={!p.external}
              className="glass-card p-5 flex items-center gap-4 group hover:border-[var(--home-accent)] transition-all"
            >
              <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${p.color} flex items-center justify-center text-2xl shrink-0 shadow-sm`}>
                {p.icon}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-[var(--home-text-primary)] font-semibold text-lg">{p.name}</h3>
                <p className="text-[var(--home-text-secondary)] text-sm">{p.desc}</p>
              </div>
              <div className="shrink-0 px-4 py-2 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] rounded-lg text-sm font-medium group-hover:opacity-90 transition-opacity">
                {p.external ? '前往' : '下载'}
              </div>
            </a>
          ))}
        </div>

        <div className="mt-8 glass-card p-5">
          <h3 className="text-[var(--home-text-primary)] font-semibold mb-3">核心功能</h3>
          <ul className="space-y-2 text-[var(--home-text-secondary)] text-sm">
            <li>• <span className="text-[var(--home-text-primary)] font-medium">远程控制</span>：电脑、手机、平板、电视互相远程，支持 Windows / Mac 被控</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">高清画面</span>：真 4K 画质，远程办公、远程游戏都清晰流畅</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">文件传输</span>：两端之间直接传文件，不用再借助网盘</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">远程开机</span>：支持网络唤醒，电脑关机也能远程拉起</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">无线副屏</span>：把平板或手机变成电脑的扩展屏幕</li>
          </ul>
        </div>

        <div className="mt-4 glass-card p-5">
          <h3 className="text-[var(--home-text-primary)] font-semibold mb-3">💡 安装提示</h3>
          <ul className="space-y-2 text-[var(--home-text-secondary)] text-sm">
            <li>• Windows：双击 .exe 安装包，按提示完成安装</li>
            <li>• macOS：打开 .pkg 按提示安装；首次运行若被拦截，到「系统设置 → 隐私与安全性」允许</li>
            <li>• Android：下载 .apk 后直接安装，需在系统中允许安装未知来源应用</li>
            <li>• iOS：跳转 App Store 获取，搜索「UU远程」也可找到</li>
            <li>• 远程控制需要被控端也安装并运行客户端，按页面提示完成连接</li>
          </ul>
        </div>

        <div className="mt-4 text-center">
          <a
            href="https://uuyc.163.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-[var(--home-text-secondary)] hover:text-[var(--home-accent-ink)] transition-colors"
          >
            官网：uuyc.163.com
          </a>
        </div>
      </div>
    </ToolShell>
  );
}
