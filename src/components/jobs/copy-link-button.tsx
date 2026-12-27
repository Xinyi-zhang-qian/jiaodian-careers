'use client';

import { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';

/** 详情页复制岗位链接按钮：复制当前页面完整地址，2 秒内提示「已复制链接」；剪贴板不可用时给出降级提示。 */
export default function CopyLinkButton() {
  const [status, setStatus] = useState<'idle' | 'copied' | 'fallback'>('idle');
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const scheduleReset = (ms: number) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setStatus('idle'), ms);
  };

  const handleCopy = async () => {
    const url = typeof window !== 'undefined' ? window.location.href : '';
    if (!url || typeof navigator === 'undefined' || !navigator.clipboard?.writeText) {
      setStatus('fallback');
      scheduleReset(4000);
      return;
    }

    try {
      await navigator.clipboard.writeText(url);
      setStatus('copied');
      scheduleReset(2000);
    } catch {
      setStatus('fallback');
      scheduleReset(4000);
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={handleCopy}
        className={`flex w-full items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-medium transition-colors ${
          status === 'copied'
            ? 'border-brand bg-brand/10 text-brand-dark'
            : 'border-border bg-surface text-text-secondary hover:border-brand hover:text-brand'
        }`}
      >
        {status === 'copied' ? (
          <>
            <Check className="h-4 w-4" />
            已复制链接
          </>
        ) : (
          <>
            <Copy className="h-4 w-4" />
            复制岗位链接
          </>
        )}
      </button>
      {status === 'fallback' && (
        <p className="mt-1.5 text-xs leading-5 text-amber-700">
          浏览器未授权自动复制，请直接复制地址栏中的当前链接。
        </p>
      )}
    </div>
  );
}
