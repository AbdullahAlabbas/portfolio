// The badge: a printed card in a clear vinyl sleeve, on a swivel clip, hanging
// from a flat strap that comes down in a V from above the screen. Simulated
// with Rapier and drawn with three.js. Grab it anywhere and it hangs from your
// finger; brush past it and it sways. Adapted from samfcheng.com.

import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CARD as CARD_COLOR, back, front, type Faces } from './card-art';
import { createLetters } from './letters';

const PHYSICS = {
  gravity: 9.81,
  mass: 0.72,
  damping: 0.45,
  mouseForce: 1,
  grip: 100, // how hard a held card follows the pointer
  strapStiffness: 90,
  antiTwist: 2.2, // how firmly the card turns back to face you
  twistProgression: 3,
  swivelDamping: 0.15,
};
const STRAP_COLOR = '#8f6d33'; // the gold of the name, in dull cloth
const REST_Y = 0.15; // the card's centre at rest

// collision groups: membership in the high 16 bits, what it collides with in the low 16
// (the card also meets the title's letters, 0x0010, from letters.ts)
const CARD = 0x0001_0016, STRAPS = 0x0002_0005, HARDWARE = 0x0008_0004, WALL = 0x0004_000b;

const v = (x = 0, y = 0, z = 0) => ({ x, y, z });
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

// ---------- physics ----------

// The card's yaw is pulled back to face you, harder the further it's turned.
function untwist(angle: number, spin: number, k: number, progression: number) {
  if (k === 0) return 0;
  const torque = -k * angle * (1 + progression * (Math.abs(angle) / Math.PI) ** 2);
  return Math.max(-18, Math.min(18, torque - 0.65 * Math.sqrt(k) * spin));
}

function yaw(q: { x: number; y: number; z: number; w: number }) {
  return Math.atan2(2 * (q.x * q.z + q.w * q.y), 1 - 2 * (q.x * q.x + q.y * q.y));
}

function buildPhysics() {
  const world = new RAPIER.World(v(0, -PHYSICS.gravity, 0));
  world.timestep = 1 / 120;
  world.numSolverIterations = 32;
  const all: { body: RAPIER.RigidBody; position: RAPIER.Vector3 }[] = [];
  // a wall just behind the card, so it can't swing through to the far side of the strap
  world.createCollider(RAPIER.ColliderDesc.cuboid(50, 50, 0.2).setTranslation(0, 0, -1.2).setCollisionGroups(WALL).setFriction(0.4));

  function box(at: RAPIER.Vector3, half: [number, number, number], mass: number, damping = 0.5, groups = HARDWARE) {
    const body = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic().setTranslation(at.x, at.y, at.z).setLinearDamping(damping).setAngularDamping(0.6).setCcdEnabled(true).setCanSleep(false),
    );
    const collider = world.createCollider(
      RAPIER.ColliderDesc.cuboid(...half).setMass(mass).setCollisionGroups(groups).setFriction(0.45).setRestitution(0),
      body,
    );
    all.push({ body, position: at });
    return { body, collider };
  }

  const { body: card, collider } = box(v(0, REST_Y, 0), [1.4, 2.22, 0.105], PHYSICS.mass, 0.5, CARD);
  const clasp = box(v(0, 2.35, 0.03), [0.21, 0.33, 0.13], 0.09).body;
  const eye = box(v(0, 2.79, 0.03), [0.22, 0.21, 0.09], 0.055).body; // the swivel
  const yoke = box(v(0, 3.08, 0.03), [0.1, 0.22, 0.08], 0.045, 0.5, STRAPS).body; // where the strap's two ends meet
  world.createImpulseJoint(RAPIER.JointData.spherical(v(0, 2.025, 0.03), v(0, -0.175, 0)), card, clasp, true);
  world.createImpulseJoint(RAPIER.JointData.revolute(v(0, 0.26, 0), v(0, -0.18, 0), v(0, 1, 0)), clasp, eye, true);
  const fold = world.createImpulseJoint(RAPIER.JointData.revolute(v(0, 0.13, 0), v(0, -0.16, 0), v(1, 0, 0)), eye, yoke, true) as RAPIER.RevoluteImpulseJoint;
  fold.setLimits(-1.15, 1.15);

  // Each side of the strap is twelve short links on rope joints, from a fixed
  // point above the screen down to the yoke.
  const straps = [-1, 1].map((side) => {
    const anchorAt = v(side * 2.6, 9.5, -0.25);
    const attachment = v(0, 0.04, side * 0.061);
    const joint = v(side * 0.015, 0.04, 0);
    const end = v(joint.x, 3.08 + joint.y, 0.03);
    const dx = end.x - anchorAt.x, dy = end.y - anchorAt.y, dz = end.z - anchorAt.z;
    const segment = Math.hypot(dx, dy, dz) / 12;
    const anchor = world.createRigidBody(RAPIER.RigidBodyDesc.fixed().setTranslation(anchorAt.x, anchorAt.y, anchorAt.z));
    const links: RAPIER.RigidBody[] = [];
    const segments: RAPIER.Collider[] = [];
    for (let i = 1; i <= 12; i++) {
      const link = box(v(anchorAt.x + (dx * i) / 12, anchorAt.y + (dy * i) / 12, anchorAt.z + (dz * i) / 12), [0.025, 0.025, 0.018], 0.0125, 1.6, STRAPS);
      link.body.setEnabledRotations(false, false, false, true);
      link.collider.setShape(new RAPIER.Capsule(segment / 2, 0.11));
      segments.push(link.collider);
      world.createImpulseJoint(RAPIER.JointData.rope(segment, v(), v()), links.at(-1) ?? anchor, link.body, true);
      links.push(link.body);
    }
    world.createImpulseJoint(RAPIER.JointData.spherical(v(), joint), links.at(-1)!, yoke, true);
    return { anchor, anchorAt, links, attachment, segment, segments };
  });

  // each link's capsule lies along the strap, between it and the link above
  const dir = new THREE.Vector3(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  function alignSegments() {
    for (const s of straps)
      s.links.forEach((link, i) => {
        const a = link.translation(), b = (i ? s.links[i - 1] : s.anchor).translation();
        dir.set(b.x - a.x, b.y - a.y, b.z - a.z);
        s.segments[i].setTranslationWrtParent(v(dir.x / 2, dir.y / 2, dir.z / 2));
        if (dir.lengthSq() > 1e-10) s.segments[i].setRotationWrtParent(q.setFromUnitVectors(up, dir.normalize()));
      });
  }
  alignSegments();

  // springs from each link to the next three give the strap some stiffness, so it bends instead of folding
  for (const s of straps) {
    const chain = [s.anchor, ...s.links];
    for (const reach of [1, 2, 3])
      for (let i = reach; i < chain.length; i++) {
        const k = PHYSICS.strapStiffness * (reach === 1 ? 0.6 : reach === 2 ? 1 : 0.45);
        world.createImpulseJoint(RAPIER.JointData.spring(s.segment * reach, k, 1.4 * Math.sqrt(k * 0.0125), v(), v()), chain[i - reach], chain[i], true);
      }
  }

  // damps the relative spin of two bodies around `axis` (in b's frame)
  function damp(a: RAPIER.RigidBody, b: RAPIER.RigidBody, axis: RAPIER.Vector3, amount: number, inertia: number) {
    const r = b.rotation();
    const s = 2 * (r.y * axis.z - r.z * axis.y), c = 2 * (r.z * axis.x - r.x * axis.z), l = 2 * (r.x * axis.y - r.y * axis.x);
    const u = v(axis.x + r.w * s + r.y * l - r.z * c, axis.y + r.w * c + r.z * s - r.x * l, axis.z + r.w * l + r.x * c - r.y * s);
    const wa = a.angvel(), wb = b.angvel();
    const p = -((wa.x - wb.x) * u.x + (wa.y - wb.y) * u.y + (wa.z - wb.z) * u.z) * inertia * (1 - Math.exp(-amount * 10 * world.timestep));
    a.applyTorqueImpulse(v(u.x * p, u.y * p, u.z * p), true);
    b.applyTorqueImpulse(v(-u.x * p, -u.y * p, -u.z * p), true);
  }

  /** Run before each physics step. */
  function update(reduced: boolean) {
    alignSegments();
    card.setLinearDamping(PHYSICS.damping + (reduced ? 2 : 0));
    card.setAngularDamping(PHYSICS.damping + 0.2 + (reduced ? 2 : 0));
    damp(clasp, eye, v(0, 1, 0), PHYSICS.swivelDamping, 369e-6);
    damp(eye, yoke, v(1, 0, 0), 0.08 + PHYSICS.swivelDamping * 0.4, 199e-6);
    // the yoke settles flat to the screen on a stiff, implicit spring
    const yokeYaw = yaw(yoke.rotation()), soft = 0.001, damping = 0.12, dt = world.timestep;
    yoke.applyTorqueImpulse(v(0, (-(2 * yokeYaw + damping * yoke.angvel().y) * dt) / (1 + (damping * dt) / soft + (2 * dt * dt) / soft), 0), true);
    card.applyTorqueImpulse(v(0, untwist(yaw(card.rotation()), card.angvel().y, PHYSICS.antiTwist, PHYSICS.twistProgression) * dt, 0), true);
  }

  return { world, card, collider, clasp, eye, yoke, straps, update };
}

// ---------- strap mesh ----------

// A flat ribbon swept along a curve. Its sides follow the curve without
// twisting, then turn at the bottom to lie flat through the yoke.
function ribbon(material: THREE.Material, samples = 80, halfWidth = 0.085) {
  const RING = 13, halfThickness = 0.012;
  const pos = new Float32Array((samples + 1) * RING * 3);
  const nor = pos.slice();
  const uv = new Float32Array((samples + 1) * RING * 2);
  const index: number[] = [];
  for (let s = 0; s <= samples; s++)
    for (let k = 0; k < RING; k++) {
      const i = s * RING + k;
      uv[i * 2] = k / (RING - 1);
      uv[i * 2 + 1] = s / samples;
      if (s < samples && k < RING - 1) index.push(i, i + 1, i + RING, i + 1, i + RING + 1, i + RING);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(index);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.frustumCulled = false;

  const tangents = Array.from({ length: samples + 1 }, () => V());
  const sides = Array.from({ length: samples + 1 }, () => V());
  const points = Array.from({ length: samples + 1 }, () => V());
  const turn = new THREE.Quaternion(), cross = V(), across = V(), side = V(), p = V();
  let twist = 0;

  function update(curve: THREE.Curve<THREE.Vector3>, endSide: THREE.Vector3, dt = 1 / 60, collide?: (p: THREE.Vector3) => boolean) {
    for (let s = 0; s <= samples; s++) {
      curve.getPoint(s / samples, points[s]);
      curve.getTangent(s / samples, tangents[s]).normalize();
    }
    if (collide) {
      let moved = false;
      for (const pt of points) moved = collide(pt) || moved;
      if (moved)
        for (let s = 0; s <= samples; s++) tangents[s].copy(points[Math.min(samples, s + 1)]).sub(points[Math.max(0, s - 1)]).normalize();
    }
    // carry the side direction down the strap without letting it spin
    sides[0].set(1, 0, 0).addScaledVector(tangents[0], -tangents[0].x).normalize();
    for (let s = 1; s <= samples; s++) {
      turn.setFromUnitVectors(tangents[s - 1], tangents[s]);
      sides[s].copy(sides[s - 1]).applyQuaternion(turn);
      sides[s].addScaledVector(tangents[s], -sides[s].dot(tangents[s])).normalize();
    }
    // then twist it, a little more towards the bottom, to meet the yoke
    const last = tangents[samples];
    const want = side.copy(endSide).addScaledVector(last, -endSide.dot(last)).normalize();
    let angle = Math.atan2(cross.crossVectors(sides[samples], want).dot(last), sides[samples].dot(want));
    angle = 0.5 * Math.atan2(Math.sin(2 * angle), Math.cos(2 * angle));
    twist += (angle - twist) * (1 - Math.exp(-14 * dt));
    for (let s = 0; s <= samples; s++) {
      side.copy(sides[s]).applyAxisAngle(tangents[s], twist * THREE.MathUtils.smoothstep(s / samples, 0, 1));
      across.crossVectors(side, tangents[s]).normalize();
      for (let k = 0; k < RING; k++) {
        const a = (k / (RING - 1)) * Math.PI * 2, c = Math.cos(a), sn = Math.sin(a), o = (s * RING + k) * 3;
        p.copy(points[s]).addScaledVector(side, c * halfWidth).addScaledVector(across, sn * halfThickness).toArray(pos, o);
        p.copy(side).multiplyScalar(c / halfWidth).addScaledVector(across, sn / halfThickness).normalize().toArray(nor, o);
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.attributes.normal.needsUpdate = true;
  }
  return { mesh, update };
}

// ---------- the clip: a lobster clasp, a swivel eye, and the yoke the strap loops through ----------

function hardware(metal: THREE.Material, strapMaterial: THREE.Material) {
  const clasp = new THREE.Group(), eye = new THREE.Group(), yoke = new THREE.Group(), hook = new THREE.Group();
  hook.rotation.y = Math.PI / 2;
  clasp.add(hook);
  const part = (geometry: THREE.BufferGeometry, material: THREE.Material, parent: THREE.Object3D, at = V()) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.copy(at);
    m.castShadow = true;
    parent.add(m);
    return m;
  };
  const rod = (a: THREE.Vector3, b: THREE.Vector3, r: number, parent: THREE.Object3D = hook) => {
    const d = b.clone().sub(a);
    const m = part(new THREE.CylinderGeometry(r, r, d.length(), 20), metal, parent, a.clone().add(b).multiplyScalar(0.5));
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize());
    return m;
  };
  const wire = (pts: THREE.Vector3[], r: number, parent: THREE.Object3D = hook) =>
    part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, r, 12, false), metal, parent);

  // the lobster claw's body
  const body = new THREE.Shape();
  body.moveTo(-0.052, 0.245);
  body.lineTo(0.052, 0.245);
  body.bezierCurveTo(0.062, 0.17, 0.075, 0.06, 0.105, -0.09);
  body.quadraticCurveTo(0.075, -0.08, 0.04, -0.035);
  body.quadraticCurveTo(-0.025, 0.045, -0.11, 0.018);
  body.quadraticCurveTo(-0.07, 0.11, -0.052, 0.245);
  const bodyGeo = new THREE.ExtrudeGeometry(body, { depth: 0.047, bevelEnabled: true, bevelSegments: 4, bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 20 });
  bodyGeo.translate(0, 0, -0.0235);
  part(bodyGeo, metal, hook);
  const claw = new THREE.CurvePath<THREE.Vector3>();
  claw.add(new THREE.CubicBezierCurve3(V(0.075, 0.015), V(0.14, -0.1), V(0.13, -0.3), V(0, -0.32)));
  claw.add(new THREE.CubicBezierCurve3(V(0, -0.32), V(-0.15, -0.34), V(-0.19, -0.2), V(-0.15, -0.1)));
  part(new THREE.TubeGeometry(claw, 80, 0.025, 16, false), metal, hook);
  const gate = new THREE.Group();
  hook.add(gate);
  const latch = part(new THREE.TubeGeometry(new THREE.CubicBezierCurve3(V(-0.03, 0.069), V(-0.09, 0.075), V(-0.13, -0.05), V(-0.15, -0.1)), 40, 0.024, 16, false), metal, gate);
  latch.scale.z = 0.75;
  wire([V(0.073, 0.07, -0.01), V(0.178, 0.015, -0.01), V(0.182, -0.027, -0.01), V(0.13, -0.047, -0.01)], 0.011);
  const pin = part(new THREE.CylinderGeometry(0.028, 0.028, 0.075, 24), metal, hook, V(-0.03, 0.069, 0));
  pin.rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    part(new THREE.TorusGeometry(0.022, 0.0038, 8, 24), metal, hook, V(-0.03, 0.069, side * 0.04));
    part(new THREE.SphereGeometry(0.012, 16, 10), metal, hook, V(-0.03, 0.069, side * 0.04)).scale.z = 0.25;
  }
  rod(V(0, 0.225, 0), V(0, 0.285, 0), 0.042, clasp);

  // the swivel
  part(new THREE.CylinderGeometry(0.069, 0.058, 0.085, 32), metal, eye, V(0, -0.146, 0));
  part(new THREE.CylinderGeometry(0.084, 0.084, 0.019, 32), metal, eye, V(0, -0.115, 0));
  const bow = [V(-0.115, 0.13), V(-0.125, 0.04), V(-0.115, -0.07), V(0, -0.1), V(0.115, -0.07), V(0.125, 0.04), V(0.115, 0.13)];
  part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(bow, false), 80, 0.027, 12, false), metal, eye);
  rod(V(-0.115, 0.13), V(0.115, 0.13), 0.027, eye);

  // the strap's sewn loop through the yoke, with two rows of stitches on each face
  const loop = ribbon(strapMaterial, 64, 0.085);
  const path = new THREE.CatmullRomCurve3([V(0, 0.04, 0.061), V(0, -0.06, 0.061), V(0, -0.16, 0.061), V(0, -0.22, 0), V(0, -0.16, -0.061), V(0, -0.06, -0.061), V(0, 0.04, -0.061)]);
  loop.update(path, V(1, 0, 0), 1);
  yoke.add(loop.mesh);
  const thread = new THREE.MeshStandardMaterial({ color: '#777d68', roughness: 1 });
  for (const face of [-1, 1])
    for (const y of [-0.04, 0])
      for (let i = 0; i < 6; i++) part(new THREE.BoxGeometry(0.01, 0.003, 0.002), thread, yoke, V(-0.06 + i * 0.024, y, face * 0.073));
  return { clasp, eye, yoke };
}

// ---------- materials and textures ----------

function roundedRect(w: number, h: number, r: number) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function noise(kind: 'plastic' | 'fabric') {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(256, 256);
  let seed = 23;
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < img.data.length; i += 4) {
    const x = (i / 4) % 256, y = Math.floor(i / 1024);
    const g = kind === 'fabric' ? 110 + 50 * Math.sin((x * Math.PI) / 2) * Math.sin((y * Math.PI) / 2) + rand() * 25 : 180 + rand() * 50;
    img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  if (kind === 'plastic') {
    ctx.strokeStyle = 'rgba(80,80,80,.14)';
    ctx.lineWidth = 0.4;
    for (let i = 0; i < 45; i++) {
      const x = rand() * 256, y = rand() * 256;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + rand() * 40, y + rand() * 5);
      ctx.stroke();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(kind === 'fabric' ? 4 : 1, kind === 'fabric' ? 30 : 1);
  return t;
}

// dust and scuffs on the sleeve, mostly around its edges and the seal line
function wear() {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 1536;
  const ctx = c.getContext('2d')!;
  let seed = 617;
  const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
  for (let i = 0; i < 950; i++) {
    const x = rand() * 1024, y = rand() * 1536;
    if (Math.min(x, 1024 - x, y, 1536 - y) > 60 && !(y > 165 && y < 244) && rand() > 0.09) continue;
    const r = 0.3 + rand() * 2.1;
    ctx.fillStyle = `rgba(${rand() > 0.55 ? '70,66,53' : '255,255,246'},${0.12 + rand() * 0.38})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * (0.45 + rand()), rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 28; i++) {
    const x = rand() > 0.5 ? 25 + rand() * 45 : 954 + rand() * 40, y = 250 + rand() * 1220;
    ctx.strokeStyle = `rgba(240,242,230,${0.1 + rand() * 0.2})`;
    ctx.lineWidth = 0.35 + rand() * 0.55;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + rand() * 5, y + 12, x + rand() * 7, y + 15 + rand() * 38);
    ctx.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Thin clear vinyl: almost invisible face-on, bright at grazing angles. The
// welded edge is a cloudier variant whose outline has a couple of small nicks.
const film = { clarity: { value: 1 }, thickness: { value: 0.006 }, damage: { value: 0.55 } };
function vinyl(roughness: number, edge = false) {
  const m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', metalness: 1, roughness, transparent: true, depthWrite: false, side: THREE.FrontSide });
  m.onBeforeCompile = (shader) => {
    shader.uniforms.filmClarity = film.clarity;
    shader.uniforms.filmEdgeDamage = film.damage;
    shader.uniforms.filmThickness = film.thickness;
    shader.vertexShader = 'varying vec3 vFilmPosition; uniform float filmEdgeDamage;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vFilmPosition = position;
      ${edge ? `float edgeMask = smoothstep(1.20, 1.30, abs(position.x));
      float nick = exp(-pow((position.y + 1.72) * 19.0, 2.0)) + .6 * exp(-pow((position.y - .7) * 28.0, 2.0));
      transformed.x -= sign(position.x) * nick * edgeMask * .014 * filmEdgeDamage;` : ''}`,
    );
    shader.fragmentShader = 'varying vec3 vFilmPosition; uniform float filmClarity; uniform float filmThickness;\n' + shader.fragmentShader;
    if (!edge)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
        normal = normalize(normal + vec3(.018 * sin(vFilmPosition.y * 3.1 + vFilmPosition.x * 1.4), .011 * cos(vFilmPosition.x * 4.2 - vFilmPosition.y * 1.3), 0.0));`,
      );
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `#include <opaque_fragment>
      float facing = clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0);
      float reflection = ${edge ? '0.18 + 0.82' : '0.035 + 0.965'} * pow(1.0 - facing, 5.0);
      reflection = max(reflection, ${edge ? '0.18' : '0.035'});
      reflection = clamp(reflection * (1.0 + filmThickness * 3.0), 0.0, 1.0);
      float energy = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
      reflection = max(reflection, smoothstep(.9, 4.0, energy) * ${edge ? '.65' : '.34'});
      gl_FragColor.a = mix(1.0, reflection, filmClarity);
      gl_FragColor.rgb = min(gl_FragColor.rgb, vec3(1.0));`,
    );
  };
  m.customProgramCacheKey = () => 'thin-vinyl-' + edge;
  return m;
}

// ---------- the scene ----------

const loadImage = (src: string) => {
  const img = new Image();
  img.src = src;
  return img.decode().then(() => img);
};

export async function mountBadge(canvas: HTMLCanvasElement, title: HTMLElement) {
  let reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [, , photo] = await Promise.all([
    RAPIER.init(),
    document.fonts.load(`700 40px "Readex Pro Variable"`, 'ABDULLAH عبدالله'),
    loadImage('/portrait.jpg'),
  ]);

  const scene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 60);

  // a studio: the stock room, plus three strip lights for the vinyl to catch
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studio = new RoomEnvironment();
  for (const [x, z, w, h, glow, turn] of [[-3, 3, 1, 7, 5, 0.55], [3, 3, 1.5, 7, 0.015, -0.55], [0.8, 4, 0.28, 6, 7, -0.2]]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), new THREE.MeshBasicMaterial({ color: new THREE.Color().setRGB(glow, glow, glow) }));
    strip.position.set(x, 1, z);
    strip.rotation.y = turn;
    studio.add(strip);
  }
  scene.environment = pmrem.fromScene(studio, 0.015).texture;
  scene.environmentIntensity = 0.65;
  pmrem.dispose();

  const key = new THREE.DirectionalLight('#fff7e6', 2.5);
  key.position.set(-3, 6, 7);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 9, bottom: -7, near: 0.1, far: 25 });
  key.shadow.bias = -5e-4;
  key.shadow.normalBias = 0.03;
  key.shadow.radius = 5;
  const fill = new THREE.DirectionalLight('#e8f0ff', 0.7);
  fill.position.set(5, 2, 4);
  scene.add(key, fill, new THREE.AmbientLight('#ffffff', 0.35));
  // the wall behind it only shows the badge's shadow
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.ShadowMaterial({ opacity: 0.13 }));
  wall.position.z = -1;
  wall.receiveShadow = true;
  scene.add(wall);

  // ----- the badge: sleeve, card, and their details, all in one group that follows the card's body -----
  const badge = new THREE.Group();
  scene.add(badge);
  const add = (geometry: THREE.BufferGeometry, material: THREE.Material, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    badge.add(m);
    return m;
  };
  const plastic = noise('plastic'), fabric = noise('fabric'), scuffs = wear();
  const sheet = vinyl(0.008), edge = vinyl(0.018, true);
  edge.color.set('#858c88');
  sheet.envMapIntensity = edge.envMapIntensity = 0.9;
  const metal = new THREE.MeshStandardMaterial({ color: '#d5d9d6', metalness: 1, roughness: 0.2, bumpMap: plastic, bumpScale: 12e-5 });

  // the sleeve: two clear sheets with two punched holes and a slot for the clip
  const outline = roundedRect(2.72, 4.36, 0.19);
  for (const x of [-0.88, 0.88]) {
    const hole = new THREE.Path();
    hole.absarc(x, 1.89, 0.104, 0, Math.PI * 2, true);
    outline.holes.push(hole);
  }
  const slot = new THREE.Path();
  roundedRect(0.66, 0.13, 0.064).getPoints(16).reverse().forEach((p, i) => (i ? slot.lineTo(p.x, p.y + 1.88) : slot.moveTo(p.x, p.y + 1.88)));
  outline.holes.push(slot);
  add(new THREE.ExtrudeGeometry(outline, { depth: 0.008, bevelEnabled: true, bevelSegments: 3, steps: 1, bevelSize: 0.005, bevelThickness: 0.004, curveSegments: 16 }), sheet, 0, 0, 0.045).renderOrder = 3;
  const rear = add(new THREE.ShapeGeometry(outline, 16), sheet, 0, 0, 0.005);
  rear.rotation.y = Math.PI;
  rear.renderOrder = 2;
  const dust = new THREE.MeshBasicMaterial({ map: scuffs, transparent: true, opacity: 0.2, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1 });
  add(new THREE.PlaneGeometry(2.52, 3.87), dust, 0, -0.12, 0.061).renderOrder = 4;

  // the welded seams, slightly uneven
  const seam = (w: number, h: number, r: number, z: number, radius: number, lift = 0) => {
    const pts = roundedRect(w, h, r).getPoints(24).map((p) => V(p.x, p.y + lift, z));
    if (pts[0].distanceTo(pts.at(-1)!) < 1e-4) pts.pop();
    pts.forEach((p, i) => (p.z += 0.002 * Math.sin(i * 1.7) + 0.0015 * Math.sin(i * 0.47)));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 220, radius, 10, true), edge);
  };
  seam(2.72, 4.36, 0.19, 0.032, 0.012);
  seam(2.58, 4.2, 0.15, 0.05, 0.007);
  seam(0.66, 0.13, 0.064, 0.053, 0.006, 1.88);
  for (const x of [-0.88, 0.88]) add(new THREE.TorusGeometry(0.109, 0.013, 8, 40), edge, x, 1.89, 0.053);
  // the heat-seal line under the slot, with a few trapped bubbles
  for (let i = 0; i < 4; i++) {
    const pts = Array.from({ length: 38 }, (_, n) => V(-1.275 + (n / 37) * 2.55, 1.55 + i * 0.032 + 0.002 * Math.sin(n * 0.81 + i), 0.056 + 0.002 * Math.sin(n * 0.69 + i * 2)));
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.01 + i * 8e-4, 8, false), edge);
  }
  const bubble = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.015, transmission: 1, thickness: 0.008, ior: 1.1 });
  for (let i = 0; i < 19; i++)
    add(new THREE.SphereGeometry(0.004 + (i % 5) * 0.0017, 10, 6), bubble, Math.sin(i * 47.31) * 1.17, 1.565 + (0.5 + 0.5 * Math.sin(i * 29.9)) * 0.083, 0.065).scale.set(1.8, 0.65, 0.4);

  // the card inside
  const card = add(new RoundedBoxGeometry(2.4, 3.52, 0.025, 3, 0.019), new THREE.MeshStandardMaterial({ color: CARD_COLOR, roughness: 0.6 }), 0, -0.3, 0.025);
  card.castShadow = true;
  const texture = (c: HTMLCanvasElement, srgb = true) => {
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  };
  // matte card, with the name printed in gold foil that catches the light
  const print = (faces: Faces) => {
    const mask = texture(faces.mask, false);
    return new THREE.MeshPhysicalMaterial({ map: texture(faces.color), roughnessMap: mask, metalnessMap: mask, roughness: 1, metalness: 1, clearcoat: 0.18, clearcoatRoughness: 0.1 });
  };
  add(new THREE.PlaneGeometry(2.39, 3.505), print(front(photo)), 0, -0.3, 0.04);
  add(new THREE.PlaneGeometry(2.39, 3.505), print(back()), 0, -0.3, 0.009).rotation.y = Math.PI;

  // ----- clip and strap -----
  const strapMaterial = new THREE.MeshStandardMaterial({ color: STRAP_COLOR, roughness: 0.9, bumpMap: fabric, bumpScale: 0.003 });
  const clip = hardware(metal, strapMaterial);
  scene.add(clip.clasp, clip.eye, clip.yoke);
  const physics = buildPhysics();
  const { world, card: body } = physics;
  const letters = createLetters(world, scene, camera, canvas, title);
  const straps = physics.straps.map(() => {
    const r = ribbon(strapMaterial);
    scene.add(r.mesh);
    return { ...r, points: Array.from({ length: 14 }, () => V()) };
  });

  // keeps the strap outside the card's box and in front of the wall
  const local = V(), inverse = new THREE.Quaternion();
  const half = [1.47, 2.3, 0.18], axes = ['x', 'y', 'z'] as const;
  function pushOut(p: THREE.Vector3) {
    let moved = false;
    local.copy(p).sub(badge.position).applyQuaternion(inverse);
    if (axes.every((a, i) => Math.abs(local[a]) < half[i])) {
      let nearest = 0;
      for (let i = 1; i < 3; i++) if (half[i] - Math.abs(local[axes[i]]) < half[nearest] - Math.abs(local[axes[nearest]])) nearest = i;
      const a = axes[nearest];
      local[a] = (Math.sign(local[a]) || 1) * half[nearest];
      p.copy(local).applyQuaternion(badge.quaternion).add(badge.position);
      moved = true;
    }
    if (p.z < -0.88) (p.z = -0.88), (moved = true);
    return moved;
  }

  // ----- pointer: grab anywhere on the card, or brush past it -----
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(V(0, 0, 1), 0);
  const target = V(), grabbedAt = V(), last = V(), now = V();
  let holding: number | null = null, hovering = false, lastTime = 0;
  const aim = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  };
  const hit = () => ray.intersectObject(card, false)[0];
  canvas.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    aim(e);
    const h = hit();
    if (!h) return;
    holding = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    plane.setFromNormalAndCoplanarPoint(camera.getWorldDirection(V()), h.point);
    ray.ray.intersectPlane(plane, target);
    grabbedAt.copy(badge.worldToLocal(h.point.clone()));
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', (e) => {
    if (holding !== null && e.pointerId !== holding) return;
    aim(e);
    ray.ray.intersectPlane(plane, now);
    if (holding !== null) {
      target.copy(now);
      target.x = THREE.MathUtils.clamp(target.x, -4.5, 4.5);
      target.y = THREE.MathUtils.clamp(target.y, -3.5, 5);
      return;
    }
    const h = hit();
    canvas.style.cursor = h ? 'grab' : '';
    const t = performance.now();
    if (hovering && !reduced && e.pointerType !== 'touch') {
      // a nudge in the direction the pointer is moving, where it touched
      const dt = Math.max((t - lastTime) / 1000, 0.016);
      const vx = THREE.MathUtils.clamp((now.x - last.x) / dt, -12, 12), vy = THREE.MathUtils.clamp((now.y - last.y) / dt, -8, 8);
      if (h) body.applyImpulseAtPoint(v(vx * 0.008 * PHYSICS.mouseForce, vy * 0.004 * PHYSICS.mouseForce, 0), h.point, true);
      else letters.nudge(ray, vx, vy);
    }
    last.copy(now);
    lastTime = t;
    hovering = true;
  });
  const release = (e?: PointerEvent) => {
    if (holding === null || (e && e.pointerId !== holding)) return;
    if (canvas.hasPointerCapture(holding)) canvas.releasePointerCapture(holding);
    holding = null;
    canvas.style.cursor = 'grab';
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', () => release());
  canvas.addEventListener('pointerleave', () => {
    hovering = false;
    if (holding === null) canvas.style.cursor = '';
  });

  // a held card is pulled by the point you grabbed, on a critically damped spring
  const q = new THREE.Quaternion(), arm = V(), velocity = V(), spin = V(), pull = V();
  function step() {
    physics.update(reduced);
    letters.step();
    if (holding !== null) {
      q.copy(body.rotation() as THREE.Quaternion);
      arm.copy(grabbedAt).applyQuaternion(q);
      const c = body.translation();
      velocity.copy(body.linvel() as THREE.Vector3).add(spin.copy(body.angvel() as THREE.Vector3).cross(arm));
      const m = PHYSICS.mass / (1 + arm.lengthSq() / 0.65);
      const k = PHYSICS.grip * m, d = 2 * Math.sqrt(PHYSICS.grip) * m, dt = world.timestep;
      const point = V(c.x, c.y, c.z).add(arm);
      pull.copy(target).sub(point).multiplyScalar(k).addScaledVector(velocity, -d).divideScalar(1 + (d * dt + k * dt * dt) / m);
      pull.clampLength(0, 110 * PHYSICS.mass);
      body.applyImpulseAtPoint(pull.multiplyScalar(dt), point, true);
    }
    world.step();
  }

  function layout() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width < 700 ? 43 : 36;
    const distance = width < 700 ? Math.max(13.8, 6.4 / camera.aspect) : 13.8;
    camera.position.set(0, 0.8, distance);
    camera.lookAt(0, 0.8, 0);
    camera.updateProjectionMatrix();
    letters.layout();
  }
  new ResizeObserver(layout).observe(canvas);
  layout();

  let raf = 0, acc = 0, prev = 0, visible = true;
  const strapSide = V(), endA = V(), endB = V();
  function frame(t: number) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((t - (prev || t)) / 1000, 0.05);
    prev = t;
    for (acc += dt; acc >= world.timestep; acc -= world.timestep) step();

    badge.position.copy(body.translation() as THREE.Vector3);
    badge.quaternion.copy(body.rotation() as THREE.Quaternion);
    badge.updateMatrixWorld(true);
    for (const part of ['clasp', 'eye', 'yoke'] as const) {
      clip[part].position.copy(physics[part].translation() as THREE.Vector3);
      clip[part].quaternion.copy(physics[part].rotation() as THREE.Quaternion);
      clip[part].updateMatrixWorld(true);
    }
    letters.sync();
    inverse.copy(badge.quaternion).invert();
    strapSide.set(1, 0, 0).applyQuaternion(clip.yoke.quaternion);
    physics.straps.forEach((s, i) => {
      const { points } = straps[i];
      const n = s.links.length;
      points[0].copy(s.anchorAt as THREE.Vector3);
      s.links.slice(0, -1).forEach((link, j) => points[j + 1].copy(link.translation() as THREE.Vector3));
      points[n].copy(clip.yoke.localToWorld(endA.set(s.attachment.x + Math.sign(s.anchorAt.x) * 0.025, s.attachment.y + 0.055, s.attachment.z)));
      points[n + 1].copy(clip.yoke.localToWorld(endB.copy(s.attachment as THREE.Vector3)));
      straps[i].update(new THREE.CatmullRomCurve3(points), strapSide, dt, pushOut);
    });
    renderer.render(scene, camera);
  }
  const run = () => {
    prev = acc = 0;
    cancelAnimationFrame(raf);
    raf = visible && !document.hidden ? requestAnimationFrame(frame) : 0;
    if (!raf) release();
  };
  // (a pixel in from the screen's edge: a chapter that only touches it would count as on screen)
  new IntersectionObserver(([e]) => ((visible = e.isIntersecting), run()), { rootMargin: '-1px 0px' }).observe(canvas);
  document.addEventListener('visibilitychange', run);
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => (reduced = e.matches));

  // a small push so it's already swaying when the page opens
  if (!reduced) body.applyImpulseAtPoint(v(0.4, 0, 0.04), v(0, REST_Y - 0.7, 0), true);
  canvas.classList.add('ready');
}
