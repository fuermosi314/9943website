'use client';

import { useState, useMemo } from 'react';
import {
  AlignLeft,
  BookOpen,
  FileText,
  Hash,
  Pilcrow,
  Trash2,
  Type,
} from 'lucide-react';
import ToolShell from '@/components/ToolShell';
import { useToolHistory } from '@/lib/useToolHistory';

export default function WordCount() {
  useToolHistory('word-count');
  const [text, setText] = useState('');

  const stats = useMemo(() => {
    if (!text) {
      return {
        characters: 0,
        charactersNoSpaces: 0,
        words: 0,
        lines: 0,
        paragraphs: 0,
      };
    }

    const characters = text.length;
    const charactersNoSpaces = text.replace(/\s/g, '').length;
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const lines = text ? text.split('\n').length : 0;
    const paragraphs = text.trim() ? text.trim().split(/\n\s*\n/).length : 0;

    return {
      characters,
      charactersNoSpaces,
      words,
      lines,
      paragraphs,
    };
  }, [text]);

  const statItems = [
    { label: '字符数', value: stats.characters, Icon: Type },
    { label: '不含空格', value: stats.charactersNoSpaces, Icon: Hash },
    { label: '单词数', value: stats.words, Icon: BookOpen },
    { label: '行数', value: stats.lines, Icon: AlignLeft },
    { label: '段落数', value: stats.paragraphs, Icon: Pilcrow },
  ];

  return (
    <ToolShell
      title="字数统计"
      toolId="word-count"
      category="document"
      maxWidth="4xl"
      icon={
        <FileText
          className="w-4 h-4"
          style={{ color: 'var(--home-accent-ink)' }}
          strokeWidth={2.1}
        />
      }
    >
      <div className="animate-fade-in">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {/* Stats */}
          <div className="md:col-span-1">
            <div className="glass-card p-5 sm:p-6 md:sticky md:top-24">
              <div className="flex items-center justify-between mb-4">
                <h2
                  className="text-base font-bold"
                  style={{ color: 'var(--home-text-primary)' }}
                >
                  统计结果
                </h2>
                <span
                  className="text-xs font-medium px-2 py-0.5 rounded-full"
                  style={{
                    backgroundColor: 'var(--home-tag-bg)',
                    color: 'var(--home-tag-ink)',
                  }}
                >
                  实时
                </span>
              </div>
              <div className="space-y-2.5">
                {statItems.map(({ label, value, Icon }, index) => (
                  <div
                    key={label}
                    className="flex items-center justify-between px-3 py-2.5 rounded-xl animate-fade-in"
                    style={{
                      animationDelay: `${index * 60}ms`,
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: 'var(--home-tag-bg)',
                          color: 'var(--home-accent-ink)',
                        }}
                      >
                        <Icon className="w-3.5 h-3.5" strokeWidth={2} />
                      </span>
                      <span
                        className="text-sm font-medium truncate"
                        style={{ color: 'var(--home-text-secondary)' }}
                      >
                        {label}
                      </span>
                    </div>
                    <span
                      className="text-lg font-bold font-mono tabular-nums"
                      style={{ color: 'var(--home-accent-ink)' }}
                    >
                      {value.toLocaleString()}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Input */}
          <div className="md:col-span-2">
            <div className="glass-card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3 mb-4">
                <div>
                  <h2
                    className="text-base font-bold"
                    style={{ color: 'var(--home-text-primary)' }}
                  >
                    输入文本
                  </h2>
                  <p
                    className="text-xs mt-0.5"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    粘贴或输入任意文本，左侧将即时更新全部统计指标
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setText('')}
                  disabled={!text}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-opacity disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shrink-0"
                  style={{
                    backgroundColor: 'var(--home-chip-muted-bg)',
                    color: 'var(--home-text-primary)',
                  }}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>清空</span>
                </button>
              </div>
              <div
                className="site-focus-shell rounded-2xl p-3.5"
                style={{
                  backgroundColor: 'var(--home-input-bg)',
                  border: '1px solid var(--home-border-subtle)',
                }}
              >
                <textarea
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder="在此输入或粘贴文本..."
                  aria-label="待统计文本"
                  className="site-focus-inner w-full min-h-48 h-64 sm:h-96 bg-transparent text-sm leading-relaxed resize-none"
                  style={{ color: 'var(--home-text-primary)' }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </ToolShell>
  );
}
