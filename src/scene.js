// Builds the 3D model and knows how to redraw it from the numbers in state.js.
// Everything is generated in code: no model files, no textures.

import * as THREE from 'three';
import { S } from './state.js';
import { stagger, easeOut, lerp, seededRandom } from './math.js';
import { buildSky } from './sky.js';

// ---- the building, in metres ----------------------------------------------
export const FLOOR_H = 3.6;
export const SECTIONS = [
  // name,   floors (from, to), footprint (x, z), how far it lifts in the exploded view
  { name: 'Podium', from: 1,  to: 4,  w: 52, d: 40, lift: 0 },
  { name: 'Body',   from: 5,  to: 32, w: 36, d: 24, lift: 30 },
  { name: 'Crown',  from: 33, to: 38, w: 28, d: 18, lift: 70 },
];
const CORE = { w: 10, d: 8 };
const PANEL_W = 3;

// ---- colours for the two looks ---------------------------------------------
const C = {
  ink:      new THREE.Color('#0e2440'),   // blueprint background
  inkFill:  new THREE.Color('#163456'),   // blueprint solids
  inkGlass: new THREE.Color('#2b5f94'),   // blueprint glass, lighter and see-through
  line:     new THREE.Color('#9fc3e6'),   // blueprint lines
  sky:      new THREE.Color('#dfe8ee'),   // daylight background
  concrete: new THREE.Color('#d3cec4'),
  glass:    new THREE.Color('#86adbf'),
  night:    new THREE.Color('#141a2c'),
  glow:     new THREE.Color('#f1c98c'),   // lit windows at dusk
  cityDay:  new THREE.Color('#c9c4bb'),
};

const _c = new THREE.Color(); // scratch
const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();

function boxFromBase(w, h, d) {
  // A box whose origin is the centre of its bottom face, so scaling y makes it grow upward.
  return new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
}

export function buildScene() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(C.ink.clone(), 700, 2300);
  const sky = buildSky();
  scene.add(sky.mesh);

  const hemi = new THREE.HemisphereLight('#ffffff', '#6b7280', 0);
  const sun = new THREE.DirectionalLight('#fff4e0', 0);
  sun.position.set(-200, 300, 150);
  const amb = new THREE.AmbientLight('#ffffff', 0.9);
  scene.add(hemi, sun, amb);

  // materials shared by the whole model, so one colour lerp recolours everything
  const solid = new THREE.MeshStandardMaterial({ color: C.inkFill, roughness: 0.9, metalness: 0 });
  const glass = new THREE.MeshStandardMaterial({ color: C.inkFill, roughness: 0.35, metalness: 0.1, transparent: true, opacity: 1, side: THREE.DoubleSide });
  const glassLit = glass.clone();
  glassLit.emissive = C.glow.clone();
  glassLit.emissiveIntensity = 0;
  const cityMat = new THREE.MeshStandardMaterial({ color: C.inkFill, roughness: 1 });
  const lineMat = new THREE.LineBasicMaterial({ color: C.line, transparent: true, opacity: 0.9 });
  const lineFaint = new THREE.LineBasicMaterial({ color: C.line, transparent: true, opacity: 0.25 });

  // ---- ground: a drawing on paper --------------------------------------------
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(12000, 12000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: C.ink, roughness: 1 }));
  ground.position.y = -0.05;
  scene.add(ground);

  const plan = buildPlan(lineMat, lineFaint);
  scene.add(plan.group);

  // ---- the tower: one group per section so the exploded view can lift them ----
  const sections = SECTIONS.map((sec) => buildSection(sec, { solid, glass, glassLit, lineMat }));
  sections.forEach((s) => scene.add(s.group));

  // ---- the neighbourhood -------------------------------------------------------
  const city = buildCity(cityMat, lineFaint);
  scene.add(city.mesh, city.edges);

  // ---- redraw from state -------------------------------------------------------
  function update() {
    // look: blueprint -> day -> dusk
    const day = S.day, dusk = S.dusk;
    _c.copy(C.ink).lerp(C.sky, day).lerp(C.night, dusk);
    sky.update();
    scene.fog.color.copy(sky.horizon());
    ground.material.color.copy(_c).lerp(sky.horizon(), 0.5);
    scene.fog.near = lerp(700, 1000, day) * lerp(1, 0.6, dusk);

    solid.color.copy(C.inkFill).lerp(C.concrete, day).lerp(C.concrete.clone().multiplyScalar(0.35), dusk);
    cityMat.color.copy(C.inkFill).lerp(C.cityDay, day).lerp(C.cityDay.clone().multiplyScalar(0.3), dusk);
    glass.color.copy(C.inkGlass).lerp(C.glass, day).lerp(C.glass.clone().multiplyScalar(0.25), dusk);
    glass.opacity = lerp(0.55, 0.85, day);
    glassLit.color.copy(glass.color);
    glassLit.opacity = glass.opacity;
    glassLit.emissiveIntensity = dusk * 0.95;

    lineMat.opacity = lerp(0.9, 0.1, day);
    lineFaint.opacity = lerp(0.25, 0.04, day);
    amb.intensity = lerp(0.9, 0.5, day) * lerp(1, 0.4, dusk);
    hemi.intensity = day * lerp(1.2, 0.25, dusk);
    sun.intensity = day * lerp(2.2, 0.15, dusk);
    sun.color.set('#fff4e0').lerp(new THREE.Color('#6f7fb0'), dusk);

    plan.update();
    city.update();
    sections.forEach((s) => s.update());
  }

  return { scene, update, sections };
}

// The site plan drawn on the ground: site boundary, footprints, a grid. drawRange makes it "draw itself".
function buildPlan(lineMat, lineFaint) {
  const group = new THREE.Group();
  const pts = [];
  const rect = (w, d, y = 0.02) => {
    const x = w / 2, z = d / 2;
    const corners = [[-x, -z], [x, -z], [x, z], [-x, z]];
    for (let i = 0; i < 4; i++) {
      const a = corners[i], b = corners[(i + 1) % 4];
      pts.push(a[0], y, a[1], b[0], y, b[1]);
    }
  };
  rect(120, 100);                               // site boundary
  SECTIONS.forEach((s) => rect(s.w, s.d));      // footprints
  rect(CORE.w, CORE.d);
  // structural grid lines across the body footprint
  const body = SECTIONS[1];
  for (let x = -body.w / 2 + 6; x < body.w / 2; x += 6) pts.push(x, 0.02, -body.d / 2, x, 0.02, body.d / 2);
  for (let z = -body.d / 2 + 6; z < body.d / 2; z += 6) pts.push(-body.w / 2, 0.02, z, body.w / 2, 0.02, z);

  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  const lines = new THREE.LineSegments(geo, lineMat);
  group.add(lines);

  // a faint paper grid, 20 m
  const g = [];
  for (let i = -1000; i <= 1000; i += 20) g.push(i, 0.01, -1000, i, 0.01, 1000, -1000, 0.01, i, 1000, 0.01, i);
  group.add(new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(g, 3)), lineFaint));

  const total = pts.length / 3;
  return {
    group,
    update() {
      lines.geometry.setDrawRange(0, Math.floor(easeOut(S.draw) * total / 2) * 2);
    },
  };
}

// One section of the tower: core, floor plates, glass panels and the wire outline.
function buildSection(sec, mats) {
  const group = new THREE.Group();
  const floors = sec.to - sec.from + 1;
  const baseY = (sec.from - 1) * FLOOR_H;
  const h = floors * FLOOR_H;
  group.position.y = baseY;

  // wire outline: the whole section as edges, scaled up from the plan
  const wire = new THREE.LineSegments(new THREE.EdgesGeometry(boxFromBase(sec.w, h, sec.d)), mats.lineMat);
  group.add(wire);

  // core
  const core = new THREE.Mesh(boxFromBase(CORE.w, h, CORE.d), mats.solid);
  group.add(core);

  // floor plates
  const plates = new THREE.InstancedMesh(new THREE.BoxGeometry(sec.w, 0.35, sec.d), mats.solid, floors);
  group.add(plates);

  // glass panels around the perimeter of every floor, split into lit and unlit for the dusk scene
  const perim = [];
  const nx = Math.round(sec.w / PANEL_W), nz = Math.round(sec.d / PANEL_W);
  for (let f = 0; f < floors; f++) {
    const y = f * FLOOR_H + FLOOR_H / 2;
    for (let i = 0; i < nx; i++) {
      const x = -sec.w / 2 + (i + 0.5) * (sec.w / nx);
      perim.push({ x, y, z: -sec.d / 2, ry: Math.PI });
      perim.push({ x, y, z: sec.d / 2, ry: 0 });
    }
    for (let i = 0; i < nz; i++) {
      const z = -sec.d / 2 + (i + 0.5) * (sec.d / nz);
      perim.push({ x: -sec.w / 2, y, z, ry: -Math.PI / 2 });
      perim.push({ x: sec.w / 2, y, z, ry: Math.PI / 2 });
    }
  }
  const rnd = seededRandom(sec.from * 101);
  perim.forEach((p) => {
    p.lit = rnd() < 0.45;
    // where the panel starts before it flies in: out and up, with a tumble
    const a = rnd() * Math.PI * 2, r = 120 + rnd() * 220;
    p.sx = p.x + Math.cos(a) * r; p.sz = p.z + Math.sin(a) * r; p.sy = p.y + 80 + rnd() * 160;
    p.spin = (rnd() - 0.5) * 4;
    p.order = rnd();
  });
  // panels fly in bottom floor first, with some randomness so it does not look like a conveyor belt
  const order = perim.map((p, i) => i).sort((a, b) => (perim[a].y + perim[a].order * 12) - (perim[b].y + perim[b].order * 12));
  perim.forEach((p, i) => (p.rank = order.indexOf(i)));

  const panelGeo = new THREE.PlaneGeometry(PANEL_W * 0.96, FLOOR_H * 0.94);
  const lit = perim.filter((p) => p.lit), unlit = perim.filter((p) => !p.lit);
  const litMesh = new THREE.InstancedMesh(panelGeo, mats.glassLit, lit.length);
  const unlitMesh = new THREE.InstancedMesh(panelGeo, mats.glass, unlit.length);
  group.add(litMesh, unlitMesh);

  let last = { wire: -1, frame: -1, skin: -1, explode: -1 };

  function placePanels(mesh, list) {
    const n = perim.length;
    list.forEach((p, i) => {
      const t = easeOut(stagger(S.skin, p.rank, n, 0.3));
      _p.set(lerp(p.sx, p.x, t), lerp(p.sy, p.y, t), lerp(p.sz, p.z, t));
      _e.set(0, p.ry + p.spin * (1 - t), p.spin * 0.6 * (1 - t));
      _q.setFromEuler(_e);
      _s.setScalar(1);
      mesh.setMatrixAt(i, _m.compose(_p, _q, _s));
    });
    mesh.instanceMatrix.needsUpdate = true;
  }

  return {
    group,
    sec,
    update() {
      group.position.y = baseY + sec.lift * easeOut(S.explode);
      wire.scale.y = Math.max(0.001, easeOut(S.wire));
      wire.visible = S.wire > 0;

      if (S.frame !== last.frame) {
        core.scale.y = Math.max(0.001, easeOut(S.frame));
        core.visible = S.frame > 0;
        for (let f = 0; f < floors; f++) {
          const t = easeOut(stagger(S.frame, f, floors, 0.5));
          _p.set(0, f * FLOOR_H, 0);
          _s.set(t, t > 0 ? 1 : 0.001, t);
          plates.setMatrixAt(f, _m.compose(_p, _q.identity(), _s));
        }
        plates.instanceMatrix.needsUpdate = true;
        plates.visible = S.frame > 0;
      }
      if (S.skin !== last.skin) {
        placePanels(litMesh, lit);
        placePanels(unlitMesh, unlit);
        litMesh.visible = unlitMesh.visible = S.skin > 0;
      }
      last = { wire: S.wire, frame: S.frame, skin: S.skin, explode: S.explode };
    },
  };
}

// The neighbouring blocks: a seeded set of boxes, so the city is the same on every visit.
function buildCity(mat, lineMat) {
  const rnd = seededRandom(2026);
  const lots = [];
  for (let i = 0; i < 420; i++) {
    const x = (rnd() - 0.5) * 1400, z = (rnd() - 0.5) * 1400;
    if (Math.abs(x) < 90 && Math.abs(z) < 75) continue;         // leave the site empty
    const dist = Math.hypot(x, z);
    const w = 14 + rnd() * 26, d = 14 + rnd() * 26;
    const hMax = dist < 300 ? 70 : dist < 600 ? 45 : 28;
    const h = 8 + rnd() * rnd() * hMax;
    lots.push({ x, z, w, d, h, order: rnd(), ry: (rnd() - 0.5) * 0.3 });
  }
  // rise from the centre outward
  const order = lots.map((l, i) => i).sort((a, b) => Math.hypot(lots[a].x, lots[a].z) - Math.hypot(lots[b].x, lots[b].z));
  lots.forEach((l, i) => (l.rank = order.indexOf(i)));

  const geo = boxFromBase(1, 1, 1);
  const mesh = new THREE.InstancedMesh(geo, mat, lots.length);
  const edges = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), mat, 0); // placeholder, replaced below
  edges.visible = false;
  let last = -1;
  return {
    mesh,
    edges,
    update() {
      if (S.city === last) return;
      last = S.city;
      lots.forEach((l, i) => {
        const t = easeOut(stagger(S.city, l.rank, lots.length, 0.4));
        _p.set(l.x, 0, l.z);
        _e.set(0, l.ry, 0);
        _s.set(l.w, Math.max(0.001, l.h * t), l.d);
        mesh.setMatrixAt(i, _m.compose(_p, _q.setFromEuler(_e), _s));
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = S.city > 0;
    },
  };
}
