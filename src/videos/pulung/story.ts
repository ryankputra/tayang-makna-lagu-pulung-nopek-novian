// "Makna Lagu Pulung": 47.7 s vertical cartoon short. One street corner from a lonely night to a warm
// morning, timed to the attached narration (audio/voice.mp3, last word ends at 47.14 s + 0.45 s tail).
export const FPS = 30;
export const TOTAL = 1430; // 47.67 s

export type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;

/** narration times (s) used for the cuts */
export const CUT = {
  song: 6.62,      // "Itulah realitas ... lagu berjudul Pulung"
  sky: 15.24,      // "Di lagu ini, kata pulung ..."
  stand: 24.72,    // "Liriknya seperti tamparan penyemangat"
  heart: 31.5,     // "Berhati ayam ..."
  step: 34.74,     // "Berani melangkah dulu ..."
  skyline: 37.32,  // "Karena kalau sudah waktunya jalur langit ..."
  cta: 41.8,       // "Follow ..."
  last: 47.14,
};

type Seg = { a: number; b: number; c0: Cam; c1: Cam };
const cam = (pos: V3, look: V3, fov: number, roll = 0): Cam => ({ pos, look, fov, roll });
const segs: Seg[] = [
  // 0 - 6.6: lonely night, slow push toward the slumped worker
  { a: 0, b: 199, c0: cam([0.6, 1.7, 6.5], [0.5, 1.75, -3.0], 45, 0.02), c1: cam([0.5, 1.6, 5.2], [0.4, 1.7, -2.8], 47, -0.012) },
  // 6.6 - 14.8: slide right and look down at the glowing radio
  { a: 199, b: 444, c0: cam([3.4, 1.5, 2.2], [-0.3, 0.95, -2.3], 42, 0.01), c1: cam([1.9, 1.25, 1.3], [-0.8, 0.75, -2.2], 37, -0.03) },
  // 14.8 - 24.7: low angle, the worker sits small at the bottom while the golden "pulung" streak sweeps the night sky overhead
  { a: 444, b: 741, c0: cam([2.9, 0.7, 4.2], [0.3, 1.55, -2.9], 46, 0.02), c1: cam([1.9, 0.66, 3.0], [0.2, 2.15, -2.9], 42, -0.015) },
  // 24.7 - 31.5: he is on his feet, dawn breaking behind the lamp
  { a: 741, b: 945, c0: cam([1.5, 1.5, 2.8], [0, 1.35, -2.2], 38, 0.01), c1: cam([0.95, 1.5, 1.7], [0, 1.38, -2.2], 34, -0.015) },
  // 31.5 - 34.7: close, hand on heart
  { a: 945, b: 1042, c0: cam([0.95, 1.45, 1.55], [0, 1.35, -2.1], 34, 0.02), c1: cam([0.55, 1.42, 0.95], [0, 1.38, -2.05], 32, -0.01) },
  // 34.7 - 37.1: side track as he takes the first step toward the sunrise
  { a: 1042, b: 1113, c0: cam([1.9, 1.2, 0.9], [0.35, 1.05, -1.8], 40, -0.02), c1: cam([-0.2, 1.18, 1.15], [-2.0, 1.0, -1.8], 41, 0.02) },
  // 37.1 - 41.4: crane up to the rooftops and the rising sun
  { a: 1113, b: 1242, c0: cam([1.9, 1.5, 3.2], [0, 4.5, -12], 43, 0), c1: cam([0.1, 5.2, 8.5], [0, 15, -42], 52, 0) },
  // 41.4 - end: warm close-up, small nod, hold after the last word
  { a: 1242, b: TOTAL, c0: cam([-0.05, 1.45, 1.6], [-0.55, 1.4, -1.9], 33, 0.015), c1: cam([-0.3, 1.42, 1.05], [-0.55, 1.41, -1.9], 31, -0.008) },
];

export const shotAt = (f: number) => segs.findIndex((s) => f < s.b);
export const camAt = (f: number): Cam => {
  const s = segs[Math.min(segs.length - 1, Math.max(0, shotAt(f)))];
  const k = smooth((f - s.a) / (s.b - s.a));
  const mix3 = (x: V3, y: V3) => x.map((v, i) => lerp(v, y[i], k)) as V3;
  return { pos: mix3(s.c0.pos, s.c1.pos), look: mix3(s.c0.look, s.c1.look), fov: lerp(s.c0.fov, s.c1.fov, k), roll: lerp(s.c0.roll, s.c1.roll, k) };
};

/** time of day: 0 = deep night, 1 = warm morning (the street never fully turns daylight) */
export const dawnAt = (f: number) => smooth((f / FPS - 23.6) / 13.2);

export type Pose = {
  mode: "sit" | "stand" | "walk" | "side";
  expr: "neutral" | "pained" | "dazed" | "nervous" | "relief" | "relief_open" | "stern" | "smile";
  facing: -1 | 0 | 1; tilt: number; headTilt: number; look: number; phase: number;
  x: number; z: number; y: number; mirror: boolean; blink: boolean;
};
const blinkAt = (f: number) => ((f + 17) % 83) < 3;

/** the worker's pose and place; one pure function of the frame */
export function poseAt(f: number): Pose {
  const t = f / FPS;
  const base: Pose = { mode: "sit", expr: "neutral", facing: 0, tilt: 4, headTilt: 5, look: -0.25, phase: 0, x: 0.1, z: -2.1, y: 0.12, mirror: false, blink: blinkAt(f) };
  if (f < CUT.song * FPS) return { ...base, expr: t < 2.4 ? "pained" : "dazed", tilt: 5 + 1.4 * Math.sin(t * 2.2), headTilt: 7 };
  if (f < CUT.sky * FPS) return { ...base, expr: t < 13.6 ? "pained" : "neutral", facing: 1, tilt: 3 + Math.sin(t * 2.1), look: 0.5 };
  if (f < CUT.stand * FPS) return { ...base, expr: t < 19.6 ? "nervous" : "relief", headTilt: -4, tilt: 1 + Math.sin(t * 1.8) * 0.8, look: -0.6 };
  // stands up on the cut
  if (f < CUT.step * FPS) {
    const rising = f < 900; // first 5.3 s of the shot still settling
    return { ...base, mode: "stand", expr: t < 27.1 ? "stern" : t < 28.5 ? "relief" : "relief_open", tilt: rising ? -1.5 : 0, headTilt: 0, look: 0, y: 0.12 };
  }
  if (f < CUT.skyline * FPS) {
    // profile walk toward the sunrise, from x = 0.5 to -2.3
    const k = clamp01((f - CUT.step * FPS) / (CUT.skyline * FPS - CUT.step * FPS));
    return { ...base, mode: "side", expr: "stern", x: lerp(0.5, -2.3, k), z: -2.0, phase: (t - CUT.step) * 1.1, mirror: true, look: 0, tilt: 0, headTilt: 0 };
  }
  if (f < CUT.cta * FPS) return { ...base, mode: "stand", expr: "relief", x: -2.3, z: -2.0, y: 0, look: 0, headTilt: 0 };
  return { ...base, mode: "stand", expr: t < 44.2 ? "relief" : "smile", x: -0.55, z: -1.9, facing: 0, look: -0.1, tilt: -0.8 + Math.sin(t * 1.7) * 0.6, headTilt: t > 45 ? 2 : 0, y: 0.12 };
}
