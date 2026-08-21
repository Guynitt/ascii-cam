'use client';

import { useTexture } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import { ClampToEdgeWrapping, PlaneGeometry, SRGBColorSpace } from 'three';

import {
  DEFAULT_FOCAL_LENGTH,
  fitDistance,
  IMAGE_PLANE_HEIGHT,
  MESH_SEGMENTS_LONG_EDGE,
  OVERSCAN,
} from '@/camera/cameraMath';
import { sampleDepth } from '@/depth/sampleDepth';
import type { DepthMap } from '@/types/depth';
import type { SourceImage } from '@/types/scene';

interface ImagePlaneProps {
  image: SourceImage;
  /** `null` until a DepthProvider has run; the mesh stays flat until then. */
  depth: DepthMap | null;
  /** 0 collapses the scene back to a flat photograph. */
  depthStrength: number;
}

/**
 * The photograph as geometry.
 *
 * The mesh is OVERSCAN times larger than the image and the texture is inset into its
 * middle with clamped wrapping, so the pixels revealed when the camera leaves the
 * original composition are a smear of the frame edge instead of empty space.
 */
export function ImagePlane({ image, depth, depthStrength }: ImagePlaneProps) {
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

  const geometry = useMemo(
    () => buildGeometry(image.aspect, depth, depthStrength),
    [image.aspect, depth, depthStrength],
  );

  useEffect(() => () => geometry.dispose(), [geometry]);

  return (
    <mesh geometry={geometry}>
      {/* The photograph already contains its own lighting — nothing to shade. */}
      <meshBasicMaterial map={texture} toneMapped={false} />
    </mesh>
  );
}

/**
 * Builds the image plane, displaced by depth.
 *
 * Vertices move **along the rays of the original camera** rather than along Z. A point
 * slid toward or away from that camera along its own view ray projects to the same
 * place from it, so the reset composition still reproduces the upload exactly —
 * parallax only appears once the camera leaves that position. Displacing along Z
 * instead would warp the picture the moment depth was switched on.
 */
function buildGeometry(
  aspect: number,
  depth: DepthMap | null,
  depthStrength: number,
): PlaneGeometry {
  const height = IMAGE_PLANE_HEIGHT * OVERSCAN;
  const width = height * aspect;

  const flat = depth === null || depthStrength === 0;
  const long = MESH_SEGMENTS_LONG_EDGE;
  const segmentsX = flat ? 1 : Math.max(1, Math.round(aspect >= 1 ? long : long * aspect));
  const segmentsY = flat ? 1 : Math.max(1, Math.round(aspect >= 1 ? long / aspect : long));

  const geometry = new PlaneGeometry(width, height, segmentsX, segmentsY);
  if (flat) return geometry;

  // The camera that reproduces the upload. Fixed to the default lens: it is a property
  // of the reconstruction, not of wherever the user has since moved the camera.
  const origin = fitDistance(DEFAULT_FOCAL_LENGTH, aspect);
  const positions = geometry.attributes.position.array as Float32Array;

  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i];
    const y = positions[i + 1];

    // UV of this vertex on the overscanned plane, inset onto the image the same way
    // the texture is, with v flipped into top-down image order.
    const u = (x / width) * OVERSCAN + 0.5;
    const v = 0.5 - (y / height) * OVERSCAN;
    const d = sampleDepth(depth, u, v);

    // Slide along the ray from the origin camera: nearer for high depth values.
    const scale = 1 - depthStrength * (d - 0.5);
    positions[i] = x * scale;
    positions[i + 1] = y * scale;
    positions[i + 2] = origin * (1 - scale);
  }

  geometry.attributes.position.needsUpdate = true;
  geometry.computeBoundingSphere();
  return geometry;
}
