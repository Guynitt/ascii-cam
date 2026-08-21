import { clamp } from '@/lib/clamp';
import type { DepthMap } from '@/types/depth';

/**
 * Bilinear read of a depth map.
 *
 * `u` and `v` are normalized with v = 0 at the *top* row, matching image pixel order.
 * Coordinates outside the map clamp to its edge, so the overscanned skirt of the mesh
 * inherits the depth of the frame border rather than falling to zero.
 */
export function sampleDepth(map: DepthMap, u: number, v: number): number {
  const x = clamp(u, 0, 1) * (map.width - 1);
  const y = clamp(v, 0, 1) * (map.height - 1);

  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(x0 + 1, map.width - 1);
  const y1 = Math.min(y0 + 1, map.height - 1);
  const fx = x - x0;
  const fy = y - y0;

  const { data, width } = map;
  const top = data[y0 * width + x0] * (1 - fx) + data[y0 * width + x1] * fx;
  const bottom = data[y1 * width + x0] * (1 - fx) + data[y1 * width + x1] * fx;
  return top * (1 - fy) + bottom * fy;
}
