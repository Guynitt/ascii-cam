'use client';

import { axisPressure, fitDistance, focalToFov, LENS_PRESETS } from '@/camera/cameraMath';
import type { CameraController } from '@/camera/useCameraState';
import { Button } from '@/components/ui/Button';
import { Panel } from '@/components/ui/Panel';
import { Readout } from '@/components/ui/Readout';
import { Slider } from '@/components/ui/Slider';

const signedDegrees = (value: number) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(1)}°`;
const signedUnits = (value: number) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(2)}`;

/**
 * The same clamped CameraState the mouse drives, exposed as numbers.
 *
 * Every control writes through the controller, so dragging in the viewport moves
 * these sliders and vice versa — there is only ever one camera.
 */
export function CameraPanel({
  controller,
  aspect,
}: {
  controller: CameraController;
  aspect: number;
}) {
  const { state, limits, isOriginal, handle } = controller;
  const { set, reset } = handle;

  return (
    <>
      <Panel
        title="Camera"
        action={
          <Button variant="ghost" onClick={reset} disabled={isOriginal}>
            Reset
          </Button>
        }
      >
        <div className="flex flex-col gap-0.5">
          <Slider
            label="Orbit H"
            value={state.orbitYaw}
            min={limits.orbitYaw.min}
            max={limits.orbitYaw.max}
            step={0.1}
            display={signedDegrees(state.orbitYaw)}
            pressure={axisPressure(state.orbitYaw, limits.orbitYaw)}
            onChange={(orbitYaw) => set({ orbitYaw })}
          />
          <Slider
            label="Orbit V"
            value={state.orbitPitch}
            min={limits.orbitPitch.min}
            max={limits.orbitPitch.max}
            step={0.1}
            display={signedDegrees(state.orbitPitch)}
            pressure={axisPressure(state.orbitPitch, limits.orbitPitch)}
            onChange={(orbitPitch) => set({ orbitPitch })}
          />
          <Slider
            label="Dolly"
            value={state.dolly}
            min={limits.dolly.min}
            max={limits.dolly.max}
            step={0.005}
            display={`${state.dolly.toFixed(2)}×`}
            pressure={axisPressure(state.dolly, limits.dolly)}
            onChange={(dolly) => set({ dolly })}
          />
          <Slider
            label="Height"
            value={state.pedestal}
            min={limits.pedestal.min}
            max={limits.pedestal.max}
            step={0.005}
            display={signedUnits(state.pedestal)}
            pressure={axisPressure(state.pedestal, limits.pedestal)}
            onChange={(pedestal) => set({ pedestal })}
          />
          <Slider
            label="Pan"
            value={state.truck}
            min={limits.truck.min}
            max={limits.truck.max}
            step={0.005}
            display={signedUnits(state.truck)}
            pressure={axisPressure(state.truck, limits.truck)}
            onChange={(truck) => set({ truck })}
          />
          <Slider
            label="Tilt"
            value={state.tilt}
            min={limits.tilt.min}
            max={limits.tilt.max}
            step={0.1}
            display={signedDegrees(state.tilt)}
            pressure={axisPressure(state.tilt, limits.tilt)}
            onChange={(tilt) => set({ tilt })}
          />
        </div>
      </Panel>

      <Panel title="Lens">
        <div
          className="mb-4 grid grid-cols-4 gap-px border border-line-strong bg-line-strong"
          role="group"
          aria-label="Focal length"
        >
          {LENS_PRESETS.map((preset) => {
            const active = state.focalLength === preset.focalLength;
            return (
              <button
                key={preset.focalLength}
                type="button"
                aria-pressed={active}
                onClick={() => set({ focalLength: preset.focalLength })}
                className={`h-7 text-[10px] font-medium tracking-[0.06em] transition-colors duration-100 ${
                  active ? 'bg-fg text-shell' : 'bg-panel text-muted hover:bg-raised hover:text-fg'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-2">
          <Readout label="Focal length" value={`${state.focalLength}mm`} />
          <Readout label="Field of view" value={`${focalToFov(state.focalLength, aspect).toFixed(1)}°`} />
          <Readout
            label="Distance"
            value={(state.dolly * fitDistance(state.focalLength, aspect)).toFixed(2)}
          />
        </div>
      </Panel>

    </>
  );
}
