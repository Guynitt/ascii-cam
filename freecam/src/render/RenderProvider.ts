import type { CameraState } from '@/types/camera';
import type { DepthMap } from '@/types/depth';
import type { SourceImage } from '@/types/scene';

/**
 * Everything a provider could need to produce a frame.
 *
 * `LocalRenderProvider` (STEP 8) reads only `frame` — it is just the viewport's own
 * pixels. A future `AIRenderProvider` receives the same request and additionally uses
 * `source`, `depth` and `camera` to reconstruct a photoreal image from the rough
 * warped render. Defining the full request now is what keeps that swap from touching
 * the viewport.
 */
export interface RenderRequest {
  source: SourceImage;
  depth: DepthMap | null;
  camera: CameraState;
  /** The rough warped render straight off the WebGL canvas. */
  frame: HTMLCanvasElement;
  /** Output pixel dimensions requested by the caller. */
  width: number;
  height: number;
  signal?: AbortSignal;
}

export interface RenderResult {
  /** Object URL or data URL for the produced image. */
  url: string;
  width: number;
  height: number;
  providerId: string;
}

export interface RenderProvider {
  readonly id: string;
  readonly label: string;
  capture(request: RenderRequest): Promise<RenderResult>;
}
