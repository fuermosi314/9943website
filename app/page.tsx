import { Suspense } from 'react';
import HomeShowcase from '@/components/home/HomeShowcase';

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen w-full"
          style={{ backgroundColor: 'var(--home-bg, #EDF6FC)' }}
        />
      }
    >
      <HomeShowcase />
    </Suspense>
  );
}
