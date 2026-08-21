'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useRef, type RefObject } from 'react';
import type { PerspectiveCamera } from 'three';

import { applyCameraState } from '@/camera/cameraMath';
import { damp } from '@/lib/clamp';
import type { CameraState } from '@/types/camera';

/** e-folds per second. High enough to feel connected to the mouse, low enough to glide. */
const APPROACH_RATE = 12;

/** Below these deltas a field snaps, so RESET lands on the original exactly. */
const SETTLE_EPSILON: Record<keyof CameraState, number> = {
  orbitYaw: 1e-3,
  orbitPitch: 1e-3,
  dolly: 1e-5,
  truck: 1e-5,
  pedestal: 1e-5,
  tilt: 1e-3,
  focalLength: 1e-3,
};

const FIELDS = Object.keys(SETTLE_EPSILON) as (keyof CameraState)[];

/**
 * Drives the default camera from a damped follow of the controller's target state.
 *
 * Reads the target through a ref rather than props, so dragging never re-renders the
 * React tree — the whole interaction runs on the animation loop.
 */
export function CameraRig({ targetRef }: { targetRef: RefObject<CameraState> }) {
  const camera = useThree((state) => state.camera) as PerspectiveCamera;
  // Seeded on the first frame so the rig starts exactly on the original camera.
  const current = useRef<CameraState | null>(null);

  useFrame((_, delta) => {
    // A backgrounded tab hands back a huge delta on return; cap it so nothing jumps.
    const dt = Math.min(delta, 0.1);
    const target = targetRef.current;
    if (current.current === null) current.current = { ...target };
    const state = current.current;

    for (const field of FIELDS) {
      const next = damp(state[field], target[field], APPROACH_RATE, dt);
      state[field] =
        Math.abs(target[field] - next) < SETTLE_EPSILON[field] ? target[field] : next;
    }

    applyCameraState(camera, state);
  });

  return null;
}
