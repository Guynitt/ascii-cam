'use client';

import { DEPTH_STRENGTH } from '@/camera/cameraMath';
import { Panel } from '@/components/ui/Panel';
import { Readout } from '@/components/ui/Readout';
import { Slider } from '@/components/ui/Slider';
import type { DepthProvider } from '@/depth/DepthProvider';
import type { DepthResult } from '@/depth/useDepth';

const STATUS_LABEL: Record<DepthResult['status'], string> = {
  estimating: 'Estimating',
  ready: 'Ready',
  failed: 'Failed',
};

export function DepthPanel({
  provider,
  result,
  strength,
  onStrengthChange,
}: {
  provider: DepthProvider;
  result: DepthResult;
  strength: number;
  onStrengthChange: (value: number) => void;
}) {
  return (
    <Panel title="Depth">
      <div className="mb-3 flex items-start gap-3">
        <div className="h-12 w-16 shrink-0 border border-line bg-raised">
          {result.depth?.previewUrl ? (
            /* Plain img: this is a generated data URL, not a routed asset. */
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={result.depth.previewUrl}
              alt="Estimated depth map"
              className="h-full w-full object-cover"
            />
          ) : null}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <Readout label="Source" value={provider.label} />
          <Readout label="Status" value={STATUS_LABEL[result.status]} />
        </div>
      </div>

      <Slider
        label="Parallax"
        value={strength}
        min={DEPTH_STRENGTH.min}
        max={DEPTH_STRENGTH.max}
        step={0.005}
        display={strength.toFixed(3)}
        onChange={onStrengthChange}
      />

      {result.status === 'failed' ? (
        <p className="mt-2 text-[11px] text-limit">{result.error}</p>
      ) : null}
    </Panel>
  );
}
