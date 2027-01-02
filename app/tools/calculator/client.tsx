'use client';
import { useToolHistory } from '@/lib/useToolHistory';

import { useState, useCallback, useMemo } from 'react';
import { Calculator, HelpCircle, X } from 'lucide-react';
import ToolShell from '@/components/ToolShell';

type CalcMode = 'standard' | 'scientific' | 'programmer' | 'date';
type Base = 2 | 8 | 10 | 16;

export default function CalculatorPage() {
  useToolHistory('calculator');
  const [mode, setMode] = useState<CalcMode>('standard');

  // Standard / Scientific state
  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  const [prevValue, setPrevValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [isRadian, setIsRadian] = useState(true);

  // Programmer state
  const [progValue, setProgValue] = useState(0);
  const [progBase, setProgBase] = useState<Base>(10);
  const [progDisplay, setProgDisplay] = useState('0');
  const [progOperator, setProgOperator] = useState<string | null>(null);
  const [progPrevValue, setProgPrevValue] = useState<number | null>(null);
  const [progWaiting, setProgWaiting] = useState(false);

  // Date state
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Help state
  const [showHelp, setShowHelp] = useState(false);

  // ---- Standard / Scientific helpers ----
  const inputDigit = useCallback((digit: string) => {
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      setDisplay(display === '0' ? digit : display + digit);
    }
  }, [display, waitingForOperand]);

  const inputDot = useCallback(() => {
    if (waitingForOperand) {
      setDisplay('0.');
      setWaitingForOperand(false);
      return;
    }
    if (!display.includes('.')) {
      setDisplay(display + '.');
    }
  }, [display, waitingForOperand]);

  const clearAll = useCallback(() => {
    setDisplay('0');
    setExpression('');
    setPrevValue(null);
    setOperator(null);
    setWaitingForOperand(false);
  }, []);

  const backspace = useCallback(() => {
    if (waitingForOperand) return;
    setDisplay(display.length > 1 ? display.slice(0, -1) : '0');
  }, [display, waitingForOperand]);

  const toggleSign = useCallback(() => {
    const val = parseFloat(display);
    setDisplay(String(-val));
  }, [display]);

  const inputPercent = useCallback(() => {
    const val = parseFloat(display);
    setDisplay(String(val / 100));
  }, [display]);

  const calculate = useCallback((left: number, right: number, op: string): number => {
    switch (op) {
      case '+': return left + right;
      case '-': return left - right;
      case '×': return left * right;
      case '÷': return right !== 0 ? left / right : NaN;
      default: return right;
    }
  }, []);

  const handleOperator = useCallback((nextOp: string) => {
    const current = parseFloat(display);

    if (prevValue !== null && operator && !waitingForOperand) {
      const result = calculate(prevValue, current, operator);
      if (isNaN(result) || !isFinite(result)) {
        setDisplay('Error');
        setExpression('');
        setPrevValue(null);
        setOperator(null);
        setWaitingForOperand(true);
        return;
      }
      const resultStr = String(parseFloat(result.toPrecision(12)));
      setDisplay(resultStr);
      setPrevValue(result);
      setExpression(`${resultStr} ${nextOp}`);
    } else {
      setPrevValue(current);
      setExpression(`${display} ${nextOp}`);
    }

    setOperator(nextOp);
    setWaitingForOperand(true);
  }, [display, prevValue, operator, waitingForOperand, calculate]);

  const handleEquals = useCallback(() => {
    if (prevValue === null || operator === null) return;
    const current = parseFloat(display);
    const result = calculate(prevValue, current, operator);

    if (isNaN(result) || !isFinite(result)) {
      setDisplay('Error');
      setExpression('');
      setPrevValue(null);
      setOperator(null);
      setWaitingForOperand(true);
      return;
    }

    const resultStr = String(parseFloat(result.toPrecision(12)));
    setExpression(`${prevValue} ${operator} ${current} =`);
    setDisplay(resultStr);
    setPrevValue(null);
    setOperator(null);
    setWaitingForOperand(true);
  }, [display, prevValue, operator, calculate]);

  // Scientific functions
  const toRad = useCallback((v: number) => (isRadian ? v : (v * Math.PI) / 180), [isRadian]);
  const fromRad = useCallback((v: number) => (isRadian ? v : (v * 180) / Math.PI), [isRadian]);

  const applySciFunc = useCallback((func: string) => {
    const val = parseFloat(display);
    let result: number;
    switch (func) {
      case 'sin': result = Math.sin(toRad(val)); break;
      case 'cos': result = Math.cos(toRad(val)); break;
      case 'tan': result = Math.tan(toRad(val)); break;
      case 'log': result = Math.log10(val); break;
      case 'ln': result = Math.log(val); break;
      case 'x²': result = val * val; break;
      case 'x³': result = val * val * val; break;
      case '√': result = Math.sqrt(val); break;
      case '∛': result = Math.cbrt(val); break;
      case 'π': result = Math.PI; break;
      case 'e': result = Math.E; break;
      case '1/x': result = 1 / val; break;
      case 'n!': {
        if (val < 0 || val !== Math.floor(val) || val > 170) { setDisplay('Error'); setWaitingForOperand(true); return; }
        result = 1;
        for (let i = 2; i <= val; i++) result *= i;
        break;
      }
      default: result = val;
    }
    if (isNaN(result) || !isFinite(result)) {
      setDisplay('Error');
    } else {
      setDisplay(String(parseFloat(result.toPrecision(12))));
    }
    setWaitingForOperand(true);
  }, [display, toRad]);

  const handlePowerN = useCallback(() => {
    handleOperator('xⁿ');
  }, [handleOperator]);

  const handleEqualsWithPower = useCallback(() => {
    if (prevValue === null || operator === null) return;
    const current = parseFloat(display);
    let result: number;
    if (operator === 'xⁿ') {
      result = Math.pow(prevValue, current);
    } else {
      result = calculate(prevValue, current, operator);
    }
    if (isNaN(result) || !isFinite(result)) {
      setDisplay('Error');
      setExpression('');
    } else {
      const resultStr = String(parseFloat(result.toPrecision(12)));
      setExpression(`${prevValue} ${operator === 'xⁿ' ? '^' : operator} ${current} =`);
      setDisplay(resultStr);
    }
    setPrevValue(null);
    setOperator(null);
    setWaitingForOperand(true);
  }, [display, prevValue, operator, calculate]);

  // ---- Programmer mode ----
  const parseProgInput = useCallback((val: string, base: Base): number => {
    try {
      if (base === 16) return parseInt(val, 16);
      if (base === 8) return parseInt(val, 8);
      if (base === 2) return parseInt(val, 2);
      return parseInt(val, 10);
    } catch {
      return 0;
    }
  }, []);

  const formatProgValue = useCallback((val: number, base: Base): string => {
    if (isNaN(val)) return 'Error';
    const unsigned = val >>> 0;
    switch (base) {
      case 2: return unsigned.toString(2);
      case 8: return unsigned.toString(8);
      case 10: return String(val);
      case 16: return unsigned.toString(16).toUpperCase();
      default: return String(val);
    }
  }, []);

  const progInputDigit = useCallback((digit: string) => {
    if (progWaiting) {
      setProgDisplay(digit);
      setProgWaiting(false);
    } else {
      setProgDisplay(progDisplay === '0' ? digit : progDisplay + digit);
    }
  }, [progDisplay, progWaiting]);

  const progClear = useCallback(() => {
    setProgDisplay('0');
    setProgValue(0);
    setProgPrevValue(null);
    setProgOperator(null);
    setProgWaiting(false);
  }, []);

  const progBackspace = useCallback(() => {
    if (progWaiting) return;
    setProgDisplay(progDisplay.length > 1 ? progDisplay.slice(0, -1) : '0');
  }, [progDisplay, progWaiting]);

  const progCalculate = useCallback((left: number, right: number, op: string): number => {
    switch (op) {
      case '+': return (left + right) | 0;
      case '-': return (left - right) | 0;
      case '×': return (left * right) | 0;
      case '÷': return right !== 0 ? (left / right) | 0 : 0;
      case 'AND': return (left & right) | 0;
      case 'OR': return (left | right) | 0;
      case 'XOR': return (left ^ right) | 0;
      case '<<': return (left << (right % 32)) | 0;
      case '>>': return (left >>> (right % 32)) | 0;
      default: return right;
    }
  }, []);

  const handleProgOperator = useCallback((op: string) => {
    const current = parseProgInput(progDisplay, progBase);

    if (progPrevValue !== null && progOperator && !progWaiting) {
      const result = progCalculate(progPrevValue, current, progOperator);
      setProgDisplay(formatProgValue(result, progBase));
      setProgValue(result);
      setProgPrevValue(result);
    } else {
      setProgPrevValue(current);
      setProgValue(current);
    }

    setProgOperator(op);
    setProgWaiting(true);
  }, [progDisplay, progBase, progPrevValue, progOperator, progWaiting, parseProgInput, formatProgValue, progCalculate]);

  const handleProgEquals = useCallback(() => {
    if (progPrevValue === null || progOperator === null) return;
    const current = parseProgInput(progDisplay, progBase);
    const result = progCalculate(progPrevValue, current, progOperator);
    setProgDisplay(formatProgValue(result, progBase));
    setProgValue(result);
    setProgPrevValue(null);
    setProgOperator(null);
    setProgWaiting(true);
  }, [progDisplay, progBase, progPrevValue, progOperator, parseProgInput, formatProgValue, progCalculate]);

  const handleProgNOT = useCallback(() => {
    const current = parseProgInput(progDisplay, progBase);
    const result = ~current;
    setProgDisplay(formatProgValue(result, progBase));
    setProgValue(result);
    setProgWaiting(true);
  }, [progDisplay, progBase, parseProgInput, formatProgValue]);

  const progValueDisplay = useMemo(() => {
    // 从当前输入实时计算各进制值
    const val = parseProgInput(progDisplay, progBase);
    const unsigned = isNaN(val) ? 0 : val >>> 0;
    return {
      bin: unsigned.toString(2),
      oct: unsigned.toString(8),
      dec: String(isNaN(val) ? 0 : val),
      hex: unsigned.toString(16).toUpperCase(),
    };
  }, [progDisplay, progBase, parseProgInput]);

  const switchBase = useCallback((newBase: Base) => {
    const current = parseProgInput(progDisplay, progBase);
    setProgBase(newBase);
    setProgDisplay(formatProgValue(current, newBase));
  }, [progDisplay, progBase, parseProgInput, formatProgValue]);

  // Helper: which digit keys are available in current base
  const isDigitEnabled = useCallback((d: number) => d < progBase, [progBase]);

  // ---- Date mode ----
  const dateDiff = useMemo(() => {
    if (!dateFrom || !dateTo) return null;
    const from = new Date(dateFrom);
    const to = new Date(dateTo);
    if (isNaN(from.getTime()) || isNaN(to.getTime())) return null;

    const diffMs = Math.abs(to.getTime() - from.getTime());
    const totalDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    let earlier = from < to ? from : to;
    let later = from < to ? to : from;
    let years = later.getFullYear() - earlier.getFullYear();
    let months = later.getMonth() - earlier.getMonth();
    let days = later.getDate() - earlier.getDate();

    if (days < 0) {
      months--;
      const prevMonth = new Date(later.getFullYear(), later.getMonth(), 0);
      days += prevMonth.getDate();
    }
    if (months < 0) {
      years--;
      months += 12;
    }

    const totalWeeks = Math.floor(totalDays / 7);
    const totalHours = totalDays * 24;
    const totalMinutes = totalHours * 60;

    return { totalDays, totalWeeks, totalHours, totalMinutes, years, months, days };
  }, [dateFrom, dateTo]);

  // ---- Button components ----
  type ButtonTone = 'default' | 'op' | 'func' | 'hex' | 'primary';

  const getButtonStyle = (tone: ButtonTone): React.CSSProperties => {
    switch (tone) {
      case 'primary':
        return {
          backgroundColor: 'var(--home-btn-primary-bg)',
          color: 'var(--home-btn-primary-fg)',
          border: '1px solid transparent',
        };
      case 'op':
        return {
          backgroundColor: 'var(--home-tag-bg)',
          color: 'var(--home-accent-ink)',
          border: '1px solid var(--home-tag-border)',
        };
      case 'func':
        return {
          backgroundColor: 'var(--home-chip-muted-bg)',
          color: 'var(--home-text-primary)',
          border: '1px solid var(--home-border-subtle)',
        };
      case 'hex':
        return {
          backgroundColor: 'var(--home-tag-bg)',
          color: 'var(--home-tag-ink)',
          border: '1px solid var(--home-tag-border)',
        };
      default:
        return {
          backgroundColor: 'var(--home-input-bg)',
          color: 'var(--home-text-primary)',
          border: '1px solid var(--home-border-subtle)',
        };
    }
  };

  const CalcButton = ({
    label,
    onClick,
    tone = 'default',
    className = '',
    span = 1,
    disabled = false,
  }: {
    label: string;
    onClick: () => void;
    tone?: ButtonTone;
    className?: string;
    span?: number;
    disabled?: boolean;
  }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      style={getButtonStyle(tone)}
      className={`
        h-12 sm:h-14 rounded-xl text-sm sm:text-base font-semibold transition-all active:scale-95 cursor-pointer
        ${span === 2 ? 'col-span-2' : span === 4 ? 'col-span-4 w-full' : ''}
        ${disabled ? 'opacity-30 cursor-not-allowed' : ''}
        ${className}
      `}
    >
      {label}
    </button>
  );

  // Help data for each mode
  type HelpItem = { label: string; desc: string };
  const helpData: Record<CalcMode, { title: string; items: HelpItem[] }> = {
    standard: {
      title: '标准计算器',
      items: [
        { label: 'C', desc: '清除当前输入和计算' },
        { label: '±', desc: '正负号切换' },
        { label: '%', desc: '百分比（除以 100）' },
        { label: '÷ × - +', desc: '四则运算' },
        { label: '=', desc: '计算结果' },
        { label: '← 退格', desc: '删除最后一位数字' },
        { label: '.', desc: '输入小数点' },
      ],
    },
    scientific: {
      title: '科学计算器',
      items: [
        { label: 'sin / cos / tan', desc: '三角函数（弧度/角度取决于 RAD/DEG 设置）' },
        { label: 'π', desc: '圆周率常数 3.14159...' },
        { label: 'e', desc: '自然常数 2.71828...' },
        { label: 'log', desc: '以 10 为底的对数' },
        { label: 'ln', desc: '自然对数（以 e 为底）' },
        { label: 'x²', desc: '平方（x 的 2 次方）' },
        { label: 'x³', desc: '立方（x 的 3 次方）' },
        { label: 'xⁿ', desc: 'x 的 n 次方（先输 x，按 xⁿ，再输 n，按 =）' },
        { label: '√', desc: '平方根' },
        { label: '∛', desc: '立方根' },
        { label: '1/x', desc: '倒数' },
        { label: 'n!', desc: '阶乘（n × (n-1) × ... × 1）' },
        { label: 'RAD / DEG', desc: '角度模式切换：弧度 / 角度' },
      ],
    },
    programmer: {
      title: '程序员计算器',
      items: [
        { label: '二/八/十/十六进制', desc: '切换输入和显示的数字进制' },
        { label: 'AND', desc: '按位与（两位都为 1 才得 1）' },
        { label: 'OR', desc: '按位或（任一位为 1 就得 1）' },
        { label: 'XOR', desc: '按位异或（两位不同得 1）' },
        { label: 'NOT', desc: '按位取反（0 变 1，1 变 0）' },
        { label: '<<', desc: '左移（二进制位左移，相当于 ×2）' },
        { label: '>>', desc: '右移（二进制位右移，相当于 ÷2）' },
        { label: '多进制显示', desc: '同时显示当前值的二、八、十、十六进制' },
      ],
    },
    date: {
      title: '日期计算器',
      items: [
        { label: '起始日期', desc: '选择计算的起始日期' },
        { label: '结束日期', desc: '选择计算的结束日期' },
        { label: '天数', desc: '两个日期之间的总天数' },
        { label: '年/月/日', desc: '天数拆分为年、月、日的近似值' },
        { label: '总周数', desc: '总天数 ÷ 7' },
        { label: '总小时', desc: '总天数 × 24' },
        { label: '总分钟', desc: '总天数 × 24 × 60' },
      ],
    },
  };

  // Help button & modal
  const HelpButton = () => (
    <button
      type="button"
      onClick={() => setShowHelp(true)}
      aria-label="功能说明"
      title="功能说明"
      className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer"
      style={{
        backgroundColor: 'var(--home-chip-muted-bg)',
        color: 'var(--home-text-secondary)',
      }}
    >
      <HelpCircle className="w-4 h-4" />
    </button>
  );

  const HelpModal = () => {
    if (!showHelp) return null;
    const data = helpData[mode];
    return (
      <div
        className="fixed inset-0 z-[100] flex items-center justify-center backdrop-blur-sm p-4"
        style={{ backgroundColor: 'var(--home-modal-backdrop)' }}
        onClick={() => setShowHelp(false)}
      >
        <div
          className="backdrop-blur-2xl rounded-2xl w-full max-w-md max-h-[80vh] overflow-hidden"
          style={{
            background: 'var(--home-modal-bg)',
            border: '1px solid var(--home-glass-border)',
            boxShadow: 'var(--home-card-shadow-hover)',
            color: 'var(--home-text-primary)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <div
            className="flex items-center justify-between px-5 py-4 border-b"
            style={{ borderColor: 'var(--home-divider)' }}
          >
            <h3 className="font-bold text-base">{data.title} · 功能说明</h3>
            <button
              type="button"
              onClick={() => setShowHelp(false)}
              aria-label="关闭功能说明"
              className="w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer"
              style={{
                backgroundColor: 'var(--home-chip-muted-bg)',
                color: 'var(--home-text-secondary)',
              }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-5 overflow-y-auto max-h-[calc(80vh-64px)] space-y-2.5">
            {data.items.map((item, i) => (
              <div key={i} className="flex items-start gap-3">
                <code
                  className="shrink-0 px-2 py-0.5 rounded-md text-xs font-mono font-semibold min-w-[60px] text-center"
                  style={{
                    backgroundColor: 'var(--home-tag-bg)',
                    border: '1px solid var(--home-tag-border)',
                    color: 'var(--home-tag-ink)',
                  }}
                >
                  {item.label}
                </code>
                <span
                  className="text-sm leading-relaxed"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  {item.desc}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <ToolShell
      title="专业计算器"
      toolId="calculator"
      category="life"
      maxWidth="2xl"
      icon={
        <Calculator
          className="w-4 h-4"
          style={{ color: 'var(--home-accent-ink)' }}
          strokeWidth={2.1}
        />
      }
    >
      <div className="animate-fade-in">
        {/* Mode tabs */}
        <div className="glass-card p-2 mb-6">
          <div className="grid grid-cols-4 gap-1.5">
            {(['standard', 'scientific', 'programmer', 'date'] as CalcMode[]).map(
              (m) => {
                const active = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setMode(m)}
                    className="py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--home-btn-primary-bg)',
                            color: 'var(--home-btn-primary-fg)',
                          }
                        : {
                            backgroundColor: 'transparent',
                            color: 'var(--home-text-secondary)',
                          }
                    }
                  >
                    {m === 'standard'
                      ? '标准'
                      : m === 'scientific'
                        ? '科学'
                        : m === 'programmer'
                          ? '程序员'
                          : '日期'}
                  </button>
                );
              }
            )}
          </div>
        </div>

        {/* ========== Standard Mode ========== */}
        {mode === 'standard' && (
          <div className="glass-card p-4 sm:p-5">
            <div className="flex items-center justify-end mb-2">
              <HelpButton />
            </div>
            <div
              className="mb-4 text-right rounded-2xl px-4 py-3"
              style={{
                backgroundColor: 'var(--home-input-bg)',
                border: '1px solid var(--home-border-subtle)',
              }}
            >
              <div
                className="text-sm font-mono h-6 truncate"
                style={{ color: 'var(--home-text-secondary)' }}
              >
                {expression}
              </div>
              <div
                className="text-3xl sm:text-4xl font-semibold font-mono tabular-nums truncate"
                style={{ color: 'var(--home-text-primary)' }}
              >
                {display}
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <CalcButton label="C" onClick={clearAll} tone="func" />
              <CalcButton label="±" onClick={toggleSign} tone="func" />
              <CalcButton label="%" onClick={inputPercent} tone="func" />
              <CalcButton label="÷" onClick={() => handleOperator('÷')} tone="op" />

              <CalcButton label="7" onClick={() => inputDigit('7')} />
              <CalcButton label="8" onClick={() => inputDigit('8')} />
              <CalcButton label="9" onClick={() => inputDigit('9')} />
              <CalcButton label="×" onClick={() => handleOperator('×')} tone="op" />

              <CalcButton label="4" onClick={() => inputDigit('4')} />
              <CalcButton label="5" onClick={() => inputDigit('5')} />
              <CalcButton label="6" onClick={() => inputDigit('6')} />
              <CalcButton label="-" onClick={() => handleOperator('-')} tone="op" />

              <CalcButton label="1" onClick={() => inputDigit('1')} />
              <CalcButton label="2" onClick={() => inputDigit('2')} />
              <CalcButton label="3" onClick={() => inputDigit('3')} />
              <CalcButton label="+" onClick={() => handleOperator('+')} tone="op" />

              <CalcButton label="0" onClick={() => inputDigit('0')} span={2} />
              <CalcButton label="." onClick={inputDot} />
              <CalcButton label="=" onClick={handleEquals} tone="primary" />
            </div>

            <div className="mt-2">
              <CalcButton label="← 退格" onClick={backspace} span={4} tone="func" />
            </div>
          </div>
        )}

        {/* ========== Scientific Mode ========== */}
        {mode === 'scientific' && (
          <div className="glass-card p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <button
                type="button"
                onClick={() => setIsRadian(!isRadian)}
                className="px-3 py-1 rounded-lg text-xs font-mono font-semibold transition-colors cursor-pointer"
                style={{
                  backgroundColor: 'var(--home-tag-bg)',
                  border: '1px solid var(--home-tag-border)',
                  color: 'var(--home-tag-ink)',
                }}
              >
                {isRadian ? 'RAD' : 'DEG'}
              </button>
              <div
                className="text-sm font-mono truncate flex-1 text-right"
                style={{ color: 'var(--home-text-secondary)' }}
              >
                {expression}
              </div>
              <HelpButton />
            </div>

            <div
              className="mb-4 text-right rounded-2xl px-4 py-3"
              style={{
                backgroundColor: 'var(--home-input-bg)',
                border: '1px solid var(--home-border-subtle)',
              }}
            >
              <div
                className="text-3xl sm:text-4xl font-semibold font-mono tabular-nums truncate"
                style={{ color: 'var(--home-text-primary)' }}
              >
                {display}
              </div>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 mb-2">
              <CalcButton label="sin" onClick={() => applySciFunc('sin')} tone="func" />
              <CalcButton label="cos" onClick={() => applySciFunc('cos')} tone="func" />
              <CalcButton label="tan" onClick={() => applySciFunc('tan')} tone="func" />
              <CalcButton label="π" onClick={() => applySciFunc('π')} tone="func" />
              <CalcButton label="e" onClick={() => applySciFunc('e')} tone="func" />
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 mb-2">
              <CalcButton label="log" onClick={() => applySciFunc('log')} tone="func" />
              <CalcButton label="ln" onClick={() => applySciFunc('ln')} tone="func" />
              <CalcButton label="x²" onClick={() => applySciFunc('x²')} tone="func" />
              <CalcButton label="x³" onClick={() => applySciFunc('x³')} tone="func" />
              <CalcButton label="xⁿ" onClick={handlePowerN} tone="func" />
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 mb-2">
              <CalcButton label="√" onClick={() => applySciFunc('√')} tone="func" />
              <CalcButton label="∛" onClick={() => applySciFunc('∛')} tone="func" />
              <CalcButton label="1/x" onClick={() => applySciFunc('1/x')} tone="func" />
              <CalcButton label="n!" onClick={() => applySciFunc('n!')} tone="func" />
              <CalcButton label="←" onClick={backspace} tone="func" />
            </div>

            <div className="grid grid-cols-4 gap-2">
              <CalcButton label="C" onClick={clearAll} tone="func" />
              <CalcButton label="±" onClick={toggleSign} tone="func" />
              <CalcButton label="%" onClick={inputPercent} tone="func" />
              <CalcButton label="÷" onClick={() => handleOperator('÷')} tone="op" />

              <CalcButton label="7" onClick={() => inputDigit('7')} />
              <CalcButton label="8" onClick={() => inputDigit('8')} />
              <CalcButton label="9" onClick={() => inputDigit('9')} />
              <CalcButton label="×" onClick={() => handleOperator('×')} tone="op" />

              <CalcButton label="4" onClick={() => inputDigit('4')} />
              <CalcButton label="5" onClick={() => inputDigit('5')} />
              <CalcButton label="6" onClick={() => inputDigit('6')} />
              <CalcButton label="-" onClick={() => handleOperator('-')} tone="op" />

              <CalcButton label="1" onClick={() => inputDigit('1')} />
              <CalcButton label="2" onClick={() => inputDigit('2')} />
              <CalcButton label="3" onClick={() => inputDigit('3')} />
              <CalcButton label="+" onClick={() => handleOperator('+')} tone="op" />

              <CalcButton label="0" onClick={() => inputDigit('0')} span={2} />
              <CalcButton label="." onClick={inputDot} />
              <CalcButton
                label="="
                onClick={operator === 'xⁿ' ? handleEqualsWithPower : handleEquals}
                tone="primary"
              />
            </div>
          </div>
        )}

        {/* ========== Programmer Mode ========== */}
        {mode === 'programmer' && (
          <div className="glass-card p-4 sm:p-5">
            <div className="flex items-center justify-end mb-2">
              <HelpButton />
            </div>
            <div className="grid grid-cols-4 gap-1.5 mb-4">
              {([2, 8, 10, 16] as Base[]).map((b) => {
                const active = progBase === b;
                return (
                  <button
                    key={b}
                    type="button"
                    onClick={() => switchBase(b)}
                    className="py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer"
                    style={
                      active
                        ? {
                            backgroundColor: 'var(--home-btn-primary-bg)',
                            color: 'var(--home-btn-primary-fg)',
                          }
                        : {
                            backgroundColor: 'var(--home-input-bg)',
                            border: '1px solid var(--home-border-subtle)',
                            color: 'var(--home-text-primary)',
                          }
                    }
                  >
                    {b === 2
                      ? '二进制'
                      : b === 8
                        ? '八进制'
                        : b === 10
                          ? '十进制'
                          : '十六进制'}
                  </button>
                );
              })}
            </div>

            <div
              className="mb-3 text-right rounded-2xl px-4 py-3"
              style={{
                backgroundColor: 'var(--home-input-bg)',
                border: '1px solid var(--home-border-subtle)',
              }}
            >
              <div
                className="text-xs font-mono h-4 truncate"
                style={{ color: 'var(--home-text-secondary)' }}
              >
                {progOperator && progPrevValue !== null
                  ? `${formatProgValue(progPrevValue, progBase)} ${progOperator}`
                  : ''}
              </div>
              <div
                className="text-2xl sm:text-3xl font-semibold font-mono truncate"
                style={{ color: 'var(--home-text-primary)' }}
              >
                {progDisplay}
              </div>
            </div>

            {/* All base representations */}
            <div className="grid grid-cols-2 gap-1.5 mb-4 text-xs">
              {[
                { label: '二进制', val: progValueDisplay.bin, small: true },
                { label: '八进制', val: progValueDisplay.oct, small: false },
                { label: '十进制', val: progValueDisplay.dec, small: false },
                { label: '十六进制', val: progValueDisplay.hex, small: false },
              ].map((row) => (
                <div
                  key={row.label}
                  className="rounded-xl px-2.5 py-2 overflow-hidden"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                  }}
                >
                  <span style={{ color: 'var(--home-text-secondary)' }}>
                    {row.label}
                  </span>
                  <span
                    className={`font-mono font-semibold truncate block mt-0.5 ${
                      row.small ? 'text-[11px]' : ''
                    }`}
                    style={{ color: 'var(--home-text-primary)' }}
                  >
                    {row.val}
                  </span>
                </div>
              ))}
            </div>

            {/* Bitwise operations */}
            <div className="grid grid-cols-4 gap-1.5 mb-1.5">
              <CalcButton label="AND" onClick={() => handleProgOperator('AND')} tone="func" />
              <CalcButton label="OR" onClick={() => handleProgOperator('OR')} tone="func" />
              <CalcButton label="XOR" onClick={() => handleProgOperator('XOR')} tone="func" />
              <CalcButton label="NOT" onClick={handleProgNOT} tone="func" />
            </div>
            <div className="grid grid-cols-4 gap-1.5 mb-3">
              <CalcButton label="<<" onClick={() => handleProgOperator('<<')} tone="func" />
              <CalcButton label=">>" onClick={() => handleProgOperator('>>')} tone="func" />
              <CalcButton label="C" onClick={progClear} tone="func" />
              <CalcButton label="←" onClick={progBackspace} tone="func" />
            </div>

            {progBase === 16 && (
              <div className="grid grid-cols-6 gap-1.5 mb-1.5">
                {['A', 'B', 'C', 'D', 'E', 'F'].map((d) => (
                  <CalcButton
                    key={d}
                    label={d}
                    onClick={() => progInputDigit(d)}
                    tone="hex"
                  />
                ))}
              </div>
            )}

            <div className="grid grid-cols-4 gap-1.5">
              <CalcButton label="7" onClick={() => progInputDigit('7')} disabled={!isDigitEnabled(7)} />
              <CalcButton label="8" onClick={() => progInputDigit('8')} disabled={!isDigitEnabled(8)} />
              <CalcButton label="9" onClick={() => progInputDigit('9')} disabled={!isDigitEnabled(9)} />
              <CalcButton label="÷" onClick={() => handleProgOperator('÷')} tone="op" />

              <CalcButton label="4" onClick={() => progInputDigit('4')} disabled={!isDigitEnabled(4)} />
              <CalcButton label="5" onClick={() => progInputDigit('5')} disabled={!isDigitEnabled(5)} />
              <CalcButton label="6" onClick={() => progInputDigit('6')} disabled={!isDigitEnabled(6)} />
              <CalcButton label="×" onClick={() => handleProgOperator('×')} tone="op" />

              <CalcButton label="1" onClick={() => progInputDigit('1')} disabled={!isDigitEnabled(1)} />
              <CalcButton label="2" onClick={() => progInputDigit('2')} disabled={!isDigitEnabled(2)} />
              <CalcButton label="3" onClick={() => progInputDigit('3')} disabled={!isDigitEnabled(3)} />
              <CalcButton label="-" onClick={() => handleProgOperator('-')} tone="op" />

              <CalcButton label="0" onClick={() => progInputDigit('0')} span={2} />
              <CalcButton label="+" onClick={() => handleProgOperator('+')} tone="op" />
              <CalcButton label="=" onClick={handleProgEquals} tone="primary" />
            </div>
          </div>
        )}

        {/* ========== Date Mode ========== */}
        {mode === 'date' && (
          <div className="glass-card p-5 sm:p-6">
            <div className="flex items-center justify-between mb-5">
              <h2
                className="text-base font-bold"
                style={{ color: 'var(--home-text-primary)' }}
              >
                日期计算
              </h2>
              <HelpButton />
            </div>

            <div className="space-y-4 mb-6">
              <div>
                <label
                  htmlFor="calc-date-from"
                  className="block text-sm font-medium mb-2"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  起始日期
                </label>
                <div
                  className="site-focus-shell rounded-xl px-4 py-2.5"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                  }}
                >
                  <input
                    id="calc-date-from"
                    type="date"
                    value={dateFrom}
                    onChange={(e) => setDateFrom(e.target.value)}
                    className="site-focus-inner w-full bg-transparent text-sm"
                    style={{ color: 'var(--home-text-primary)' }}
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="calc-date-to"
                  className="block text-sm font-medium mb-2"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  结束日期
                </label>
                <div
                  className="site-focus-shell rounded-xl px-4 py-2.5"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                  }}
                >
                  <input
                    id="calc-date-to"
                    type="date"
                    value={dateTo}
                    onChange={(e) => setDateTo(e.target.value)}
                    className="site-focus-inner w-full bg-transparent text-sm"
                    style={{ color: 'var(--home-text-primary)' }}
                  />
                </div>
              </div>
            </div>

            {dateDiff ? (
              <div className="space-y-4">
                <div
                  className="text-center py-4 rounded-2xl"
                  style={{
                    backgroundColor: 'var(--home-input-bg)',
                    border: '1px solid var(--home-border-subtle)',
                  }}
                >
                  <div
                    className="text-4xl font-bold font-mono tabular-nums mb-1"
                    style={{ color: 'var(--home-accent-ink)' }}
                  >
                    {dateDiff.totalDays}
                  </div>
                  <div
                    className="text-sm font-medium"
                    style={{ color: 'var(--home-text-secondary)' }}
                  >
                    天
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-3">
                  {[
                    { val: dateDiff.years, label: '年' },
                    { val: dateDiff.months, label: '月' },
                    { val: dateDiff.days, label: '日' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="text-center rounded-xl py-3"
                      style={{
                        backgroundColor: 'var(--home-input-bg)',
                        border: '1px solid var(--home-border-subtle)',
                      }}
                    >
                      <div
                        className="text-xl font-bold font-mono"
                        style={{ color: 'var(--home-text-primary)' }}
                      >
                        {item.val}
                      </div>
                      <div
                        className="text-xs mt-0.5"
                        style={{ color: 'var(--home-text-secondary)' }}
                      >
                        {item.label}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm">
                  <div
                    className="flex justify-between rounded-xl px-4 py-2.5"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <span style={{ color: 'var(--home-text-secondary)' }}>总周数</span>
                    <span
                      className="font-semibold font-mono"
                      style={{ color: 'var(--home-text-primary)' }}
                    >
                      {dateDiff.totalWeeks} 周
                    </span>
                  </div>
                  <div
                    className="flex justify-between rounded-xl px-4 py-2.5"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <span style={{ color: 'var(--home-text-secondary)' }}>总小时</span>
                    <span
                      className="font-semibold font-mono"
                      style={{ color: 'var(--home-text-primary)' }}
                    >
                      {dateDiff.totalHours.toLocaleString()} h
                    </span>
                  </div>
                  <div
                    className="flex justify-between rounded-xl px-4 py-2.5 col-span-2"
                    style={{
                      backgroundColor: 'var(--home-input-bg)',
                      border: '1px solid var(--home-border-subtle)',
                    }}
                  >
                    <span style={{ color: 'var(--home-text-secondary)' }}>总分钟</span>
                    <span
                      className="font-semibold font-mono"
                      style={{ color: 'var(--home-text-primary)' }}
                    >
                      {dateDiff.totalMinutes.toLocaleString()} min
                    </span>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-10">
                <div className="text-4xl mb-3">📅</div>
                <p
                  className="text-sm"
                  style={{ color: 'var(--home-text-secondary)' }}
                >
                  选择两个日期查看差值
                </p>
              </div>
            )}
          </div>
        )}
      </div>
      <HelpModal />
    </ToolShell>
  );
}
