"""Tighten narration pauses + optional tempo, remapping words.json.
usage: python3 scripts/tighten_voice.py <voiceDir> [tempo=1.1]
reads voice.wav + words.json (keeps originals as *_raw), writes tightened voice.wav + words.json.
Pause caps: after . ? ! -> 0.24 s, after , ; : -> 0.13 s, else 0.07 s (reference: <1 s total gaps per video)."""
import json, os, re, subprocess, sys, shutil
d = sys.argv[1]; tempo = float(sys.argv[2]) if len(sys.argv) > 2 else 1.1
raw_wav, raw_words = f"{d}/voice_raw.wav", f"{d}/words_raw.json"
if not os.path.exists(raw_wav): shutil.copy(f"{d}/voice.wav", raw_wav); shutil.copy(f"{d}/words.json", raw_words)
words = json.load(open(raw_words))
log = subprocess.run(["ffmpeg", "-hide_banner", "-i", raw_wav, "-af", "silencedetect=noise=-40dB:d=0.06", "-f", "null", "-"], capture_output=True, text=True).stderr
st = [float(x) for x in re.findall(r"silence_start: ([0-9.]+)", log)]
en = [float(x) for x in re.findall(r"silence_end: ([0-9.]+)", log)]
dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", raw_wav]))
cuts = []  # (start, end) of audio removed
for s, e in zip(st, en):
    if s < 0.05:  # leading silence: keep 0.03
        cuts.append((0, max(0, e - 0.03))); continue
    if e > dur - 0.05:
        cuts.append((s + 0.25, dur)); continue
    prev = [w for w in words if w["end"] <= s + 0.15]
    p = prev[-1]["text"] if prev else ""
    cap = 0.24 if p[-1:] in ".?!" else 0.13 if p[-1:] in ",;:" else 0.07
    if e - s > cap:
        mid = (s + e) / 2; cuts.append((mid - (e - s - cap) / 2, mid + (e - s - cap) / 2))
cuts = [(a, b) for a, b in cuts if b - a > 0.005]
keep, t = [], 0.0
for a, b in cuts:
    if a > t: keep.append((t, a))
    t = b
if t < dur: keep.append((t, dur))
def remap(x):
    out = 0.0
    for a, b in keep:
        if x <= a: break
        out += min(x, b) - a
    return out / tempo
parts = "".join(f"[0]atrim={a:.4f}:{b:.4f},asetpts=PTS-STARTPTS[s{i}];" for i, (a, b) in enumerate(keep))
fc = parts + "".join(f"[s{i}]" for i in range(len(keep))) + f"concat=n={len(keep)}:v=0:a=1,atempo={tempo}[o]"
subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", raw_wav, "-filter_complex", fc, "-map", "[o]", "-ar", "48000", "-ac", "1", f"{d}/voice.wav"], check=True)
new = [{"text": w["text"], "start": round(remap(w["start"]), 3), "end": round(remap(w["end"]), 3)} for w in words]
json.dump(new, open(f"{d}/words.json", "w"), indent=1)
nd = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f"{d}/voice.wav"]))
print(f"{dur:.2f}s -> {nd:.2f}s  ({len(cuts)} cuts, tempo {tempo}); {len(new)/nd:.2f} w/s; last word ends {new[-1]['end']:.2f}")
