'use client';
import { useToolHistory } from '@/lib/useToolHistory';
import ToolShell from '@/components/ToolShell';

const platforms = [
  {
    name: 'Windows',
    icon: '🪟',
    url: 'https://cdn.fastly.steamstatic.com/client/installer/SteamSetup.exe',
    desc: '适用于 Windows 10/11',
    color: 'from-blue-500 to-blue-600',
  },
  {
    name: 'macOS',
    icon: '🍎',
    url: 'https://cdn.fastly.steamstatic.com/client/installer/steam.dmg',
    desc: '适用于 macOS 10.15+',
    color: 'from-slate-500 to-slate-600',
  },
  {
    name: 'Linux',
    icon: '🐧',
    url: 'https://cdn.fastly.steamstatic.com/client/installer/steam.deb',
    desc: 'Debian/Ubuntu .deb 包',
    color: 'from-teal-500 to-emerald-600',
  },
];

export default function SteamPage() {
  useToolHistory('steam');
  return (
    <ToolShell title="Steam 下载" toolId="steam" category="website" maxWidth="2xl">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-8">
          <div
            className="w-20 h-20 mx-auto mb-4 flex items-center justify-center"
            data-testid="tool-hero-icon"
            data-icon-kind="native-image"
          >
            <img src="/site-icons/steam.png" alt="Steam" className="w-20 h-20 object-contain rounded-2xl drop-shadow-sm" />
          </div>
          <h2 className="text-2xl font-bold text-[var(--home-text-primary)] mb-2">Steam 客户端下载</h2>
          <p className="text-[var(--home-text-secondary)] text-sm">全球最大游戏平台，畅享海量游戏</p>
        </div>

        <div className="space-y-4">
          {platforms.map((p) => (
            <a
              key={p.name}
              href={p.url}
              download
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
                下载
              </div>
            </a>
          ))}
        </div>

        <div className="mt-8 glass-card p-5">
          <h3 className="text-[var(--home-text-primary)] font-semibold mb-3">💡 安装提示</h3>
          <ul className="space-y-2 text-[var(--home-text-secondary)] text-sm">
            <li>• 下载后双击运行安装程序，按提示完成安装</li>
            <li>• 首次启动需要注册或登录 Steam 账号</li>
            <li>• 建议安装到 SSD 硬盘以加快游戏加载速度</li>
            <li>
              • Linux 用户也可通过{' '}
              <code className="px-1.5 py-0.5 rounded bg-[var(--home-tag-bg)] text-[var(--home-tag-ink)] border border-[var(--home-tag-border)]">
                sudo apt install steam
              </code>{' '}
              安装
            </li>
          </ul>
        </div>
      </div>
    </ToolShell>
  );
}
