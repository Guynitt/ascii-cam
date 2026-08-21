import { MathUtils, PerspectiveCamera, Vector3 } from 'three';

import { clamp, normalize } from '@/lib/clamp';
import type { CameraAxis, CameraLimits, CameraState, LensPreset } from '@/types/camera';

/** Full-frame sensor width in mm — the reference every focal length is quoted against. */
export const FILM_GAUGE = 36;

/** The image plane is this tall in world units, centred on the origin, facing +Z. */
export const IMAGE_PLANE_HEIGHT = 2;

/**
 * The mesh is built larger than the image and the texture edge is clamped, so the
 * smear beyond the frame — rather than empty void — is what shows when the camera
 * moves off the original composition.
 */
export const OVERSCAN = 1.5;

export const DEFAULT_FOCAL_LENGTH = 50;

/**
 * How far the depth map pushes geometry along the original camera's view rays, as a
 * fraction of that camera's distance from the plane.
 */
export const DEPTH_STRENGTH = { min: 0, max: 0.3, default: 0.12 };

/** Subdivisions along the mesh's long edge, including the overscanned skirt. */
export const MESH_SEGMENTS_LONG_EDGE = 256;

export const LENS_PRESETS: LensPreset[] = [
  { label: '24mm', focalLength: 24 },
  { label: '35mm', focalLength: 35 },
  { label: '50mm', focalLength: 50 },
  { label: '85mm', focalLength: 85 },
];

/**
 * Movement limits. Deliberately tight: this is 2.5D, and past these angles the
 * reconstruction stops being convincing. The user should not be able to destroy a
 * composition by accident.
 */
export const CAMERA_LIMITS: CameraLimits = {
  orbitYaw: { min: -20, max: 20 },
  orbitPitch: { min: -15, max: 15 },
  dolly: { min: 0.55, max: 1.1 },
  truck: { min: -0.3, max: 0.3 },
  pedestal: { min: -0.3, max: 0.3 },
  tilt: { min: -8, max: 8 },
};

const AXES: CameraAxis[] = ['orbitYaw', 'orbitPitch', 'dolly', 'truck', 'pedestal', 'tilt'];

/** Fraction of the way to a stop at which the UI should start warning. */
export const LIMIT_WARN_THRESHOLD = 0.7;

/**
 * Truck is limited relative to the image width so a wide panorama gets proportionally
 * more lateral room than a portrait does.
 */
export function limitsForAspect(aspect: number): CameraLimits {
  const halfWidth = Math.max(aspect, 1);
  return {
    ...CAMERA_LIMITS,
    truck: {
      min: CAMERA_LIMITS.truck.min * halfWidth,
      max: CAMERA_LIMITS.truck.max * halfWidth,
    },
  };
}

/**
 * Three's convention: on a landscape gate the sensor is 36mm wide, on a portrait gate
 * it is rotated, so the *height* stays 36mm. Matching it keeps `camera.getFocalLength()`
 * truthful for anything that reads the camera directly.
 */
export function filmHeight(aspect: number): number {
  return FILM_GAUGE / Math.max(aspect, 1);
}

/** Vertical field of view in degrees. */
export function focalToFov(focalLength: number, aspect: number): number {
  return MathUtils.radToDeg(2 * Math.atan(filmHeight(aspect) / (2 * focalLength)));
}

export function fovToFocal(fovDegrees: number, aspect: number): number {
  return filmHeight(aspect) / (2 * Math.tan(MathUtils.degToRad(fovDegrees) / 2));
}

/**
 * Distance at which the image plane exactly fills the gate.
 *
 * Because the gate is locked to the image's aspect ratio, the camera aspect equals the
 * plane aspect, so this single distance fits the plane in *both* axes at once — which
 * is what makes `dolly === 1` reproduce the uploaded image edge to edge.
 */
export function fitDistance(focalLength: number, aspect: number): number {
  const halfFov = MathUtils.degToRad(focalToFov(focalLength, aspect)) / 2;
  return IMAGE_PLANE_HEIGHT / 2 / Math.tan(halfFov);
}

/** The composition the user uploaded: dead centre, square on, at the fit distance. */
export function createOriginalCamera(focalLength = DEFAULT_FOCAL_LENGTH): CameraState {
  return {
    orbitYaw: 0,
    orbitPitch: 0,
    dolly: 1,
    truck: 0,
    pedestal: 0,
    tilt: 0,
    focalLength,
  };
}

export function clampCameraState(state: CameraState, limits: CameraLimits): CameraState {
  return {
    orbitYaw: clamp(state.orbitYaw, limits.orbitYaw.min, limits.orbitYaw.max),
    orbitPitch: clamp(state.orbitPitch, limits.orbitPitch.min, limits.orbitPitch.max),
    dolly: clamp(state.dolly, limits.dolly.min, limits.dolly.max),
    truck: clamp(state.truck, limits.truck.min, limits.truck.max),
    pedestal: clamp(state.pedestal, limits.pedestal.min, limits.pedestal.max),
    tilt: clamp(state.tilt, limits.tilt.min, limits.tilt.max),
    focalLength: state.focalLength,
  };
}

/**
 * How close a single axis is to its stop: 0 through the comfortable middle of the
 * range, ramping to 1 exactly at the stop. Used to warn the user as the
 * reconstruction limit approaches rather than only once they hit it.
 */
export function axisPressure(value: number, range: { min: number; max: number }): number {
  const offCentre = Math.abs(normalize(value, range.min, range.max) * 2 - 1);
  if (offCentre <= LIMIT_WARN_THRESHOLD) return 0;
  return (offCentre - LIMIT_WARN_THRESHOLD) / (1 - LIMIT_WARN_THRESHOLD);
}

/** The most-pressed axis, 0..1. */
export function limitPressure(state: CameraState, limits: CameraLimits): number {
  let worst = 0;
  for (const axis of AXES) {
    const pressure = axisPressure(state[axis], limits[axis]);
    if (pressure > worst) worst = pressure;
  }
  return worst;
}

export function isOriginalCamera(state: CameraState, original: CameraState): boolean {
  return AXES.every((axis) => Math.abs(state[axis] - original[axis]) < 1e-4)
    && state.focalLength === original.focalLength;
}

const pivot = new Vector3();

/**
 * Writes a CameraState onto a real PerspectiveCamera.
 *
 * `aspect` is taken from the live camera rather than the image so sub-pixel rounding
 * in the gate can never skew the projection.
 */
export function applyCameraState(camera: PerspectiveCamera, state: CameraState): void {
  const aspect = camera.aspect;
  const distance = state.dolly * fitDistance(state.focalLength, aspect);
  const yaw = MathUtils.degToRad(state.orbitYaw);
  const pitch = MathUtils.degToRad(state.orbitPitch);

  pivot.set(state.truck, state.pedestal, 0);
  camera.position.set(
    pivot.x + distance * Math.cos(pitch) * Math.sin(yaw),
    pivot.y + distance * Math.sin(pitch),
    pivot.z + distance * Math.cos(pitch) * Math.cos(yaw),
  );
  camera.up.set(0, 1, 0);
  camera.lookAt(pivot);
  if (state.tilt !== 0) camera.rotateX(MathUtils.degToRad(state.tilt));

  camera.filmGauge = FILM_GAUGE;
  camera.fov = focalToFov(state.focalLength, aspect);
  camera.near = 0.05;
  camera.far = 100;
  camera.updateProjectionMatrix();
}

/** Visible height in world units at the pivot's depth — used to make panning 1:1. */
export function worldHeightAtPivot(state: CameraState, aspect: number): number {
  const distance = state.dolly * fitDistance(state.focalLength, aspect);
  return 2 * distance * Math.tan(MathUtils.degToRad(focalToFov(state.focalLength, aspect)) / 2);
}
