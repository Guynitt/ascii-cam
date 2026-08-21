import type { CameraState } from './camera';

/**
 * A composition the user chose to keep. Restoring a shot means restoring its
 * `camera` — the pixels in `imageUrl` are a record of what that camera produced.
 */
export interface Shot {
  id: string;
  /** Epoch milliseconds. */
  createdAt: number;
  camera: CameraState;
  /** Full-resolution capture. */
  imageUrl: string;
  /** Small preview used in the shots strip; may be the same URL. */
  thumbnailUrl: string;
  width: number;
  height: number;
  /** Which RenderProvider produced `imageUrl`. */
  providerId: string;
}
