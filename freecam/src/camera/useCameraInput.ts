'use client';

import { useEffect, useInsertionEffect, useRef, useState, type RefObject } from 'react';

import { worldHeightAtPivot } from '@/camera/cameraMath';
import type { CameraHandle } from '@/camera/useCameraState';

export type CameraInputMode = 'idle' | 'orbit' | 'pan';

/** Degrees of orbit per pixel dragged. Low enough that reaching a stop is deliberate. */
const YAW_PER_PIXEL = 0.12;
const PITCH_PER_PIXEL = 0.1;
/** Multiplicative dolly per unit of wheel delta. */
const DOLLY_PER_WHEEL_UNIT = 0.0009;

const LINE_HEIGHT_PX = 16;
const PAGE_HEIGHT_PX = 100;

/**
 * Mouse language for the viewport: drag orbits, shift+drag pans, scroll dollies.
 *
 * Shift is read off each move event rather than latched on press, so the user can
 * switch between orbiting and panning inside a single gesture.
 */
export function useCameraInput(
  elementRef: RefObject<HTMLElement | null>,
  handle: CameraHandle,
  aspect: number,
): CameraInputMode {
  const [mode, setMode] = useState<CameraInputMode>('idle');

  // Latest values for the long-lived DOM listeners below, without re-binding them on
  // every render. Written in an insertion effect so they land before any paint.
  const handleRef = useRef(handle);
  const aspectRef = useRef(aspect);
  useInsertionEffect(() => {
    handleRef.current = handle;
    aspectRef.current = aspect;
  });

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    let pointerId: number | null = null;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 || pointerId !== null) return;
      pointerId = event.pointerId;
      lastX = event.clientX;
      lastY = event.clientY;
      element.setPointerCapture(event.pointerId);
      setMode(event.shiftKey ? 'pan' : 'orbit');
      event.preventDefault();
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      if (dx === 0 && dy === 0) return;

      const { nudge, targetRef } = handleRef.current;
      if (event.shiftKey) {
        setMode('pan');
        // Convert pixels to world units so the image tracks the cursor 1:1.
        const rect = element.getBoundingClientRect();
        const worldPerPixel = worldHeightAtPivot(targetRef.current, aspectRef.current) / rect.height;
        nudge({ truck: -dx * worldPerPixel, pedestal: dy * worldPerPixel });
      } else {
        setMode('orbit');
        nudge({ orbitYaw: dx * YAW_PER_PIXEL, orbitPitch: dy * PITCH_PER_PIXEL });
      }
      event.preventDefault();
    };

    const endDrag = (event: PointerEvent) => {
      if (event.pointerId !== pointerId) return;
      pointerId = null;
      if (element.hasPointerCapture(event.pointerId)) {
        element.releasePointerCapture(event.pointerId);
      }
      setMode('idle');
    };

    const onWheel = (event: WheelEvent) => {
      const scale =
        event.deltaMode === 1 ? LINE_HEIGHT_PX : event.deltaMode === 2 ? PAGE_HEIGHT_PX : 1;
      const { set, targetRef } = handleRef.current;
      const factor = Math.exp(event.deltaY * scale * DOLLY_PER_WHEEL_UNIT);
      set({ dolly: targetRef.current.dolly * factor });
      event.preventDefault();
    };

    element.addEventListener('pointerdown', onPointerDown);
    element.addEventListener('pointermove', onPointerMove);
    element.addEventListener('pointerup', endDrag);
    element.addEventListener('pointercancel', endDrag);
    element.addEventListener('lostpointercapture', endDrag);
    // Must be non-passive: the default action here is scrolling the page.
    element.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      element.removeEventListener('pointerdown', onPointerDown);
      element.removeEventListener('pointermove', onPointerMove);
      element.removeEventListener('pointerup', endDrag);
      element.removeEventListener('pointercancel', endDrag);
      element.removeEventListener('lostpointercapture', endDrag);
      element.removeEventListener('wheel', onWheel);
    };
  }, [elementRef]);

  return mode;
}
