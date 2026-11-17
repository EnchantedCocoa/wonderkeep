# Visual style

How the 3D rooms should look. B chose the **film** look on Nov 17, after comparing it with the painted look in the REM lab.

## The look

- **Film:** realistic shading, ACES tone mapping, soft bloom on lights, a gentle vignette and fine grain. Depth of field keeps the middle of the room sharp and softens what is very near or far.
- **Paint** stays available with `?look=paint` (flatter colour, ink edges where brightness changes). It is not the default and new rooms are not tuned for it.
- `?look=off` turns post-processing off entirely.

## Light

- One warm motivated light per room (a lamp, a window, a candle), plus a cool fill so shadows are never black. The REM lab: amber desk lamp (key), moonlight through the window (second key, blue), a dim hemisphere fill, and the monitor's cyan glow.
- Key lights cast soft shadows (`PCFSoftShadowMap`, 1024 maps, radius about 4).
- Night rooms sit in indigo, as in the intro paintings. Walls are dark; the warm light carries the eye to what matters.
- Glows (thread markers, door halos) are small and amber, never large white blobs.

## Objects

- Real objects come from CC0 models (Poly Haven first), loaded with `swapIn` in `src/assets.js` over simple placeholder shapes. 1k glTF, textures cut to 512 px. Every file is listed in `assets/CREDITS.md`.
- `?models=off` shows the placeholders, to compare or to test without models.
- People are drawn, not downloaded: no free model so far has had a usable face. Faces are painted onto one smooth head (`faceTex` in `src/world-objects.js`), not built from small parts, so they stay clean at a distance.

## Quality

Tiers in `src/post.js`. A tier drops by itself when frames average over 33 ms for 2 s, and never climbs back.

| Tier | Depth of field | Bloom | Pixel ratio | Shadows |
| --- | --- | --- | --- | --- |
| high | on | on | up to 2 | every frame |
| medium | off | on | up to 1.5 | every frame |
| low | off (no post) | off | 1 | twice a second |

`?quality=high|medium|low` pins a tier. Screenshots for review use `?quality=high`.

## Text in the scene

Wall charts and monitor text are canvas textures. Keep type at least 28 px on a 1024 px canvas so it reads through depth of field. Labels for the player go in the HTML tooltip, not in the scene.
