'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { UploadScreen } from '@/components/UploadScreen';
import { Workspace } from '@/components/workspace/Workspace';
import { loadSourceImage, UnsupportedImageError } from '@/lib/image';
import type { SourceImage } from '@/types/scene';

export function FreecamApp() {
  const [image, setImage] = useState<SourceImage | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Object URLs outlive React state, so keep a handle for explicit revocation.
  const activeUrl = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (activeUrl.current) URL.revokeObjectURL(activeUrl.current);
    };
  }, []);

  const handleFile = useCallback(async (file: File) => {
    setBusy(true);
    setError(null);
    try {
      const next = await loadSourceImage(file);
      if (activeUrl.current) URL.revokeObjectURL(activeUrl.current);
      activeUrl.current = next.url;
      setImage(next);
    } catch (cause) {
      setError(
        cause instanceof UnsupportedImageError ? cause.message : 'That image could not be loaded.',
      );
    } finally {
      setBusy(false);
    }
  }, []);

  const clearImage = useCallback(() => {
    if (activeUrl.current) URL.revokeObjectURL(activeUrl.current);
    activeUrl.current = null;
    setImage(null);
    setError(null);
  }, []);

  if (!image) {
    return <UploadScreen onFile={handleFile} busy={busy} error={error} />;
  }

  // Keyed on the image so a new upload starts from a clean camera and scene.
  return <Workspace key={image.id} image={image} onChangeImage={clearImage} />;
}
