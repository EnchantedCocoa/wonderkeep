# Intro frame prompts

Eight images make the five shots. Generate them in one Nano Banana chat, in the order below, so each can use the first as its style reference. The words, the lantern's glow, the dust and the fading ink are added in code, so no image should contain text or a lit glow that I can't control.

## How to run it

1. Generate image 1 (the hall) first. Regenerate until you like the style. It sets the look for everything, including the 3D rooms later.
2. For every later image, attach image 1 and paste the prompt. The prompts that say "edit" should be run on the image named in them, in the same chat.
3. Ask for 16:9 landscape at the highest resolution offered. Save as PNG with the file names below.
4. Put the files in the `wonderkeep/assets/intro/` folder on your Mac, or attach them in the thread. If a frame is close but not right, send it anyway with a note; I can often fix it in code.

Nano Banana is the better tool for the edit steps because it keeps the rest of the picture unchanged. ChatGPT is a fine fallback for images 1, 2, 4 and 6.

## Style block

Paste this at the end of every prompt that says STYLE.

```text
Hand-painted gouache and ink illustration, like concept art for a quiet, mysterious animated film. Visible brush texture and soft paper grain. Deep indigo and violet night palette (#15162d, #2a2350), with a single warm amber light source (#f2b84b) and pale moonlight. Strong silhouettes, large calm shapes, soft atmospheric haze, gentle vignette. Cinematic wide 16:9 composition. No people, no animals, no text, no letters, no numbers, no watermark, no border.
```

## The eight images

| # | File name | Shot | Made from |
| --- | --- | --- | --- |
| 1 | `intro-3-hall.png` | 3, the covered hall | New |
| 2 | `intro-1-path.png` | 1, the path and the lit window | New, with image 1 attached |
| 3 | `intro-1-trees.png` | 1, foreground trees for parallax | New, with image 2 attached |
| 4 | `intro-2-door.png` | 2, the door ajar, lantern dark | New, with image 1 attached |
| 5 | `intro-2-door-lit.png` | 2, the lantern lit | Edit of image 4 |
| 6 | `intro-4-journal.png` | 4, the blank journal | New, with image 1 attached |
| 7 | `intro-5-cloth.png` | 5, the cloth before it lifts | New, with image 1 attached |
| 8 | `intro-5-lifted.png` | 5, the cloth lifted | Edit of image 7 |

### Image 1, the covered hall

```text
The inside of a large round stone hall at night, seen from just inside the doorway at eye level. A ring of arched niches runs around the wall. In front of the niches stand about ten objects of different heights, each completely hidden under a pale dust cloth that drapes to the floor, like covered furniture in a closed house. The stone floor is thick with dust. A single line of footprints leads from the bottom of the frame toward the middle of the hall and stops halfway, with nothing beyond it. On the right, a plain wooden chair is turned away from us to face an empty wooden shelf against the wall. One pedestal on the left is bare, its cloth fallen in a heap beside it. High above, a dome painted with faint stars. Pale moonlight falls from small high windows; the lower hall is in deep shadow. Keep the center of the floor and the upper third of the picture simple and dark. STYLE
```

### Image 2, the path

```text
Match the style, palette and brushwork of the attached image exactly. A narrow gravel path at night winds from the bottom center of the frame through a dark forest toward a round stone tower-like building with a domed roof, small in the distance, upper right of center. One single window high in the building is lit warm amber; every other window is dark. The sky is deep indigo with a few faint stars and thin cloud. Low mist lies over the path. Do not paint any trees close to the viewer: the nearest trees are in the middle distance, so the left and right edges of the picture stay open. STYLE
```

### Image 3, the foreground trees

```text
Match the style and brushwork of the attached image. Paint only two large, near, dark tree trunks with bare overhanging branches, as flat near-black indigo silhouettes: one trunk along the left edge of the frame and one along the right edge, their branches reaching inward across the top. The whole middle of the picture is empty. The background must be pure flat white (#ffffff) with no texture, no shading, no ground and no sky, so the trees can be cut out. Same hand-painted brush edges on the silhouettes. 16:9, no text, no watermark.
```

### Image 4, the door ajar

```text
Match the style, palette and brushwork of the attached image exactly. A tall, heavy, arched wooden door of an old stone building at night, seen straight on from a few steps away. The door stands ajar, open about a hand's width, and beyond the gap is complete darkness. Just inside the gap, on the stone floor, sits a small unlit brass lantern with glass panes, barely visible. Worn stone steps lead up to the door from the bottom of the frame. Moonlight falls on the door from the upper left. Nothing is lit by warm light yet; the only light is cold moonlight. STYLE
```

### Image 5, the lantern lit (edit image 4)

```text
Edit this image. Keep everything exactly the same: same door, same stones, same framing, same brushwork. Change only this: the small brass lantern inside the gap is now lit. A warm amber flame glows inside it and warm light spills through the gap onto the edge of the door, the threshold and the top step. The rest of the picture stays in cold moonlight.
```

### Image 6, the journal

```text
Match the style, palette and brushwork of the attached image exactly. An old leather-bound journal lying open on a dark wooden desk, seen from directly above, so the two pages are flat and parallel to the picture. The journal fills about two thirds of the frame and sits in the center. Both pages are completely blank aged cream paper with soft stains and slightly curled edges: no writing, no lines, no marks. Beside the journal lie a quill pen and a dry inkwell, with dust on the desk. A pool of warm amber lantern light falls across the pages from the upper left, and the corners of the frame fall into deep indigo shadow. STYLE
```

### Image 7, the cloth

```text
Match the style, palette and brushwork of the attached image exactly. A close view inside the same round stone hall at night. In the center of the frame stands one stone pedestal, about waist high, with something on it completely hidden under a pale dust cloth that drapes down over the pedestal. Behind it, an arched niche in the stone wall, out of focus and dark. A small brass lantern with a warm amber flame floats in the air at the left of the pedestal, at the height of the cloth, lighting the folds of the cloth from the side. Dust hangs in the light. The upper third of the picture above the cloth is dark and empty. STYLE
```

### Image 8, the cloth lifted (edit image 7)

```text
Edit this image. Keep everything exactly the same: same pedestal, same niche, same lantern in the same place, same framing, same brushwork. Change only this: the dust cloth has been lifted away and now lies in a soft heap on the floor at the foot of the pedestal. The top of the pedestal is completely bare and empty: there is no object on it. Do not add any glow, symbol or text above the pedestal.
```

## What I check when the files arrive

- All eight share one style and palette. If one drifts, I'll say which and why.
- No text or signature anywhere, and the journal pages are blank.
- Images 5 and 8 line up with 4 and 7 closely enough to cross-fade. Small shifts I can correct.
- Image 3 has a clean white background.
