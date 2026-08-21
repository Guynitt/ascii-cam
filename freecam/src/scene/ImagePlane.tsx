'use client';

import { useTexture } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { ClampToEdgeWrapping, SRGBColorSpace } from 'three';

import { IMAGE_PLANE_HEIGHT, OVERSCAN } from '@/camera/cameraMath';
import type { SourceImage } from '@/types/scene';

interface ImagePlaneProps {
  image: SourceImage;
  /**
   * Subdivisions per side. Flat geometry needs exactly one; STEP 6 raises this and
   * swaps the material for a depth-displaced one without touching anything else.
   */
  segments?: number;
}

/**
 * The photograph as geometry.
 *
 * The mesh is OVERSCAN times larger than the image and the texture is inset into its
 * middle with clamped wrapping, so the pixels revealed when the camera leaves the
 * original composition are a smear of the frame edge instead of empty space.
 */
export function ImagePlane({ image, segments = 1 }: ImagePlaneProps) {
  const loaded = useTexture(image.url);
  const maxAnisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy());

  // Configure a clone rather than the loader's cached texture: the cache entry is
  // shared, and the UV inset below is specific to this mesh.
  const texture = useMemo(() => {
    const configured = loaded.clone();
    configured.colorSpace = SRGBColorSpace;
    configured.wrapS = ClampToEdgeWrapping;
    configured.wrapT = ClampToEdgeWrapping;
    configured.anisotropy = maxAnisotropy;
    configured.repeat.set(OVERSCAN, OVERSCAN);
    configured.offset.set((1 - OVERSCAN) / 2, (1 - OVERSCAN) / 2);
    configured.needsUpdate = true;
    return configured;
  }, [loaded, maxAnisotropy]);

  useEffect(() => () => texture.dispose(), [texture]);

  const size = useMemo<[number, number]>(() => {
    const height = IMAGE_PLANE_HEIGHT * OVERSCAN;
    return [height * image.aspect, height];
  }, [image.aspect]);

  return (
    <mesh>
      <planeGeometry args={[size[0], size[1], segments, segments]} />
      {/* The photograph already contains its own lighting — nothing to shade. */}
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}
