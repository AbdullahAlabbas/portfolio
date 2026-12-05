// The work chapter: every app as a fabric poster on a diagonal strip, running
// from top left to bottom right. Scroll (or drag) and the strip slides; the
// faster it goes, the more the posters go limp and crumple, and when it stops
// they pull themselves flat again. Behind them, the apps' names slide past in
// step. Click a poster and it's pulled out of the strip to face you, with the
// app's details beside it; from there, the case study is one more click.
//
// A poster is a grid of points joined by threads that keep their length.
// A small patch at its centre is held by the strip; every other point is
// sprung to where it sits on the flat poster, slowed by the air it moves
// through, and stirred by a breeze that picks up with speed.
// The model follows Jesper Landberg's cloth carousel on Codrops (written from scratch).

import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Project } from '../data/work';
import { BH, BW, poster, pulse, weave } from './banner-art';
import { claimWheel } from './chapters';

const W = 2.4; // poster width, world units
const H = (W * BH) / BW;
const PX = W / 360; // one "pixel" of the original's 360px poster, for its tuning
const NX = 19, NY = 25;
const RX = NX * 2 - 1, RY = NY * 2 - 1; // the drawn surface
const SLOT = W * 0.86; // posters overlap a little, like cards fanned on a table
const TURN = -0.32; // each poster is turned a touch on its upright, so it catches the air
const ROLL = { wide: -0.56, tall: -0.34 }; // the strip's slope on screen: down to the right
const YAW = 0.3; // the strip leans away from you, towards its far end

const STEPS = 4; // substeps per frame
const CROWN = 1.5; // the held patch, in grid cells from the centre
const STARCH = 42; // pull back to flat
const HOLD = 8; // pull towards the strip's own speed
const DRAG = 11; // air pushing on the face
const DAMP = 0.8;
const REACHED = 110 * PX, BEYOND = 0.12; // the pull eases off past this far
const EDDY = 0.14, GALE = 1400 * PX; // a breeze that rises with speed
const CARRY = 2200 * PX; // fastest the strip is felt to move
const JOLT = 16000 * PX; // hardest it's felt to speed up
const BRUSH = 22, PRESS = 0.6;

type Link = [number, number, number, number]; // a, b, rest, stiffness

function links() {
  const out: Link[] = [];
  const dx = W / (NX - 1), dy = H / (NY - 1);
  const at = (i: number, j: number) => j * NX + i;
  const add = (i: number, j: number, i1: number, j1: number, k: number) => {
    if (i1 < 0 || i1 >= NX || j1 >= NY) return;
    out.push([at(i, j), at(i1, j1), Math.hypot((i1 - i) * dx, (j1 - j) * dy), k]);
  };
  for (let j = 0; j < NY; j++)
    for (let i = 0; i < NX; i++) {
      add(i, j, i + 1, j, 1);
      add(i, j, i, j + 1, 1);
      add(i, j, i + 1, j + 1, 0.5);
      add(i, j, i - 1, j + 1, 0.5);
      add(i, j, i + 2, j, 0.08);
      add(i, j, i, j + 2, 0.08);
    }
  return out;
}

// a poster's place: where its held centre is, and which way its sides run
type Frame = { c: THREE.Vector3; ax: THREE.Vector3; ay: THREE.Vector3 };
type Brush = { u: number; v: number; vx: number; vy: number; reach: number };

// in the strip, every poster is turned on its upright so it catches the air
const AX = new THREE.Vector3(Math.cos(TURN), 0, -Math.sin(TURN));
const AY = new THREE.Vector3(0, 1, 0);

class Sheet {
  readonly pos = new Float32Array(NX * NY * 3);
  readonly prev = new Float32Array(NX * NY * 3);
  readonly vel = new Float32Array(NX * NY * 3);
  readonly held = new Uint8Array(NX * NY);
  readonly u = new Float32Array(NX * NY); // where each point sits on the flat poster
  readonly v = new Float32Array(NX * NY);
  readonly mesh: THREE.Mesh;
  private frame: Frame = { c: new THREE.Vector3(), ax: AX.clone(), ay: AY.clone() };
  private felt = new THREE.Vector3(); // how fast its place moves, as the cloth feels it
  asleep = false;
  private calm = 0;

  constructor(material: THREE.Material, readonly links: Link[]) {
    // drawn at twice the grid's resolution, smoothed, so folds come out round instead of faceted
    this.mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, H, RX - 1, RY - 1), material);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        const k = j * NX + i;
        this.u[k] = (i / (NX - 1) - 0.5) * W;
        this.v[k] = (0.5 - j / (NY - 1)) * H;
        this.held[k] = Math.hypot(i - (NX - 1) / 2, j - (NY - 1) / 2) <= CROWN ? 1 : 0;
      }
  }

  private home(k: number, f: Frame, out: number[]) {
    const u = this.u[k], v = this.v[k];
    out[0] = f.c.x + f.ax.x * u + f.ay.x * v;
    out[1] = f.c.y + f.ax.y * u + f.ay.y * v;
    out[2] = f.c.z + f.ax.z * u + f.ay.z * v;
  }

  flatten(f: Frame) {
    this.frame = { c: f.c.clone(), ax: f.ax.clone(), ay: f.ay.clone() };
    const h = [0, 0, 0];
    for (let k = 0; k < NX * NY; k++) {
      this.home(k, f, h);
      this.pos.set(h, k * 3);
    }
    this.vel.fill(0);
    this.felt.set(0, 0, 0);
  }

  /** Moves the poster's place to `to` and lets the cloth follow. Returns whether anything moved. */
  step(to: Frame, dt: number, time: number, brush: Brush | null) {
    // no time has passed (the first frame after the loop starts): nothing to move, and
    // the speed below would be 0/0, which turns every point into NaN
    if (!(dt > 0)) return false;
    const from = this.frame;
    const frame = Math.min(dt, 1 / 30);
    const moved = to.c.distanceTo(from.c) + to.ax.distanceTo(from.ax) + to.ay.distanceTo(from.ay);
    if (this.asleep && moved < 1e-5 && !brush) return false;

    const speed = to.c.clone().sub(from.c).divideScalar(frame);
    if (speed.length() > CARRY) speed.setLength(CARRY);
    const jolt = speed.clone().sub(this.felt), most = JOLT * frame;
    if (jolt.length() > most) speed.copy(this.felt).add(jolt.setLength(most));
    this.felt.copy(speed);
    this.asleep = false;

    const { pos, prev, vel, held } = this;
    const normal = new Float32Array(3), hp = [0, 0, 0];
    const h = frame / STEPS;
    const eddy = Math.min(speed.length(), GALE) * EDDY;
    const mid: Frame = { c: new THREE.Vector3(), ax: new THREE.Vector3(), ay: new THREE.Vector3() };
    const face = new THREE.Vector3();
    let furthest = 0;

    for (let s = 1; s <= STEPS; s++) {
      const t = s / STEPS;
      mid.c.lerpVectors(from.c, to.c, t);
      mid.ax.lerpVectors(from.ax, to.ax, t);
      mid.ay.lerpVectors(from.ay, to.ay, t);
      face.crossVectors(mid.ax, mid.ay).normalize();
      for (let k = 0; k < NX * NY; k++) {
        const i = k * 3;
        prev[i] = pos[i];
        prev[i + 1] = pos[i + 1];
        prev[i + 2] = pos[i + 2];
        this.home(k, mid, hp);
        if (held[k]) {
          pos[i] = hp[0];
          pos[i + 1] = hp[1];
          pos[i + 2] = hp[2];
          continue;
        }
        let vx = vel[i], vy = vel[i + 1], vz = vel[i + 2];
        // the breeze blows through the face, unevenly across it
        const gust = eddy * (Math.sin(pos[i] * 1.65 + time * 2.3) + Math.sin(pos[i + 1] * 2.4 - time * 1.7 + pos[i] * 0.6));
        this.normalAt(k, normal);
        const nx = normal[0], ny = normal[1], nz = normal[2];
        const into = (vx - gust * face.x) * nx + (vy - gust * face.y) * ny + (vz - gust * face.z) * nz;
        const fx = pos[i] - hp[0], fy = pos[i + 1] - hp[1], fz = pos[i + 2] - hp[2];
        const off = Math.hypot(fx, fy, fz);
        if (off > furthest) furthest = off;
        const pull = STARCH * (off > REACHED ? (REACHED + (off - REACHED) * BEYOND) / off : 1);
        vx += (-pull * fx - HOLD * (vx - speed.x) - DRAG * into * nx - DAMP * vx) * h;
        vy += (-pull * fy - HOLD * (vy - speed.y) - DRAG * into * ny - DAMP * vy) * h;
        vz += (-pull * fz - HOLD * (vz - speed.z) - DRAG * into * nz - DAMP * vz) * h;
        if (brush) {
          const du = this.u[k] - brush.u, dv = this.v[k] - brush.v;
          const under = Math.exp(-(du * du + dv * dv) / (brush.reach * brush.reach));
          if (under > 0.01) {
            const grip = Math.min(BRUSH * under * h, 1), press = -PRESS * Math.hypot(brush.vx, brush.vy);
            vx += (mid.ax.x * brush.vx + mid.ay.x * brush.vy + face.x * press + speed.x - vx) * grip;
            vy += (mid.ax.y * brush.vx + mid.ay.y * brush.vy + face.y * press + speed.y - vy) * grip;
            vz += (mid.ax.z * brush.vx + mid.ay.z * brush.vy + face.z * press + speed.z - vz) * grip;
          }
        }
        pos[i] += vx * h;
        pos[i + 1] += vy * h;
        pos[i + 2] += vz * h;
      }
      // the threads keep their length
      for (const [a, b, rest, stiff] of this.links) {
        const ha = held[a], hb = held[b];
        if (ha && hb) continue;
        const ia = a * 3, ib = b * 3;
        const dx = pos[ib] - pos[ia], dy = pos[ib + 1] - pos[ia + 1], dz = pos[ib + 2] - pos[ia + 2];
        const len = Math.hypot(dx, dy, dz) || 1e-6;
        const f = ((len - rest) / len) * stiff;
        const wa = ha ? 0 : hb ? 1 : 0.5, wb = hb ? 0 : ha ? 1 : 0.5;
        pos[ia] += dx * f * wa;
        pos[ia + 1] += dy * f * wa;
        pos[ia + 2] += dz * f * wa;
        pos[ib] -= dx * f * wb;
        pos[ib + 1] -= dy * f * wb;
        pos[ib + 2] -= dz * f * wb;
      }
      for (let k = 0; k < NX * NY; k++) {
        if (held[k]) continue;
        const i = k * 3;
        vel[i] = (pos[i] - prev[i]) / h;
        vel[i + 1] = (pos[i + 1] - prev[i + 1]) / h;
        vel[i + 2] = (pos[i + 2] - prev[i + 2]) / h;
      }
    }
    this.frame = { c: to.c.clone(), ax: to.ax.clone(), ay: to.ay.clone() };
    // once it's flat and still for a moment, stop working on it
    this.calm = furthest < 0.003 && speed.length() < 1e-3 && moved < 1e-5 ? this.calm + 1 : 0;
    if (this.calm > 20) {
      this.flatten(to);
      this.asleep = true;
    }
    return true;
  }

  private rows = new Float32Array(RX * NY * 3);
  draw() {
    const attr = this.mesh.geometry.attributes.position as THREE.BufferAttribute;
    smooth(this.pos, NX, NY, 1, NX, this.rows, RX, 1); // along each row
    smooth(this.rows, NY, RX, RX, 1, attr.array as Float32Array, RY, RX, true); // then down each column
    attr.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    // the poster has moved, so the bounds a click is tested against are stale: drop them
    // and let the next raycast measure them again
    this.mesh.geometry.boundingSphere = this.mesh.geometry.boundingBox = null;
  }

  /** The simulated surface's normals, read back from the drawn one (every other vertex). */
  normalAt(k: number, out: Float32Array) {
    const j = Math.floor(k / NX), i = k % NX;
    const n = this.mesh.geometry.attributes.normal.array as Float32Array, r = (j * 2 * RX + i * 2) * 3;
    out[0] = n[r];
    out[1] = n[r + 1];
    out[2] = n[r + 2];
  }
}

// One step of cubic B-spline subdivision along one direction of a grid: every
// point is eased towards its neighbours and a new one goes halfway between each
// pair. `n` points per line, `lines` lines; strides say how to walk them.
function smooth(src: Float32Array, n: number, lines: number, step: number, lineStep: number, out: Float32Array, outN: number, outStep: number, columns = false) {
  for (let l = 0; l < lines; l++) {
    const s0 = l * lineStep, o0 = columns ? l : l * outN;
    const os = columns ? outStep : 1;
    for (let i = 0; i < n; i++) {
      const c = (s0 + i * step) * 3, o = (o0 + i * 2 * os) * 3;
      for (let a = 0; a < 3; a++) {
        const p = src[c + a];
        out[o + a] = i === 0 || i === n - 1 ? p : (src[c - step * 3 + a] + 6 * p + src[c + step * 3 + a]) / 8;
        if (i < n - 1) out[o + os * 3 + a] = (p + src[c + step * 3 + a]) / 2;
      }
    }
  }
}

const loadImage = (src: string) => {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
};

export async function mountCloth(section: HTMLElement, projects: Project[]) {
  const canvas = section.querySelector<HTMLCanvasElement>('.cloth')!;
  const words = [...section.querySelectorAll<HTMLElement>('.names li')];
  const caption = section.querySelector<HTMLElement>('.caption')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const last = projects.length - 1;

  const art = await Promise.all(projects.map((p) => (p.slug === 'pulse' ? pulse() : loadImage(p.icon).then(poster))));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping; // printed colours, as they are
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.35;
  pmrem.dispose();
  const key = new THREE.DirectionalLight('#ffffff', 1.1);
  key.position.set(-3, 5, 9);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -12, right: 12, top: 9, bottom: -9, near: 0.5, far: 30 });
  key.shadow.radius = 8;
  key.shadow.bias = -0.0008;
  key.shadow.normalBias = 0.02;
  scene.add(key, new THREE.AmbientLight('#ffffff', 0.45));
  // the wall behind only shows the posters' soft shadows
  const shade = new THREE.ShadowMaterial({ opacity: 0.16 });
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), shade);
  wall.position.z = -1.6;
  wall.receiveShadow = true;
  scene.add(wall);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);

  // the strip: sloped across the screen and turned a little away
  const roll = new THREE.Group(), strip = new THREE.Group();
  strip.rotation.y = YAW;
  roll.add(strip);
  scene.add(roll);

  const normals = new THREE.CanvasTexture(weave());
  normals.wrapS = normals.wrapT = THREE.RepeatWrapping;
  normals.repeat.set(30, 40);
  const shared = links();
  const sheets = art.map((c) => {
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const material = new THREE.MeshPhysicalMaterial({
      map,
      normalMap: normals,
      normalScale: new THREE.Vector2(0.18, 0.18),
      roughness: 0.85,
      sheen: 0.25,
      sheenRoughness: 0.45,
      sheenColor: new THREE.Color('#ffffff'),
      side: THREE.DoubleSide,
      shadowSide: THREE.DoubleSide,
    });
    const s = new Sheet(material, shared);
    strip.add(s.mesh);
    return s;
  });

  // progress along the strip, in posters: 0 is the first app in the middle
  // the first time in, the strip is still sliding into place: close enough that a poster's already in view
  let progress = reduced ? 0 : -1.5, target = 0;
  const slotX = (i: number) => (i - progress) * SLOT;

  // A poster's place is on the strip, unless it's open: then it's pulled out to
  // face you beside its details, and the others are swept off along the strip.
  const SPREAD = SLOT * 5;
  const stage: Frame = { c: new THREE.Vector3(), ax: new THREE.Vector3(), ay: new THREE.Vector3() };
  const frames: Frame[] = sheets.map(() => ({ c: new THREE.Vector3(), ax: AX.clone(), ay: AY.clone() }));
  let focus = -1, opened = 0, openTarget = 0;
  const smoothstep = (t: number) => t * t * (3 - 2 * t);
  function place(i: number) {
    const f = frames[i], t = smoothstep(opened);
    const away = focus >= 0 && i !== focus ? Math.sign(i - focus) * SPREAD * t : 0;
    f.c.set(slotX(i) + away, 0, 0);
    f.ax.copy(AX);
    f.ay.copy(AY);
    if (i === focus && t > 0) {
      f.c.lerp(stage.c, t);
      f.ax.lerp(stage.ax, t).normalize();
      f.ay.lerp(stage.ay, t).normalize();
    }
    return f;
  }

  let pxPerUnit = 1;
  const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  function layout() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    const wide = width > height;
    roll.rotation.z = wide ? ROLL.wide : ROLL.tall;
    // a poster is about 70% of the height on a wide screen, and fits the width on a phone
    const view = Math.max(H / 0.7, (W * 1.35) / camera.aspect);
    const distance = view / 2 / tan;
    camera.position.set(0, 0, distance);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    pxPerUnit = height / view;

    // where an open poster goes: on the left, a bit larger (closer); on a phone, at the top
    roll.updateMatrixWorld(true);
    const inv = strip.getWorldQuaternion(new THREE.Quaternion()).invert();
    stage.ax.set(1, 0, 0).applyQuaternion(inv);
    stage.ay.set(0, 1, 0).applyQuaternion(inv);
    const near = H / ((wide ? 0.78 : 0.34) * 2 * tan); // distance from the camera that gives that size
    const halfW = near * tan * camera.aspect, halfH = near * tan;
    const world = wide ? new THREE.Vector3(-halfW * 0.42, 0, distance - near) : new THREE.Vector3(0, halfH * 0.5, distance - near);
    stage.c.copy(strip.worldToLocal(world));
  }
  new ResizeObserver(layout).observe(canvas);
  layout();
  sheets.forEach((s, i) => {
    s.flatten(place(i));
    s.draw();
  });

  // ----- the open poster's details -----
  const details = [...section.querySelectorAll<HTMLElement>('.ov')];
  function open(i: number) {
    focus = i;
    openTarget = 1;
    target = i;
    section.classList.add('opened');
    details.forEach((d, j) => (d.hidden = j !== i));
    details[i].querySelector<HTMLElement>('a')?.focus({ preventScroll: true });
  }
  function close() {
    if (!openTarget) return;
    openTarget = 0;
    section.classList.remove('opened');
  }
  section.querySelector('.ov-close')?.addEventListener('click', close);
  addEventListener('keydown', (e) => e.key === 'Escape' && close());

  // ----- input -----
  // Scrolling here moves the strip, and when you stop it settles on a poster.
  // At either end, once the strip has come to rest there, a new scroll moves on
  // to the next chapter (or back to the one before); the swipe that carried it
  // to the end doesn't. (How the wheel is read in gestures: chapters.ts.)
  const PER_PX = 1 / 320; // posters per pixel scrolled
  const BEYOND = 500; // px of one swipe pushed past an end that moves on anyway
  let restedAt = 0; // when the strip came to rest at an end
  let heading = 0, rest = 0;

  // ease to a whole poster: on to the next one if you'd started towards it
  function land() {
    const base = Math.floor(target), part = target - base;
    target = THREE.MathUtils.clamp(heading > 0 ? (part > 0.15 ? base + 1 : base) : heading < 0 ? (part < 0.85 ? base : base + 1) : Math.round(target), 0, last);
  }

  claimWheel(section, (d, gesture, now) => {
    if (openTarget) {
      gesture.spent = true; // scrolling puts an open poster back, and that's all this swipe does
      close();
      return true;
    }
    const atEnd = (d > 0 && target >= last) || (d < 0 && target <= 0);
    if (!atEnd) {
      target = THREE.MathUtils.clamp(target + d * PER_PX, 0, last);
      heading = Math.sign(d);
      restedAt = 0;
      clearTimeout(rest);
      rest = window.setTimeout(land, 150);
      return true;
    }
    if (Math.abs(target - progress) > 0.05) return true; // still gliding onto the end
    if (!restedAt) restedAt = now;
    if (gesture.at >= restedAt) return false; // a new scroll at the end moves on
    // the swipe that carried it there stops here, unless you keep on pushing well past the end
    gesture.push += Math.abs(d);
    return gesture.push < BEYOND;
  });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let drag: { id: number; x: number; y: number; sx: number; sy: number; moved: boolean; trail: [number, number][] } | null = null;
  let brush: (Brush & { sheet: number; at: number }) | null = null;
  let pointer: { x: number; y: number; t: number } | null = null;
  const pick = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(sheets.map((s) => s.mesh), false)[0];
    return hit && hit.uv ? { sheet: sheets.findIndex((s) => s.mesh === hit.object), uv: hit.uv } : null;
  };
  // how far a pointer movement goes along the strip, in pixels
  const along = (dx: number, dy: number) => {
    const r = roll.rotation.z;
    return dx * Math.cos(r) - dy * Math.sin(r);
  };

  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, trail: [] };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', (e) => {
    const now = performance.now();
    if (drag && e.pointerId === drag.id) {
      const d = along(e.clientX - drag.x, e.clientY - drag.y);
      drag.x = e.clientX;
      drag.y = e.clientY;
      if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) drag.moved = true;
      if (!openTarget) {
        target = THREE.MathUtils.clamp(target - d / (SLOT * pxPerUnit), 0, last);
        drag.trail.push([now, target]);
        if (drag.trail.length > 8) drag.trail.shift();
        canvas.style.cursor = 'grabbing';
      }
    } else if (e.pointerType === 'mouse') {
      const hit = pick(e);
      canvas.style.cursor = hit ? 'pointer' : openTarget ? 'zoom-out' : '';
      if (hit && pointer && !reduced) {
        // the fabric under the pointer is dragged along with it
        const dt = Math.max((now - pointer.t) / 1000, 1 / 120);
        const sx = (e.clientX - pointer.x) / pxPerUnit / dt, sy = -(e.clientY - pointer.y) / pxPerUnit / dt;
        // into the poster's own directions: on the strip it's tilted by the strip's slope
        const r = hit.sheet === focus && openTarget ? 0 : roll.rotation.z;
        brush = {
          sheet: hit.sheet,
          u: (hit.uv.x - 0.5) * W,
          v: (hit.uv.y - 0.5) * H,
          vx: THREE.MathUtils.clamp(sx * Math.cos(r) + sy * Math.sin(r), -8, 8),
          vy: THREE.MathUtils.clamp(-sx * Math.sin(r) + sy * Math.cos(r), -8, 8),
          reach: 0.45,
          at: now,
        };
      }
    }
    pointer = { x: e.clientX, y: e.clientY, t: now };
  });
  const end = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (drag.moved && !openTarget) {
      // let go mid-swipe and the strip carries on a little the way it was going, then lands on a poster
      const now = performance.now(), recent = drag.trail.filter(([t]) => now - t < 100);
      const [t0, p0] = recent[0] ?? [now, target];
      const speed = e.type === 'pointerup' && now - t0 > 8 ? (target - p0) / ((now - t0) / 1000) : 0;
      target = THREE.MathUtils.clamp(target + THREE.MathUtils.clamp(speed, -12, 12) * 0.2, 0, last);
      heading = Math.sign(speed);
      land();
    }
    // a cancelled press is the page taking over to scroll, not a click
    if (!drag.moved && e.type === 'pointerup') {
      const hit = pick(e);
      if (openTarget) {
        // the open poster leads on to its case study; anywhere else puts it back
        if (hit && hit.sheet === focus) location.href = `/work/${projects[focus].slug}`;
        else close();
      } else if (hit) open(hit.sheet);
    }
    drag = null;
    canvas.style.cursor = '';
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  canvas.addEventListener('pointerleave', () => (pointer = brush = null));

  // ----- names behind, and the caption -----
  const [title, hook, link] = ['h3', 'p', 'a'].map((s) => caption.querySelector<HTMLElement>(s)!);
  let shown = -1;
  function text() {
    const fade = 1 - smoothstep(opened);
    words.forEach((w, i) => {
      const d = i - progress, far = Math.min(Math.abs(d), 2.5);
      w.style.transform = `translateY(${(d * 100).toFixed(2)}%)`;
      w.style.opacity = String(Math.max(0.12, 1 - far * 0.55) * fade);
      w.style.filter = far > 0.05 ? `blur(${(far * 5).toFixed(1)}px)` : '';
      // the further from the middle, the more its colours split, as if seen through a lens
      w.style.textShadow = far > 0.05 ? `${(far * 6).toFixed(1)}px 0 rgba(255,60,90,.35), ${(-far * 6).toFixed(1)}px 0 rgba(40,140,255,.35)` : '';
    });
    const near = Math.round(THREE.MathUtils.clamp(progress, 0, last));
    if (near === shown) return;
    shown = near;
    const p = projects[near];
    title.textContent = p.title;
    hook.textContent = p.hook;
    (link as HTMLAnchorElement).href = `/work/${p.slug}`;
  }

  // ----- the loop -----
  let raf = 0, prev = 0, time = 0;
  function frame(t: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((t - (prev || t)) / 1000, 0.05);
    prev = t;
    time += dt;
    progress += (target - progress) * (reduced ? 1 : 1 - Math.exp(-dt * 6));
    if (Math.abs(target - progress) < 1e-4) progress = target;
    // note when the strip comes to rest at an end, so a swipe started after that moves on at once
    if ((target > 0 && target < last) || Math.abs(target - progress) > 0.05) restedAt = 0;
    else if (!restedAt) restedAt = t;
    opened += (openTarget - opened) * (reduced ? 1 : 1 - Math.exp(-dt * 4));
    if (Math.abs(openTarget - opened) < 1e-3) opened = openTarget;
    if (!opened && !openTarget) focus = -1;
    // an open poster is far from the wall, where its shadow would only be a grey block
    shade.opacity = 0.16 * (1 - 0.85 * smoothstep(opened));
    if (brush && t - brush.at > 60) brush = null;
    sheets.forEach((s, i) => {
      if (s.step(place(i), dt, time, brush && brush.sheet === i ? brush : null)) s.draw();
    });
    text();
    renderer.render(scene, camera);
  }
  // (a pixel in from the screen's edge: a chapter that only touches it would count as on screen)
  let seen = false;
  new IntersectionObserver(([e]) => {
    cancelAnimationFrame(raf);
    if (e.isIntersecting) {
      // coming in from above, the strip starts at its first poster; from below, at its last.
      // (It's still off screen, so it's put there straight away, flat. The first time,
      // from the top, it slides in instead.)
      const from = e.boundingClientRect.top >= 0 ? 0 : last; // (0 when the page opens or reloads right here)
      if (seen || from) {
        progress = target = from;
        clearTimeout(rest);
        restedAt = 0;
        opened = openTarget = 0;
        focus = -1;
        sheets.forEach((s, i) => {
          s.flatten(place(i));
          s.draw();
        });
      }
      seen = true;
      prev = 0;
      raf = requestAnimationFrame(frame);
    } else close();
  }, { rootMargin: '-1px 0px' }).observe(section);
  text();
  // build the shaders and upload the posters now, while the chapter's off screen,
  // so its first frame on screen doesn't stall
  await renderer.compileAsync(scene, camera);
  renderer.render(scene, camera);
  section.classList.add('cloth-ready');
}
