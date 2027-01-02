'use client';

import { useState, useRef, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import ThoughtLine from '@/components/ui/ThoughtLine';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

// 开场白是本地写死的，不参与请求（下面 slice(1) 会把它排除）
const GREETING: Message = {
  role: 'assistant',
  content:
    '你好，我是 9943 小工具大全的客服。工具怎么用、数据存在哪、要不要注册这类问题都可以问我。',
};

const MAX_INPUT = 1000;

export default function ChatWidget() {
  const pathname = usePathname();
  // 正式首页使用双形态磨砂玻璃客服（HomeGlassAssistant），旧全局气泡仅在子工具页与反馈页展示
  if (pathname === '/') return null;
  return <ChatWidgetInner />;
}

function ChatWidgetInner() {
  const isLightHome = false;

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([GREETING]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const bubbleRef = useRef<HTMLButtonElement>(null);
  const atBottomRef = useRef(true);
  const requestIdRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (open && atBottomRef.current) {
      scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
    }
  }, [messages, loading, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  }, [input]);

  const close = () => {
    setOpen(false);
    requestAnimationFrame(() => bubbleRef.current?.focus());
  };

  const clear = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    requestIdRef.current++;
    setMessages([GREETING]);
    setError(null);
    setLoading(false);
  };

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const myId = ++requestIdRef.current;
    const withUser: Message[] = [...messages, { role: 'user', content: text }];
    setMessages([...withUser, { role: 'assistant', content: '' }]);
    setInput('');
    setError(null);
    setLoading(true);

    const append = (chunk: string) => {
      if (myId !== requestIdRef.current) return;
      setMessages(prev => {
        const last = prev[prev.length - 1];
        if (!last || last.role !== 'assistant') return prev;
        return [...prev.slice(0, -1), { ...last, content: last.content + chunk }];
      });
    };

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: withUser.slice(1) }),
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
          const line = ev.split('\n').find(l => l.startsWith('data:'));
          if (!line) continue;
          let payload: { t?: string; e?: string; done?: boolean };
          try {
            payload = JSON.parse(line.slice(5).trim());
          } catch {
            continue;
          }
          if (payload.t) {
            received += payload.t;
            append(payload.t);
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
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send();
    }
  };

  if (!open) {
    return (
      <button
        ref={bubbleRef}
        onClick={() => setOpen(true)}
        aria-label="打开在线客服"
        className={`fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full hover:scale-105 transition-all flex items-center justify-center ${
          isLightHome
            ? 'bg-gradient-to-br from-[#38bdf8] to-[#0ea5e9] border border-white/80 shadow-[0_12px_30px_rgba(14,165,233,0.34),inset_0_1px_0_rgba(255,255,255,0.6)] hover:shadow-[0_16px_36px_rgba(14,165,233,0.45)]'
            : 'bg-gradient-to-br from-[#fb6400] to-[#ff8c00] shadow-2xl shadow-[#fb6400]/30 hover:shadow-[#fb6400]/50'
        }`}
        style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        <svg className="w-6 h-6 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
          />
        </svg>
      </button>
    );
  }

  return (
    <div
      className={`fixed bottom-6 right-6 z-[95] flex flex-col w-[min(370px,calc(100vw-2rem))] h-[min(560px,calc(100vh-6rem))] rounded-2xl overflow-hidden border backdrop-blur-xl animate-slide-up ${
        isLightHome
          ? 'border-white/90 bg-white/88 shadow-[0_24px_60px_rgba(14,165,233,0.22),0_4px_16px_rgba(15,23,42,0.08)]'
          : 'border-white/10 bg-[#12122a]/95 shadow-2xl'
      }`}
      style={{ marginBottom: 'env(safe-area-inset-bottom, 0px)' }}
      data-chat-theme={isLightHome ? 'light' : 'dark'}
    >
      {/* Header */}
      <div
        className={`flex items-center justify-between px-4 py-3 border-b shrink-0 ${
          isLightHome ? 'border-sky-100 bg-sky-50/50' : 'border-white/10'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isLightHome ? 'bg-[#0ea5e9]' : 'bg-green-400'
            }`}
          />
          <h2
            className={`font-bold text-sm truncate ${
              isLightHome ? 'text-[#0f172a]' : 'text-white'
            }`}
          >
            在线客服
          </h2>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            onClick={clear}
            className={`px-2 py-1 text-xs rounded-lg transition-colors ${
              isLightHome
                ? 'text-[#475569] hover:text-[#0f172a] hover:bg-sky-100/70'
                : 'text-white/40 hover:text-white hover:bg-white/10'
            }`}
            title="清空对话"
          >
            清空
          </button>
          <button
            onClick={close}
            aria-label="关闭客服"
            className={`w-8 h-8 flex items-center justify-center rounded-lg transition-colors text-lg ${
              isLightHome
                ? 'text-[#475569] hover:text-[#0f172a] hover:bg-sky-100/70'
                : 'text-white/50 hover:text-white hover:bg-white/10'
            }`}
          >
            &times;
          </button>
        </div>
      </div>

      {/* Messages */}
      <div
        ref={scrollRef}
        onScroll={e => {
          const el = e.currentTarget;
          atBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
        }}
        role="log"
        aria-live="polite"
        aria-label="对话内容"
        className="flex-1 overflow-y-auto px-4 py-4 space-y-3"
      >
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div
              className={`max-w-[85%] px-3 py-2 text-sm leading-relaxed whitespace-pre-wrap break-words ${
                m.role === 'user'
                  ? isLightHome
                    ? 'bg-gradient-to-br from-[#38bdf8] to-[#0ea5e9] text-white rounded-2xl rounded-tr-sm shadow-[0_6px_16px_rgba(14,165,233,0.24)]'
                    : 'bg-[#fb6400] text-white rounded-2xl rounded-tr-sm'
                  : isLightHome
                    ? 'bg-sky-50/90 text-[#0f172a] border border-sky-100 rounded-2xl rounded-tl-sm'
                    : 'bg-white/[0.07] text-white/85 rounded-2xl rounded-tl-sm'
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}

        {/* 接入 ThoughtLine 实时思考计时条 */}
        {loading && messages[messages.length - 1]?.content === '' && (
          <div className="flex justify-start">
            <ThoughtLine label="正在思考并检索工具信息…" theme={isLightHome ? 'light' : 'dark'} />
          </div>
        )}

        {error && (
          <div className="flex justify-start">
            <div
              className={`max-w-[85%] px-3 py-2 text-xs rounded-2xl rounded-tl-sm border ${
                isLightHome
                  ? 'bg-red-50 text-red-600 border-red-200'
                  : 'bg-red-500/15 text-red-300 border-red-500/20'
              }`}
            >
              {error}
            </div>
          </div>
        )}
      </div>

      {/* Input */}
      <div
        className={`border-t p-3 shrink-0 ${
          isLightHome ? 'border-sky-100 bg-white/70' : 'border-white/10'
        }`}
      >
        <div className="flex items-end gap-2">
          <textarea
            ref={inputRef}
            value={input}
            onChange={e => setInput(e.target.value.slice(0, MAX_INPUT))}
            onKeyDown={handleKeyDown}
            rows={1}
            placeholder="问点什么…（Enter 发送，Shift+Enter 换行）"
            className={`flex-1 resize-none max-h-24 px-3 py-2 rounded-xl border text-base focus:outline-none focus:ring-2 ${
              isLightHome
                ? 'bg-white border-sky-200 text-[#0f172a] placeholder:text-slate-400 focus:border-[#0ea5e9] focus:ring-sky-300/30'
                : 'bg-white/[0.06] border-white/10 text-white placeholder:text-white/30 focus:border-[#fb6400]/60 focus:ring-[#fb6400]/20'
            }`}
          />
          <button
            onClick={send}
            disabled={loading || !input.trim()}
            aria-label="发送"
            className={`shrink-0 w-10 h-10 rounded-xl disabled:opacity-30 disabled:cursor-not-allowed text-white flex items-center justify-center transition-colors ${
              isLightHome
                ? 'bg-[#0ea5e9] hover:bg-[#0284c7]'
                : 'bg-[#fb6400] hover:bg-[#e55a00]'
            }`}
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
