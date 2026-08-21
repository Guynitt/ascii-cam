'use client';

import { useRef, useState, type DragEvent } from 'react';

import { ACCEPT_ATTRIBUTE } from '@/lib/image';

export function DropZone({
  onFile,
  busy,
}: {
  onFile: (file: File) => void;
  busy: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  // Drag events fire for every child element; count them so leaving a child does
  // not clear the highlight.
  const depth = useRef(0);

  const handleDrop = (event: DragEvent<HTMLElement>) => {
    event.preventDefault();
    depth.current = 0;
    setOver(false);
    const file = event.dataTransfer.files?.[0];
    if (file) onFile(file);
  };

  return (
    <>
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        onDragEnter={(event) => {
          event.preventDefault();
          depth.current += 1;
          setOver(true);
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          event.preventDefault();
          depth.current -= 1;
          if (depth.current <= 0) setOver(false);
        }}
        onDrop={handleDrop}
        className={`flex aspect-[16/9] w-full flex-col items-center justify-center gap-3 border border-dashed transition-colors duration-150 disabled:cursor-wait ${
          over ? 'border-fg bg-raised' : 'border-line-strong bg-panel hover:border-faint'
        }`}
      >
        <span className="label text-fg">
          {busy ? 'Reading image' : over ? 'Release to load' : 'Drop an image'}
        </span>
        <span className="text-[11px] text-faint">
          {busy ? ' ' : 'or click to browse — JPG, PNG, WebP'}
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT_ATTRIBUTE}
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0];
          // Reset so picking the same file twice in a row still fires.
          event.target.value = '';
          if (file) onFile(file);
        }}
      />
    </>
  );
}
