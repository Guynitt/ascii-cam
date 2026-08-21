'use client';

import { useMemo, useState } from 'react';

import { CameraPanel } from '@/camera/CameraPanel';
import { DEPTH_STRENGTH } from '@/camera/cameraMath';
import { useCameraState } from '@/camera/useCameraState';
import { ControlsLegend } from '@/components/workspace/ControlsLegend';
import { TopBar } from '@/components/workspace/TopBar';
import { DepthPanel } from '@/depth/DepthPanel';
import { MockDepthProvider } from '@/depth/MockDepthProvider';
import { useDepth } from '@/depth/useDepth';
import { Viewport } from '@/scene/Viewport';
import { ShotsStrip } from '@/shots/ShotsStrip';
import type { Shot } from '@/types/shot';
import type { SourceImage } from '@/types/scene';

const NO_SHOTS: Shot[] = [];

export function Workspace({
  image,
  onChangeImage,
}: {
  image: SourceImage;
  onChangeImage: () => void;
}) {
  const controller = useCameraState(image.aspect);

  // Swapping in a DepthAnythingProvider later is a change to this line and nothing else.
  const provider = useMemo(() => new MockDepthProvider(), []);
  const depthResult = useDepth(image, provider);
  const [depthStrength, setDepthStrength] = useState(DEPTH_STRENGTH.default);

  return (
    <div className="grid h-dvh grid-rows-[auto_1fr_auto] bg-shell">
      <TopBar
        image={image}
        onReset={controller.handle.reset}
        resetDisabled={controller.isOriginal}
        onChangeImage={onChangeImage}
      />

      <div className="grid min-h-0 grid-cols-[224px_1fr]">
        <aside className="min-h-0 overflow-y-auto border-r border-line bg-panel">
          <CameraPanel controller={controller} aspect={image.aspect} />
          <DepthPanel
            provider={provider}
            result={depthResult}
            strength={depthStrength}
            onStrengthChange={setDepthStrength}
          />
          <ControlsLegend />
        </aside>
        <main className="min-h-0">
          <Viewport
            image={image}
            handle={controller.handle}
            depth={depthResult.depth}
            depthStrength={depthStrength}
          />
        </main>
      </div>

      <ShotsStrip shots={NO_SHOTS} />
    </div>
  );
}
