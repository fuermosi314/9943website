'use client';

import { useState, useEffect } from 'react';

const STEPS = [
  { title: '欢迎使用天机阁', desc: '3D 家居物品整理工具，帮你记录所有物品的存放位置' },
  { title: '添加家具', desc: '点击底部「+ 添加家具」按钮，选择家具类型放入房间' },
  { title: '管理物品', desc: '点击家具查看物品列表，长按（手机）或右键（电脑）编辑家具' },
  { title: '搜索 & 统计', desc: '左上角搜索物品快速定位，📊 查看资产统计' },
];

export default function FirstGuide() {
  const [step, setStep] = useState(0);
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('tianjige-guide-seen')) {
      setShow(true);
    }
  }, []);

  if (!show) return null;

  const isLast = step === STEPS.length - 1;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center backdrop-blur-sm p-4"
      style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
    >
      <div
        className="rounded-2xl max-w-sm w-full border shadow-2xl p-6 text-center"
        style={{ backgroundColor: 'var(--home-modal-bg)', borderColor: 'var(--home-border-strong)' }}
      >
        <div className="text-3xl mb-3">{['🏠', '🛋️', '📦', '🔍'][step]}</div>
        <h3 className="text-[var(--home-text-primary)] text-lg font-bold mb-2">{STEPS[step].title}</h3>
        <p className="text-[var(--home-text-secondary)] text-sm mb-6">{STEPS[step].desc}</p>
        <div className="flex gap-1.5 justify-center mb-4">
          {STEPS.map((_, i) => (
            <div
              key={i}
              className="w-2 h-2 rounded-full transition-colors"
              style={{
                backgroundColor: i === step ? 'var(--home-accent)' : 'var(--home-border-strong)',
              }}
            />
          ))}
        </div>
        <div className="flex gap-3">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep(s => s - 1)}
              className="flex-1 py-2 bg-[var(--home-chip-muted-bg)] border border-[var(--home-border-subtle)] text-[var(--home-text-primary)] hover:border-[var(--home-accent)] rounded-xl text-sm transition-colors cursor-pointer"
            >
              上一步
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (isLast) {
                localStorage.setItem('tianjige-guide-seen', '1');
                setShow(false);
              } else {
                setStep(s => s + 1);
              }
            }}
            className="flex-1 py-2 bg-[var(--home-btn-primary-bg)] text-[var(--home-btn-primary-fg)] hover:opacity-90 rounded-xl text-sm font-medium transition-opacity cursor-pointer"
          >
            {isLast ? '开始使用' : '下一步'}
          </button>
        </div>
      </div>
    </div>
  );
}
