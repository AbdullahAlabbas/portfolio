// The job title behind the badge, one physics block per letter. The letters
// are laid out by the page's own text (so they wrap and size like it), then
// each is held at its place by a soft spring: swing the badge into them, or
// brush them with the pointer, and they're knocked aside, wobble, and settle back.

import RAPIER from '@dimforge/rapier3d-compat';
import * as THREE from 'three';
import { FONT } from './card-art';

export const LETTER_GROUP = 0x0010_0001; // letters only meet the card
const TUCKED = 0x0010_0000; // ...unless they start behind it, where they'd be in its way at rest
const DEPTH = -0.9; // well behind the card, which tips back as it swings
const MASS = 0.3;
const PULL = MASS * (2 * Math.PI * 1.6) ** 2; // springs back at about 1.6 swings a second
const DAMP = 2 * 0.35 * Math.sqrt(PULL * MASS);

type Letter = { body: RAPIER.RigidBody; mesh: THREE.Mesh; home: THREE.Vector3; turn: number; turnDamp: number };

// the card's box at rest, in world units (from badge.ts: centre y 0.15, sleeve 2.72 × 4.36)
const REST = { x: 1.36, bottom: 0.15 - 2.18, top: 0.15 + 2.18 };

export function createLetters(world: RAPIER.World, scene: THREE.Scene, camera: THREE.PerspectiveCamera, canvas: HTMLCanvasElement, title: HTMLElement) {
  const group = new THREE.Group();
  scene.add(group);
  let letters: Letter[] = [];

  function clear() {
    for (const l of letters) {
      world.removeRigidBody(l.body);
      const m = l.mesh.material as THREE.MeshBasicMaterial;
      m.map?.dispose();
      m.dispose();
      l.mesh.geometry.dispose();
    }
    group.clear();
    letters = [];
  }

  /** Rebuilds the letters where the title's text is on screen. Call after the camera changes. */
  function layout() {
    clear();
    const box = canvas.getBoundingClientRect();
    if (!box.width || !box.height) return;
    // world units per CSS pixel on the letters' plane; the camera looks straight at y = 0.8
    const k = (2 * (camera.position.z - DEPTH) * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / box.height;
    const toWorld = (x: number, y: number) => new THREE.Vector3((x - box.left - box.width / 2) * k, 0.8 - (y - box.top - box.height / 2) * k, DEPTH);

    const style = getComputedStyle(title);
    const font = `${style.fontWeight} ${style.fontSize} ${FONT}`;
    const ruler = document.createElement('canvas').getContext('2d')!;
    ruler.font = font;
    const dpr = Math.min(devicePixelRatio, 2), pad = 4;
    const range = document.createRange();

    for (const word of title.querySelectorAll('span')) {
      const text = word.firstChild as Text;
      for (let i = 0; i < text.length; i++) {
        const ch = text.data[i];
        if (!ch.trim()) continue;
        range.setStart(text, i);
        range.setEnd(text, i + 1);
        const r = range.getBoundingClientRect();
        const m = ruler.measureText(ch);
        const baseline = r.top + m.fontBoundingBoxAscent;
        const left = r.left - m.actualBoundingBoxLeft, right = r.left + m.actualBoundingBoxRight;
        const top = baseline - m.actualBoundingBoxAscent, bottom = baseline + m.actualBoundingBoxDescent;
        const w = right - left, h = bottom - top;

        const art = document.createElement('canvas');
        art.width = Math.ceil((w + pad * 2) * dpr);
        art.height = Math.ceil((h + pad * 2) * dpr);
        const ctx = art.getContext('2d')!;
        ctx.scale(dpr, dpr);
        ctx.font = font;
        ctx.fillStyle = style.color;
        ctx.fillText(ch, pad + m.actualBoundingBoxLeft, pad + m.actualBoundingBoxAscent);
        const map = new THREE.CanvasTexture(art);
        map.colorSpace = THREE.SRGBColorSpace;
        const mesh = new THREE.Mesh(
          new THREE.PlaneGeometry((w + pad * 2) * k, (h + pad * 2) * k),
          new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false }),
        );
        group.add(mesh);

        const home = toWorld(left + w / 2, top + h / 2);
        const body = world.createRigidBody(
          RAPIER.RigidBodyDesc.dynamic()
            .setTranslation(home.x, home.y, home.z)
            .setGravityScale(0)
            .setLinearDamping(0.6)
            .setAngularDamping(0.8)
            .enabledTranslations(true, true, false)
            .enabledRotations(false, false, true),
        );
        const hw = (w * k) / 2, hh = (h * k) / 2;
        const behind = Math.abs(home.x) < REST.x + hw && home.y - hh < REST.top && home.y + hh > REST.bottom;
        world.createCollider(
          // deep enough to span every depth the card swings through, so a hit pushes sideways, never back
          RAPIER.ColliderDesc.cuboid(hw, hh, 1).setTranslation(0, 0, -DEPTH).setMass(MASS).setCollisionGroups(behind ? TUCKED : LETTER_GROUP).setFriction(0.3).setRestitution(0.2),
          body,
        );
        // the same springiness for turning, scaled to how hard this letter is to turn
        const inertia = (MASS * ((w * k) ** 2 + (h * k) ** 2)) / 12;
        const turn = inertia * (2 * Math.PI * 1.4) ** 2;
        letters.push({ body, mesh, home, turn, turnDamp: 2 * 0.35 * Math.sqrt(turn * inertia) });
      }
    }
    sync();
    title.classList.add('physical');
  }

  /** Run before each physics step: every letter is pulled back home and upright. */
  function step() {
    const dt = world.timestep;
    for (const { body, home, turn, turnDamp } of letters) {
      if (body.isSleeping()) continue;
      const p = body.translation(), v = body.linvel(), q = body.rotation(), w = body.angvel();
      const angle = 2 * Math.atan2(q.z, q.w);
      body.applyImpulse({ x: (-PULL * (p.x - home.x) - DAMP * v.x) * dt, y: (-PULL * (p.y - home.y) - DAMP * v.y) * dt, z: 0 }, false);
      body.applyTorqueImpulse({ x: 0, y: 0, z: (-turn * angle - turnDamp * w.z) * dt }, false);
    }
  }

  function sync() {
    for (const { body, mesh } of letters) {
      const p = body.translation(), q = body.rotation();
      mesh.position.set(p.x, p.y, p.z);
      mesh.quaternion.set(q.x, q.y, q.z, q.w);
    }
  }

  /** The pointer brushing past a letter pushes it the way the pointer's going. */
  function nudge(ray: THREE.Raycaster, vx: number, vy: number) {
    const hit = ray.intersectObjects(group.children, false)[0];
    const letter = hit && letters.find((l) => l.mesh === hit.object);
    if (letter) letter.body.applyImpulseAtPoint({ x: vx * 0.012, y: vy * 0.012, z: 0 }, hit.point, true);
  }

  return { layout, step, sync, nudge };
}
