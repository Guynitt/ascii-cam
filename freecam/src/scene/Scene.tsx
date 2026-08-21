'use client';

import { Suspense, type RefObject } from 'react';

import { CameraRig } from '@/camera/CameraRig';
import { ImagePlane } from '@/scene/ImagePlane';
import type { CameraState } from '@/types/camera';
import type { SourceImage } from '@/types/scene';

export function Scene({
  image,
  targetRef,
}: {
  image: SourceImage;
  targetRef: RefObject<CameraState>;
}) {
  return (
    <>
      <color attach="background" args={['#08080a']} />
      <CameraRig targetRef={targetRef} />
      <Suspense fallback={null}>
        <ImagePlane image={image} />
      </Suspense>
    </>
  );
}
