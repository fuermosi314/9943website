'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  MessageCircle,
  Send,
  Sparkles,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { tools, type Tool } from '@/lib/tools';
import { getHomeToolLucideIcon } from './home/homeToolIcons';
import { getHomeToolMeta } from './home/homeToolMeta';
import { useSiteTheme } from './SiteThemeProvider';

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
}

const MAX_INPUT = 1000;

// 开场白仅本地展示，不参与发往 /api/chat 的 messages 列表（请求时 slice(1) 排除）
const GREETING: ChatMessage = {
  id: 1,
  role: 'assistant',
  content:
    '你好，我是 9943 小工具大全的客服。工具怎么用、数据存在哪、找什么工具都可以直接问我；也可以试试常用的「图片压缩」「PDF 合并」「二维码生成」。',
};

const QUICK_PROMPTS = [
  '怎么压缩图片体积？',
  'PDF 合并和转换推荐',
  '数据会上传到服务器吗？',
];

function normalizeToolLabel(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\s\-_·•✏️⭐🔥]/g, '')
    .trim();
}

/**
 * 从客服回复正文自动解析站内工具提及（`「工具名」` 或 `/tools/...` 链接），
 * 匹配 `lib/tools.ts` 渲染可点击推荐工具小卡。
 */
function extractRecommendedTools(content: string): Tool[] {
  if (!content) return [];
  const matched: Tool[] = [];
  const seen = new Set<string>();

  const pushTool = (tool: Tool | undefined) => {
    if (!tool || seen.has(tool.id) || matched.length >= 4) return;
    seen.add(tool.id);
    matched.push(tool);
  };

  // 1. 匹配站内工具路径 `/tools/...`
  const pathRegex = /\/tools\/[a-z0-9-]+(?:\/[a-z0-9-]+)?/gi;
  let pathMatch: RegExpExecArray | null;
  while ((pathMatch = pathRegex.exec(content)) !== null) {
    const rawPath = pathMatch[0].toLowerCase();
    const found = tools.find((t) => t.path.toLowerCase() === rawPath);
    pushTool(found);
  }

  // 2. 匹配「工具名」（与 /api/chat 系统提示词第 11 条格式对齐）
  const quoteRegex = /「([^」]{1,40})」/g;
  let quoteMatch: RegExpExecArray | null;
  while ((quoteMatch = quoteRegex.exec(content)) !== null) {
    const mention = quoteMatch[1].trim();
    if (!mention) continue;
    const normMention = normalizeToolLabel(mention);
    const exact = tools.find(
      (t) =>
        t.name === mention ||
        normalizeToolLabel(t.name) === normMention ||
        t.id.toLowerCase() === mention.toLowerCase()
    );
    if (exact) {
      pushTool(exact);
      continue;
    }
    if (normMention.length >= 2) {
      const partial = tools.find((t) => {
        const nt = normalizeToolLabel(t.name);
        return nt.includes(normMention) || normMention.includes(nt);
      });
      pushTool(partial);
    }
  }

  return matched;
}

function ThinkingTimer() {
  const timerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const start = performance.now();
    const id = window.setInterval(() => {
      if (!timerRef.current) return;
      const ds = Math.floor((performance.now() - start) / 100);
      timerRef.current.textContent = `${(ds / 10).toFixed(1)}s`;
    }, 100);
    return () => window.clearInterval(id);
  }, []);

  return (
    <div
      className="inline-flex items-center gap-2 px-3 py-2 rounded-2xl text-xs font-medium"
      style={{
        backgroundColor: 'var(--home-input-bg)',
        border: '1px solid var(--home-border-subtle)',
        color: 'var(--home-text-primary)',
        borderBottomLeftRadius: '6px',
      }}
      role="status"
      aria-live="polite"
    >
      <Sparkles
        className="w-3.5 h-3.5 shrink-0 animate-pulse"
        style={{ color: 'var(--home-accent-ink)' }}
      />
      <span style={{ color: 'var(--home-text-secondary)' }}>
        正在思考并检索工具信息…
      </span>
      <span
        ref={timerRef}
        className="font-mono text-[11px] tabular-nums px-1.5 py-0.5 rounded-md"
        style={{
          backgroundColor: 'var(--home-tag-bg)',
          color: 'var(--home-tag-ink)',
        }}
      >
        0.0s
      </span>
    </div>
  );
}

/**
 * 9943 全站通用双形态玻璃 AI 客服（挂载于 app/layout.tsx，直连真实 `/api/chat` 流式 SSE）
 * - 桌面端（>=1024px）：全站右下角低调磨砂玻璃悬浮球（bottom-6 right-6，z-40）→ 悬浮磨砂聊天面板（z-[95]）
 * - 移动端（<1024px）：
 *   - 首页（`/`）：由底部 Dock 第 4 项唤起半屏磨砂玻璃抽屉
 *   - 子工具页与反馈页（`pathname !== '/'`）：右下角双主题玻璃悬浮球（高度 48px，位于 bottom 1.5rem + safe-area，严守页面级 FAB 的 bottom: calc(6rem + safe-area) 避让契约）→ 半屏磨砂抽屉
 */
export default function SiteGlassAssistant() {
  const pathname = usePathname();
  const isHome = pathname === '/';
  const {
    assistantOpen: open,
    setAssistantOpen: onOpenChange,
    selectRecommendedTool: onSelectTool,
  } = useSiteTheme();

  const [messages, setMessages] = useState<ChatMessage[]>([GREETING]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const scrollRef = useRef<HTMLDivElement>(null);
  const mobileScrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const mobileInputRef = useRef<HTMLTextAreaElement>(null);
  const atBottomRef = useRef(true);
  const nextIdRef = useRef(2);
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const savedScrollYRef = useRef<number | null>(null);

  // 组件卸载时主动断流，避免浪费上游配额
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  // 路由切换时，移动端自动收起半屏抽屉，避免 body scroll lock 残留
  useEffect(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      onOpenChange(false);
    }
  }, [pathname, onOpenChange]);

  // 子页按 Esc 快速收起客服面板（首页由 HomeShowcase 统一按弹窗优先级处理）
  useEffect(() => {
    if (isHome || !open) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.code === 'Escape') {
        e.preventDefault();
        onOpenChange(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isHome, open, onOpenChange]);

  // Mobile (<1024px): lock body scroll when half-screen sheet opens and restore exact scrollY on close
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const isMobile = window.innerWidth < 1024;
    if (open && isMobile) {
      const y = window.scrollY;
      savedScrollYRef.current = y;
      document.body.style.overflow = 'hidden';
      document.body.style.position = 'fixed';
      document.body.style.top = `-${y}px`;
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.width = '100%';
      return () => {
        const restoreY = savedScrollYRef.current ?? 0;
        document.body.style.overflow = '';
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.width = '';
        savedScrollYRef.current = null;
        window.scrollTo({ top: restoreY, behavior: 'instant' });
      };
    }
    return undefined;
  }, [open]);

  // 自动滚动到底部
  useEffect(() => {
    if (!open || !atBottomRef.current) return;
    requestAnimationFrame(() => {
      if (window.innerWidth >= 1024) {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
      } else {
        mobileScrollRef.current?.scrollTo({
          top: mobileScrollRef.current.scrollHeight,
        });
      }
    });
  }, [open, messages, loading, error]);

  // 桌面端打开自动聚焦输入框
  useEffect(() => {
    if (open && typeof window !== 'undefined' && window.innerWidth >= 1024) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  // 文本域自适应高度
  useEffect(() => {
    for (const el of [inputRef.current, mobileInputRef.current]) {
      if (!el) continue;
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 88)}px`;
    }
  }, [input]);

  const stopStreaming = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    requestIdRef.current++;
    setLoading(false);
  };

  const clearConversation = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    requestIdRef.current++;
    setMessages([GREETING]);
    setError(null);
    setLoading(false);
  };

  const sendMessage = async (rawText?: string) => {
    const text = (rawText ?? input).trim();
    if (!text || loading) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const myId = ++requestIdRef.current;
    const userMsg: ChatMessage = {
      id: nextIdRef.current++,
      role: 'user',
      content: text,
    };
    const botPlaceholder: ChatMessage = {
      id: nextIdRef.current++,
      role: 'assistant',
      content: '',
    };

    const withUser = [...messages, userMsg];
    setMessages([...withUser, botPlaceholder]);
    setInput('');
    setError(null);
    setLoading(true);
    atBottomRef.current = true;

    const appendChunk = (chunk: string) => {
      if (myId !== requestIdRef.current) return;
      setMessages((prev) => {
        const last = prev[prev.length - 1];
        if (!last || last.role !== 'assistant') return prev;
        return [...prev.slice(0, -1), { ...last, content: last.content + chunk }];
      });
    };

    try {
      const payloadMessages = withUser
        .slice(1)
        .map(({ role, content }) => ({ role, content }));

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: payloadMessages }),
        signal: controller.signal,
      });
      if (myId !== requestIdRef.current) return;

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        setError(data?.error || '客服暂时联系不上，请稍后再试');
        return;
      }

      const reader = res.body?.getReader();
      if (!reader) throw new Error('无法读取响应流');

      const decoder = new TextDecoder();
      let buffer = '';
      let received = '';
      let finished = false;
      let failure: string | null = null;

      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (myId !== requestIdRef.current) {
          reader.cancel().catch(() => {});
          return;
        }
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const ev of events) {
          const line = ev.split('\n').find((l) => l.startsWith('data:'));
          if (!line) continue;
          let payload: { t?: string; e?: string; done?: boolean };
          try {
            payload = JSON.parse(line.slice(5).trim());
          } catch {
            continue;
          }
          if (payload.t) {
            received += payload.t;
            appendChunk(payload.t);
          } else if (payload.e) {
            failure = payload.e;
          } else if (payload.done) {
            finished = true;
          }
        }
      }

      if (myId !== requestIdRef.current) return;
      if (failure) setError(failure);
      else if (!received) setError('客服没有返回内容，请再问一次');
      else if (!finished) setError('回答好像没说完，请再问一次');
    } catch (err) {
      if (myId !== requestIdRef.current) return;
      if (err instanceof Error && err.name === 'AbortError') return;
      setError('网络异常，请稍后再试');
    } finally {
      if (myId === requestIdRef.current) {
        setLoading(false);
        abortRef.current = null;
      }
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      e.key === 'Enter' &&
      !e.shiftKey &&
      !e.nativeEvent.isComposing &&
      e.keyCode !== 229
    ) {
      e.preventDefault();
      sendMessage();
    }
  };

  const messageRecommendations = useMemo(() => {
    const map = new Map<number, Tool[]>();
    for (const msg of messages) {
      if (msg.role === 'assistant' && msg.content) {
        const recs = extractRecommendedTools(msg.content);
        if (recs.length > 0) map.set(msg.id, recs);
      }
    }
    return map;
  }, [messages]);

  const showQuickPrompts = messages.length === 1 && !loading;

  const renderMessagesList = (refObj: React.RefObject<HTMLDivElement>) => (
    <div
      ref={refObj}
      onScroll={(e) => {
        const el = e.currentTarget;
        atBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
      }}
      className="flex-1 overflow-y-auto px-4 py-3.5 space-y-3"
      role="log"
      aria-live="polite"
      aria-label="客服对话内容"
    >
      {messages.map((msg) => {
        if (msg.role === 'assistant' && msg.content === '' && loading) {
          return null;
        }
        const recs = messageRecommendations.get(msg.id);
        return (
          <div
            key={msg.id}
            className={`flex flex-col gap-2 ${
              msg.role === 'user' ? 'items-end' : 'items-start'
            }`}
          >
            {msg.content && (
              <div
                className="max-w-[88%] px-3.5 py-2.5 text-[13px] leading-relaxed rounded-2xl whitespace-pre-wrap break-words select-text"
                data-home-text-selectable="true"
                style={
                  msg.role === 'user'
                    ? {
                        backgroundColor: 'var(--home-btn-primary-bg)',
                        color: 'var(--home-btn-primary-fg)',
                        borderBottomRightRadius: '6px',
                      }
                    : {
                        backgroundColor: 'var(--home-input-bg)',
                        border: '1px solid var(--home-border-subtle)',
                        color: 'var(--home-text-primary)',
                        borderBottomLeftRadius: '6px',
                      }
                }
              >
                {msg.content}
              </div>
            )}

            {recs && recs.length > 0 && (
              <div className="w-full space-y-1.5">
                {recs.map((tool) => {
                  const Icon = getHomeToolLucideIcon(tool);
                  const meta = getHomeToolMeta(tool);
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => {
                        onSelectTool(tool);
                        if (window.innerWidth < 1024) onOpenChange(false);
                      }}
                      data-testid={`home-assistant-rec-${tool.id}`}
                      className="w-full min-h-[44px] flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-left transition-all duration-150 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--home-input-bg)',
                        border: '1px solid var(--home-tag-border)',
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: 'var(--home-tag-bg)',
                            color: 'var(--home-accent-ink)',
                          }}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div
                            className="text-xs font-semibold truncate"
                            style={{ color: 'var(--home-text-primary)' }}
                          >
                            {tool.name}
                          </div>
                          <div
                            className="text-[11px] truncate"
                            style={{ color: 'var(--home-text-secondary)' }}
                          >
                            {meta.shortDesc}
                          </div>
                        </div>
                      </div>
                      <ArrowUpRight
                        className="w-3.5 h-3.5 shrink-0"
                        style={{ color: 'var(--home-accent-ink)' }}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}

      {loading && messages[messages.length - 1]?.content === '' && (
        <div className="flex justify-start">
          <ThinkingTimer />
        </div>
      )}

      {error && (
        <div className="flex justify-start">
          <div
            className="max-w-[88%] px-3.5 py-2 text-xs rounded-2xl"
            style={{
              backgroundColor: 'var(--home-error-bg)',
              border: '1px solid var(--home-error-border)',
              color: 'var(--home-error-ink)',
              borderBottomLeftRadius: '6px',
            }}
          >
            {error}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Desktop (>=1024px): Bottom-Right Frosted-Glass Trigger (z-40) & Panel (z-[95]) */}
      <div
        className={`hidden lg:block fixed bottom-6 right-6 ${open ? 'z-[95]' : 'z-40'}`}
        style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
        data-testid="home-glass-assistant"
      >
        <AnimatePresence>
          {!open ? (
            <motion.button
              key="assistant-trigger"
              type="button"
              initial={{ opacity: 0, scale: 0.94 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={{ duration: 0.12 }}
              onClick={() => onOpenChange(true)}
              aria-label="打开在线客服"
              data-testid="home-assistant-trigger"
              className="home-glass-surface group flex items-center gap-2 px-3.5 py-2.5 rounded-full transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
            >
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--home-tag-bg)',
                  color: 'var(--home-accent-ink)',
                }}
              >
                <MessageCircle className="w-4 h-4" strokeWidth={1.9} />
              </span>
              <span
                className="text-xs font-semibold pr-1"
                style={{ color: 'var(--home-text-primary)' }}
              >
                AI 助手
              </span>
            </motion.button>
          ) : (
            <motion.section
              key="assistant-panel"
              initial={{ opacity: 0, y: 14, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              aria-label="9943 在线客服面板"
              data-testid="home-assistant-panel"
              className="home-glass-surface w-[372px] h-[510px] rounded-[24px] flex flex-col overflow-hidden"
            >
              <div
                className="flex items-center justify-between px-4 py-3.5 border-b shrink-0"
                style={{ borderColor: 'var(--home-divider)' }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: 'var(--home-accent)' }}
                  />
                  <div className="min-w-0">
                    <div
                      className="text-xs font-bold truncate"
                      style={{ color: 'var(--home-text-primary)' }}
                    >
                      9943 智能客服
                    </div>
                    <div
                      className="text-[11px] truncate"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      工具用法与站内答疑
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={clearConversation}
                    aria-label="清空对话"
                    title="清空对话"
                    data-testid="home-assistant-clear"
                    className="px-2.5 h-8 rounded-full text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
                    style={{
                      color: 'var(--home-text-secondary)',
                      backgroundColor: 'var(--home-chip-muted-bg)',
                    }}
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>清空</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    aria-label="收起在线客服"
                    data-testid="home-assistant-close"
                    className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer"
                    style={{
                      color: 'var(--home-text-secondary)',
                      backgroundColor: 'var(--home-chip-muted-bg)',
                    }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {renderMessagesList(scrollRef)}

              {showQuickPrompts && (
                <div className="px-3.5 pb-2 flex flex-wrap gap-1.5 shrink-0">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer"
                      style={{
                        backgroundColor: 'var(--home-tag-bg)',
                        color: 'var(--home-tag-ink)',
                        border: '1px solid var(--home-tag-border)',
                      }}
                    >
                      <Sparkles className="w-2.5 h-2.5 shrink-0" />
                      <span>{q}</span>
                    </button>
                  ))}
                </div>
              )}

              <div
                className="p-3 border-t flex items-end gap-2 shrink-0"
                style={{ borderColor: 'var(--home-divider)' }}
              >
                <div
                  className="home-focus-shell flex-1 min-w-0 flex items-center px-3 py-2 rounded-xl"
                  data-testid="home-assistant-input-shell"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                  }}
                >
                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value.slice(0, MAX_INPUT))}
                    onKeyDown={handleKeyDown}
                    placeholder="问点什么…（Enter 发送，Shift+Enter 换行）"
                    data-testid="home-assistant-input"
                    className="home-focus-inner w-full min-w-0 resize-none max-h-[88px] bg-transparent text-[13px] leading-snug"
                    style={{ color: 'var(--home-text-primary)' }}
                  />
                </div>
                {loading ? (
                  <button
                    type="button"
                    onClick={stopStreaming}
                    aria-label="停止回答"
                    title="停止回答"
                    data-testid="home-assistant-stop"
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-opacity cursor-pointer"
                    style={{
                      backgroundColor: 'var(--home-chip-muted-bg)',
                      color: 'var(--home-text-primary)',
                      border: '1px solid var(--home-border-strong)',
                    }}
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => sendMessage()}
                    disabled={!input.trim()}
                    aria-label="发送消息"
                    data-testid="home-assistant-send"
                    className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    style={{
                      backgroundColor: 'var(--home-btn-primary-bg)',
                      color: 'var(--home-btn-primary-fg)',
                    }}
                  >
                    <Send className="w-4 h-4" />
                  </button>
                )}
              </div>
            </motion.section>
          )}
        </AnimatePresence>
      </div>

      {/* Mobile (<1024px) Subpages Only: Bottom-Right Frosted-Glass Floating Trigger
       * Strictly occupies bottom 1.5rem + 3rem (48px) so page FABs at bottom: calc(6rem + safe-area) remain clear */}
      {!isHome && !open && (
        <button
          type="button"
          onClick={() => onOpenChange(true)}
          aria-label="打开在线客服"
          data-testid="site-assistant-mobile-trigger"
          className="lg:hidden fixed right-5 z-40 home-glass-surface h-12 px-3.5 rounded-full flex items-center gap-2 transition-transform active:scale-95 cursor-pointer"
          style={{
            bottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))',
          }}
        >
          <span
            className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--home-tag-bg)',
              color: 'var(--home-accent-ink)',
            }}
          >
            <MessageCircle className="w-4 h-4" strokeWidth={1.9} />
          </span>
          <span
            className="text-xs font-semibold pr-0.5"
            style={{ color: 'var(--home-text-primary)' }}
          >
            AI 助手
          </span>
        </button>
      )}

      {/* Mobile (<1024px): Half-Screen Frosted Glass Sheet (Homepage Dock or Subpage Trigger) */}
      <AnimatePresence>
        {open && (
          <div
            className="lg:hidden fixed inset-0 z-[95] flex flex-col justify-end"
            data-testid="home-assistant-sheet-wrapper"
          >
            <motion.div
              key="mobile-sheet-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => onOpenChange(false)}
              className="absolute inset-0 backdrop-blur-sm"
              style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
              aria-hidden="true"
              data-testid="home-assistant-sheet-backdrop"
            />
            <motion.section
              key="mobile-sheet-panel"
              role="dialog"
              aria-modal="true"
              aria-label="9943 在线客服抽屉"
              data-testid="home-assistant-sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="home-glass-surface relative z-10 w-full h-[64vh] max-h-[540px] rounded-t-[26px] flex flex-col overflow-hidden"
              style={{
                paddingBottom: 'env(safe-area-inset-bottom)',
              }}
            >
              <div className="flex justify-center pt-2.5 pb-1 shrink-0">
                <span
                  className="w-10 h-1 rounded-full opacity-45"
                  style={{ backgroundColor: 'var(--home-text-secondary)' }}
                />
              </div>

              <div
                className="flex items-center justify-between px-4 py-2.5 border-b shrink-0"
                style={{ borderColor: 'var(--home-divider)' }}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: 'var(--home-accent)' }}
                  />
                  <div className="min-w-0">
                    <div
                      className="text-sm font-bold truncate"
                      style={{ color: 'var(--home-text-primary)' }}
                    >
                      9943 智能客服
                    </div>
                    <div
                      className="text-[11px] truncate"
                      style={{ color: 'var(--home-text-secondary)' }}
                    >
                      工具用法与站内答疑
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={clearConversation}
                    aria-label="清空对话"
                    data-testid="home-assistant-sheet-clear"
                    className="min-h-[40px] px-3 rounded-full text-xs font-medium flex items-center gap-1 cursor-pointer"
                    style={{
                      color: 'var(--home-text-secondary)',
                      backgroundColor: 'var(--home-chip-muted-bg)',
                    }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>清空</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenChange(false)}
                    aria-label="关闭客服抽屉"
                    data-testid="home-assistant-sheet-close"
                    className="w-11 h-11 rounded-full flex items-center justify-center cursor-pointer"
                    style={{
                      color: 'var(--home-text-primary)',
                      backgroundColor: 'var(--home-chip-muted-bg)',
                    }}
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {renderMessagesList(mobileScrollRef)}

              {showQuickPrompts && (
                <div className="px-3.5 pb-2 flex gap-1.5 overflow-x-auto home-no-scrollbar shrink-0">
                  {QUICK_PROMPTS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer"
                      style={{
                        backgroundColor: 'var(--home-tag-bg)',
                        color: 'var(--home-tag-ink)',
                        border: '1px solid var(--home-tag-border)',
                      }}
                    >
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span>{q}</span>
                    </button>
                  ))}
                </div>
              )}

              <div
                className="p-3 border-t flex items-end gap-2 shrink-0"
                style={{ borderColor: 'var(--home-divider)' }}
              >
                <div
                  className="home-focus-shell flex-1 min-w-0 flex items-center min-h-[44px] px-3.5 py-2 rounded-xl"
                  data-testid="home-assistant-sheet-input-shell"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                  }}
                >
                  <textarea
                    ref={mobileInputRef}
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value.slice(0, MAX_INPUT))}
                    onKeyDown={handleKeyDown}
                    placeholder="问点什么…"
                    data-testid="home-assistant-sheet-input"
                    className="home-focus-inner w-full min-w-0 resize-none max-h-[88px] bg-transparent text-[16px] leading-snug"
                    style={{ color: 'var(--home-text-primary)' }}
                  />
                </div>
                {loading ? (
                  <button
                    type="button"
                    onClick={stopStreaming}
                    aria-label="停止回答"
                    data-testid="home-assistant-sheet-stop"
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--home-chip-muted-bg)',
                      color: 'var(--home-text-primary)',
                      border: '1px solid var(--home-border-strong)',
                    }}
                  >
                    <Square className="w-4 h-4 fill-current" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => sendMessage()}
                    disabled={!input.trim()}
                    aria-label="发送消息"
                    data-testid="home-assistant-sheet-send"
                    className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                    style={{
                      backgroundColor: 'var(--home-btn-primary-bg)',
                      color: 'var(--home-btn-primary-fg)',
                    }}
                  >
                    <Send className="w-4 h-4" />
                  </button>
                )}
              </div>
            </motion.section>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
