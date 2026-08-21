'use client';

import { DropZone } from '@/components/DropZone';

export function UploadScreen({
  onFile,
  busy,
  error,
}: {
  onFile: (file: File) => void;
  busy: boolean;
  error: string | null;
}) {
  return (
    <div className="grid h-dvh place-items-center px-6">
      <div className="w-full max-w-[520px]">
        <div className="mb-10 text-center">
          <h1 className="text-[15px] font-semibold tracking-[0.34em] text-fg">FREECAM</h1>
          <p className="mt-3 text-[12px] text-muted">Turn any image into a shoot.</p>
        </div>

        <DropZone onFile={onFile} busy={busy} />

        <p
          className="mt-4 h-4 text-center text-[11px] text-limit"
          role="status"
          aria-live="polite"
        >
          {error ?? ''}
        </p>
      </div>
    </div>
  );
}
