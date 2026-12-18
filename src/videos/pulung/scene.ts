// The street corner: one small 3D set under the same two-tone + ink + grade pipeline as the Cartoon 3D world
// template. Night to morning is a single blend (dawnAt), so nothing pops between shots.
import * as THREE from "three";
import { Pen, bodyFront, bodySide, Outfit, fxCloud, fxNote, fxContact } from "../bridge/toon";
import { Pool, Actor, Fx } from "../bridge/cast";
import { TONE, CHAR, untone } from "../bridge/shade";
import { NOINK } from "../bridge/ink";
import { CARD_K } from "../bridge/cardshade";
import { FPS, camAt, dawnAt, poseAt, TOTAL, smooth, clamp01, lerp, V3 } from "./story";

const WORKER: Outfit = {
  jacket: "#4a8a7e", pants: "#3c4455", boots: "#2e262b", hat: "hair", hair: "#2b2320", skin: "#e8b98c", build: "adult",
};

const ctex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
  const g = cv.getContext("2d")!; draw(g);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true;
  return t;
};
const radial = (r: number, stops: [number, string][]) => ctex(r, r, (g) => {
  const gr = g.createRadialGradient(r / 2, r / 2, 0, r / 2, r / 2, r / 2);
  for (const [k, c] of stops) gr.addColorStop(k, c);
  g.fillStyle = gr; g.fillRect(0, 0, r, r);
});
const starTex = () => radial(64, [[0, "rgba(255,255,255,1)"], [0.35, "rgba(255,255,255,0.9)"], [1, "rgba(255,255,255,0)"]]);
const glowTex = () => radial(256, [[0, "rgba(255,255,255,1)"], [0.18, "rgba(255,240,210,0.9)"], [0.5, "rgba(255,200,130,0.28)"], [1, "rgba(255,190,120,0)"]]);
const poolTex = () => radial(256, [[0, "rgba(255,206,140,0.9)"], [0.45, "rgba(255,190,120,0.35)"], [1, "rgba(255,190,120,0)"]]);
const sunTex = () => radial(128, [[0, "rgba(255,255,255,1)"], [0.6, "rgba(255,245,225,1)"], [1, "rgba(255,240,220,0)"]]);
const haloTex = () => radial(256, [[0, "rgba(255,240,210,0.75)"], [0.35, "rgba(255,190,120,0.4)"], [0.72, "rgba(255,150,90,0.12)"], [1, "rgba(255,150,90,0)"]]);

type Mats = Record<string, THREE.MeshLambertMaterial>;

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actor: Actor;
  private contact: Fx;
  private camera!: THREE.PerspectiveCamera;
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyU: Record<string, THREE.IUniform>;
  private fog = new THREE.Fog("#1a2040", 18, 170);
  private stars: THREE.Points; private starMat: THREE.PointsMaterial;
  private sunDisc: THREE.Sprite; private sunHalo: THREE.Sprite; private haze: THREE.Sprite;
  private clouds: THREE.Sprite[] = [];
  private windows: THREE.MeshBasicMaterial; private windowDim: THREE.MeshBasicMaterial;
  private lampGlow: THREE.Sprite; private lampBulb: THREE.MeshBasicMaterial; private lampPool: THREE.MeshBasicMaterial;
  private notes: { s: THREE.Sprite; mat: THREE.SpriteMaterial; k: number }[] = [];
  private comet: { s: THREE.Sprite; mat: THREE.SpriteMaterial; k: number }[] = [];
  private heart: THREE.Sprite;
  private radioLight: THREE.MeshBasicMaterial;
  private winMeshes: THREE.Mesh[] = [];
  private m4 = new THREE.Matrix4(); private v3 = new THREE.Vector3();

  constructor() {
    const R = this.root;
    const M: Mats = {};
    const lam = (color: string) => { const m = new THREE.MeshLambertMaterial({ color }); M[color] = m; return m; };

    // ---------- sky ----------
    this.skyU = { cTop: { value: new THREE.Color() }, cMid: { value: new THREE.Color() }, cHor: { value: new THREE.Color() },
      glow: { value: new THREE.Color() }, glowK: { value: 0.4 } };
    const skyMat = new THREE.ShaderMaterial({
      uniforms: this.skyU, side: THREE.BackSide, depthWrite: false, fog: false,
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
      fragmentShader: `uniform vec3 cTop, cMid, cHor, glow; uniform float glowK; varying vec3 vP;
        void main(){ float h = asin(clamp(normalize(vP).y, 0.0, 1.0)) / 1.5708;
          vec3 c = mix(cHor, cMid, smoothstep(0.0, 0.24, h));
          c = mix(c, cTop, smoothstep(0.24, 0.9, h));
          c += glow * glowK * exp(-pow(h / 0.15, 2.0));
          gl_FragColor = vec4(c, 1.0); }`,
    });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(900, 40, 20), skyMat);
    this.sky.frustumCulled = false; this.sky.layers.set(NOINK); this.sky.renderOrder = -2;
    R.add(this.sky);

    // stars
    const starG = new THREE.BufferGeometry();
    const pts: number[] = [];
    for (let i = 0; i < 220; i++) {
      const a = (i * 2.399963) % (Math.PI * 2), el = 0.12 + ((i * 0.618) % 1) * 1.3, r = 380;
      pts.push(Math.cos(a) * Math.cos(el) * r, Math.sin(el) * r + 15, Math.sin(a) * Math.cos(el) * r);
    }
    starG.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
    this.starMat = new THREE.PointsMaterial({ map: starTex(), size: 1.5, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, color: new THREE.Color(1.7, 1.7, 1.9) });
    this.stars = new THREE.Points(starG, this.starMat);
    this.stars.frustumCulled = false; this.stars.layers.set(NOINK); R.add(this.stars);

    // sun + halo (dawn)
    this.sunDisc = new THREE.Sprite(new THREE.SpriteMaterial({ map: sunTex(), color: new THREE.Color(3.2, 2.2, 1.3), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: new THREE.Color(1.4, 0.9, 0.5), fog: false, depthWrite: false, transparent: true, blending: THREE.AdditiveBlending }));
    this.sunDisc.scale.setScalar(7); this.sunHalo.scale.setScalar(30);
    for (const s of [this.sunDisc, this.sunHalo]) { s.layers.set(NOINK); s.frustumCulled = false; s.renderOrder = 4; R.add(s); }
    this.haze = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(1.1, 0.76, 0.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 }));
    this.haze.position.set(-1.6, 3.8, -7.2); this.haze.scale.set(7, 4, 1); this.haze.layers.set(NOINK); this.haze.renderOrder = 3; R.add(this.haze);

    // clouds
    const cloudT = ctex(600, 300, (g) => fxCloud(new Pen(g), 3));
    for (let i = 0; i < 6; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: cloudT, color: new THREE.Color(0.5, 0.55, 0.85), transparent: true, depthWrite: false, fog: false, opacity: 0.55 }));
      const a = -1.3 + i * 0.5, d = 220 + (i % 3) * 40;
      sp.position.set(Math.cos(a) * d, 90 + (i % 4) * 22, -Math.abs(Math.sin(a)) * d - 40);
      sp.scale.set(95 + (i % 3) * 30, 46 + (i % 2) * 18, 1);
      sp.layers.set(NOINK); this.clouds.push(sp); R.add(sp);
    }

    // ---------- light ----------
    this.hemi = new THREE.HemisphereLight("#5a6ea8", "#201c2c", 0.5);
    this.sun = new THREE.DirectionalLight("#ffcf9c", 2.4);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0004; this.sun.shadow.normalBias = 0.02;
    R.add(this.hemi, this.sun, this.sun.target);

    // ---------- ground + sidewalk ----------
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(70, 70), lam("#2e3240"));
    ground.rotation.x = -Math.PI / 2; ground.position.set(0, 0, -8); ground.receiveShadow = true; R.add(ground);
    const walk = new THREE.Mesh(new THREE.BoxGeometry(34, 0.12, 5), lam("#77707c"));
    walk.position.set(0, 0.06, -2.4); walk.receiveShadow = true; walk.castShadow = true; R.add(walk);
    const curb = new THREE.Mesh(new THREE.BoxGeometry(34, 0.2, 0.22), lam("#918a92"));
    curb.position.set(0, 0.1, 0.05); curb.receiveShadow = true; R.add(curb);
    // low stoop ledge behind him
    const ledge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.5, 0.5), lam("#6f6875"));
    ledge.position.set(0, 0.37, -2.9); ledge.castShadow = true; ledge.receiveShadow = true; R.add(ledge);

    // ---------- buildings ----------
    const facadeCols = ["#8a5f52", "#b7ab93", "#b98a55", "#a5624d", "#5d6878", "#9b6a5a", "#b0a184", "#7c6a63"];
    const widths = [4.4, 4.0, 4.6, 4.2, 4.4, 4.0, 4.5, 4.2];
    const heights = [10, 8, 13, 9, 11.5, 7.5, 12, 9.5];
    const xs = [-16, -11.5, -7, -2.5, 2, 6.5, 11, 15.5];
    this.windows = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.9, 1.35, 0.7) });
    this.windowDim = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.12, 0.13, 0.22) });
    const winGeo = new THREE.PlaneGeometry(0.95, 1.35);
    const dimGeo = new THREE.PlaneGeometry(0.95, 1.35);
    xs.forEach((x, i) => {
      const h = heights[i];
      const b = new THREE.Mesh(new THREE.BoxGeometry(widths[i], h, 4), lam(facadeCols[i]));
      b.position.set(x, h / 2, -9); b.castShadow = true; b.receiveShadow = true; R.add(b);
      const cornice = new THREE.Mesh(new THREE.BoxGeometry(widths[i] + 0.35, 0.3, 4.3), lam("#d3c9b2"));
      cornice.position.set(x, h - 0.1, -9); cornice.castShadow = true; R.add(cornice);
      for (let row = 0; row < Math.floor((h - 3) / 2.4); row++) for (const side of [-1, 1]) {
        const lit = ((i * 7 + row * 3 + (side > 0 ? 1 : 0)) % 5) < 3;
        const w = new THREE.Mesh(lit ? winGeo : dimGeo, lit ? this.windows : this.windowDim);
        w.position.set(x + side * widths[i] * 0.24, 2.2 + row * 2.4, -6.94);
        w.layers.set(NOINK); R.add(w); this.winMeshes.push(w);
      }
    });
    // awnings on two shops
    for (const [x, col] of [[2, "#a94b3f"], [-7, "#3f6b57"]] as const) {
      const a = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.12, 1.4), lam(col));
      a.position.set(x, 2.6, -6.5); a.rotation.x = -0.28; a.castShadow = true; R.add(a);
    }
    // distant silhouettes
    for (const [x, h, w] of [[-22, 16, 7], [-9, 21, 9], [3, 18, 8], [15, 23, 9], [28, 15, 7]] as const) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 5), lam("#343a55"));
      b.position.set(x, h / 2, -33); b.receiveShadow = true; R.add(b);
    }
    // utility wires
    for (const [y, z] of [[7.2, -5.2], [7.5, -5.9]] as const) {
      const w = new THREE.Mesh(new THREE.BoxGeometry(42, 0.03, 0.03), lam("#1a1c26"));
      w.position.set(0, y, z); R.add(w);
    }

    // ---------- lamp ----------
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 4.4, 8), lam("#2b2d36"));
    pole.position.set(2.8, 2.45, -5.0); pole.castShadow = true; R.add(pole);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), lam("#2b2d36"));
    arm.position.set(2.35, 4.9, -5.0); R.add(arm);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.3, 10, 1, true), lam("#33353f"));
    shade.position.set(1.8, 4.84, -5.0); shade.castShadow = true; R.add(shade);
    this.lampBulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.9, 0.9) });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), this.lampBulb);
    bulb.position.set(1.8, 4.74, -5.0); bulb.layers.set(NOINK); R.add(bulb);
    this.lampGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(1.4, 0.95, 0.5), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    this.lampGlow.position.set(1.8, 4.72, -4.98); this.lampGlow.scale.setScalar(2.6); this.lampGlow.layers.set(NOINK); R.add(this.lampGlow);
    this.lampPool = new THREE.MeshBasicMaterial({ map: poolTex(), color: new THREE.Color(1.1, 0.7, 0.35), transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const lp = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 4.2), this.lampPool);
    lp.rotation.x = -Math.PI / 2; lp.position.set(0.9, 0.135, -2.6); lp.layers.set(NOINK); R.add(lp);

    // ---------- radio ----------
    const radio = new THREE.Group(); radio.position.set(-1.35, 0.12, -2.75);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.4, 0.26), lam("#3c3a46")); body.position.y = 0.2; body.castShadow = true; radio.add(body);
    for (const s of [-1, 1]) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.03, 16), lam("#8b8377"));
      sp.rotation.x = Math.PI / 2; sp.position.set(s * 0.15, 0.21, 0.14); radio.add(sp);
    }
    this.radioLight = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.2, 0.6) });
    const disp = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.05), this.radioLight);
    disp.position.set(0, 0.32, 0.135); disp.layers.set(NOINK); radio.add(disp);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.7, 5), lam("#8b8377"));
    ant.position.set(0.24, 0.72, 0); radio.add(ant);
    R.add(radio);
    // sliding note sprites, drawn on top of the radio
    const noteTex = ctex(256, 300, (g) => { g.translate(-20, -10); fxNote(new Pen(g), 0, "#ffdba2"); });
    const noteTex2 = ctex(256, 300, (g) => { g.translate(-20, -10); fxNote(new Pen(g), 1, "#ffdba2"); });
    for (let i = 0; i < 5; i++) {
      const mat = new THREE.SpriteMaterial({ map: i % 2 ? noteTex2 : noteTex, color: new THREE.Color(1.3, 1.1, 0.9), transparent: true, depthWrite: false, fog: false, opacity: 0 });
      const sp = new THREE.Sprite(mat); sp.scale.set(0.42, 0.5, 1); sp.layers.set(NOINK); sp.renderOrder = 3;
      this.notes.push({ s: sp, mat, k: i / 5 }); R.add(sp);
    }

    // ---------- bag + heart ----------
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.34, 0.26), lam("#5a4a3a"));
    bag.position.set(0.9, 0.29, -2.5); bag.rotation.y = 0.3; bag.castShadow = true; R.add(bag);
    this.heart = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(1.6, 0.8, 0.35), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 }));
    this.heart.scale.setScalar(0.5); this.heart.layers.set(NOINK); R.add(this.heart);

    // ---------- "pulung" comet (sprites, additive) ----------
    // Positioned in screen space (unprojected at a fixed depth behind the worker, in front of the facade),
    // so it always sweeps across the visible dark sky band of the low-angle shot from 14.8 s to 24.7 s.
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.SpriteMaterial({ map: glowTex(), color: new THREE.Color(2.2, 1.7, 1.0), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, opacity: 0 });
      const sp = new THREE.Sprite(mat); sp.layers.set(NOINK); sp.renderOrder = 2;
      this.comet.push({ s: sp, mat, k: i / 13 }); R.add(sp);
    }

    // ---------- character + contact ----------
    this.actor = new Actor(R);
    this.contact = new Fx(R);
    this.contact.r = this.pool.req("contact", 128, 128, 1, (p) => fxContact(p, "#39334d"));
    this.contact.use(false);
    this.contact.mesh.rotation.x = -Math.PI / 2;
    this.contact.mesh.scale.set(1.25, 1.25, 1);
    this.contact.mesh.visible = true;
    this.contact.mesh.position.set(0, 0.135, -1.75);
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    this.camera = cam;
    const t = f / FPS, dk = dawnAt(f);
    const c = camAt(f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll);
    cam.fov = c.fov; cam.near = 0.1; cam.far = 1200; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    const focus = new THREE.Vector3(...c.look);
    cam.layers.enable(NOINK);

    // ---------- sky ----------
    const nTop = "#101a3c", nMid = "#2a3264", nHor = "#5a4d7c";
    const dTop = "#5576ae", dMid = "#c98d74", dHor = "#ffd08a";
    untone(mixHex(nTop, dTop, dk), this.skyU.cTop.value as THREE.Color);
    untone(mixHex(nMid, dMid, dk), this.skyU.cMid.value as THREE.Color);
    untone(mixHex(nHor, dHor, dk), this.skyU.cHor.value as THREE.Color);
    untone(mixHex("#8a5a55", "#ffb066", dk), this.skyU.glow.value as THREE.Color);
    this.skyU.glowK.value = lerp(0.22, 0.55, dk);
    this.sky.position.copy(cam.position);

    // ---------- light ----------
    const fwd = focus.clone().sub(cam.position).normalize();
    const right = fwd.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    const up = new THREE.Vector3(0, 1, 0);
    const dir = fwd.clone().multiplyScalar(lerp(0.55, -0.6, dk)).addScaledVector(right, lerp(0.85, -0.45, dk)).addScaledVector(up, lerp(0.7, 0.45, dk)).normalize();
    this.sun.position.copy(focus).addScaledVector(dir, 160); this.sun.target.position.copy(focus); this.sun.target.updateMatrixWorld();
    const Rr = THREE.MathUtils.clamp(cam.position.distanceTo(focus) * 1.1 + 8, 12, 60);
    const sc = this.sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 320; sc.updateProjectionMatrix();
    this.hemi.intensity = lerp(0.4, 0.6, dk);

    const lit = mix3([1.1, 0.84, 0.6], [1.5, 1.12, 0.78], dk);
    const shade = mix3([0.2, 0.23, 0.48], [0.29, 0.3, 0.5], dk);
    const lift = mix3([0.025, 0.035, 0.11], [0.09, 0.075, 0.16], dk);
    TONE.uLitCol.value.set(...lit); TONE.uShadeCol.value.set(...shade); TONE.uShadeLift.value.set(...lift);
    TONE.uLambert.value = 0.4; TONE.uSideK.value = 0.8; TONE.uTerm.value = 0.22;
    TONE.uBounce.value.set(0.05 * dk, 0.02 * dk, 0);
    TONE.uSat.value = 1.08;
    CHAR.uCharTint.value.set(...mix3([0.86, 0.9, 1.02], [1.0, 0.86, 0.66], dk));
    CHAR.uCharShade.value = lerp(0.96, 0.9, dk); CHAR.uGrad.value = 0.08; CHAR.uBodyGrad.value = 0.22;
    CARD_K.uGain.value = lerp(1.32, 1.05, dk);
    CHAR.uSideTint.value.set(0.9, 0.9, 1.0);
    untone(mixHex("#1c2244", "#e7b58a", dk), this.fog.color);
    this.fog.near = lerp(16, 4, dk); this.fog.far = lerp(120, 55, dk);
    scene.fog = this.fog;

    // ---------- stars, sun, clouds ----------
    this.stars.position.copy(cam.position);
    this.starMat.opacity = clamp01(1 - dk * 1.5);
    this.stars.visible = this.starMat.opacity > 0.02;
    this.sunDisc.position.set(-4, lerp(-8, 48, dk), -80);
    this.sunHalo.position.copy(this.sunDisc.position);
    this.sunDisc.material.opacity = clamp01(dk * 1.4);
    this.sunHalo.material.opacity = clamp01(dk * 1.2);
    this.haze.material.opacity = clamp01(dk * 0.5);
    this.clouds.forEach((sp, i) => {
      const mat = sp.material as THREE.SpriteMaterial;
      mat.color.copy(mixCol("#4a5078", "#ffd0a0", dk));
      mat.opacity = lerp(0.32, 0.6, dk);
      sp.position.x += Math.sin(t * 0.05 + i) * 0.008;
    });

    // ---------- windows / lamp / radio ----------
    const wl = lerp(1, 0.28, dk);
    this.windows.color.setRGB(1.9 * wl, 1.35 * wl, 0.7 * wl);
    this.lampBulb.color.setRGB(2.8 * (1 - dk * 0.85), 1.9 * (1 - dk * 0.85), 0.9 * (1 - dk * 0.85));
    this.lampGlow.material.opacity = lerp(0.95, 0.25, dk) * (0.9 + 0.1 * Math.sin(t * 7.3));
    this.lampPool.opacity = lerp(0.4, 0.05, dk);
    this.radioLight.color.setRGB(1.6, 1.2, 0.6);

    // ---------- notes: rise from the radio between "Pulung" and "jalur langit" ----------
    const noteOn = smooth((t - 6.4) / 1.2) * (1 - smooth((t - 22) / 2));
    this.notes.forEach((n) => {
      const u = (t * 0.20 + n.k) % 1;
      n.s.position.set(-1.3 + Math.sin((u + n.k) * 6.3) * 0.28, 0.5 + u * 2.4, -2.65 + Math.cos((u + n.k) * 4.1) * 0.12);
      n.mat.opacity = noteOn * 0.85 * Math.sin(Math.PI * u);
      n.s.visible = n.mat.opacity > 0.02;
    });

    // ---------- pulung comet: arcs down across the night sky on "keberuntungan besar / jackpot kehidupan" ----------
    // p runs 0 -> 1 from 18.8 s to 24.7 s; the head is at p, the tail trails 0.4 behind it.
    const pC = (t - 18.8) / 5.9;
    const cEnv = smooth((t - 18.9) / 0.5) * (1 - smooth((t - 23.9) / 0.8));
    const fwdC = focus.clone().sub(cam.position).normalize();
    const rightC = fwdC.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    const upC = rightC.clone().cross(fwdC).normalize();
    const tanHC = Math.tan(((cam.fov * Math.PI) / 180) / 2);
    const DC = 7.6, aspectC = 1080 / 1920;
    const headCol = new THREE.Color(2.8, 2.2, 1.3), tailCol = new THREE.Color(2.0, 1.2, 0.5);
    this.comet.forEach((p, i) => {
      const pk = pC - p.k * 0.42;
      const on = pk > 0.02 ? cEnv * Math.pow(1 - p.k * 0.92, 1.25) * 0.9 : 0;
      const u = Math.max(0, pk);
      const nx = lerp(-0.92, 0.62, u);
      const ny = 0.76 - 0.34 * u * u;
      p.s.position.copy(cam.position)
        .addScaledVector(fwdC, DC)
        .addScaledVector(rightC, nx * DC * tanHC * aspectC)
        .addScaledVector(upC, ny * DC * tanHC);
      p.mat.color.copy(tailCol).lerp(headCol, Math.min(1, Math.pow(1 - p.k, 0.8) * 1.1));
      p.mat.opacity = on * (0.9 + 0.1 * Math.sin(t * 7 + i * 1.3));
      // stretch the tail along the direction of travel (screen-space slope), keep the head round
      p.mat.rotation = Math.atan2(-0.68 * u, 1.54 * aspectC);
      p.s.scale.set(
        lerp(0.66, 0.78, p.k) * (0.94 + 0.06 * Math.sin(t * 5 + i)),
        lerp(0.6, 0.15, Math.pow(p.k, 0.85)) * (0.94 + 0.06 * Math.sin(t * 5 + i)),
        1,
      );
      p.s.visible = p.mat.opacity > 0.02;
    });

    // ---------- heart glow on "berhati ayam" ----------
    const hk = smooth((t - 31.5) / 0.5) * (1 - smooth((t - 34.9) / 0.8));
    this.heart.material.opacity = hk * (0.55 + 0.25 * Math.sin(t * 6));
    this.heart.position.set(0.05, 1.18, -2.02);
    this.heart.visible = hk > 0.02;

    // ---------- character ----------
    const p = poseAt(f);
    this.contact.mesh.position.set(p.x, 0.135, p.z);
    this.contact.mesh.visible = p.mode !== "side" || true;
    const key = `${p.mode}|${p.expr}|${p.facing}|${Math.round(p.tilt * 2)}|${Math.round(p.headTilt)}|${Math.round(p.look * 4)}|${Math.round(p.phase * 24) % 24}|${p.blink ? 1 : 0}`;
    const draw = p.mode === "side"
      ? (pen: Pen) => bodySide(pen, WORKER, { mode: "march", phase: p.phase, expr: p.expr === "smile" ? "smile" : "stern", blink: p.blink, stride: 0.85 })
      : (pen: Pen) => bodyFront(pen, WORKER, {
          mode: p.mode === "sit" ? "sit" : p.mode === "walk" ? "stroll" : "stand", expr: p.expr, blink: p.blink,
          facing: p.facing, look: p.look, tilt: p.tilt, headTilt: p.headTilt, phase: p.phase, seed: 4,
        });
    this.actor.r = this.pool.req(key, 300, 500, 0.5, draw);
    this.actor.mesh.visible = true;
    this.actor.mesh.position.set(p.x, p.y, p.z);
    this.actor.mesh.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0);
    this.actor.mesh.scale.set(p.mirror ? -1 : 1, 1, 1);
    this.actor.mesh.castShadow = false;
    this.pool.flush();
    this.actor.bind();
    this.contact.bind();

    return focus;
  }
}

const mixHex = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const mixCol = (a: string, b: string, t: number) => new THREE.Color(a).lerp(new THREE.Color(b), t);
const mix3 = (a: V3, b: V3, t: number): V3 => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
