'use client';

import type { Shot } from '@/types/shot';

/**
 * The saved-shots strip. STEP 8 fills it from the capture flow; for now it holds the
 * layout so the workspace proportions are real.
 */
export function ShotsStrip({ shots }: { shots: Shot[] }) {
  return (
    <footer className="flex h-24 shrink-0 items-center gap-3 border-t border-line px-4">
      <span className="label shrink-0 [writing-mode:vertical-rl] rotate-180">Shots</span>
      {shots.length === 0 ? (
        <div className="flex h-16 flex-1 items-center border border-dashed border-line px-4">
          <span className="label text-faint">No shots captured</span>
        </div>
      ) : (
        <ol className="flex h-16 flex-1 items-center gap-2 overflow-x-auto">
          {shots.map((shot) => (
            <li key={shot.id} className="h-full shrink-0 border border-line" />
          ))}
        </ol>
      )}
    </footer>
  );
}
