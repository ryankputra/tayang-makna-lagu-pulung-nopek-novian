# Cartoon 3D world

A 55-70 second vertical (1080x1920, 30 fps) cartoon story short: flat 2D "bean-head" characters drawn on cards with
plum ink outlines, standing in a colourful painted 3D town that has black ink lines, depth of field, a saturated sky
and golden-hour light. Cameras glide, cut on big jumps and creep in on every hold. A steady narrator tells one true
story with a physical cause and effect; the sound is synthesized effects plus an original march-style score ducked
under the voice. There are no captions or labels in the picture. Everything renders locally with three.js inside
Remotion; there is no AI video generator.

The worked example in this project is a 67 s short about a bridge that collapsed under soldiers marching in step
(composition `BridgeShort`). Every new video starts from it.

## Files

| Path | What it is |
|---|---|
| `.claude/skills/cartoon-3d-short/SKILL.md` | The full method: pipeline, script formula, final look values, gotchas, readability traps. Read it first |
| `.claude/skills/cartoon-3d-short/LOOK.md` | The look rules to check every still against: ink, colour and light, depth, camera, characters |
| `.claude/skills/cartoon-3d-short/templates/` | A pristine copy of the example's code (`bridge/`), sound (`audio/`) and helper scripts, plus `SCRIPT_example.md` (the layout of `SCRIPT.md`, with placeholders) |
| `src/Root.tsx` | Registers the one composition, `BridgeShort` (Tayang renders this id) |
| `src/videos/bridge/` | The video: `story.ts` (shots, cameras, timing), `world.ts`, `build.ts`, `paint.ts`, `lights.ts`, `shade.ts` (the 3D world), `toon.ts`, `cast.ts`, `cardshade.ts` (characters), `Bridge.tsx`, `ink.ts`, `lensblur.ts`, `grade.ts` (post) |
| `public/bridge/kenney/` | The 3D props this video loads (`staticFile("bridge/kenney/<name>.glb")`) |
| `public/kenney/` | Kenney CC0 kits to pick new props from (nature, fantasy town, city, roads, car, furniture) |
| `public/fonts/` | Archivo Black and its licence |
| `audio/` | The sound in Python: `timeline.py` (the picture's timing mirrored), `sfx_gen.py`, `sfx.py`, `instruments.py`, `music.py`, `dsp.py`, `mix.py` |
| `scripts/` | `voice.mjs` (ElevenLabs voice with word timings), `tighten_voice.py`, `add_holds.py`, `bridge-stills.mjs` (stills), `short_qa.py` (frame-by-frame QA) |

`SKILL.md` was written for one person's setup. In this project: the voice lives in `voice/` and the script in
`SCRIPT.md`, both at the project root (not `~/bridge-short/`); and the user's rules come from the user, so treat
its "User rules that apply" list as the defaults of this style, not as instructions about delivering or publishing.

## Make a new video

Each Tayang project is one video, so edit the example in place: keep the composition id `BridgeShort` and the folder
`src/videos/bridge/`, and replace the story, the world layout and the cast. The untouched original stays in
`.claude/skills/cartoon-3d-short/templates/bridge/` if you need to look back.

1. **Topic and facts.** One surprising true story with a visible physical cause and effect, plus an everyday analogy
   that explains it. Write the facts and their sources at the top of `SCRIPT.md`. Story, characters and voice are
   always original: never copy another video's script, characters or shots.
2. **Script** in `SCRIPT.md` under a `## Script` heading, about 3.7 words per second, 55-70 s, following the beat
   formula in `SKILL.md` (hook, setting, escalation, snap, deadpan double line, explanation, consequence, callback).
   Show it to the user and wait for approval before you make the voice.
3. **Voice.** `node scripts/voice.mjs .` reads `SCRIPT.md` and writes `voice/voice.mp3`, `voice/voice.wav` and
   `voice/words.json` (needs `ELEVENLABS_API_KEY` and `NARRATOR_VOICE_ID`, the ElevenLabs voice the user picks, in `.env`, which the user
   creates; never ask for the key in chat).
   Optional: `python3 scripts/tighten_voice.py voice` to tighten pauses, `python3 scripts/add_holds.py .` with a
   `holds.json` for breathing pauses. Hand-check the word timings: everything is timed to `voice/words.json`.
4. **Shot plan** in `src/videos/bridge/story.ts`: `SHOTS`, `XFADE`, `FLASH_AT`, `CAMS`, `KICKS`, `DOF`/`dofAt`,
   `FOREGROUND`, and `TOTAL` (the length in frames). Every visual reaction lands 0-3 frames before its word.
5. **World** (`build.ts`, `world.ts`, `paint.ts`, `lights.ts`, `shade.ts`): the set, painted textures, light presets.
   For new props copy the `.glb` files you need from `public/kenney/<kit>/` into `public/bridge/kenney/` and add them
   to the kit list in `world.ts`; recolour them in `build.ts`.
6. **Characters** (`toon.ts`, `cast.ts`, `cardshade.ts`): draw the new cast with the `Pen` API; keep the proportions
   and ink values from `SKILL.md`.
7. **Sound.** Lock the picture timing first. Mirror the new shots and events in `audio/timeline.py`, adapt the cue list
   in `audio/sfx.py` and the score in `audio/music.py`, then `python3 audio/mix.py` writes `audio/mix.wav`, the stems
   and `audio/cues.md`. Python needs `numpy`, `scipy` and `pillow` (use a virtual environment in `.venv`).

Keep the look values from `SKILL.md` (light presets, albedos, ink widths, lens blur, post order, character
proportions): the look lives in them, the story lives in `story.ts`, the `build.ts` layout and the `cast.ts` roles.

## Render

Tayang's render command renders the picture at 1080x1920:

```
npx remotion render src/index.ts BridgeShort <output.mp4> --gl=angle
```

The final export in this style is 2K (1440x2560): add `--codec h264 --crf 16 --scale 1.3333`. Remotion writes a silent
audio track, so put the mix on afterwards:

```
ffmpeg -i <video.mp4> -i audio/mix.wav -map 0:v:0 -map 1:a:0 -c:v copy -c:a aac -b:a 192k -shortest <final.mp4>
```

Every Remotion bundle copies `public/` into the temp folder and leaves it there. Set `REMOTION_TMP` to a folder with
room (the stills script uses it) and ask the user before deleting old `remotion-webpack-bundle-*` folders.

## Quality loop

1. Stills: `node scripts/bridge-stills.mjs out/stills/x_ 100,400,700 0.5` renders frames at half size (bundles once,
   about 3-8 s per frame after a ~40 s bundle). Look at every one.
2. Check them against `LOOK.md` and the final look values in `SKILL.md`: ink width and colour, day and golden
   colour, depth of field on close-ups only, characters' proportions, nothing blocking the camera, foreground props
   recognisable, and the readability traps listed at the end of `SKILL.md`.
3. Fix, re-render the same frames, compare. Change one area at a time (camera, world, materials, characters, post).
4. After the full render: `python3 scripts/short_qa.py <video.mp4> out/qa shots.json` checks every frame for black,
   white, frozen and popping frames, loudness and specs, and writes contact sheets. Fix everything it reports.
5. Watch the final once with sound: every reaction on its word, music under the voice, no frozen holds.

## Licences

- `.claude/skills/cartoon-3d-short/` is MIT licensed (Copyright (c) 2026 Mr omi); the licence text is in its `LICENSE`.
  Keep that file with the skill.
- The Kenney models in `public/kenney/` and `public/bridge/kenney/` are by Kenney (kenney.nl), Creative Commons Zero
  (CC0 1.0): free for personal and commercial use, credit optional (see `public/kenney/LICENSE-nature.txt` and
  `public/kenney/furniture-kit/LICENSE.txt`).
- `public/fonts/ArchivoBlack-Regular.ttf` is Archivo Black, licensed under the SIL Open Font License 1.1; the licence
  text is in `public/fonts/OFL.txt`. Keep it next to the font.
