# Look rules

What every frame of this style should look like. The exact values live in the code (`lights.ts`, `paint.ts`,
`ink.ts`, `lensblur.ts`, `grade.ts`, `toon.ts`, `story.ts`); `SKILL.md` lists the final ones under "Final look values".
Check every still against this list.

## Ink
- The 3D world has its own black ink lines: outer silhouettes, depth jumps and sharp creases. No lines on every
  wall-floor join and none on the horizon.
- Lines are a few pixels wide at 1080x1920 and get only slightly thinner with distance.
- Character cards are never outlined by the world ink; they carry their own dark plum outline, a little heavier on
  the shadow side.

## Colour and light
- Day: a saturated blue sky that is lighter at the horizon, warm sunlit surfaces, cool tint only in the shade, no
  crushed blacks outside the ink.
- Golden hour: a low backlit sun, a peach horizon, violet-blue shadows (never brown or grey).
- Painted, muted building colours (brick, cream, ochre, terracotta) and warm grey stone. Nothing lemon yellow, no
  lavender on lit faces.
- Fog takes the horizon colour and only starts at a distance. Bloom only on things that glow.

## Depth
- Depth of field on close-ups, medium shots and inserts (roughly a third of the video), focused on the eyes of the
  nearest character. Establishing and wide shots stay sharp.
- Foreground props frame about a third of the shots and must be recognisable, never a cut-off blob.

## Camera
- Hard cuts on big jumps in place or time; everything else glides with an ease-in-out move of about 1 second.
- Every hold creeps in slowly (no frozen holds); a slightly faster push on punch words.
- Small rolls of a few degrees, short sign-flipping shakes on impacts. No hand-held float.

## Characters
- Flat 2D cards: bean-shaped heads (a little taller than wide), stick limbs, dot hands, about 3.5 heads tall.
- Simple faces with a library of expressions, no blush, no eye highlights, regular blinks.
- Walks bob slightly, lean a little forward and keep the feet planted; a tight contact shadow under the feet.
- Characters are lit by the scene (they get the sun and shade of where they stand), not flat-emissive.

## Overall
- One idea per shot, readable in a second on a phone.
- No film grain (it multiplies the file size and turns to mush after compression).
