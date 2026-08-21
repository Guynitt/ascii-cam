'use client';

import { Canvas } from '@react-three/fiber';
import { memo, useRef } from 'react';

import { useCameraInput } from '@/camera/useCameraInput';
import type { CameraHandle } from '@/camera/useCameraState';
import { Scene } from '@/scene/Scene';
import type { DepthMap } from '@/types/depth';
import type { SourceImage } from '@/types/scene';

interface ViewportProps {
  image: SourceImage;
  handle: CameraHandle;
  depth: DepthMap | null;
  depthStrength: number;
}

/**
 * The gate: a canvas letterboxed to the image's exact aspect ratio.
 *
 * Locking the gate to the source aspect is what lets the reset camera reproduce the
 * uploaded image edge to edge — a full-bleed canvas would crop or letterbox it
 * depending on the window shape.
 *
 * Memoized on purpose: its props are referentially stable, so the whole WebGL tree
 * stays out of React's render path while the sidebar re-renders on every drag.
 */
export const Viewport = memo(function Viewport({
  image,
  handle,
  depth,
  depthStrength,
}: ViewportProps) {
  const gateRef = useRef<HTMLDivElement>(null);
  const mode = useCameraInput(gateRef, handle, image.aspect);

  return (
    <div
      className="grid h-full w-full place-items-center p-6"
      style={{ containerType: 'size' }}
    >
      <div
        ref={gateRef}
        className={`relative touch-none border border-line bg-void select-none ${
          mode === 'idle' ? 'cursor-grab' : 'cursor-grabbing'
        }`}
        style={{
          width: `min(100cqw, calc(100cqh * ${image.aspect}))`,
          aspectRatio: image.aspect,
        }}
      >
        <Canvas
          // `flat` disables tone mapping so an untouched camera renders the source
          // image's pixels back unchanged.
          flat
          gl={{
            antialias: true,
            alpha: false,
            // Required by LocalRenderProvider in STEP 8 to read the frame back.
            preserveDrawingBuffer: true,
          }}
          dpr={[1, 2]}
          camera={{ fov: 40, position: [0, 0, 4], near: 0.05, far: 100 }}
        >
          <Scene
            image={image}
            depth={depth}
            depthStrength={depthStrength}
            targetRef={handle.targetRef}
          />
        </Canvas>
      </div>
    </div>
  );
});
