// "Makna Lagu Pulung" picture: one three.js street corner, posed per frame. Same post chain as the template:
// InkPass -> lens blur -> bloom + neutral tone map + grade. The narration is muxed at render time (GitHub workflow).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, staticFile, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { EffectComposer } from "@react-three/postprocessing";
import { BlendFunction, BloomEffect, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { World } from "./scene";
import { InkPass, noInkFallback } from "../bridge/ink";
import { LensBlur } from "../bridge/lensblur";
import { GradeEffect, GradeParams } from "../bridge/grade";
import { camAt, dawnAt, TOTAL } from "./story";

export const PULUNG_FRAMES = TOTAL;

const NIGHT: GradeParams = {
  ky: [0, 0.05, 0.15, 0.34, 0.63, 0.87, 1], sat: [0.9, 1.02, 1.0],
  tintS: [0.032, -0.012], tintM: [-0.004, 0.004], tintH: [0.002, 0.012], vig: [0.32, 0.35],
};
const DAWN: GradeParams = {
  ky: [0, 0.085, 0.24, 0.56, 0.82, 0.94, 1], sat: [1.05, 1.1, 1.08],
  tintS: [0.016, 0.008], tintM: [0.005, 0.002], tintH: [-0.01, 0.006], vig: [0.2, 0.42],
};

const makeBloom = () => {
  const b = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.55, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.6 });
  const mip = b.mipmapBlurPass;
  const setSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) => setSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new World(), []);
  const fx = useMemo(() => ({
    ink: new InkPass(scene, camera as THREE.PerspectiveCamera),
    lens: new LensBlur({ maxCoC: 24, nearScale: 1.2 }),
    bloom: makeBloom(),
    tone: new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }),
    grade: new GradeEffect(NIGHT, 1),
  }), [camera, scene]);
  useEffect(() => () => fx.ink.dispose(), [fx]);
  const cam = camera as THREE.PerspectiveCamera;
  world.update(0, f, cam, scene);
  noInkFallback(world.root);

  const dk = dawnAt(f);
  fx.grade.set(NIGHT, DAWN, dk);
  fx.grade.amount = 1;
  const c = camAt(f);
  const focus = new THREE.Vector3(...c.look);
  const fwd = focus.clone().sub(cam.position).normalize();
  const d = focus.sub(cam.position).dot(fwd);
  fx.lens.focus = Math.max(0.3, d);
  const shot = f < 199 ? 0 : f < 444 ? 1 : f < 741 ? 2 : f < 945 ? 3 : f < 1042 ? 4 : f < 1113 ? 5 : f < 1242 ? 6 : 7;
  fx.lens.cInf = [0, 9, 7, 9, 13, 0, 0, 13][shot];

  return (
    <>
      <primitive object={world.root} dispose={null} />
      <EffectComposer multisampling={4}>
        <primitive object={fx.ink} dispose={null} />
        <primitive object={fx.lens.pre} dispose={null} />
        <primitive object={fx.lens.main} dispose={null} />
        <primitive object={fx.bloom} dispose={null} />
        <primitive object={fx.tone} dispose={null} />
        <primitive object={fx.grade} dispose={null} />
      </EffectComposer>
    </>
  );
};

const useArchivo = () => {
  const [ok, setOk] = useState(false);
  const [handle] = useState(() => delayRender("Archivo Black"));
  useEffect(() => {
    let alive = true;
    const ff = new FontFace("Archivo", `url(${staticFile("fonts/ArchivoBlack-Regular.ttf")})`);
    ff.load().then((loaded) => {
      if (!alive) return;
      (document.fonts as unknown as { add: (f: FontFace) => void }).add(loaded);
      setOk(true); continueRender(handle);
    }).catch(() => { if (alive) { setOk(true); continueRender(handle); } });
    return () => { alive = false; };
  }, [handle]);
  return ok;
};

const Title: React.FC<{ f: number }> = ({ f }) => {
  const opacity = f < 12 ? f / 12 : f < 176 ? 1 : f < 202 ? (202 - f) / 26 : 0;
  if (opacity <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 118, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", opacity, fontFamily: "Archivo, sans-serif", color: "#fff6e2", textAlign: "center", lineHeight: 1.05, letterSpacing: 1 }}>
      <div style={{ fontSize: 58, textShadow: "0 4px 18px rgba(8,10,24,0.75)" }}>MAKNA LAGU PULUNG</div>
      <div style={{ fontSize: 40, marginTop: 6, color: "#ffd9a2", textShadow: "0 3px 14px rgba(8,10,24,0.8)" }}>- NOPEK NOVIAN</div>
    </div>
  );
};

const Fade: React.FC<{ f: number }> = ({ f }) => {
  const a = f < 10 ? 1 - f / 10 : f > TOTAL - 14 ? (f - (TOTAL - 14)) / 14 : 0;
  if (a <= 0) return null;
  return <AbsoluteFill style={{ background: "#120e18", opacity: a * 0.85, pointerEvents: "none" }} />;
};

export const PulungShort: React.FC = () => {
  const f = useCurrentFrame();
  useArchivo();
  return (
    <AbsoluteFill style={{ background: "#0a0f22" }}>
      <ThreeCanvas width={1080} height={1920} shadows gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
        camera={{ fov: 40, near: 0.1, far: 1200 }}>
        <Inner />
      </ThreeCanvas>
      <Title f={f} />
      <Fade f={f} />
    </AbsoluteFill>
  );
};
