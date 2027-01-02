'use client';
import { useToolHistory } from '@/lib/useToolHistory';

import dynamic from 'next/dynamic';
import ToolShell from '@/components/ToolShell';

const Scene3D = dynamic(() => import('@/components/tianjige/Scene3D'), {
  ssr: false,
  loading: () => (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center">
      <div className="text-[var(--home-text-secondary)] text-base">加载 3D 场景中...</div>
    </div>
  ),
});

export default function TianjigePage() {
  useToolHistory('tianjige');
  return (
    <ToolShell title="天机阁" toolId="tianjige" category="life" maxWidth="6xl" flush>
      <div className="pt-14 sm:pt-16">
        <Scene3D />
      </div>
    </ToolShell>
  );
}
