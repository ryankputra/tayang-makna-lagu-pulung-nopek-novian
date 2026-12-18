"""Insert breathing pauses (holds) into a tightened narration, remapping words.json.
usage: python scripts/add_holds.py <episodeDir>
reads <ep>/holds.json {"holds": [[P, n], ...]} (P = frame on the pre-hold timeline at 30 fps, n = frames of silence),
<ep>/voice/voice_tight.wav + words_tight.json (made from voice.wav/words.json on first run), writes voice.wav + words.json.
Each hold goes in the quietest 10 ms of the gap before the first word starting at frame >= P (or at the end).
A negative n CUTS |n| frames starting exactly at frame P (words starting inside the cut are dropped): used to remove a
line without re-recording; R() in story.ts and the audio scripts handle negative entries the same way."""
import json, os, sys, shutil
import numpy as np
from scipy.io import wavfile
FPS = 30
ep = sys.argv[1]; d = f"{ep}/voice"
if not os.path.exists(f"{d}/voice_tight.wav"):
    shutil.copy(f"{d}/voice.wav", f"{d}/voice_tight.wav"); shutil.copy(f"{d}/words.json", f"{d}/words_tight.json")
sr, x = wavfile.read(f"{d}/voice_tight.wav")
x = x.astype(np.float32); words = json.load(open(f"{d}/words_tight.json"))
holds = sorted(json.load(open(f"{ep}/holds.json"))["holds"])
cuts = []  # (sample index on the old timeline, n samples)
for P, n in holds:
    if n < 0:
        cuts.append((int(P / FPS * sr), n)); print(f"cut {-n:2d} f at frame {P:4d}"); continue
    nxt = next((i for i, w in enumerate(words) if round(w["start"] * FPS) >= P), None)
    if nxt is None: cuts.append((len(x), n)); continue
    a = words[nxt - 1]["end"] - 0.06 if nxt else 0.0; b = words[nxt]["start"] + 0.03
    i0, i1 = int(a * sr), max(int(a * sr) + 1, int(b * sr) - int(0.01 * sr))
    win = int(0.01 * sr)
    rms = [np.sqrt(np.mean(x[i:i + win] ** 2)) for i in range(i0, i1, max(1, win // 4))]
    at = i0 + int(np.argmin(rms)) * max(1, win // 4) + win // 2
    cuts.append((at, n)); print(f"hold {n:2d} f at frame {P:4d}: before '{words[nxt]['text']}', t={at / sr:.3f}s rms={min(rms):.1f}")
parts, last = [], 0
for at, n in sorted(cuts):
    if n < 0: parts.append(x[last:at]); last = at + int(round(-n / FPS * sr)); continue
    parts += [x[last:at], np.zeros(int(round(n / FPS * sr)), np.float32)]; last = at
parts.append(x[last:])
y = np.concatenate(parts)
wavfile.write(f"{d}/voice.wav", sr, np.clip(y, -32768, 32767).astype(np.int16))
def shift(fr): return sum(n for P, n in holds if fr >= P)
cutspans = [(P, P - n) for P, n in holds if n < 0]
words = [w for w in words if not any(a <= w["start"] * FPS < b for a, b in cutspans)]
new = [{**w, "start": round(w["start"] + shift(round(w["start"] * FPS)) / FPS, 3), "end": round(w["end"] + shift(round(w["start"] * FPS)) / FPS, 3)} for w in words]
json.dump(new, open(f"{d}/words.json", "w"), indent=1)
print(f"{len(x) / sr:.2f}s -> {len(y) / sr:.2f}s; +{sum(n for _, n in holds)} frames")
