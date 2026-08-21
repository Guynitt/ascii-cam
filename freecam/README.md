# FREECAM

Turn any image into a shoot.

A virtual photography and art-direction tool. Upload a still, then move a real
perspective camera around it to explore alternative compositions — lower, 15° left,
closer, wider. It is not an image editor, and there is no prompt box: you operate a
camera.

**Don't describe the shot. Find the shot.**

## Status

V1 prototype, STEPS 1–6 of the build plan:

- [x] 1 — App shell and upload flow
- [x] 2 — Three.js viewport
- [x] 3 — Uploaded image displayed correctly in the scene
- [x] 4 — Perspective camera with orbit / pan / dolly, movement limits, RESET
- [x] 5 — Lens presets (24 / 35 / 50 / 85mm)
- [x] 6 — `MockDepthProvider` and 2.5D displacement
- [ ] 7 — Visual feedback at the reconstruction limit
- [ ] 8 — CAPTURE and the shots strip
- [ ] 9 — ORIGINAL / CURRENT comparison
- [ ] 10 — Interaction and UI polish

## Running it

```bash
npm install
npm run dev        # http://localhost:3000
npm run build
npx tsc --noEmit   # types
npx eslint .       # lint
```

## Controls

| Input          | Move  |
| -------------- | ----- |
| Drag           | Orbit |
| Shift + drag   | Pan   |
| Scroll         | Dolly |

The sidebar exposes the same six axes as sliders, plus lens presets, parallax strength
and RESET. Mouse and sliders write to one shared `CameraState`, so they always agree.

## How it is put together

```
src/
  app/          Next entry, design tokens
  components/   App shell, upload, workspace chrome, UI primitives
  camera/       CameraState, limits, framing maths, rig, input, sidebar panel
  scene/        Gate, R3F canvas, image plane
  depth/        DepthProvider contract, MockDepthProvider, sidebar panel
  render/       RenderProvider contract         (implementations: STEP 8)
  shots/        Shots strip                     (capture: STEP 8)
  types/        CameraState, Shot, DepthMap, SceneState
  lib/          Image decoding, clamp/damp helpers
```

### The camera is state, not a matrix

`CameraState` describes camera *moves* — `orbitYaw`, `orbitPitch`, `dolly`, `truck`,
`pedestal`, `tilt`, `focalLength`. It survives a window resize, a lens change and a
JSON round-trip, which is exactly what a saved `Shot` needs to restore a composition
later.

`useCameraState` owns the clamped target; `CameraRig` damps toward it on the animation
loop. The target lives in a ref, so dragging never re-renders the React tree — the
sidebar reads a mirrored snapshot instead.

### The gate is locked to the image

The canvas is letterboxed to the source image's exact aspect ratio. Because the camera
aspect then equals the image plane's aspect, one distance fits the plane in both axes
at once:

```
fov(fl)         = 2·atan(filmHeight / 2fl)      // 36mm full-frame gauge
fitDistance(fl) = 1 / tan(fov(fl) / 2)          // plane half-height is 1
```

`dolly` is stored as a multiple of that fit distance, so `dolly === 1` reproduces the
uploaded image edge to edge, at any focal length and any window size. RESET is
therefore exact, not approximate — verified at a mean pixel delta of 0.000/255.

### A lens change moves the camera

Swapping to 24mm does not simply widen the field of view from where you stand. Because
`dolly` is normalized to the fit distance, the camera moves to hold the framing and
what changes is **perspective compression** — 24mm sits at distance 2.0 and exaggerates
depth, 85mm sits at 7.08 and flattens it.

That is the honest behaviour for 2.5D: there is nothing outside the photograph to
reveal, so a wider lens cannot give you a wider shot. What it can give you is the
compression difference photographers actually choose a lens for. Framing stays put
through the transition too, since FOV and distance both derive from the same damped
focal length.

### Movement is deliberately restrained

±20° horizontal, ±15° vertical, dolly 0.55–1.10×. This is 2.5D; past those angles the
reconstruction stops being convincing. Every write is clamped, and `limitPressure`
reports 0–1 as an axis approaches its stop (the sliders already tint; the viewport
indicator lands in STEP 7).

The image mesh is 1.5× the image and the texture is inset into its middle with clamped
wrapping, so moving off the original composition reveals a smear of the frame edge
rather than empty space.

### Depth is displaced along the original camera's rays

`MockDepthProvider` blends three priors — a radial subject term, image luminance, and a
vertical ground term — then blurs hard, because a displaced mesh shears on hard depth
edges. No model is involved; it exists so the camera system can be built and tuned
without inference.

The displacement itself is the part worth knowing about. Vertices slide **along the
view rays of the original camera** rather than along Z:

```
p' = C + (p − C) · s        C = original camera, s = 1 − strength·(depth − 0.5)
```

A point moved along its own view ray projects to the same pixel from that camera, so
switching depth on does not warp the picture — the upload is still reproduced exactly at
RESET, and parallax appears only once the camera leaves that position. Displacing along
Z instead would have distorted the original composition the moment depth arrived.

Verified both directions: at the original camera, strength 0 and strength 0.30 differ by
0.063/255; a step off it, the same change differs by 4.9/255.

### Swapping in AI later

`DepthProvider` has its mock implementation; `RenderProvider` has none yet, on purpose:

- `DepthProvider.estimate(image)` → normalized `DepthMap`. Swapping `MockDepthProvider`
  for a `DepthAnythingProvider` is a change to one line in `Workspace.tsx`; nothing
  downstream of `estimate` knows which one ran.
- `RenderProvider.capture(request)` → `RenderResult`. `RenderRequest` already carries
  everything an `AIRenderProvider` will need — source image, depth map, `CameraState`,
  focal length, and the rough warped frame — so `LocalRenderProvider` (just the
  viewport's own pixels) and a generative provider satisfy the same signature.

Geometry is rebuilt on the CPU when depth or strength changes, which keeps the verified
`meshBasicMaterial` colour path intact. If that ever costs too much, the same maths
moves into a vertex shader behind the identical props.

## Known upstream notice

`@react-three/fiber@9.7.0` constructs a `THREE.Clock`, deprecated in three r183, so the
console logs one deprecation warning per canvas mount. It comes from the library, not
this app, and is harmless until R3F moves to `THREE.Timer`.
