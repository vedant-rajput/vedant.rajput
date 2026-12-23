import * as THREE from "three";
import { buildFormations, sampleText, type View } from "./formations";
import { fragmentShader, vertexShader } from "./shaders";

/* Colours as raw sRGB triples: the shader writes them straight to the screen. */
const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return new THREE.Vector3(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

/* Per-formation look, blended between neighbouring stages. */
const LOOK = {
  //        scatter pages chunks cloud retrieve answer grid contact
  alpha: [0.32, 0.92, 0.92, 0.95, 0.95, 0.95, 0.3, 0.95],
  size: [2.1, 1.6, 1.8, 2.6, 2.6, 2.2, 1.5, 2.0],
  round: [0, 0, 0, 1, 1, 1, 1, 1],
  drift: [1, 0.04, 0.04, 0.25, 0.15, 0.04, 0, 0.04],
  mouse: [1, 0.25, 0.25, 0.4, 0.25, 0.5, 0.7, 0.6],
};

export interface FieldState {
  stage: number;
  intro: number;
  /** CSS px, top-left origin. */
  inkRect: [number, number, number, number];
  inkCircle: [number, number, number];
  /** Screen rect of the element the contact formation should sit on. */
  slot: DOMRect | null;
  mouse: { x: number; y: number; active: boolean };
}

const CAMERA_Z = 12;
const FOV = 35;

export class ParticleField {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private geometry = new THREE.BufferGeometry();
  private material: THREE.ShaderMaterial;
  private points: THREE.Points;
  private queryGroup = new THREE.Group();
  private queryMaterial: THREE.LineBasicMaterial;
  private view!: View;
  private text: { answer: Float32Array | null; contact: Float32Array | null } = {
    answer: null,
    contact: null,
  };
  private contactAspect = 0.2;
  private cloudAngle = 0;
  private mouseForce = 0;
  private lastWidth = 0;
  private lastAspect = 0;
  private clock = new THREE.Clock();

  constructor(
    canvas: HTMLCanvasElement,
    private count: number,
    private reduced: boolean
  ) {
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: false,
      powerPreference: "high-performance",
    });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    this.camera.position.z = CAMERA_Z;

    this.material = new THREE.ShaderMaterial({
      vertexShader,
      fragmentShader,
      transparent: true,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uStage: { value: 0 },
        uTime: { value: 0 },
        uIntro: { value: reduced ? 1 : 0 },
        uIntroOrigin: { value: new THREE.Vector3() },
        uCloudAngle: { value: 0 },
        uCloudCenter: { value: new THREE.Vector3() },
        uSlot: { value: new THREE.Vector3(0, 0, 1) },
        uPixelRatio: { value: this.renderer.getPixelRatio() },
        uSize: { value: 2 },
        uDrift: { value: 1 },
        uAlpha: { value: 0.5 },
        uHi: { value: 0 },
        uMouse: { value: new THREE.Vector2(9, 9) },
        uMouseForce: { value: 0 },
        uAspect: { value: 1 },
        uInk: { value: rgb("#141414") },
        uPaper: { value: rgb("#f1eee7") },
        uAccent: { value: rgb("#ff4f00") },
        uInkRect: { value: new THREE.Vector4() },
        uInkCircle: { value: new THREE.Vector3() },
        uRound: { value: 0 },
      },
    });
    this.points = new THREE.Points(this.geometry, this.material);
    this.points.frustumCulled = false;
    this.scene.add(this.points);

    this.queryMaterial = new THREE.LineBasicMaterial({
      color: 0xff4f00,
      transparent: true,
      opacity: 0,
      depthTest: false,
    });
    this.scene.add(this.queryGroup);

    this.resize(true);
  }

  /** Text formations need the display font; build them once it has loaded. */
  async loadText(contactLines: string[]) {
    const family = '"Bricolage Grotesque", sans-serif';
    this.text.answer = sampleText(["−25%"], family, 760);
    const contact = sampleText(contactLines, family, 620);
    this.text.contact = contact;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let i = 1; i < contact.length; i += 2) {
      minY = Math.min(minY, contact[i]);
      maxY = Math.max(maxY, contact[i]);
    }
    this.contactAspect = Number.isFinite(maxY - minY) ? maxY - minY : 0.2;
    this.rebuild();
  }

  resize(force = false) {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.material.uniforms.uAspect.value = w / h;
    this.material.uniforms.uPixelRatio.value = this.renderer.getPixelRatio();

    const worldH = 2 * CAMERA_Z * Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    this.view = { w: worldH * (w / h), h: worldH, pxPerUnit: h / worldH, portrait: h > w };

    // Mobile browsers resize the viewport as the address bar moves. Only rebuild
    // the formations when the shape of the screen really changed.
    const aspect = w / h;
    if (force || w !== this.lastWidth || Math.abs(aspect - this.lastAspect) / this.lastAspect > 0.15) {
      this.lastWidth = w;
      this.lastAspect = aspect;
      this.rebuild();
    }
  }

  private rebuild() {
    const f = buildFormations(this.count, this.view, this.text);
    const g = this.geometry;
    const set = (name: string, arr: Float32Array, size: number) =>
      g.setAttribute(name, new THREE.BufferAttribute(arr, size));
    set("position", f.scatter, 3);
    set("aPages", f.pages, 3);
    set("aChunks", f.chunks, 3);
    set("aCloud", f.cloud, 3);
    set("aAnswer", f.answer, 3);
    set("aGrid", f.grid, 3);
    set("aContact", f.contact, 3);
    set("aRand", f.rand, 4);
    set("aHi", f.hi, 1);
    this.material.uniforms.uCloudCenter.value.set(...f.cloudCenter);

    // Query marker and the lines to the retrieved chunks, in cloud space.
    this.queryGroup.clear();
    const [qx, qy, qz] = f.query;
    const verts: number[] = [];
    f.neighbours.forEach((n) => verts.push(qx, qy, qz, n[0], n[1], n[2]));
    const m = 0.2;
    verts.push(qx - m, qy, qz, qx + m, qy, qz, qx, qy - m, qz, qx, qy + m, qz, qx, qy, qz - m, qx, qy, qz + m);
    const lg = new THREE.BufferGeometry();
    lg.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
    this.queryGroup.add(new THREE.LineSegments(lg, this.queryMaterial));
    this.queryGroup.position.set(...f.cloudCenter);
  }

  private look(key: keyof typeof LOOK, s: number) {
    const arr = LOOK[key];
    const i = Math.floor(s);
    const j = Math.min(arr.length - 1, i + 1);
    const f = s - i;
    const t = f < 0.15 ? 0 : f > 0.85 ? 1 : (f - 0.15) / 0.7;
    return arr[i] + (arr[j] - arr[i]) * t;
  }

  render(state: FieldState) {
    const u = this.material.uniforms;
    const dt = Math.min(this.clock.getDelta(), 0.1);
    const s = Math.min(7, Math.max(0, state.stage));

    u.uTime.value += this.reduced ? 0 : dt;
    u.uStage.value = s;
    u.uIntro.value = this.reduced ? 1 : state.intro;
    // Small screens pack the same fragments tighter: fade the hero scatter to match.
    const density = Math.min(1, Math.sqrt((window.innerWidth * window.innerHeight) / (1280 * 800)));
    const scatterFade = 1 - (1 - density) * Math.max(0, 1 - s);
    u.uAlpha.value = this.look("alpha", s) * scatterFade;
    u.uSize.value = this.look("size", s);
    u.uRound.value = this.look("round", s);
    u.uDrift.value = this.reduced ? 0 : this.look("drift", s);

    const hi = smooth(3.05, 3.7, s) * (1 - smooth(5.2, 5.85, s));
    u.uHi.value = hi;
    this.queryMaterial.opacity = smooth(3.2, 3.8, s) * (1 - smooth(4.15, 4.55, s)) * 0.9;
    this.queryGroup.visible = this.queryMaterial.opacity > 0.01;

    const cloudW = smooth(2.3, 3, s) * (1 - smooth(4.4, 5, s));
    if (!this.reduced) this.cloudAngle += dt * 0.16 * Math.max(cloudW, 0.0001);
    u.uCloudAngle.value = this.cloudAngle;
    this.queryGroup.rotation.y = this.cloudAngle;

    // Pointer: NDC, with the push easing in and out.
    const target = !this.reduced && state.mouse.active ? this.look("mouse", s) : 0;
    this.mouseForce += (target - this.mouseForce) * Math.min(1, dt * 4);
    u.uMouseForce.value = this.mouseForce;
    u.uMouse.value.set(
      (state.mouse.x / window.innerWidth) * 2 - 1,
      1 - (state.mouse.y / window.innerHeight) * 2
    );

    // Ink layer, converted to device pixels with a bottom-left origin.
    const pr = this.renderer.getPixelRatio();
    const vh = window.innerHeight;
    const [x0, y0, x1, y1] = state.inkRect;
    u.uInkRect.value.set(x0 * pr, (vh - y1) * pr, x1 * pr, (vh - y0) * pr);
    const [cx, cy, r] = state.inkCircle;
    u.uInkCircle.value.set(cx * pr, (vh - cy) * pr, r * pr);

    // Contact formation rides on its slot as the page scrolls.
    if (state.slot) {
      const { w, h, pxPerUnit } = this.view;
      const rect = state.slot;
      const widthPx = Math.min(rect.width * 0.96, (rect.height * 0.9) / Math.max(this.contactAspect, 0.05));
      u.uSlot.value.set(
        (rect.left + rect.width / 2) / pxPerUnit - w / 2,
        h / 2 - (rect.top + rect.height / 2) / pxPerUnit,
        widthPx / pxPerUnit
      );
    }

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.queryMaterial.dispose();
    this.queryGroup.children.forEach((c) => (c as THREE.LineSegments).geometry.dispose());
    this.renderer.dispose();
  }
}

function smooth(a: number, b: number, v: number) {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
