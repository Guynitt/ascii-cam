import type { SourceImage } from '@/types/scene';

export const ACCEPTED_MIME_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
export const ACCEPTED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.webp'];
/** For the file input's `accept` attribute. */
export const ACCEPT_ATTRIBUTE = 'image/jpeg,image/png,image/webp';

export class UnsupportedImageError extends Error {
  constructor(message = 'Unsupported file. Use JPG, PNG or WebP.') {
    super(message);
    this.name = 'UnsupportedImageError';
  }
}

export function isAcceptedImage(file: File): boolean {
  if (ACCEPTED_MIME_TYPES.includes(file.type.toLowerCase())) return true;
  // Some sources hand over an empty or non-standard `type`; fall back to the name.
  const name = file.name.toLowerCase();
  return ACCEPTED_EXTENSIONS.some((ext) => name.endsWith(ext));
}

/**
 * Decodes a picked file far enough to know its intrinsic dimensions, which the gate
 * and the scene geometry both need before the first frame renders.
 *
 * The returned object URL is owned by the caller and must be revoked when the image
 * is replaced.
 */
export async function loadSourceImage(file: File): Promise<SourceImage> {
  if (!isAcceptedImage(file)) throw new UnsupportedImageError();

  const url = URL.createObjectURL(file);
  try {
    const { width, height } = await measure(url);
    if (!width || !height) throw new UnsupportedImageError('That image could not be decoded.');
    return {
      id: `img_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
      name: file.name,
      url,
      width,
      height,
      aspect: width / height,
      mimeType: file.type || 'image/*',
      bytes: file.size,
    };
  } catch (error) {
    URL.revokeObjectURL(url);
    throw error;
  }
}

function measure(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => reject(new UnsupportedImageError('That image could not be decoded.'));
    img.src = url;
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
