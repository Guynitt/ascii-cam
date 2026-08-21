/**
 * The complete, serializable description of a camera setup.
 *
 * Deliberately expressed as camera *moves* rather than a raw matrix: it survives a
 * window resize, a lens change and a round-trip through JSON, and it is what a Shot
 * stores so that clicking a saved shot restores the exact setup.
 */
export interface CameraState {
  /** Degrees. Arc around the pivot; positive moves the camera to frame-right. */
  orbitYaw: number;
  /** Degrees. Arc over the pivot; positive raises the camera above the subject. */
  orbitPitch: number;
  /**
   * Distance from the pivot, as a multiple of the distance at which the image
   * exactly fills the gate. 1 is the original framing, below 1 is closer/tighter,
   * above 1 is further back/wider. Normalized so it stays valid across lens changes.
   */
  dolly: number;
  /** World units. Lateral rig translation (pan). */
  truck: number;
  /** World units. Vertical rig translation (camera height). */
  pedestal: number;
  /** Degrees. Camera-local pitch applied after the look-at, without moving the rig. */
  tilt: number;
  /** Millimetres on a 36mm full-frame gauge. */
  focalLength: number;
}

export interface Range {
  min: number;
  max: number;
}

/** Hard stops applied on every write to CameraState. */
export interface CameraLimits {
  orbitYaw: Range;
  orbitPitch: Range;
  dolly: Range;
  truck: Range;
  pedestal: Range;
  tilt: Range;
}

export type CameraAxis = keyof CameraLimits;

export interface LensPreset {
  label: string;
  focalLength: number;
}
