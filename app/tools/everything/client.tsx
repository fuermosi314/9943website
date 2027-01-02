'use client';
import { useToolHistory } from '@/lib/useToolHistory';
import { useEffect, useState } from 'react';
import ToolShell from '@/components/ToolShell';

const FALLBACK_VERSION = '1.4.1.1032';

const files = [
  {
    name: 'x64 安装版',
    icon: '🖥️',
    file: 'x64-Setup.exe',
    desc: '64 位系统 · 完整功能 · 推荐',
    color: 'from-sky-500 to-blue-600',
  },
  {
    name: 'x86 安装版',
    icon: '💻',
    file: 'x86-Setup.exe',
    desc: '32 位系统',
    color: 'from-indigo-500 to-blue-600',
  },
  {
    name: 'x64 便携版',
    icon: '📦',
    file: 'x64.zip',
    desc: '64 位 · zip 解压即用',
    color: 'from-emerald-500 to-teal-600',
  },
  {
    name: 'x86 便携版',
    icon: '📦',
    file: 'x86.zip',
    desc: '32 位 · zip 解压即用',
    color: 'from-violet-500 to-purple-600',
  },
];

export default function EverythingPage() {
  useToolHistory('everything');
  const [version, setVersion] = useState(FALLBACK_VERSION);

  useEffect(() => {
    fetch('/api/voidtools-release')
      .then((res) => {
        if (!res.ok) throw new Error('获取版本失败');
        return res.json();
      })
      .then((data) => {
        if (data.version) setVersion(data.version);
      })
      .catch(() => {
        // 使用内置的最新稳定版兜底
      });
  }, []);

  const downloads = files.map((f) => ({
    ...f,
    url: `https://www.voidtools.com/Everything-${version}.${f.file}`,
  }));

  return (
    <ToolShell title="Everything 下载" toolId="everything" category="website" maxWidth="2xl">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-8">
          <div
            className="w-20 h-20 mx-auto mb-4 flex items-center justify-center"
            data-testid="tool-hero-icon"
            data-icon-kind="native-image"
          >
            <img src="/site-icons/everything.png" alt="Everything" className="w-20 h-20 object-contain rounded-2xl drop-shadow-sm" />
          </div>
          <h2 className="text-2xl font-bold text-[var(--home-text-primary)] mb-2">Everything 下载</h2>
          <p className="text-[var(--home-text-secondary)] text-sm">
            Windows 文件秒搜神器，瞬间定位任意文件（当前版本 v{version}）
          </p>
        </div>

        <div className="space-y-4">
          {downloads.map((d) => (
            <a
              key={d.name}
              href={d.url}
              download
              className="glass-card p-5 flex items-center gap-4 group hover:border-[var(--home-accent)] transition-all"
            >
              <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${d.color} flex items-center justify-center text-2xl shrink-0 shadow-sm`}>
                {d.icon}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-[var(--home-text-primary)] font-semibold text-lg">{d.name}</h3>
                <p className="text-[var(--home-text-secondary)] text-sm">{d.desc}</p>
              </div>
              <div className="shrink-0 px-4 py-2 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] rounded-lg text-sm font-medium group-hover:opacity-90 transition-opacity">
                下载
              </div>
            </a>
          ))}
        </div>

        <div className="mt-8 glass-card p-5">
          <h3 className="text-[var(--home-text-primary)] font-semibold mb-3">💡 为什么推荐 Everything？</h3>
          <ul className="space-y-2 text-[var(--home-text-secondary)] text-sm">
            <li>• <span className="text-[var(--home-text-primary)] font-medium">秒级搜索</span>：基于 NTFS 索引，百万文件瞬间出结果</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">极低资源</span>：内存占用仅 ~50MB，后台常驻无感知</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">完全免费</span>：个人/商业使用均免费，无广告无捆绑</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">实时更新</span>：文件变动即时同步索引，无需手动刷新</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">正则支持</span>：支持正则表达式、通配符等高级搜索</li>
          </ul>
        </div>

        <div className="mt-4 glass-card p-5">
          <h3 className="text-[var(--home-text-primary)] font-semibold mb-3">📋 安装提示</h3>
          <ul className="space-y-2 text-[var(--home-text-secondary)] text-sm">
            <li>• 安装版：双击运行，按提示完成安装</li>
            <li>• 便携版：zip 解压即用，不写注册表</li>
            <li>• 建议选择 <span className="text-[var(--home-accent-ink)] font-medium">x64 安装版</span>（主流 64 位系统）</li>
            <li>• 安装后会自动建立索引，首次可能需要几分钟</li>
          </ul>
        </div>

        <div className="mt-4 text-center">
          <a
            href="https://www.voidtools.com/zh-cn/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-[var(--home-text-secondary)] hover:text-[var(--home-accent-ink)] transition-colors"
          >
            官网：www.voidtools.com
          </a>
        </div>
      </div>
    </ToolShell>
  );
}
