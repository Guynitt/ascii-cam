import type { DepthMap } from '@/types/depth';
import type { SourceImage } from '@/types/scene';

export interface DepthEstimateOptions {
  /**
   * Longest edge of the returned map. Providers should downscale to this before
   * inference; the displacement mesh does not need full image resolution.
   */
  maxSize?: number;
  signal?: AbortSignal;
}

/**
 * Turns an image into a normalized depth map.
 *
 * The viewport only ever sees this interface, so `MockDepthProvider` (STEP 6) and a
 * real `DepthAnythingProvider` later are drop-in swaps: nothing downstream of
 * `estimate` knows or cares whether a model ran.
 */
export interface DepthProvider {
  /** Stable identifier, recorded on the DepthMap it produces. */
  readonly id: string;
  readonly label: string;
  estimate(image: SourceImage, options?: DepthEstimateOptions): Promise<DepthMap>;
}
