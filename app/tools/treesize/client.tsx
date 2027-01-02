'use client';
import { useToolHistory } from '@/lib/useToolHistory';
import ToolShell from '@/components/ToolShell';

const downloads = [
  {
    name: '安装版',
    icon: '💿',
    url: 'https://downloads.jam-software.de/treesize_free/TreeSizeFreeSetup.exe',
    desc: 'Windows · 最新主安装程序',
    color: 'from-blue-500 to-blue-600',
  },
  {
    name: '便携版',
    icon: '📦',
    url: 'https://downloads.jam-software.de/treesize_free/TreeSizeFree-Portable.zip?language=EN',
    desc: 'Windows · zip 解压即用',
    color: 'from-cyan-500 to-teal-600',
  },
  {
    name: 'TreeSize Professional',
    icon: '⭐',
    url: 'https://www.jam-software.com/treesize',
    desc: '付费版，更多功能（官网）',
    color: 'from-indigo-500 to-violet-600',
    external: true,
  },
];

export default function TreesizePage() {
  useToolHistory('treesize');
  return (
    <ToolShell title="TreeSize 下载" toolId="treesize" category="website" maxWidth="2xl">
      <div className="max-w-lg mx-auto">
        <div className="text-center mb-8">
          <div
            className="w-20 h-20 mx-auto mb-4 flex items-center justify-center"
            data-testid="tool-hero-icon"
            data-icon-kind="native-image"
          >
            <img src="/site-icons/treesize.ico" alt="TreeSize" className="w-20 h-20 object-contain rounded-2xl drop-shadow-sm" />
          </div>
          <h2 className="text-2xl font-bold text-[var(--home-text-primary)] mb-2">TreeSize Free</h2>
          <p className="text-[var(--home-text-secondary)] text-sm">专业磁盘空间分析工具，快速找出大文件</p>
        </div>

        <div className="space-y-4">
          {downloads.map((d) => (
            <a
              key={d.name}
              href={d.url}
              target={d.external ? '_blank' : undefined}
              rel={d.external ? 'noopener noreferrer' : undefined}
              download={!d.external}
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
                {d.external ? '前往' : '下载'}
              </div>
            </a>
          ))}
        </div>

        <div className="mt-8 glass-card p-5">
          <h3 className="text-[var(--home-text-primary)] font-semibold mb-3">核心功能</h3>
          <ul className="space-y-2 text-[var(--home-text-secondary)] text-sm">
            <li>• <span className="text-[var(--home-text-primary)] font-medium">磁盘分析</span>：可视化展示磁盘空间占用，快速定位大文件</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">文件搜索</span>：按大小、日期、类型筛选文件</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">重复文件</span>：查找并清理重复文件，释放空间</li>
            <li>• <span className="text-[var(--home-text-primary)] font-medium">清理建议</span>：智能识别可清理的文件和文件夹</li>
          </ul>
        </div>

        <div className="mt-4 glass-card p-5">
          <h3 className="text-[var(--home-text-primary)] font-semibold mb-3">安装提示</h3>
          <ul className="space-y-2 text-[var(--home-text-secondary)] text-sm">
            <li>• 安装版：双击 .exe 运行，按提示安装</li>
            <li>• 便携版：下载 .zip 解压，运行 TreeSizeFree.exe</li>
            <li>• Free 版免费使用，满足日常磁盘管理需求</li>
          </ul>
        </div>

        <div className="mt-4 text-center">
          <a
            href="https://www.jam-software.com/treesize"
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-[var(--home-text-secondary)] hover:text-[var(--home-accent-ink)] transition-colors"
          >
            官网：jam-software.com/treesize
          </a>
        </div>
      </div>
    </ToolShell>
  );
}
