// scene.js — Hubba Hideout spot geometry, environment, and lighting.
//
// Coordinate system:
//   - The viewer approaches from +Z (brick plaza side) looking toward -Z.
//   - Stairs ascend toward -Z. Ground level (lower plaza) is y = 0.
//   - Facing the stairs: LEFT hubba is -X (Koston), RIGHT hubba is +X (Kalis).
//
// All dimensions in meters. The stairs, ledges and bridge walls were solved from
// twelve photos together (the eleven tricks plus a straight-on shot), taking the
// ledge's front corner as 1.32 m high. The cameras in data/tricks.js come from the
// same solve, so changing these numbers means redoing those.

import * as THREE from 'three';

export const MEASURE = {
  // Stairs (both sets are "oversized" 6-stair sets)
  STEP_RISE: 0.183,
  STEP_RUN: 0.486,
  STEP_COUNT: 6,
  STAIR_WIDTH: 4.06,        // between the two ledge caps

  // Hubba ledges (lower set — the famous ones). The top surface is a single
  // unbroken downward angle from the bridge wall to the front face —
  // it never levels off.
  // Cross-section is an upside-down L: the outer face is one flush vertical
  // plane; the cap overhangs INWARD over the stairs/walkway side.
  LEDGE_THICKNESS: 0.52,    // full width of the cap (the ledge top surface)
  LEDGE_WALL_T: 0.42,       // the narrower wall below the cap
  LEDGE_CAP_H: 0.267,       // height of the cap band, from the top of the slope on
  LEDGE_CAP_FRONT: 0.333,   // the band gets deeper toward the front face
  LEDGE_FRONT_OVERHANG: 0.2, // how far the block sticks out past the bottom step
  LEDGE_TOP_Z: -3.0,        // where the slope meets the level bridge wall
  BLOCK_TOP_Y: 1.32,        // height of the ledge's front top corner above lower plaza
  BLOCK_JOG: 0.13,          // the front block is this much wider on the outside...
  BLOCK_LEN: 0.66,          // ...for this far back from its front face
  LEDGE_BACK_EXTEND: 0.68,  // how far the upper ledges continue past their top step
  PARAPET_HEIGHT: 1.152,    // walkway side walls — ledge tops meet these flush

  // Upper (second) stair set ledges — rise straight out of the parapets
  LEDGE_B_TOP_END: 0.95,    // above upper walkway at its top end

  // Site layout
  LANDING_DEPTH: 20.93,     // the walkway between the two stair sets (it's a bridge)
  PLAZA_DEPTH: 14,          // brick plaza in front of the stairs
  PLAZA_WIDTH: 22,
  CURB_H: 0.515,            // low wall around the plaza
  UPPER_DEPTH: 7,           // walkway on top of the second set

  // The walkway is a pedestrian bridge — a road passes beneath it
  ROAD_Y: -3.2,             // road surface below plaza level
  ABUT_FRONT_SETBACK: 1.2,  // solid ground behind the lower stairs before the drop
  ABUT_BACK_SETBACK: 2.0,   // solid ground in front of the upper stairs
};

const M = MEASURE;
const STAIR_RISE_TOTAL = M.STEP_RISE * M.STEP_COUNT;   // 1.10
const STAIR_RUN_TOTAL = M.STEP_RUN * M.STEP_COUNT;     // 2.92

// Derived z positions (front of bottom step of lower stairs = z 0)
const Z_STAIRS_A_TOP = -STAIR_RUN_TOTAL;
const Z_LANDING_BACK = Z_STAIRS_A_TOP - M.LANDING_DEPTH;
const Z_STAIRS_B_TOP = Z_LANDING_BACK - STAIR_RUN_TOTAL;
const Z_UPPER_BACK = Z_STAIRS_B_TOP - M.UPPER_DEPTH;
const Y_LANDING = STAIR_RISE_TOTAL;
const Y_UPPER = STAIR_RISE_TOTAL * 2;

export const LAYOUT = { Z_STAIRS_A_TOP, Z_LANDING_BACK, Z_STAIRS_B_TOP, Z_UPPER_BACK, Y_LANDING, Y_UPPER };

/* ------------------------------------------------------------------ */
/* Procedural textures (canvas-based, no external assets)              */
/* ------------------------------------------------------------------ */

function canvasTexture(size, draw) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Small deterministic PRNG so textures/trees don't reshuffle every reload
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeConcreteTexture({
  base = [183, 179, 172],
  speckle = 9000,
  stains = 26,
  drips = 0,
  cracks = 0,
  scored = false,
  seed = 7,
} = {}) {
  const rng = mulberry32(seed);
  return canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < speckle; i++) {
      const v = -30 + Math.floor(rng() * 60);
      ctx.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v - 4},${0.1 + rng() * 0.18})`;
      ctx.fillRect(rng() * s, rng() * s, 1 + rng() * 1.5, 1 + rng() * 1.5);
    }
    for (let i = 0; i < stains; i++) {
      const x = rng() * s, y = rng() * s;
      const g = ctx.createRadialGradient(x, y, 4, x, y, 30 + rng() * 80);
      const dark = rng() > 0.35;
      g.addColorStop(0, dark ? 'rgba(80,78,72,0.10)' : 'rgba(225,222,214,0.08)');
      g.addColorStop(1, 'rgba(90,88,82,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    }
    // vertical water drips
    for (let i = 0; i < drips; i++) {
      const x = rng() * s, w = 2 + rng() * 6, top = rng() * s * 0.4;
      const g = ctx.createLinearGradient(0, top, 0, s);
      g.addColorStop(0, 'rgba(70,68,62,0.14)');
      g.addColorStop(1, 'rgba(70,68,62,0)');
      ctx.fillStyle = g;
      ctx.fillRect(x, top, w, s - top);
    }
    // hairline cracks
    ctx.strokeStyle = 'rgba(60,58,52,0.35)';
    ctx.lineWidth = 1;
    for (let i = 0; i < cracks; i++) {
      let x = rng() * s, y = rng() * s;
      ctx.beginPath();
      ctx.moveTo(x, y);
      const steps = 5 + Math.floor(rng() * 6);
      for (let k = 0; k < steps; k++) {
        x += (rng() - 0.5) * 46;
        y += rng() * 34;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    // expansion-joint scoring (2x2 panels per tile)
    if (scored) {
      ctx.strokeStyle = 'rgba(70,66,60,0.55)';
      ctx.lineWidth = 3;
      for (const p of [0, s / 2]) {
        ctx.beginPath(); ctx.moveTo(p + 1, 0); ctx.lineTo(p + 1, s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, p + 1); ctx.lineTo(s, p + 1); ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(235,232,224,0.35)';
      ctx.lineWidth = 1;
      for (const p of [0, s / 2]) {
        ctx.beginPath(); ctx.moveTo(p + 3, 0); ctx.lineTo(p + 3, s); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, p + 3); ctx.lineTo(s, p + 3); ctx.stroke();
      }
    }
  });
}

// Riser face for stair steps: darker than the treads, with a soft
// shadow band under the tread lip above and grime settling at the
// base — the tonal break is what makes each step read as a step.
// Curbs reuse it with a lighter base and gentler bands (no tread
// overhangs a curb, so a heavy lip shadow reads wrong).
function makeRiserTexture(seed = 19, { base = [163, 159, 151], lip = 0.45, grime = 0.3 } = {}) {
  const rng = mulberry32(seed);
  return canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 7000; i++) {
      const v = -28 + Math.floor(rng() * 56);
      ctx.fillStyle = `rgba(${base[0] + v},${base[1] + v},${base[2] + v - 4},${0.1 + rng() * 0.16})`;
      ctx.fillRect(rng() * s, rng() * s, 1 + rng() * 1.5, 1 + rng() * 1.5);
    }
    // shadow cast by the lip overhead
    let g = ctx.createLinearGradient(0, 0, 0, s * 0.34);
    g.addColorStop(0, `rgba(40,38,34,${lip})`);
    g.addColorStop(1, 'rgba(40,38,34,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s * 0.34);
    // grime at the base
    g = ctx.createLinearGradient(0, s * 0.8, 0, s);
    g.addColorStop(0, 'rgba(60,57,50,0)');
    g.addColorStop(1, `rgba(60,57,50,${grime})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, s * 0.8, s, s * 0.2);
  });
}

function makeBrickTexture() {
  const rng = mulberry32(41);
  return canvasTexture(512, (ctx, s) => {
    const rows = 16, bw = s / 6, bh = s / rows;
    ctx.fillStyle = '#6f665c'; // mortar
    ctx.fillRect(0, 0, s, s);
    for (let r = 0; r < rows; r++) {
      const offset = (r % 2) * (bw / 2);
      for (let cix = -1; cix < 7; cix++) {
        const roll = rng();
        let shade = 0.78 + rng() * 0.36;
        if (roll > 0.93) shade = 0.5 + rng() * 0.15;   // scattered dark bricks
        else if (roll < 0.05) shade = 1.18 + rng() * 0.1; // scattered pale ones
        ctx.fillStyle = `rgb(${Math.floor(128 * shade)},${Math.floor(76 * shade)},${Math.floor(62 * shade)})`;
        ctx.fillRect(cix * bw + offset + 2, r * bh + 2, bw - 4, bh - 4);
        // subtle per-brick mottling
        for (let d = 0; d < 7; d++) {
          const v = shade * (0.85 + rng() * 0.3);
          ctx.fillStyle = `rgba(${Math.floor(120 * v)},${Math.floor(72 * v)},${Math.floor(58 * v)},0.5)`;
          ctx.fillRect(cix * bw + offset + 3 + rng() * (bw - 8), r * bh + 3 + rng() * (bh - 8), 2.5, 2);
        }
      }
    }
  });
}

function makeAsphaltTexture() {
  const rng = mulberry32(97);
  return canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#3d3f43';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 14000; i++) {
      const v = 45 + Math.floor(rng() * 60);
      ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},${0.15 + rng() * 0.3})`;
      ctx.fillRect(rng() * s, rng() * s, 1 + rng(), 1 + rng());
    }
    // patches and wear
    for (let i = 0; i < 10; i++) {
      const x = rng() * s, y = rng() * s;
      const g = ctx.createRadialGradient(x, y, 6, x, y, 40 + rng() * 60);
      g.addColorStop(0, rng() > 0.5 ? 'rgba(25,26,28,0.25)' : 'rgba(90,92,96,0.12)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, s, s);
    }
    ctx.strokeStyle = 'rgba(20,21,23,0.5)';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) {
      let x = rng() * s, y = rng() * s;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 7; k++) { x += (rng() - 0.5) * 60; y += rng() * 40; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  });
}

function makeBarkTexture() {
  const rng = mulberry32(23);
  return canvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#7a6a52';
    ctx.fillRect(0, 0, s, s);
    // vertical bark striations (eucalyptus: pale, peeling) — soft contrast
    for (let i = 0; i < 46; i++) {
      const x = rng() * s, w = 6 + rng() * 16, tone = rng();
      ctx.fillStyle = tone > 0.6
        ? `rgba(${138 + rng() * 26},${124 + rng() * 22},${102 + rng() * 18},0.28)`
        : `rgba(${82 + rng() * 24},${70 + rng() * 20},${54 + rng() * 16},0.26)`;
      ctx.fillRect(x, 0, w, s);
    }
    // horizontal breakup so the stripes don't read as a barber pole
    for (let i = 0; i < 26; i++) {
      const y = rng() * s, h = 4 + rng() * 14;
      ctx.fillStyle = `rgba(${96 + rng() * 40},${84 + rng() * 32},${66 + rng() * 24},0.16)`;
      ctx.fillRect(0, y, s, h);
    }
  });
}

/* ------------------------------------------------------------------ */
/* Geometry builders                                                   */
/* ------------------------------------------------------------------ */

function buildStairs(mat, { baseY, zFront, width }) {
  const group = new THREE.Group();
  for (let i = 0; i < M.STEP_COUNT; i++) {
    const topY = baseY + (i + 1) * M.STEP_RISE;
    const geo = new THREE.BoxGeometry(width, topY, M.STEP_RUN);
    const step = new THREE.Mesh(geo, mat);
    step.position.set(0, topY / 2, zFront - i * M.STEP_RUN - M.STEP_RUN / 2);
    step.castShadow = step.receiveShadow = true;
    group.add(step);
  }
  return group;
}

// A hubba ledge: two extrusions sharing one longitudinal profile —
// a narrow wall below and a full-width cap band on top, so the
// cross-section is an upside-down L (cap overhangs the inner side only;
// the outer face is flush). Profiles drawn in local XY (x = distance from
// front face going back, y = height), extruded along local Z, then rotated
// to run alongside the stairs.
function buildLedge(mat, {
  zFront,        // world z of the block's front face
  baseY,         // ground level the block front face rises from
  blockTopY,     // absolute y of the front face's top corner
  topEndY,       // absolute y of the ledge top at its uphill end
  zBackEnd,      // world z where the ledge ends (back face)
  landingY,      // absolute y of the ground at the back end
  xOuterEdge,    // world x of the flush outer face
  side,          // -1 = left of stairs, +1 = right
  capFront = M.LEDGE_CAP_H, // height of the cap band at the front face
  jog = 0,       // extra width on the outside of the front block
}) {
  const len = zFront - zBackEnd;
  const capH = M.LEDGE_CAP_H;
  const group = new THREE.Group();

  // wall: full profile minus the top cap band
  const wall = new THREE.Shape();
  wall.moveTo(0, baseY);
  wall.lineTo(0, blockTopY - capFront);
  wall.lineTo(len, topEndY - capH);
  wall.lineTo(len, landingY);
  wall.lineTo(len, baseY); // buried below landing — hidden
  wall.lineTo(0, baseY);

  // cap: the top band, same slope — one continuous line, no level-off
  const cap = new THREE.Shape();
  cap.moveTo(0, blockTopY - capFront);
  cap.lineTo(0, blockTopY);
  cap.lineTo(len, topEndY);
  cap.lineTo(len, topEndY - capH);
  cap.lineTo(0, blockTopY - capFront);

  const parts = [
    [wall, M.LEDGE_WALL_T, 0],
    [cap, M.LEDGE_THICKNESS, 0],
  ];
  if (jog) {
    const wide = new THREE.Shape(), l = M.BLOCK_LEN;
    wide.moveTo(0, baseY);
    wide.lineTo(0, blockTopY);
    wide.lineTo(l, blockTopY + (topEndY - blockTopY) * l / len);
    wide.lineTo(l, baseY);
    parts.push([wide, jog, jog]);
  }
  for (const [shape, depth, out] of parts) {
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = mesh.receiveShadow = true;
    // local +X (profile run) → world -Z ; local +Z (thickness) → world +X.
    // Extrusion grows toward +X: align every piece's outer face flush.
    mesh.rotation.y = Math.PI / 2;
    mesh.position.set(side < 0 ? xOuterEdge - out : xOuterEdge + out - depth, 0, zFront);
    group.add(mesh);
  }
  return group;
}

// Joins a group's plain meshes into one per material, so there's far less to draw
function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert(), sets = new Map(), done = [];
  const walk = o => {
    if (o !== root && o.userData.tree) return;       // trees merge themselves
    if (o.isMesh && !o.isInstancedMesh) {
      const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone())
        .applyMatrix4(inv.clone().multiply(o.matrixWorld));
      const parts = Array.isArray(o.material)
        ? geo.groups.map(p => [o.material[p.materialIndex], p.start, p.count])
        : [[o.material, 0, geo.attributes.position.count]];
      for (const [mat, start, count] of parts) {
        const key = `${mat.uuid}|${o.castShadow}|${o.receiveShadow}`;
        if (!sets.has(key)) sets.set(key, { mat, cast: o.castShadow, receive: o.receiveShadow, position: [], normal: [], uv: [] });
        const out = sets.get(key);
        for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) {
          const a = geo.attributes[k].array;
          for (let i = start * n; i < (start + count) * n; i++) out[k].push(a[i]);
        }
      }
      done.push(o);
    }
    o.children.forEach(walk);
  };
  walk(root);
  for (const o of done) { o.parent.remove(o); o.geometry.dispose(); }
  for (const out of sets.values()) {
    const geo = new THREE.BufferGeometry();
    for (const k of ['position', 'normal', 'uv']) geo.setAttribute(k, new THREE.Float32BufferAttribute(out[k], k === 'uv' ? 2 : 3));
    const m = new THREE.Mesh(geo, out.mat);
    m.castShadow = out.cast;
    m.receiveShadow = out.receive;
    root.add(m);
  }
  return root;
}

/* Trees: a real trunk with forking limbs, and a canopy of small leafy twigs.
   Every twig is a flat card with a painted spray of leaves. The cards are lit as if
   they were part of one round canopy, which is what makes them read as a tree. */

// Four sprays of leaves on a transparent background, two by two
function makeLeafTexture() {
  const rng = mulberry32(57);
  return canvasTexture(1024, (ctx, s) => {
    const h = s / 2;
    for (const [cx, cy] of [[0, 0], [h, 0], [0, h], [h, h]]) {
      ctx.save();
      ctx.beginPath(); ctx.rect(cx + 3, cy + 3, h - 6, h - 6); ctx.clip();
      ctx.translate(cx + h / 2, cy + h / 2);
      const leaf = (x, y, a, l) => {
        const v = 150 + rng() * 105;
        ctx.save();
        ctx.translate(x, y); ctx.rotate(a);
        ctx.fillStyle = `rgb(${v * 0.96},${v},${v * 0.84})`;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(l * 0.5, -l * 0.34, l, 0);
        ctx.quadraticCurveTo(l * 0.5, l * 0.34, 0, 0);
        ctx.fill();
        ctx.strokeStyle = 'rgba(60,70,40,0.35)';
        ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(l * 0.9, 0); ctx.stroke();
        ctx.restore();
      };
      // back layer of loose leaves, then twigs fanning out from the middle
      for (let i = 0; i < 60; i++) {
        const a = rng() * Math.PI * 2, r = Math.sqrt(rng()) * h * 0.3;
        leaf(Math.cos(a) * r, Math.sin(a) * r, rng() * 7, h * (0.09 + rng() * 0.05));
      }
      for (let t = 0; t < 9; t++) {
        const a = (t + rng() * 0.7) / 9 * Math.PI * 2, len = h * (0.3 + rng() * 0.12), bend = (rng() - 0.5) * 0.9;
        for (let i = 2; i <= 8; i++) {
          const k = i / 8, ang = a + bend * k, x = Math.cos(ang) * len * k, y = Math.sin(ang) * len * k;
          for (const side of [-1, 1]) leaf(x, y, ang + side * (0.5 + rng() * 0.5), h * (0.1 + rng() * 0.04));
        }
      }
      ctx.restore();
    }
  });
}

let treeParts = null;
function getTreeParts() {
  if (treeParts) return treeParts;
  const map = makeLeafTexture();
  map.anisotropy = 4;
  const cards = [0, 1, 2, 3].map(i => {
    const g = new THREE.PlaneGeometry(1, 1), uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) / 2 + (i % 2) / 2, uv.getY(k) / 2 + (i > 1 ? 0.5 : 0));
    return g;
  });
  // Leaves let some light through, so their shaded side is never black
  const leaf = new THREE.MeshLambertMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide });
  leaf.onBeforeCompile = sh => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 puff;')
      .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalize(normalMatrix * puff);');
    // the card's own facing must not flip the canopy normal
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
  };
  const depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map, alphaTest: 0.42, side: THREE.DoubleSide });
  const bark = new THREE.MeshStandardMaterial({ map: makeBarkTexture(), roughness: 0.95 });
  return (treeParts = { cards, leaf, depth, bark });
}

// Twigs scattered over puffs [[centre, radius], ...], shaded as one round canopy
function buildLeaves(puffs, centre, { spread, tint, per, size, rng }) {
  const { cards, leaf, depth } = getTreeParts();
  const V = (a, b, c) => new THREE.Vector3(a, b, c);
  const group = new THREE.Group(), base = new THREE.Color(tint), total = per * puffs.length;
  const sets = cards.map(() => []);
  for (let i = 0; i < total; i++) {
    const [c, rad] = puffs[i % puffs.length];
    const u = rng() * 2 - 1, a = rng() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const dir = V(s * Math.cos(a), u, s * Math.sin(a));
    const p = c.clone().add(dir.clone().multiply(V(rad, rad * 0.8, rad)).multiplyScalar(0.6 + 0.45 * Math.sqrt(rng())));
    sets[i % 4].push({ p, dir });
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
  sets.forEach((set, n) => {
    const geo = cards[n].clone();
    const inst = new THREE.InstancedMesh(geo, leaf, set.length);
    const puff = new Float32Array(set.length * 3);
    set.forEach(({ p, dir }, i) => {
      const k = size * (0.75 + rng() * 0.5);
      q.setFromEuler(e.set(rng() * 6.3, rng() * 6.3, rng() * 6.3));
      inst.setMatrixAt(i, m.compose(p, q, V(k, k, k)));
      // mostly the whole canopy's roundness, partly the puff's, so clumps still show
      const normal = p.clone().sub(centre).normalize().multiplyScalar(0.55).add(dir.multiplyScalar(0.6));
      normal.y += 0.3;               // sky light reaches the undersides too
      normal.normalize();
      puff.set(normal.toArray(), i * 3);
      // darker inside and underneath, with a little yellow in the sunlit tips
      const depthIn = THREE.MathUtils.clamp(p.distanceTo(centre) / (spread * 1.7), 0, 1);
      const up = THREE.MathUtils.clamp((p.y - centre.y) / (spread * 1.8) + 0.4, 0, 1);
      col.copy(base).multiplyScalar((0.75 + 1.1 * depthIn * (0.55 + 0.45 * up)) * (0.85 + rng() * 0.3));
      col.r *= 1 + 0.25 * up * rng();
      inst.setColorAt(i, col);
    });
    geo.setAttribute('puff', new THREE.InstancedBufferAttribute(puff, 3));
    inst.customDepthMaterial = depth;
    inst.castShadow = true;
    inst.receiveShadow = false;      // leaves shading leaves turns to noise at this size
    group.add(inst);
  });
  return group;
}

// height: ground to about the middle of the canopy's top half; foliage: canopy size
function buildTree(x, y, z, { height = 7, foliage = 2.2, tint = 0x3d5732, lush = false } = {}) {
  const rng = mulberry32(Math.abs(Math.floor(x * 73 + z * 131 + height * 7)) + 1);   // same tree every load
  const { bark } = getTreeParts();
  const group = new THREE.Group();
  group.userData.tree = true;   // dev: ?notrees=1 hides trees for match tuning

  const V = (a, b, c) => new THREE.Vector3(a, b, c);
  const limb = (a, b, r0, r1) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, a.distanceTo(b), lush ? 8 : 6), bark);
    m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
    m.castShadow = m.receiveShadow = true;
    group.add(m);
  };

  // trunk with a slight kink, splitting into limbs that each carry a puff of leaves
  const trunkH = height * 0.55, r = 0.07 + height * 0.011;
  const knee = V((rng() - 0.5) * 0.3, trunkH * 0.5, (rng() - 0.5) * 0.3);
  const fork = V(knee.x + (rng() - 0.5) * 0.4, trunkH, knee.z + (rng() - 0.5) * 0.4);
  limb(V(0, -0.1, 0), knee, r * 1.25, r);
  limb(knee, fork, r, r * 0.8);
  const puffs = [], n = lush ? 7 : 5, mid = trunkH + foliage * 0.8;
  for (let i = 0; i < n; i++) {
    const a = (i + rng() * 0.6) / n * Math.PI * 2, out = foliage * (0.72 + rng() * 0.38);
    const tip = V(fork.x + Math.cos(a) * out, mid + foliage * (rng() - 0.45) * 0.75, fork.z + Math.sin(a) * out);
    const elbow = fork.clone().lerp(tip, 0.5).add(V(0, -foliage * 0.08, 0));
    limb(fork, elbow, r * 0.5, r * 0.32);
    limb(elbow, tip, r * 0.32, r * 0.1);
    puffs.push([tip, foliage * (0.62 + rng() * 0.22)]);
  }
  const top = V(fork.x, mid + foliage * 0.62, fork.z);
  limb(fork, top, r * 0.55, r * 0.12);
  mergeStatic(group);
  puffs.push([top, foliage * 0.86], [V(fork.x, mid, fork.z), foliage * 0.8]);

  group.add(buildLeaves(puffs, V(fork.x, mid - foliage * 0.25, fork.z), {
    spread: foliage, tint, per: lush ? 62 : 34, size: (lush ? 0.95 : 1.15) * Math.sqrt(foliage / 2.3), rng,
  }));

  group.position.set(x, y, z);
  return group;
}

const LAMP_POLE = new THREE.MeshStandardMaterial({ color: 0x2c2c2e, roughness: 0.6, metalness: 0.5 });
const LAMP_GLOBE = new THREE.MeshStandardMaterial({ color: 0xf5f2e6, emissive: 0x555044, roughness: 0.4 });
function buildGlobeLamp(x, z, baseY = 0) {
  const group = new THREE.Group();
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.07, 3.1, 8),
    LAMP_POLE
  );
  pole.position.y = 1.55;
  pole.castShadow = true;
  group.add(pole);
  const globe = new THREE.Mesh(
    new THREE.SphereGeometry(0.24, 16, 12),
    LAMP_GLOBE
  );
  globe.position.y = 3.25;
  group.add(globe);
  group.position.set(x, baseY, z);
  return group;
}

/* ------------------------------------------------------------------ */
/* Surroundings. Placed from the trick photos and from a straight-on   */
/* photo of the stairs. Looking up the stairs is west, so Embarcadero  */
/* Center is on the left and Golden Gateway is on the right.           */
/* ------------------------------------------------------------------ */

const Y_PODIUM = 5.2;                    // the plaza around the lattice tower
const Z_PODIUM = Z_UPPER_BACK - 2;       // its front wall
const SIDES = [-1, 1];

// Windows on a wall, `cols` bays wide and `rows` storeys high per tile
function makeGridFacade({ wall, glass, cols = 4, rows = 4, w = 0.6, h = 0.55, sill = null, vary = 0.5, seed = 3 }) {
  const rng = mulberry32(seed);
  return canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = `rgb(${wall})`;
    ctx.fillRect(0, 0, s, s);
    const cw = s / cols, ch = s / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * ch + ch * (1 - h) / 2;
      for (let c = 0; c < cols; c++) {
        const x = c * cw + cw * (1 - w) / 2, k = 1 - vary / 2 + rng() * vary;
        ctx.fillStyle = `rgb(${glass.map(v => Math.min(255, Math.round(v * k)))})`;
        ctx.fillRect(x, y, cw * w, ch * h);
        ctx.fillStyle = 'rgba(0,0,0,0.3)';
        ctx.fillRect(x, y, cw * w, ch * 0.06);
        if (sill) { ctx.fillStyle = `rgb(${sill})`; ctx.fillRect(x - cw * 0.06, y + ch * h * 0.62, cw * (w + 0.12), ch * h * 0.38); }
      }
    }
  });
}

// Box between two corners. tile = metres per texture repeat, the same on every side.
function block(mat, x0, x1, y0, y1, z0, z1, tu = 4, tv = tu) {
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, geo = new THREE.BoxGeometry(w, h, d), uv = geo.attributes.uv;
  const size = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let i = 0; i < uv.count; i++) {
    const [a, b] = size[i >> 2];
    uv.setXY(i, uv.getX(i) * a / tu, uv.getY(i) * b / tv);
  }
  const m = new THREE.Mesh(geo, mat);
  m.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  m.receiveShadow = true;
  return m;
}

// Leaf cards from a list of { p, n, k }: position, which way it faces, brightness
function leafCards(list, { tint, size, rng, shadow = false }) {
  const { cards, leaf, depth } = getTreeParts();
  const group = new THREE.Group(), base = new THREE.Color(tint), col = new THREE.Color();
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3();
  cards.forEach((card, c) => {
    const set = list.filter((_, i) => i % 4 === c), geo = card.clone();
    const inst = new THREE.InstancedMesh(geo, leaf, set.length), puff = new Float32Array(set.length * 3);
    set.forEach(({ p, n, k }, i) => {
      q.setFromEuler(e.set(rng() * 6.3, rng() * 6.3, rng() * 6.3));
      inst.setMatrixAt(i, m.compose(p, q, s.setScalar(size * (0.75 + rng() * 0.5))));
      puff.set(n.clone().normalize().toArray(), i * 3);
      col.copy(base).multiplyScalar(k * (0.8 + rng() * 0.4));
      col.r *= 1 + rng() * 0.2;
      inst.setColorAt(i, col);
    });
    geo.setAttribute('puff', new THREE.InstancedBufferAttribute(puff, 3));
    inst.customDepthMaterial = depth;
    inst.castShadow = shadow;
    group.add(inst);
  });
  return group;
}

const HEDGE_CORE = new THREE.MeshLambertMaterial({ color: 0x34481f });
// A clipped hedge: a dark block with leaves over its front, top and ends
function buildHedge(x0, x1, y0, y1, z0, z1, { tint = 0x6d8c4a, per = 26, size = 0.42, seed = 1, shadow = false } = {}) {
  const rng = mulberry32(seed), list = [], V = (a, b, c) => new THREE.Vector3(a, b, c);
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, r = (a, b) => a + rng() * (b - a), j = () => (rng() - 0.5) * 0.12;
  const face = (area, f) => { for (let i = 0; i < area * per; i++) list.push(f()); };
  face(w * h, () => { const y = r(y0, y1); return { p: V(r(x0, x1), y, z1 + j()), n: V(j(), 0.5, 1), k: 0.7 + 0.6 * (y - y0) / h }; });
  face(w * d, () => ({ p: V(r(x0, x1), y1 + j(), r(z0, z1)), n: V(j(), 1, 0.2), k: 1.35 }));
  for (const [x, s] of [[x0, -1], [x1, 1]]) face(h * d, () => { const y = r(y0, y1); return { p: V(x + j(), y, r(z0, z1)), n: V(s, 0.5, 0.1), k: 0.7 + 0.6 * (y - y0) / h }; });
  const g = leafCards(list, { tint, size, rng, shadow });
  const core = block(HEDGE_CORE, x0 + 0.05, x1 - 0.05, y0, y1 - 0.05, z0 + 0.05, z1 - 0.05);
  core.castShadow = shadow;
  g.add(core);
  return g;
}

// Ivy on a wall that faces the viewer: climbing from the ground, or hanging from the top
function buildIvy(x0, x1, y0, y1, z, { tint = 0x6f8f48, per = 14, size = 0.55, cover = 0.6, hang = false, seed = 1 } = {}) {
  const rng = mulberry32(seed), list = [], a = rng() * 6, b = rng() * 6;
  for (let i = 0; i < (x1 - x0) * (y1 - y0) * per; i++) {
    const x = x0 + rng() * (x1 - x0), t = rng();
    const reach = cover + 0.3 * Math.sin(x * 0.55 + a) + 0.22 * Math.sin(x * 1.7 + b);
    if (t > reach + (rng() - 0.5) * 0.15) continue;
    list.push({ p: new THREE.Vector3(x, hang ? y1 - t * (y1 - y0) : y0 + t * (y1 - y0), z + 0.05 + rng() * 0.12), n: new THREE.Vector3(0, 0.45, 1), k: 0.75 + rng() * 0.5 });
  }
  return leafCards(list, { tint, size, rng });
}

// Low planting: ground cover over a bed, with rounded shrubs [x, z, radius]
function buildBed(x0, x1, y, z0, z1, { tint = 0x64803f, per = 9, size = 0.6, shrubs = [], seed = 1 } = {}) {
  const rng = mulberry32(seed), V = (a, b, c) => new THREE.Vector3(a, b, c), list = [];
  for (let i = 0; i < (x1 - x0) * (z1 - z0) * per; i++) {
    list.push({ p: V(x0 + rng() * (x1 - x0), y + rng() * 0.14, z0 + rng() * (z1 - z0)), n: V(0, 1, 0.3), k: 0.6 + rng() * 0.6 });
  }
  const g = new THREE.Group();
  g.add(leafCards(list, { tint, size, rng }));
  const round = [];
  for (const [x, z, r] of shrubs) {
    for (let i = 0; i < 60 + r * 70; i++) {
      const u = rng(), a = rng() * Math.PI * 2, s = Math.sqrt(1 - u * u), n = V(s * Math.cos(a), u, s * Math.sin(a));
      round.push({ p: V(x, y, z).addScaledVector(n, r * (0.75 + rng() * 0.3)), n: n.clone().add(V(0, 0.3, 0)), k: 0.6 + 0.7 * u });
    }
  }
  if (round.length) g.add(leafCards(round, { tint: 0x7c9a4c, size: 0.5, rng, shadow: true }));
  return g;
}

// The tall, narrow poplars that line the street in nearly every photo
function buildPoplars(spots, { tint = 0x748b48, seed = 1 } = {}) {
  const rng = mulberry32(seed), V = (a, b, c) => new THREE.Vector3(a, b, c), g = new THREE.Group(), list = [];
  const { bark } = getTreeParts();
  g.userData.tree = true;
  for (const [x, y, z, h, r] of spots) {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.2, h * 0.9, 6), bark);
    trunk.position.set(x, y + h * 0.45, z);
    trunk.castShadow = true;
    g.add(trunk);
    const lobes = [0, 1, 2, 3, 4].map(() => [rng() * 6.3, rng() * 3]);
    // upright branches of different lengths, each with its own plume of leaves
    const plumes = Array.from({ length: 15 }, (_, i) => {
      const t = 0.1 + 0.72 * i / 14, a = i * 2.4 + rng();
      return { y: h * t, len: h * (0.2 + rng() * 0.12), a, out: r * (0.75 - 0.5 * t) * (0.8 + rng() * 0.5), k: 0.75 + rng() * 0.45 };
    });
    for (let i = 0; i < h * r * 34; i++) {
      const b = plumes[i % plumes.length], t = rng(), a = rng() * Math.PI * 2;
      const fat = r * 0.5 * Math.sqrt(Math.sin(Math.PI * Math.min(1, t * 0.85 + 0.12))), d = fat * Math.sqrt(rng());
      const px = Math.cos(b.a) * b.out + Math.cos(a) * d, pz = Math.sin(b.a) * b.out + Math.sin(a) * d;
      list.push({ p: V(x + px, y + b.y + t * b.len, z + pz), n: V(px, 0.45 * r, pz), k: b.k * (0.6 + 0.7 * Math.hypot(px, pz) / r) });
    }
  }
  g.add(leafCards(list, { tint, size: 0.8, rng, shadow: true }));
  return g;
}

function makeSoilTexture() {
  const rng = mulberry32(71);
  return canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = '#4d4030';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 5000; i++) {
      const v = rng();
      ctx.fillStyle = v > 0.75 ? 'rgba(128,106,72,0.5)' : v > 0.6 ? 'rgba(70,84,42,0.5)' : 'rgba(38,30,22,0.45)';
      ctx.save();
      ctx.translate(rng() * s, rng() * s); ctx.rotate(rng() * 3.2);
      ctx.fillRect(0, 0, 3 + rng() * 11, 1.5 + rng() * 2.5);
      ctx.restore();
    }
  });
}

// Board-marked concrete for the walls along the street
function makeRibbedWall({ base, seed }) {
  const rng = mulberry32(seed);
  return canvasTexture(512, (ctx, s) => {
    ctx.fillStyle = `rgb(${base})`;
    ctx.fillRect(0, 0, s, s);
    const n = 20, w = s / n;
    for (let i = 0; i < n; i++) {
      const v = Math.round((rng() - 0.5) * 18);
      ctx.fillStyle = `rgb(${base.map(b => b + v)})`;
      ctx.fillRect(i * w, 0, w, s);
      ctx.fillStyle = 'rgba(40,36,30,0.28)';
      ctx.fillRect(i * w, 0, w * 0.2, s);
    }
    for (let i = 0; i < 22; i++) {
      const g = ctx.createLinearGradient(0, 0, 0, s);
      g.addColorStop(0, 'rgba(50,45,38,0.22)');
      g.addColorStop(0.3 + rng() * 0.6, 'rgba(50,45,38,0)');
      ctx.fillStyle = g;
      ctx.fillRect(rng() * s, 0, 5 + rng() * 26, s);
    }
  });
}

// One Maritime Plaza: pale glass behind steel cross-bracing that stands out from it
function buildLatticeTower() {
  const g = new THREE.Group(), X0 = -13, X1 = 41, Z = -60, Y0 = 10.2, Y1 = 118;
  const glass = new THREE.MeshStandardMaterial({
    map: makeGridFacade({ wall: [84, 84, 84], glass: [142, 160, 176], cols: 8, rows: 6, w: 0.94, h: 0.9, vary: 0.3, seed: 31 }),
    roughness: 0.45, metalness: 0.1,
  });
  g.add(block(glass, X0, X1, Y0, Y1, Z - 28, Z, 13.5, 24));
  const steel = new THREE.MeshStandardMaterial({ color: 0x7d756a, roughness: 0.7 });
  const zf = Z + 1.1, up = new THREE.Vector3(0, 1, 0);
  const bar = (xa, ya, xb, yb, t) => {
    const a = new THREE.Vector3(xa, ya, zf), b = new THREE.Vector3(xb, yb, zf);
    const m = new THREE.Mesh(new THREE.BoxGeometry(t, a.distanceTo(b), t), steel);
    m.position.copy(a).lerp(b, 0.5);
    m.quaternion.setFromUnitVectors(up, b.sub(a).normalize());
    g.add(m);
  };
  const bay = (X1 - X0) / 3, rise = 21.6;
  for (let i = 0; i <= 6; i++) bar(X0 + i * bay / 2, Y0, X0 + i * bay / 2, Y1, i % 2 ? 0.45 : 0.8);
  for (let j = 0; j < 5; j++) {
    const y = Y0 + j * rise;
    bar(X0, y, X1, y, 0.7);
    for (let i = 0; i < 3; i++) {
      bar(X0 + i * bay, y, X0 + (i + 1) * bay, y + rise, 0.62);
      bar(X0 + i * bay, y + rise, X0 + (i + 1) * bay, y, 0.62);
    }
  }
  bar(X0, Y1, X1, Y1, 1);
  return g;
}

function buildCity() {
  const g = new THREE.Group(), Y = M.ROAD_Y;
  const facade = o => new THREE.MeshStandardMaterial({ map: makeGridFacade(o), roughness: 0.85 });
  const roof = new THREE.MeshStandardMaterial({ color: 0x96928a, roughness: 0.95 });
  const building = (mat, [tu, tv], x0, x1, top, z0, z1) =>
    g.add(block([mat, mat, roof, roof, mat, mat], x0, x1, Y, top, z0, z1, tu, tv));

  // Embarcadero Center: thin ribbed slabs of different heights pressed together
  const ribs = facade({ wall: [196, 190, 178], glass: [66, 76, 90], cols: 8, rows: 6, w: 0.46, h: 0.74, seed: 41 });
  const slabs = (x, z, h) => {
    building(ribs, [13, 21], x - 9, x + 9, h, z - 15, z + 15);
    building(ribs, [13, 21], x - 15, x - 9, h * 0.9, z - 11, z + 19);
    building(ribs, [13, 21], x + 9, x + 15, h * 0.86, z - 19, z + 11);
    building(ribs, [13, 21], x + 15, x + 20, h * 0.72, z - 14, z + 6);
  };
  slabs(-64, -158, 132);
  slabs(-66, -66, 118);
  slabs(-92, -2, 104);
  const low = facade({ wall: [188, 180, 166], glass: [58, 64, 70], rows: 3, w: 0.8, h: 0.4, seed: 42 });
  building(low, [18, 13], -120, -38, 8.5, -48, -32);

  // Golden Gateway: apartment towers with a balcony on every bay
  const flats = facade({ wall: [222, 214, 198], glass: [72, 74, 76], cols: 4, rows: 6, w: 0.62, h: 0.72, sill: [236, 230, 216], seed: 43 });
  building(flats, [16, 18], 62, 84, 70, -78, -40);
  g.add(block(roof, 66, 80, 70, 73.5, -70, -48));
  building(flats, [16, 18], 82, 106, 64, -22, 14);
  g.add(block(roof, 87, 101, 64, 67, -14, 6));
  building(flats, [16, 18], 58, 82, 74, -168, -130);
  const town = facade({ wall: [206, 190, 164], glass: [62, 60, 58], cols: 3, rows: 2, w: 0.34, h: 0.6, seed: 44 });
  for (let i = 0; i < 6; i++) building(town, [10, 6.5], 46 + (i % 2) * 2, 57, 6.4 + (i % 3) * 0.9, -64 + i * 11, -53.2 + i * 11);

  // further off, up the hill
  const rng = mulberry32(64);
  const far = [
    { wall: [176, 168, 156], glass: [92, 100, 110], w: 0.6, h: 0.5, seed: 45 },
    { wall: [142, 122, 110], glass: [80, 84, 90], w: 0.5, h: 0.56, seed: 46 },
    { wall: [214, 208, 196], glass: [100, 108, 116], w: 0.5, h: 0.6, seed: 47 },
  ].map(facade);
  for (let i = 0; i < 54; i++) {
    const s = i % 2 ? 1 : -1, x = s * (48 + rng() * 210), z = -175 - rng() * 130, w = 16 + rng() * 14;
    building(far[i % 3], [16, 15], x - w / 2, x + w / 2, 16 + rng() * (s < 0 ? 78 : 34), z - 12, z + 12);
  }
  for (let i = 0; i < 14; i++) {
    const s = i % 2 ? 1 : -1, z = 30 - rng() * 130, w = 18 + rng() * 12;
    building(far[i % 3], [16, 15], s * 150 - w, s * 150 + w, 14 + rng() * (s < 0 ? 62 : 26), z - 10, z + 10);
  }
  g.traverse(o => { o.receiveShadow = false; });
  return g;
}

function buildSurroundings({ zAbutFront, zAbutBack, stepMats, deckMat, wallMat, asphaltMat }) {
  const g = new THREE.Group(), edge = M.STAIR_WIDTH / 2 + M.LEDGE_THICKNESS;
  const std = map => new THREE.MeshStandardMaterial({ map, roughness: 0.95 });
  const soil = std(makeSoilTexture()), ribbed = std(makeRibbedWall({ base: [176, 166, 148], seed: 72 }));
  const brick = std(makeRibbedWall({ base: [188, 160, 132], seed: 73 }));
  const iron = new THREE.MeshStandardMaterial({ color: 0x26282a, roughness: 0.6, metalness: 0.4 });
  const shade = new THREE.MeshStandardMaterial({ color: 0x35322e, roughness: 0.9 });
  const add = (...a) => g.add(block(...a));

  // streets out to the edge of view
  add(asphaltMat, -340, 340, M.ROAD_Y - 0.5, M.ROAD_Y - 0.26, -340, 120, 8);

  /* beds behind and beside the brick plaza, and the planted bank past the street */
  for (const s of SIDES) {
    const bed = (a, b, y, z0, z1, o, t = 0.5) => {
      const [x0, x1] = [s * a, s * b].sort((p, q) => p - q);
      g.add(block(soil, x0, x1, y - t, y, z0, z1, 3), buildBed(x0, x1, y, z0, z1, o));
    };
    bed(edge + 0.02, 34, 0.1, zAbutFront + 0.45, -0.2, {
      seed: 80 + s, shrubs: [[s * 9.6, -1.2, 0.8], [s * 11.6, -0.6, 0.7], [s * 13.4, -1.8, 1], [s * 16, -0.8, 0.9], [s * 19, -1.6, 1.1], [s * 23, -1, 1.2]],
    });
    bed(9.72, 34, 0.3, -0.2, 13, {
      seed: 82 + s, per: 5, shrubs: [[s * 11, 2.2, 0.8], [s * 12.4, 5, 0.9], [s * 11.2, 8, 0.75], [s * 14.5, 3.4, 1.1], [s * 15.5, 7.5, 1.2], [s * 19, 5, 1.3]],
    });
    const shrubs = [], rng = mulberry32(90 + s);
    for (let i = 0; i < 26; i++) shrubs.push([s * (8.6 + rng() * 22), zAbutBack - 1.6 - rng() * 13, 0.6 + rng() * 0.8]);
    bed(edge + 0.02, 34, Y_LANDING + 0.06, Z_PODIUM, zAbutBack - 0.4, { seed: 84 + s, per: 4, shrubs });

    // the street wall, with a hedge on top and ivy hanging down it
    const [w0, w1] = [s * (edge + 0.02), s * 44].sort((p, q) => p - q);
    add(ribbed, w0, w1, M.ROAD_Y, Y_LANDING + 0.12, zAbutBack - 0.3, zAbutBack + 0.08, 4);
    const [h0, h1] = [s * (edge + 0.5), s * 40].sort((p, q) => p - q);
    g.add(buildHedge(h0, h1, Y_LANDING + 0.1, Y_LANDING + 0.95, zAbutBack - 1.2, zAbutBack - 0.25, { seed: 86 + s, per: 20, size: 0.48 }));
    g.add(buildIvy(h0, h1, -2.2, Y_LANDING + 0.3, zAbutBack + 0.06, { seed: 88 + s, hang: true, cover: 0.36, per: 18, size: 0.5 }));

    // hedges swallowing the sides of the upper stairs
    const [u0, u1] = [s * (edge + 0.02), s * (edge + 2.6)].sort((p, q) => p - q);
    g.add(buildHedge(u0, u1, Y_LANDING, Y_UPPER + 0.7, Z_LANDING_BACK - STAIR_RUN_TOTAL - 0.75, Z_LANDING_BACK + 0.75, { seed: 94 + s, per: 30, size: 0.36, shadow: true }));
    const [e0, e1] = [s * (edge + 2.5), s * 8].sort((p, q) => p - q);
    g.add(buildHedge(e0, e1, Y_LANDING, Y_UPPER + 0.5, Z_STAIRS_B_TOP - 0.6, Z_STAIRS_B_TOP + 0.6, { seed: 92 + s, size: 0.4 }));
    const [v0, v1] = [s * 4.2, s * 7.2].sort((p, q) => p - q);
    g.add(buildHedge(v0, v1, Y_UPPER, Y_UPPER + 0.75, Z_STAIRS_B_TOP - 3.4, Z_STAIRS_B_TOP - 2.4, { seed: 96 + s }));

    // front wall of the podium
    const [p0, p1] = [s * 2.8, s * 44].sort((p, q) => p - q);
    add(ribbed, p0, p1, Y_LANDING, Y_PODIUM, Z_PODIUM - 30, Z_PODIUM, 4);
    add(wallMat, p0, p1, Y_PODIUM, Y_PODIUM + 0.35, Z_PODIUM - 0.5, Z_PODIUM + 0.12, 3);
    g.add(buildIvy(p0, p1, Y_LANDING, Y_PODIUM, Z_PODIUM, { seed: 98 + s, cover: 0.7, per: 11 }));
    g.add(buildHedge(p0, p1, Y_PODIUM, Y_PODIUM + 1.15, Z_PODIUM - 1.9, Z_PODIUM - 0.6, { seed: 100 + s, per: 12, size: 0.6 }));
  }
  // clipped hedge behind the low wall, left of the Koston ledge
  g.add(buildHedge(-9.2, -3.3, 0.1, 1.12, -1.6, -0.3, { seed: 102, per: 34, size: 0.34, shadow: true }));

  /* third flight, up to the podium */
  const n = 17, run = 0.36, rise = (Y_PODIUM - Y_UPPER) / n;
  for (let i = 0; i < n; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1, run), stepMats);
    step.position.set(0, Y_UPPER + (i + 1) * rise - 0.5, Z_UPPER_BACK - (i + 0.5) * run);
    g.add(step);
  }
  const zTop = Z_UPPER_BACK - n * run;
  add(deckMat, -2.8, 2.8, Y_LANDING, Y_PODIUM, Z_PODIUM - 30, zTop, 4);

  /* the podium: ivy on tan walls with arched openings, under the tower's white edge beam */
  const zw = -50, top = 9.2;
  add(brick, -44, 44, Y_PODIUM, top, zw - 2, zw, 5);
  add(wallMat, -44, 44, top, top + 0.9, zw - 12, zw + 0.5, 4);
  for (const x of [-33, -24, -15, -6.6, 6.6, 15, 24, 33]) {
    const arch = new THREE.Shape();
    arch.moveTo(-1.3, 0); arch.lineTo(-1.3, 1.7); arch.absarc(0, 1.7, 1.3, Math.PI, 0, true); arch.lineTo(1.3, 0);
    const hole = new THREE.Mesh(new THREE.ShapeGeometry(arch, 16), shade);
    hole.position.set(x, Y_PODIUM, zw + 0.03);
    const trim = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.62, 20, 1, 0, Math.PI), wallMat);
    trim.position.set(x, Y_PODIUM + 1.7, zw + 0.05);
    g.add(hole, trim);
    for (let k = -3; k <= 3; k++) add(iron, x + k * 0.36 - 0.025, x + k * 0.36 + 0.025, Y_PODIUM, Y_PODIUM + 1.8, zw + 0.06, zw + 0.1);
    add(iron, x - 1.3, x + 1.3, Y_PODIUM + 1.75, Y_PODIUM + 1.82, zw + 0.06, zw + 0.11);
  }
  for (const [x0, x1] of [[-31.4, -25.6], [-22.4, -16.6], [-13.4, -8.2], [-5, 5], [8.2, 13.4], [16.6, 22.4], [25.6, 31.4]]) {
    g.add(buildIvy(x0, x1, Y_PODIUM, top, zw, { seed: Math.round(120 + x0), cover: 0.75, per: 9, size: 0.7 }));
  }
  g.add(buildLatticeTower(), buildCity());

  /* trees: dark bushy ones on the podium, poplars along the street and up the bank */
  const zp = Z_PODIUM - 2, zb = Z_LANDING_BACK - 1;
  for (const [x, z, height, foliage] of [[-4.9, zp, 5, 1.9], [4.9, zp, 5.2, 2], [-9.4, zp - 0.4, 5.4, 2], [9.6, zp - 0.4, 5, 1.9], [-15, zp - 1.4, 5.6, 2.1], [15, zp - 1.4, 5.6, 2.1], [-22, zp - 1.4, 6, 2.2], [23, zp - 1.4, 6, 2.2]]) {
    g.add(buildTree(x, Y_PODIUM, z, { height, foliage, tint: 0x5c7742 }));
  }
  const L = Y_LANDING;
  g.add(buildPoplars([
    [12.4, L, zb + 0.6, 13.5, 1.3], [15.4, L, zb - 0.6, 15, 1.4], [18.6, L, zb + 0.4, 14, 1.3], [22.4, L, zb - 1, 15.5, 1.5], [26.6, L, zb + 0.2, 14.5, 1.4], [31, L, zb - 0.6, 15, 1.5],
    [-13, L, zb, 14, 1.3], [-16.2, L, zb - 1.2, 15.4, 1.4], [-20, L, zb + 0.2, 14, 1.3], [-24.4, L, zb - 1, 15, 1.5], [-29, L, zb, 14.5, 1.4], [-34, L, zb - 1, 15, 1.5],
    [13.2, 0.1, -2.4, 13, 1.2], [17, 0.1, -2, 14, 1.3], [21.4, 0.1, -2.6, 13.4, 1.3], [26, 0.1, -2, 14.2, 1.4],
    [-25, 0.1, -1.4, 13.6, 1.3], [-29.6, 0.1, -2.2, 14, 1.4],
    [-15.4, 0.3, 5.2, 13, 1.2], [-18.6, 0.3, 8, 14, 1.3], [-23, 0.3, 6, 13.6, 1.3], [16.4, 0.3, 6.4, 13.4, 1.2], [20.4, 0.3, 8.6, 14, 1.3], [25, 0.3, 6, 13.6, 1.3],
  ], { seed: 110 }));

  /* street furniture */
  for (const [x, z, y] of [[-10.6, 3.6, 0.3], [10.6, 4.4, 0.3], [-7, Z_PODIUM - 4, Y_PODIUM], [7, Z_PODIUM - 4, Y_PODIUM], [-12, Z_PODIUM - 5, Y_PODIUM], [12, Z_PODIUM - 5, Y_PODIUM]]) {
    g.add(buildGlobeLamp(x, z, y));
  }
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.27, 0.92, 14), iron);
  can.position.set(8.7, 0.46, 1.5);
  can.castShadow = true;
  g.add(can);

  // dry leaves on the bricks, most of them blown against the curbs
  const rng = mulberry32(130), N = 420, o = new THREE.Object3D(), c = new THREE.Color();
  const litter = new THREE.InstancedMesh(new THREE.CircleGeometry(0.04, 5), new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), N);
  for (let i = 0; i < N; i++) {
    const s = rng() < 0.5 ? -1 : 1, open = rng() < 0.35, d = rng() * rng() * 1.4;
    const [x, z] = open ? [(rng() - 0.5) * 18, 1.2 + rng() * 10] : rng() < 0.5 ? [s * (2.8 + rng() * 6.4), 0.28 + d] : [s * (9.25 - d), 1 + rng() * 10];
    o.position.set(x, 0.012 + rng() * 0.01, z);
    o.rotation.set(-Math.PI / 2 + (rng() - 0.5) * 0.4, 0, rng() * 6);
    o.scale.set(1, 0.55, 1);
    o.updateMatrix();
    litter.setMatrixAt(i, o.matrix);
    litter.setColorAt(i, c.setHSL(0.08 + rng() * 0.07, 0.55, 0.3 + rng() * 0.2));
  }
  g.add(litter);
  return mergeStatic(g);
}

/* ------------------------------------------------------------------ */
/* Scene assembly                                                      */
/* ------------------------------------------------------------------ */

export function buildScene() {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog(0xc6d9ea, 70, 480);

  // sky: deeper blue overhead, pale at the horizon
  const skyTex = canvasTexture(256, (ctx, s) => {
    const gr = ctx.createLinearGradient(0, 0, 0, s);
    [[0, '#4f8bcb'], [0.3, '#78abdf'], [0.5, '#c6d9ea'], [1, '#c6d9ea']].forEach(c => gr.addColorStop(...c));
    ctx.fillStyle = gr;
    ctx.fillRect(0, 0, s, s);
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(560, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false, toneMapped: false }));
  sky.renderOrder = -1;
  scene.add(sky);

  /* Materials */
  // small elements: stairs, curbs — raw weathered concrete
  const concreteTex = makeConcreteTexture({ stains: 20, cracks: 3, seed: 7 });
  const concreteMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.93 });

  // stair steps: per-face materials so treads and risers separate —
  // order matches BoxGeometry faces [+x, -x, +y, -y, +z, -z]
  const treadTex = makeConcreteTexture({ base: [191, 187, 180], stains: 14, seed: 21 });
  const treadMat = new THREE.MeshStandardMaterial({ map: treadTex, roughness: 0.95 });
  const riserMat = new THREE.MeshStandardMaterial({ map: makeRiserTexture(), roughness: 0.97 });
  const stepMats = [concreteMat, concreteMat, treadMat, concreteMat, riserMat, concreteMat];

  // large ground slabs — scored sidewalk panels
  const pavingTex = makeConcreteTexture({ scored: true, stains: 30, cracks: 5, seed: 11 });
  pavingTex.repeat.set(22, 22);
  const pavingMat = new THREE.MeshStandardMaterial({ map: pavingTex, roughness: 0.94 });

  // mid-size flats: bridge deck, upper podium
  const deckTex = makeConcreteTexture({ scored: true, stains: 24, cracks: 4, seed: 13 });
  deckTex.repeat.set(3, 3);
  const deckMat = new THREE.MeshStandardMaterial({ map: deckTex, roughness: 0.94 });

  // the ledges/parapets — painted white concrete, weathered with drips
  const ledgeTex = makeConcreteTexture({
    base: [222, 217, 207], speckle: 6000, stains: 14, drips: 6, cracks: 2, seed: 5,
  });
  const ledgeMat = new THREE.MeshStandardMaterial({ map: ledgeTex, roughness: 0.9 });

  // parapets are long boxes (UVs stretch 0..1 per face) — tile their texture
  // to match the ledges' per-meter density so the junction doesn't seam
  const parapetTex = makeConcreteTexture({
    base: [222, 217, 207], speckle: 6000, stains: 14, drips: 6, cracks: 2, seed: 5,
  });
  parapetTex.repeat.set(20, 1);
  const parapetMat = new THREE.MeshStandardMaterial({ map: parapetTex, roughness: 0.9 });

  const brickTex = makeBrickTexture();
  brickTex.repeat.set(8, 8);
  const brickMat = new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.95 });

  const wallTex = makeConcreteTexture({ base: [201, 197, 188], drips: 4, cracks: 2, seed: 9 });
  wallTex.repeat.set(2, 2);
  const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92 });

  const halfW = M.STAIR_WIDTH / 2;

  /* Brick plaza (foreground) */
  const plaza = new THREE.Mesh(new THREE.BoxGeometry(M.PLAZA_WIDTH, 0.1, M.PLAZA_DEPTH), brickMat);
  plaza.position.set(0, -0.05, M.PLAZA_DEPTH / 2);
  plaza.receiveShadow = true;
  scene.add(plaza);

  /* Ground. The site splits in three: solid ground under the plaza and
     lower stairs, a sunken road corridor crossing beneath the bridge,
     and a raised mass carrying the upper stairs and podium. */
  const zAbutFront = Z_STAIRS_A_TOP - M.ABUT_FRONT_SETBACK;
  const zAbutBack = Z_LANDING_BACK + M.ABUT_BACK_SETBACK;

  const frontGround = new THREE.Mesh(
    new THREE.BoxGeometry(90, 0.1, 53 - zAbutFront),
    pavingMat
  );
  frontGround.position.set(0, -0.07, (53 + zAbutFront) / 2);
  frontGround.receiveShadow = true;
  scene.add(frontGround);

  const backMass = new THREE.Mesh(
    new THREE.BoxGeometry(90, Y_LANDING - M.ROAD_Y, 50),
    pavingMat
  );
  // a little below the deck, so the two don't flicker where they overlap
  backMass.position.set(0, (Y_LANDING + M.ROAD_Y) / 2 - 0.01, zAbutBack - 25);
  backMass.receiveShadow = true;
  scene.add(backMass);

  /* The road under the bridge */
  const asphaltTex = makeAsphaltTexture();
  asphaltTex.repeat.set(16, 3);
  const asphaltMat = new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.98 });
  const road = new THREE.Mesh(
    new THREE.BoxGeometry(90, 0.24, zAbutFront - zAbutBack),
    asphaltMat
  );
  road.position.set(0, M.ROAD_Y - 0.12, (zAbutFront + zAbutBack) / 2);
  road.receiveShadow = true;
  scene.add(road);

  const dashMat = new THREE.MeshStandardMaterial({ color: 0xd8d8d0, roughness: 0.8 });
  for (let i = 0; i < 16; i++) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.02, 0.14), dashMat);
    dash.position.set(-36 + i * 4.8, M.ROAD_Y + 0.01, (zAbutFront + zAbutBack) / 2);
    scene.add(dash);
  }

  for (const [zc, h] of [
    [zAbutFront - 0.7, 0.4],
    [zAbutBack + 0.7, 0.4],
  ]) {
    const walk = new THREE.Mesh(new THREE.BoxGeometry(90, h, 1.4), wallMat);
    walk.position.set(0, M.ROAD_Y + h / 2 - 0.12, zc);
    walk.receiveShadow = true;
    scene.add(walk);
  }

  /* Abutment retaining walls at the corridor edges */
  const abutFront = new THREE.Mesh(new THREE.BoxGeometry(90, 0 - M.ROAD_Y, 0.45), wallMat);
  abutFront.position.set(0, M.ROAD_Y / 2, zAbutFront + 0.2);
  abutFront.receiveShadow = true;
  scene.add(abutFront);

  const abutBack = new THREE.Mesh(
    new THREE.BoxGeometry(90, Y_LANDING - M.ROAD_Y, 0.45),
    wallMat
  );
  abutBack.position.set(0, (Y_LANDING + M.ROAD_Y) / 2 - 0.018, zAbutBack - 0.2);
  abutBack.receiveShadow = true;
  scene.add(abutBack);

  /* Lower stairs (the famous set). Treads run under the cap overhang
     to meet the recessed wall faces. */
  const stairW = M.STAIR_WIDTH + 2 * (M.LEDGE_THICKNESS - M.LEDGE_WALL_T);
  scene.add(buildStairs(stepMats, { baseY: 0, zFront: 0, width: stairW }));

  /* The walkway between the two sets — a true bridge deck spanning the
     road, same width as the stairs, with continuous parapet walls */
  const landing = new THREE.Mesh(
    new THREE.BoxGeometry(M.STAIR_WIDTH + M.LEDGE_THICKNESS * 2 - 0.02, 0.5, M.LANDING_DEPTH),
    deckMat
  );
  landing.position.set(0, Y_LANDING - 0.25, Z_STAIRS_A_TOP - M.LANDING_DEPTH / 2);
  landing.receiveShadow = landing.castShadow = true;
  scene.add(landing);

  const wallLen = M.LEDGE_TOP_Z - Z_LANDING_BACK, wallZ = (M.LEDGE_TOP_Z + Z_LANDING_BACK) / 2;
  for (const side of [-1, 1]) {
    // same upside-down-L cross-section as the ledges: flush outer face,
    // cap overhanging inward over the deck
    const wallH = M.PARAPET_HEIGHT - M.LEDGE_CAP_H;
    const pWall = new THREE.Mesh(
      new THREE.BoxGeometry(M.LEDGE_WALL_T, wallH, wallLen),
      parapetMat
    );
    pWall.position.set(
      side * (halfW + M.LEDGE_THICKNESS - M.LEDGE_WALL_T / 2),
      Y_LANDING + wallH / 2,
      wallZ
    );
    pWall.castShadow = pWall.receiveShadow = true;
    scene.add(pWall);

    const pCap = new THREE.Mesh(
      new THREE.BoxGeometry(M.LEDGE_THICKNESS, M.LEDGE_CAP_H, wallLen),
      parapetMat
    );
    pCap.position.set(
      side * (halfW + M.LEDGE_THICKNESS / 2),
      Y_LANDING + wallH + M.LEDGE_CAP_H / 2,
      wallZ
    );
    pCap.castShadow = pCap.receiveShadow = true;
    scene.add(pCap);
  }

  /* Upper stairs */
  scene.add(buildStairs(stepMats, { baseY: Y_LANDING, zFront: Z_LANDING_BACK, width: stairW }));

  /* Upper walkway */
  const upper = new THREE.Mesh(
    new THREE.BoxGeometry(M.STAIR_WIDTH + M.LEDGE_THICKNESS * 2 + 10, Y_UPPER, M.UPPER_DEPTH),
    deckMat
  );
  upper.position.set(0, Y_UPPER / 2, Z_STAIRS_B_TOP - M.UPPER_DEPTH / 2);
  upper.receiveShadow = true;
  scene.add(upper);

  /* The hubbas (lower set) — LEFT (-X) = Koston, RIGHT (+X) = Kalis */
  for (const side of [-1, 1]) {
    scene.add(buildLedge(ledgeMat, {
      zFront: M.LEDGE_FRONT_OVERHANG,
      baseY: 0,
      blockTopY: M.BLOCK_TOP_Y,
      topEndY: Y_LANDING + M.PARAPET_HEIGHT, // meets the parapet dead flush
      zBackEnd: M.LEDGE_TOP_Z,
      landingY: Y_LANDING,
      capFront: M.LEDGE_CAP_FRONT,
      jog: M.BLOCK_JOG,
      xOuterEdge: side * (halfW + M.LEDGE_THICKNESS),
      side,
    }));
  }

  /* Upper set ledges — no block: they rise straight out of the parapets
     so the whole ledge line is connected from plaza to top */
  for (const side of [-1, 1]) {
    scene.add(buildLedge(ledgeMat, {
      zFront: Z_LANDING_BACK,
      baseY: Y_LANDING,
      blockTopY: Y_LANDING + M.PARAPET_HEIGHT, // continues the parapet line
      topEndY: Y_UPPER + M.LEDGE_B_TOP_END,
      zBackEnd: Z_STAIRS_B_TOP - M.LEDGE_BACK_EXTEND,
      landingY: Y_UPPER,
      xOuterEdge: side * (halfW + M.LEDGE_THICKNESS),
      side,
    }));
  }

  /* Curbs around the brick plaza (both sides) — same tread/riser
     treatment as the stairs so their edges read: worn top, shadowed
     vertical faces */
  const curbFaceMat = new THREE.MeshStandardMaterial({
    map: makeRiserTexture(23, { base: [173, 169, 161], lip: 0.2, grime: 0.22 }),
    roughness: 0.96,
    // faked bounce light off the bricks so the shade-side face isn't
    // crushed to black while the plaza next to it is in full sun
    emissive: 0x3a3733,
  });
  const curbSideMats = [curbFaceMat, curbFaceMat, treadMat, concreteMat, concreteMat, curbFaceMat];
  const curbBackMats = [concreteMat, concreteMat, treadMat, concreteMat, curbFaceMat, curbFaceMat];
  for (const side of [-1, 1]) {
    // continuous curb around the brick plaza: one run along the side edge,
    // a hard 90° corner, then straight along the back edge into the hubba
    // block's front corner
    const CURB_H = M.CURB_H, CURB_W = 0.4;
    const curbX = M.PLAZA_WIDTH / 2 - 1.5;   // side run centerline
    const curbZ = M.LEDGE_FRONT_OVERHANG - 0.21; // back run centerline, flush with the block

    const sideRun = new THREE.Mesh(
      new THREE.BoxGeometry(CURB_W, CURB_H, 11 - (curbZ - CURB_W / 2)),
      curbSideMats
    );
    sideRun.position.set(side * curbX, CURB_H / 2, (11 + curbZ - CURB_W / 2) / 2);
    sideRun.castShadow = sideRun.receiveShadow = true;
    scene.add(sideRun);

    // stops at the side run's inner face: overlapping them made the corner flicker
    const backLen = (curbX - CURB_W / 2) - (halfW + M.LEDGE_THICKNESS - 0.1);
    const backRun = new THREE.Mesh(new THREE.BoxGeometry(backLen, CURB_H, CURB_W), curbBackMats);
    backRun.position.set(
      side * ((curbX - CURB_W / 2) - backLen / 2),
      CURB_H / 2,
      curbZ
    );
    backRun.castShadow = backRun.receiveShadow = true;
    scene.add(backRun);
  }

  /* Trees — tall eucalyptus either side of the stairs, smaller row on the upper
     level. The left one is the trunk in front of Ramondetta's photo. */
  scene.add(buildTree(-5.0, 0, -3.3, { height: 12, foliage: 2.4, tint: 0x74855c, lush: true }));
  scene.add(buildTree(8.0, 0, -2.6, { height: 13, foliage: 2.2, tint: 0x6b8050, lush: true }));
  scene.add(buildTree(-8.6, Y_LANDING, Z_LANDING_BACK + 1, { height: 10, foliage: 2.0, tint: 0x6f8254, lush: true }));
  scene.add(buildTree(9.0, Y_LANDING, Z_LANDING_BACK + 0.4, { height: 11, foliage: 2.2, tint: 0x74855c, lush: true }));
  for (let i = 0; i < 5; i++) {
    if (i === 2) continue; // keep the walkway path clear
    const tx = -6 + i * 3;
    scene.add(buildTree(tx, Y_UPPER, Z_STAIRS_B_TOP - 1.2, { height: 3.4, foliage: 1.15, tint: 0x5f7d45 }));
  }

  /* Globe lamps on the upper podium flanking the walkway mouth */
  scene.add(buildGlobeLamp(-5.2, Z_STAIRS_B_TOP - 1.6, Y_UPPER));
  scene.add(buildGlobeLamp(5.2, Z_STAIRS_B_TOP - 2.2, Y_UPPER));

  scene.add(buildSurroundings({ zAbutFront, zAbutBack, stepMats, deckMat, wallMat, asphaltMat }));

  /* Lighting */
  const hemi = new THREE.HemisphereLight(0xcdd6e0, 0x6d6659, 0.9);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff2dd, 2.4);
  sun.position.set(16, 26, 14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -25;
  sun.shadow.camera.right = 25;
  sun.shadow.camera.top = 30;
  sun.shadow.camera.bottom = -10;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 80;
  sun.shadow.bias = -0.0004;
  scene.add(sun);

  return scene;
}
