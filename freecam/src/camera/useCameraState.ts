'use client';

import { useCallback, useMemo, useRef, useState, type RefObject } from 'react';

import {
  clampCameraState,
  createOriginalCamera,
  DEFAULT_FOCAL_LENGTH,
  isOriginalCamera,
  limitPressure,
  limitsForAspect,
} from '@/camera/cameraMath';
import type { CameraLimits, CameraState } from '@/types/camera';

/**
 * The referentially stable half of the controller.
 *
 * Everything that mutates the camera lives here and never changes identity, so the
 * viewport can take this as its only prop and be memoized against the sidebar's
 * per-frame re-renders.
 */
export interface CameraHandle {
  /**
   * The authoritative target. The rig reads this every frame, which keeps the whole
   * R3F tree out of React's render path while the user is dragging.
   */
  targetRef: RefObject<CameraState>;
  /** Absolute write. */
  set: (patch: Partial<CameraState>) => void;
  /** Relative write, for drag deltas. */
  nudge: (patch: Partial<CameraState>) => void;
  reset: () => void;
}

export interface CameraController {
  /** Snapshot for DOM controls. Updates on every write, so it re-renders the sidebar. */
  state: CameraState;
  /** The uploaded image's own composition — what RESET returns to. */
  original: CameraState;
  limits: CameraLimits;
  /** 0..1, how close the most-pressed axis is to its stop. */
  pressure: number;
  isOriginal: boolean;
  handle: CameraHandle;
}

export function useCameraState(
  aspect: number,
  focalLength: number = DEFAULT_FOCAL_LENGTH,
): CameraController {
  const limits = useMemo(() => limitsForAspect(aspect), [aspect]);
  const original = useMemo(() => createOriginalCamera(focalLength), [focalLength]);

  const targetRef = useRef<CameraState>(original);
  const [state, setState] = useState<CameraState>(original);

  const commit = useCallback(
    (next: CameraState) => {
      const clamped = clampCameraState(next, limits);
      targetRef.current = clamped;
      setState(clamped);
    },
    [limits],
  );

  const set = useCallback(
    (patch: Partial<CameraState>) => commit({ ...targetRef.current, ...patch }),
    [commit],
  );

  const nudge = useCallback(
    (patch: Partial<CameraState>) => {
      const current = targetRef.current;
      const next = { ...current };
      for (const [key, delta] of Object.entries(patch) as [keyof CameraState, number][]) {
        next[key] = current[key] + delta;
      }
      commit(next);
    },
    [commit],
  );

  const reset = useCallback(() => commit(original), [commit, original]);

  const pressure = useMemo(() => limitPressure(state, limits), [state, limits]);
  const isOriginal = useMemo(() => isOriginalCamera(state, original), [state, original]);

  const handle = useMemo<CameraHandle>(
    () => ({ targetRef, set, nudge, reset }),
    [set, nudge, reset],
  );

  return { state, original, limits, pressure, isOriginal, handle };
}
