'use client';

import { Button } from '@/components/ui/Button';
import type { SourceImage } from '@/types/scene';

export function TopBar({
  image,
  onReset,
  resetDisabled,
  onChangeImage,
}: {
  image: SourceImage;
  onReset: () => void;
  resetDisabled: boolean;
  onChangeImage: () => void;
}) {
  return (
    <header className="flex h-11 shrink-0 items-center justify-between border-b border-line px-4">
      <div className="flex items-baseline gap-4">
        <span className="text-[13px] font-semibold tracking-[0.22em] text-fg">FREECAM</span>
        <span className="h-3 w-px bg-line-strong" aria-hidden />
        <span className="max-w-[36ch] truncate text-[11px] text-muted" title={image.name}>
          {image.name}
        </span>
        <span className="readout text-faint">
          {image.width}×{image.height}
        </span>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" onClick={onChangeImage}>
          New image
        </Button>
        <Button onClick={onReset} disabled={resetDisabled}>
          Reset
        </Button>
        {/* Enabled in STEP 8, once a RenderProvider can produce a frame. */}
        <Button variant="accent" disabled title="Available once capture lands">
          Export
        </Button>
      </div>
    </header>
  );
}
