'use client';

import { useEffect, useState } from 'react';

import type { DepthProvider } from '@/depth/DepthProvider';
import type { DepthMap } from '@/types/depth';
import type { SourceImage } from '@/types/scene';

export interface DepthResult {
  depth: DepthMap | null;
  status: 'estimating' | 'ready' | 'failed';
  error: string | null;
}

const ESTIMATING: DepthResult = { depth: null, status: 'estimating', error: null };

/** Which image a stored result belongs to, so a stale one is never shown. */
interface DepthEntry extends DepthResult {
  imageId: string;
}

/** Runs a DepthProvider for an image, discarding the result if the image changes. */
export function useDepth(image: SourceImage, provider: DepthProvider): DepthResult {
  const [entry, setEntry] = useState<DepthEntry | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    provider
      .estimate(image, { signal: controller.signal })
      .then((depth) => {
        if (!controller.signal.aborted) {
          setEntry({ imageId: image.id, depth, status: 'ready', error: null });
        }
      })
      .catch((cause: unknown) => {
        if (controller.signal.aborted) return;
        setEntry({
          imageId: image.id,
          depth: null,
          status: 'failed',
          error: cause instanceof Error ? cause.message : 'Depth estimation failed.',
        });
      });

    return () => controller.abort();
  }, [image, provider]);

  // Derived rather than reset in the effect: a result for a previous image can never
  // leak into this render, and there is no cascading re-render on every new upload.
  return entry?.imageId === image.id ? entry : ESTIMATING;
}
