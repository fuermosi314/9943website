'use client';

import { useParams, useRouter } from 'next/navigation';
import { ArrowUpRight, Globe, SearchX, Sparkles } from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import { tools } from '@/lib/tools';
import { siteFeatures } from '@/lib/site-features';
import { useToolHistory } from '@/lib/useToolHistory';
import { getHomeToolLucideIcon } from '@/components/home/homeToolIcons';
import { getHomeToolMeta } from '@/components/home/homeToolMeta';
import { NativeBrandSvg } from '@/components/home/HomeToolCard';

export default function SiteDetailClient() {
  const params = useParams();
  const router = useRouter();
  const slug = params.slug as string;

  useToolHistory(slug);

  const tool = tools.find((t) => t.id === slug);
  const features = tool ? siteFeatures[tool.id] || [] : [];

  if (!tool) {
    return (
      <ToolShell title="未找到该工具" category="website" maxWidth="2xl">
        <div className="glass-card p-8 sm:p-10 text-center max-w-md mx-auto mt-8 animate-fade-in">
          <div
            className="w-16 h-16 mx-auto mb-5 rounded-2xl flex items-center justify-center"
            style={{
              backgroundColor: 'var(--home-tag-bg)',
              border: '1px solid var(--home-tag-border)',
              color: 'var(--home-accent-ink)',
            }}
          >
            <SearchX className="w-8 h-8" strokeWidth={1.8} />
          </div>
          <h2
            className="text-2xl font-bold mb-2"
            style={{ color: 'var(--home-text-primary)' }}
          >
            未找到该工具
          </h2>
          <p
            className="text-sm mb-6"
            style={{ color: 'var(--home-text-secondary)' }}
          >
            抱歉，您访问的工具不存在或已被移除
          </p>
          <button
            type="button"
            onClick={() => router.push('/')}
            className="px-6 py-3 rounded-xl text-sm font-semibold transition-opacity hover:opacity-90 cursor-pointer"
            style={{
              backgroundColor: 'var(--home-btn-primary-bg)',
              color: 'var(--home-btn-primary-fg)',
            }}
          >
            返回首页
          </button>
        </div>
      </ToolShell>
    );
  }

  const ToolIcon = getHomeToolLucideIcon(tool);
  const meta = getHomeToolMeta(tool);
  const nativeImageSrc =
    meta.nativeImageSrc || (tool.icon.startsWith('/') ? tool.icon : undefined);
  const nativeBrandId = meta.nativeBrandId;

  return (
    <ToolShell
      title={tool.name}
      toolId={tool.id}
      category="website"
      maxWidth="2xl"
      icon={
        <Globe
          className="w-4 h-4"
          style={{ color: 'var(--home-accent-ink)' }}
          strokeWidth={2.1}
        />
      }
    >
      <div className="animate-fade-in space-y-6 sm:space-y-8">
        {/* Hero Card */}
        <section className="glass-card p-6 sm:p-8 text-center">
          <div className="flex justify-center mb-5">
            {nativeImageSrc ? (
              <div
                className="w-24 h-24 flex items-center justify-center"
                data-testid="site-hero-icon"
                data-icon-kind="native-image"
              >
                <img
                  src={nativeImageSrc}
                  alt={tool.name}
                  className="w-20 h-20 object-contain rounded-2xl drop-shadow-sm"
                />
              </div>
            ) : nativeBrandId ? (
              <div
                className="w-24 h-24 flex items-center justify-center"
                data-testid="site-hero-icon"
                data-icon-kind="native-brand-svg"
              >
                <NativeBrandSvg
                  brandId={nativeBrandId}
                  className="w-20 h-20 drop-shadow-sm"
                />
              </div>
            ) : (
              <div
                className="w-24 h-24 rounded-3xl flex items-center justify-center p-4"
                data-testid="site-hero-icon"
                data-icon-kind="fallback-lucide"
                style={{
                  background: 'var(--home-icon-bg)',
                  border: '1px solid var(--home-icon-border)',
                  boxShadow: 'var(--home-glass-shadow)',
                }}
              >
                <ToolIcon
                  className="w-11 h-11"
                  style={{ color: 'var(--home-accent-ink)' }}
                  strokeWidth={1.8}
                />
              </div>
            )}
          </div>

          <div className="mb-3 flex justify-center">
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
              style={{
                backgroundColor: 'var(--home-tag-bg)',
                border: '1px solid var(--home-tag-border)',
                color: 'var(--home-tag-ink)',
              }}
            >
              <Globe className="w-3.5 h-3.5" />
              网站工具 · 外部收录
            </span>
          </div>

          <h2
            className="text-3xl sm:text-4xl font-bold mb-3 break-words"
            style={{ color: 'var(--home-text-primary)' }}
          >
            {tool.name}
          </h2>

          <p
            className="text-sm sm:text-base max-w-xl mx-auto leading-relaxed"
            style={{ color: 'var(--home-text-secondary)' }}
          >
            {tool.description}
          </p>

          {tool.tags.length > 0 && (
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {tool.tags.slice(0, 6).map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-1 rounded-full text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--home-chip-muted-bg)',
                    color: 'var(--home-text-primary)',
                  }}
                >
                  #{tag}
                </span>
              ))}
            </div>
          )}
        </section>

        {/* Features List */}
        {features.length > 0 && (
          <section className="glass-card p-6 sm:p-8">
            <h3
              className="text-base sm:text-lg font-bold mb-5 flex items-center gap-2.5"
              style={{ color: 'var(--home-text-primary)' }}
            >
              <span
                className="w-1.5 h-5 rounded-full shrink-0"
                style={{ backgroundColor: 'var(--home-accent)' }}
              />
              <span>功能特点</span>
            </h3>
            <div className="space-y-3">
              {features.map((feature, i) => (
                <div
                  key={i}
                  className="flex items-start gap-3 px-3.5 py-3 rounded-xl"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                  }}
                >
                  <span
                    className="shrink-0 w-6 h-6 rounded-lg flex items-center justify-center text-xs font-bold font-mono tabular-nums mt-0.5"
                    style={{
                      backgroundColor: 'var(--home-tag-bg)',
                      border: '1px solid var(--home-tag-border)',
                      color: 'var(--home-tag-ink)',
                    }}
                  >
                    {i + 1}
                  </span>
                  <span
                    className="text-sm leading-relaxed"
                    style={{ color: 'var(--home-text-primary)' }}
                  >
                    {feature}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* CTA Section */}
        <section className="text-center pt-1 pb-4">
          <a
            href={tool.externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="site-external-cta"
            className="inline-flex items-center justify-center gap-2.5 px-10 py-3.5 text-base font-bold rounded-2xl transition-all duration-200 hover:opacity-95 active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--home-btn-primary-bg)',
              color: 'var(--home-btn-primary-fg)',
              boxShadow: 'var(--home-card-shadow-hover)',
            }}
          >
            <span>点击前往</span>
            <ArrowUpRight className="w-5 h-5" strokeWidth={2.2} />
          </a>
          <p
            className="text-xs mt-3.5 flex items-center justify-center gap-1.5"
            style={{ color: 'var(--home-text-secondary)' }}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>将在新标签页中打开外部链接 · 9943小工具大全</span>
          </p>
        </section>
      </div>
    </ToolShell>
  );
}
