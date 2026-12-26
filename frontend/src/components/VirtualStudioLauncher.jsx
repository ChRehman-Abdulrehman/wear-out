import { lazy, Suspense } from 'react';
import { useStudioStore } from '../store/studio';

const VirtualStudio = lazy(() => import('./VirtualStudio'));

export default function VirtualStudioLauncher() {
  const open = useStudioStore((state) => state.open);
  const openStudio = useStudioStore((state) => state.openStudio);
  const outfit = useStudioStore((state) => state.outfit);
  const pieceCount = Object.keys(outfit || {}).length;

  if (open) {
    return (
      <Suspense
        fallback={
          <div className='fixed inset-0 z-[80] flex items-center justify-center bg-black/80 backdrop-blur-sm' role='status' aria-live='polite'>
            <div className='rounded-xl border border-white/10 bg-[#111114] px-5 py-4 text-sm text-white/80 shadow-2xl'>
              Loading WearOut Virtual Studio…
            </div>
          </div>
        }
      >
        <VirtualStudio />
      </Suspense>
    );
  }

  return (
    <button
      type='button'
      onClick={openStudio}
      className='fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-full border border-[#FF1F1F]/60 bg-[#2B2B2B] py-3 pl-4 pr-5 text-xs font-semibold uppercase tracking-wider text-white shadow-[0_10px_35px_rgba(0,0,0,0.3)] transition-colors hover:bg-[#FF1F1F] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FF1F1F] focus-visible:ring-offset-2'
      aria-label={`Open WearOut Virtual Studio${pieceCount > 0 ? `, ${pieceCount} saved item${pieceCount === 1 ? '' : 's'}` : ''}`}
    >
      <svg width='17' height='17' viewBox='0 0 24 24' fill='none' stroke='currentColor' strokeWidth='1.8' aria-hidden='true'>
        <path d='M12 2.5 21 7v10l-9 4.5L3 17V7l9-4.5Z' />
        <path d='m3 7 9 4.5L21 7M12 11.5v10' />
      </svg>
      <span>Virtual Studio</span>
      {pieceCount > 0 && (
        <span className='flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF1F1F] px-1.5 text-[10px] font-bold text-white'>
          {pieceCount}
        </span>
      )}
    </button>
  );
}
