import type { DepthEstimateOptions, DepthProvider } from '@/depth/DepthProvider';
import type { DepthMap } from '@/types/depth';
import type { SourceImage } from '@/types/scene';

const DEFAULT_MAX_SIZE = 256;

/**
 * Weights of the three priors blended into the mock map. None of them is a depth
 * estimate — together they are just enough structure to exercise the camera system
 * and read as plausible parallax on most photographs.
 */
const SUBJECT_WEIGHT = 0.45; // middle of the frame reads as the subject, so nearer
const LUMINANCE_WEIGHT = 0.35; // brighter reads as nearer
const GROUND_WEIGHT = 0.2; // bottom of the frame reads as near ground

/** Blur radius as a fraction of the map's long edge. */
const SMOOTHING = 0.05;

/**
 * A depth map with no model behind it.
 *
 * Exists so the camera system can be built, demonstrated and tuned without waiting on
 * inference. A real `DepthAnythingProvider` implements the same interface and drops
 * straight in — nothing downstream of `estimate` knows which one ran.
 */
export class MockDepthProvider implements DepthProvider {
  readonly id = 'mock';
  readonly label = 'Mock';

  async estimate(image: SourceImage, options: DepthEstimateOptions = {}): Promise<DepthMap> {
    const maxSize = options.maxSize ?? DEFAULT_MAX_SIZE;
    const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
    const width = Math.max(2, Math.round(image.width * scale));
    const height = Math.max(2, Math.round(image.height * scale));

    const pixels = await readPixels(image.url, width, height);
    options.signal?.throwIfAborted();

    const raw = new Float32Array(width * height);
    for (let y = 0; y < height; y++) {
      // 1 at the bottom of the frame, 0 at the top.
      const ground = 1 - (y + 0.5) / height;
      const ny = ((y + 0.5) / height) * 2 - 1;
      for (let x = 0; x < width; x++) {
        const nx = ((x + 0.5) / width) * 2 - 1;
        const i = (y * width + x) * 4;
        const luminance =
          (0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]) / 255;
        // Elliptical falloff — wider than tall, which suits how subjects sit in frame.
        const radial = Math.min(1, Math.hypot(nx * 0.8, ny) / 1.2);
        const subject = 1 - radial * radial;

        raw[y * width + x] =
          SUBJECT_WEIGHT * subject + LUMINANCE_WEIGHT * luminance + GROUND_WEIGHT * ground;
      }
    }

    // A displaced mesh shears badly on hard depth edges, so smooth hard.
    const radius = Math.max(1, Math.round(Math.max(width, height) * SMOOTHING));
    const smoothed = boxBlur(boxBlur(raw, width, height, radius), width, height, radius);
    normalize(smoothed);

    return {
      width,
      height,
      data: smoothed,
      previewUrl: toPreviewUrl(smoothed, width, height),
      providerId: this.id,
    };
  }
}

async function readPixels(url: string, width: number, height: number): Promise<Uint8ClampedArray> {
  const bitmap = await createImageBitmap(await (await fetch(url)).blob(), {
    resizeWidth: width,
    resizeHeight: height,
    resizeQuality: 'medium',
  });
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Could not read image pixels.');
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  return context.getImageData(0, 0, width, height).data;
}

/** Separable box blur; two passes approximate a gaussian closely enough here. */
function boxBlur(source: Float32Array, width: number, height: number, radius: number): Float32Array {
  const horizontal = new Float32Array(source.length);
  const span = radius * 2 + 1;

  for (let y = 0; y < height; y++) {
    const row = y * width;
    let sum = 0;
    for (let x = -radius; x <= radius; x++) sum += source[row + clampIndex(x, width)];
    for (let x = 0; x < width; x++) {
      horizontal[row + x] = sum / span;
      sum -= source[row + clampIndex(x - radius, width)];
      sum += source[row + clampIndex(x + radius + 1, width)];
    }
  }

  const result = new Float32Array(source.length);
  for (let x = 0; x < width; x++) {
    let sum = 0;
    for (let y = -radius; y <= radius; y++) sum += horizontal[clampIndex(y, height) * width + x];
    for (let y = 0; y < height; y++) {
      result[y * width + x] = sum / span;
      sum -= horizontal[clampIndex(y - radius, height) * width + x];
      sum += horizontal[clampIndex(y + radius + 1, height) * width + x];
    }
  }
  return result;
}

const clampIndex = (index: number, size: number) => (index < 0 ? 0 : index >= size ? size - 1 : index);

/** DepthMap's contract is values in [0, 1], 0 furthest. */
function normalize(data: Float32Array): void {
  let min = Infinity;
  let max = -Infinity;
  for (const value of data) {
    if (value < min) min = value;
    if (value > max) max = value;
  }
  const range = max - min;
  if (range < 1e-6) {
    data.fill(0.5);
    return;
  }
  for (let i = 0; i < data.length; i++) data[i] = (data[i] - min) / range;
}

function toPreviewUrl(data: Float32Array, width: number, height: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return '';
  const image = context.createImageData(width, height);
  for (let i = 0; i < data.length; i++) {
    const value = Math.round(data[i] * 255);
    image.data[i * 4] = value;
    image.data[i * 4 + 1] = value;
    image.data[i * 4 + 2] = value;
    image.data[i * 4 + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL('image/png');
}
