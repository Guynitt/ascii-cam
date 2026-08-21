/**
 * A normalized depth map for a single image.
 *
 * Producers must guarantee `data.length === width * height` and values in [0, 1],
 * where 0 is the furthest reconstructed surface and 1 is the nearest. Consumers
 * (the 2.5D displacement in STEP 6) rely on that normalization, so a provider that
 * gets raw metric depth from a model is responsible for normalizing before returning.
 */
export interface DepthMap {
  width: number;
  height: number;
  /** Row-major, top-left origin, matching image pixel order. */
  data: Float32Array;
  /** Optional grayscale preview, for UI inspection only. */
  previewUrl?: string;
  /** Identifier of the DepthProvider that produced this map. */
  providerId: string;
}
