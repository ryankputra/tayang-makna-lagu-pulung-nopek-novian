// Narrate an episode's SCRIPT.md (the "## Script" section) with ElevenLabs in ONE take (steady tone),
// with per-word timings from the TTS alignment.  Usage: node scripts/voice.mjs <episodeDir> [voiceId] [speed]
//   -> <ep>/voice/voice.mp3, voice.wav (48 kHz mono), words.json [{text,start,end}]
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
for (const l of fs.existsSync(".env") ? fs.readFileSync(".env", "utf8").split("\n") : []) {
  const m = l.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
  if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
}
const [epDir, voiceId = process.env.NARRATOR_VOICE_ID, speed = "1.1"] = process.argv.slice(2);
if (!voiceId) {
  console.error("No narrator voice: set NARRATOR_VOICE_ID in .env to an ElevenLabs voice id (or pass it: node scripts/voice.mjs <dir> <voiceId>).");
  process.exit(1);
}
const md = fs.readFileSync(path.join(epDir, "SCRIPT.md"), "utf8");
const text = md.split(/^## Script.*$/m)[1].split(/^## /m)[0].trim().split("\n").map((s) => s.trim()).filter(Boolean).join(" ");
const out = path.join(epDir, "voice");
fs.mkdirSync(out, { recursive: true });
const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}/with-timestamps?output_format=mp3_44100_128`, {
  method: "POST",
  headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "content-type": "application/json" },
  body: JSON.stringify({ text, model_id: process.env.TTS_MODEL || "eleven_v4", voice_settings: { stability: 0.6, similarity_boost: 0.8, speed: Number(speed) } }),
});
const body = await res.json();
if (!res.ok) throw new Error(`${res.status} ${JSON.stringify(body).slice(0, 400)}`);
fs.writeFileSync(path.join(out, "voice.mp3"), Buffer.from(body.audio_base64, "base64"));
const a = body.alignment, words = [];
for (const m of text.matchAll(/\S+/g)) {
  const i = m.index, j = i + m[0].length - 1;
  const s = a.character_start_times_seconds[i], e = a.character_end_times_seconds[Math.min(j, a.character_end_times_seconds.length - 1)];
  if (s != null) words.push({ text: m[0], start: +s.toFixed(3), end: +e.toFixed(3) });
}
fs.writeFileSync(path.join(out, "words.json"), JSON.stringify(words, null, 1));
fs.writeFileSync(path.join(out, "script.txt"), text + "\n");
execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-i", path.join(out, "voice.mp3"), "-ar", "48000", "-ac", "1", path.join(out, "voice.wav")]);
const dur = parseFloat(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path.join(out, "voice.wav")]).toString());
console.log(`voice ${voiceId}: ${words.length} words, ${dur.toFixed(2)} s, ${(words.length / dur).toFixed(2)} w/s`);
