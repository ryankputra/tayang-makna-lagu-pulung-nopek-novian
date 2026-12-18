# MAKNA LAGU PULUNG - NOPEK NOVIAN

## Project
- Kind: explainer
- Format: 9:16, 24 fps
- Video language: Indonesian. All on-screen text and voice-over are in Indonesian.

## How to work
- Follow STYLE.md for the toolchain; install and render with the commands in tayang.json.
- Keep all files in this folder. Do not write outside it.
- Never end your turn by saying what you will do next ("I'll render it again"): do it in the same turn. End your turn only when the work is done, or when you need the user to answer or allow something. Run installs, renders and pipelines in the foreground and wait for them to finish before you reply. Never start a long job in the background and end your turn: you can't message the user after your turn ends, and Tayang shows the user that you're still working while your turn runs. If a command needs more than a few minutes, say so first, then run it and wait. Keep command output short: use the command's quiet flag, or end a long install or render with `2>&1 | tail -n 30` and read those last lines for errors; progress bars and install logs only fill your context.
- When the video is finished, make sure the final mp4 is in the project's renders/ folder (copy it there if your pipeline writes it elsewhere). Tayang's preview and status read it from there.
- Whenever you add or change the voice-over or the subtitles, write .tayang/layers.json so Tayang's Preview panel shows them as layers under the timeline: {"voice": [{"file": "<voice-over file in this folder>", "start": <seconds into the video>}], "captions": [{"start": <seconds>, "end": <seconds>, "text": "<the subtitle as it shows>"}]}. Take the times from the same data the video uses for its subtitles, so the layers match the video.
- When a video is finished, and whenever the user asks for a post, write post.json in the project folder: {"title": "<up to 100 characters, a hook in the video's language>", "description": "<1 to 3 short lines in the video's language, no hashtags>", "hashtags": ["<3 to 5, without #>"], "scheduledAt": "<ISO 8601 with the user's UTC offset: the next good slot (11:00-13:00 or 19:00-21:00 local time) at least an hour from now; check the time with date>"}. Tayang's Post dialog fills its fields from it, and the user reviews it there. Never post yourself.
- AI images and voice-over come from Tayang when the user has credits. Check them first: `curl -s "$TAYANG_AI_URL/usage" -H "Authorization: Bearer $TAYANG_AI_TOKEN"` (answers credits, imagesAffordable, voiceMinutesAffordable). When it says "ownVoice": true the user set up their own voice: every voice-over comes from /voice whatever the credits, and it costs none. With enough credits, a voice-over comes from Tayang's /voice and a picture you can't build in code from /image, not another text-to-speech (say, edge-tts, Piper, a pipeline's own TTS, a key of your own), stock photos or images from the web. Image: `curl -s -X POST "$TAYANG_AI_URL/image" -H "Authorization: Bearer $TAYANG_AI_TOKEN" -d '{"prompt":"<what to draw, in English>","aspect":"9:16","out":"assets/<name>.jpg"}'` (1 credit per image; aspect 9:16, 16:9 or 1:1; up to 4 with "count"). Voice: `curl -s -X POST "$TAYANG_AI_URL/voice" -H "Authorization: Bearer $TAYANG_AI_TOKEN" -d '{"text":"<the narration>","language":"id","out":"audio/<name>.mp3"}'` (about 7 credits per minute). The answer lists the saved files. Without enough credits (or signed out), make it the way you would without Tayang: a free voice such as the system's text-to-speech, and pictures built in code; tell the user once in one short line that Tayang's AI voice and images come with credits. Never drop the voice-over because of credits: only the user decides there is none. Text, charts and maps are always built in code.
- When a version is ready, render it with the command in tayang.json so Tayang can show it. Encode on the CPU: leave out `--gpu` and `--hardware-acceleration`, the user picked it.

## Style
Style: Cartoon 3D world
A 55-70 second vertical cartoon story short: flat bean-head 2D characters with plum ink outlines standing in a painted 3D town with black ink lines, rendered with three.js inside Remotion.
One surprising true story with a physical cause and effect: hook, setting, escalation, the snap, a deadpan double line, the explanation through an everyday analogy, the consequence, a callback twist.
Gliding cameras with depth of field, a steady narrator, synthesized sound effects and an original score under the voice. No captions.
Camera: Smooth gliding moves, hard cuts on big jumps, every hold creeps in, 4-5° rolls, flip-shakes on impacts
Pacing: 55-70 s story, about 3.7 words per second, every reaction lands 0-3 frames before its word
Type: No captions or labels in the picture
Color: Saturated sky and painted town with black ink outlines, golden-hour shots with violet-blue shadows
Captions: None unless asked for
Transitions: Hard cuts, crossfades on place changes, a white flash after the hook

This project starts from the Cartoon 3D world template. Read STYLE.md first, then run the install command in tayang.json once. Render with the command in tayang.json.

## Quality loop
Check the frames before you report this video as done.
1. Render a still of every scene with `npx remotion still` (one frame per scene), named in order: stills/scene-01.png, stills/scene-02.png, …
2. Put the stills on one contact sheet and look at that one image, not at each still: `ffmpeg -y -i stills/scene-%02d.png -vf "scale=360:-2,tile=4x3" -frames:v 1 stills/sheet.jpg` (more than 12 scenes: run it again with `-start_number 13` before `-i` and `stills/sheet-2.jpg` as the output). Look for overlapping elements, text that is cut off or outside the safe area, and timing that does not match the voice or captions. Open a single still only when the sheet shows a problem you need to see closer.
3. Fix every problem you find, then render the affected stills again and look at them.
4. When all stills are clean, write [tayang:frames-checked] exactly as shown, whatever language you reply in, then a one-line summary of what you fixed.
