/**
 * The image the whole session is built around.
 *
 * `url` is an object URL owned by the app shell; whoever creates a SourceImage is
 * responsible for revoking it when the image is replaced or the app unmounts.
 */
export interface SourceImage {
  id: string;
  /** Original file name, shown in the top bar. */
  name: string;
  /** Object URL for the decoded file. */
  url: string;
  /** Intrinsic pixel dimensions. */
  width: number;
  height: number;
  /** width / height — drives both the gate and the scene geometry. */
  aspect: number;
  mimeType: string;
  bytes: number;
}

/**
 * Everything the workspace knows about the current session, independent of the
 * camera. Depth lands here in STEP 6 without touching the viewport.
 */
export interface SceneState {
  image: SourceImage;
  /** Populated once a DepthProvider has run. `null` until then. */
  depth: import('./depth').DepthMap | null;
  depthStatus: 'idle' | 'estimating' | 'ready' | 'failed';
}
