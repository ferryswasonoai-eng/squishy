// Tampilan bermain 3D: badan kaca, hiasan menempel di permukaan, latar kamera yang terbias.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { bodyGeometry } from './shapes3d.js';
import { createSoft, deform } from './deform3d.js';
import { popLayout, shapeRadius } from './softbody.js';
import { DECAL_EX, DECAL_EY } from './photo.js';

const FOV = 25;
const ink = new THREE.MeshPhysicalMaterial({ color: '#1d1426', roughness: 0.08, clearcoat: 1 });
const white = new THREE.MeshBasicMaterial({ color: '#ffffff' });
const HUES = ['#ef3340', '#ff8a1f', '#ffd21f', '#4cc94a', '#2f9df0', '#9b5de5'];
const solid = (color, o = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.2, clearcoat: 1, ...o });
const ball = (r, mat, sx = 1, sy = 1, sz = 1) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 18), mat);
  m.scale.set(sx, sy, sz);
  return m;
};
const stroke = (points, r, mat) => new THREE.Mesh(
  new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(([x, y]) => new THREE.Vector3(x, y, 0))), 16, r, 8), mat);

function glassMaterial(color) {
  return new THREE.MeshPhysicalMaterial({
    // Gel basah: bening, warna makin pekat di bagian tebal, kilap tajam.
    vertexColors: true,
    transmission: 0.96, thickness: 1.3, ior: 1.45, // thickness dalam satuan model (ikut skala R)
    attenuationColor: new THREE.Color(color), attenuationDistance: 170,
    roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.01,
    iridescence: 0.2, specularIntensity: 1, envMapIntensity: 1.5,
    emissive: new THREE.Color(color), emissiveIntensity: 0.14,
  });
}

// Silikon pejal: opak, kilap lembut, sheen dan emissive tipis meniru cahaya yang tersebar di bawah kulit.
function siliconeMaterial(color) {
  const c = new THREE.Color(color);
  return new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: 0.46, clearcoat: 0.6, clearcoatRoughness: 0.26,
    sheen: 0.2, sheenRoughness: 0.5, sheenColor: c.clone().lerp(new THREE.Color('#ffffff'), 0.15),
    specularIntensity: 0.8, envMapIntensity: 1.1,
    emissive: c, emissiveIntensity: 0.04,
  });
}

// Resin bening: hampir tanpa hamburan, warna hanya dari penyerapan di bagian tebal.
function clearMaterial(color) {
  return Object.assign(glassMaterial(color), {
    transmission: 1, thickness: 1.2, ior: 1.5, attenuationDistance: 420,
    roughness: 0.02, iridescence: 0, emissiveIntensity: 0.1,
  });
}

// Tangkai dan daun apel dari resin bening seperti badannya.
function clearPart(color) {
  const m = clearMaterial(color);
  m.vertexColors = false;
  m.color.set(color).lerp(new THREE.Color('#ffffff'), 0.5);
  m.thickness = 0.3;
  m.attenuationDistance = 260;
  return m;
}

function backdropTexture() {
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 512 });
  const g = c.getContext('2d');
  g.fillStyle = '#fff1c9';
  g.fillRect(0, 0, 256, 512);
  for (const [x, y, color] of [[30, 40, '#8fd0ff'], [230, 120, '#ffb3da'], [40, 330, '#c9f29b'], [220, 430, '#d3b8ff']]) {
    const f = g.createRadialGradient(x, y, 0, x, y, 190);
    f.addColorStop(0, color);
    f.addColorStop(1, `${color}00`);
    g.fillStyle = f;
    g.fillRect(0, 0, 256, 512);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createView3D(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.transmissionResolutionScale = 0.5;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  const key = new THREE.DirectionalLight('#ffffff', 1.6);
  key.position.set(-1, 1.5, 2);
  scene.add(key);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 8000);

  const gradient = backdropTexture();
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gradient, toneMapped: false }));
  scene.add(bg);
  let videoTexture = null;
  const tips = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => {
    const m = ball(9, solid(['#3f9df0', '#ff8fc7', '#8fdd63', '#b48be8', '#f2464b'][i % 5], { transparent: true, opacity: 0.75 }));
    scene.add(m);
    return m;
  });

  let w = 1, h = 1, dist = 1, model = null;

  function resize(width, height) {
    w = width;
    h = height;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h, false);
    dist = h / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
    camera.aspect = w / h;
    camera.position.z = dist;
    camera.updateProjectionMatrix();
  }

  function background(video) {
    const live = video && video.readyState >= 2 && video.videoWidth;
    if (live && !videoTexture) {
      videoTexture = new THREE.VideoTexture(video);
      videoTexture.colorSpace = THREE.SRGBColorSpace;
      videoTexture.repeat.x = -1; // cermin
      videoTexture.offset.x = 1;
    }
    const map = live ? videoTexture : gradient;
    if (bg.material.map !== map) { bg.material.map = map; bg.material.needsUpdate = true; }
    const z = -600, k = (dist - z) / dist; // bidang jauh diperbesar agar tetap menutup layar
    const cover = live ? Math.max(w / video.videoWidth, h / video.videoHeight) : 0;
    bg.position.z = z;
    bg.scale.set((live ? video.videoWidth * cover : w) * k, (live ? video.videoHeight * cover : h) * k, 1);
  }

  // Hiasan ditempel pada vertex terdekat dengan arah (x,y,z) sehingga ikut penyok.
  function anchor(m, object, x, y, z, lift = 0.02, upright = false) {
    const p = m.soft.base, dir = new THREE.Vector3(x, y, z).normalize(), v = new THREE.Vector3();
    let best = 0, score = -2;
    for (let i = 0; i < p.length; i += 3) {
      const s = v.set(p[i], p[i + 1], p[i + 2]).normalize().dot(dir);
      if (s > score) { score = s; best = i / 3; }
    }
    m.group.add(object);
    m.anchors.push({ object, index: best, lift, upright });
    return object;
  }

  function addFace(m, look) {
    if (look.face === 'none') return;
    const lift = look.shape === 'grape' ? 0.1 : 0.03;
    for (const side of [-1, 1]) {
      const eye = new THREE.Group();
      const open = new THREE.Group();
      if (look.face === 'sleepy' || (look.face === 'wink' && side === 1)) open.add(stroke([[-0.09, 0.01], [0, -0.05], [0.09, 0.01]], 0.022, ink));
      else {
        open.add(ball(0.085, ink, 1, 1.12, 0.6));
        const glint = ball(0.028, white);
        glint.position.set(0.028, 0.035, 0.055);
        open.add(glint);
      }
      if (look.face === 'grumpy') open.add(stroke([[side * 0.13, 0.2], [-side * 0.08, 0.12]], 0.022, ink));
      const shut = stroke([[side * 0.09, 0.09], [-side * 0.06, 0], [side * 0.09, -0.09]], 0.025, ink); // > <
      eye.add(open, shut);
      m.eyes.push({ open, shut });
      anchor(m, eye, side * 0.3, 0.04, 1, lift);
      anchor(m, ball(0.09, solid('#ff6d8c', { transparent: true, opacity: 0.55 }), 1.3, 0.75, 0.25), side * 0.52, -0.16, 0.9, 0.01);
    }
    const curve = { grumpy: [[-0.13, -0.05], [0, 0.04], [0.13, -0.05]], smug: [[-0.12, -0.01], [0.05, -0.05], [0.16, 0.05]], wow: null }[look.face];
    const smile = look.face === 'wow' ? ball(0.07, ink, 1, 1.15, 0.5) : stroke(curve || [[-0.12, 0.03], [0, -0.08], [0.12, 0.03]], 0.025, ink);
    anchor(m, smile, 0, -0.22, 1, lift);
    if (look.shape === 'grape') { // wajah selalu di atas bulir
      for (const item of m.anchors) {
        const { object } = item;
        item.upright = true; // normal bulir tidak rata, wajah tetap menghadap depan
        object.traverse((o) => {
          if (!o.material) return;
          o.material = Object.assign(o.material.clone(), { depthTest: false, transparent: true });
          o.renderOrder = 2;
        });
      }
    }
  }

  function addDetails(m, look) {
    const { detail } = look;
    const leaf = solid('#2f9e3c');
    if (detail === 'glasses') {
      for (const side of [-1, 1]) anchor(m, new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 10, 40), ink), side * 0.3, 0.04, 1, 0.1);
      anchor(m, stroke([[-0.1, 0.02], [0, 0.05], [0.1, 0.02]], 0.02, ink), 0, 0.04, 1, 0.1);
    } else if (detail === 'mustache') {
      for (const side of [-1, 1]) anchor(m, stroke([[0, 0.02], [side * 0.14, 0.07], [side * 0.3, -0.05]], 0.045, ink), 0, -0.13, 1, 0.06);
    } else if (detail === 'whisker') {
      for (const side of [-1, 1]) for (const k of [-1, 0, 1]) anchor(m, stroke([[-0.14, 0], [0.14, side * k * 0.06]], 0.012, ink), side * 0.75, -0.12 - k * 0.11, 0.65, 0.03);
    } else if (detail === 'muzzle') {
      anchor(m, ball(0.3, solid('#f3dcc4'), 1.2, 0.85, 0.3), 0, -0.28, 1, -0.03);
    } else if (detail === 'paw') {
      const pink = solid('#ff86a8');
      anchor(m, ball(0.3, pink, 1.25, 0.95, 0.35), 0, -0.25, 1, 0);
      for (const [x, y] of [[-0.55, 0.2], [-0.2, 0.45], [0.2, 0.45], [0.55, 0.2]]) anchor(m, ball(0.13, pink, 1, 1.2, 0.45), x, y, 0.85, 0);
    } else if (detail === 'sprinkles' || detail === 'sugar' || detail === 'powder' || detail === 'seeds') {
      const seeds = detail === 'seeds';
      const palette = detail === 'sprinkles' ? ['#ffffff', '#3f9df0', '#ffd23f', '#8fdd63'] : [seeds ? '#ffdf5a' : '#ffffff'];
      const count = seeds ? 70 : detail === 'sprinkles' ? 55 : 110;
      const geo = detail === 'sprinkles' ? new THREE.CapsuleGeometry(0.022, 0.09, 4, 8) : new THREE.SphereGeometry(seeds ? 0.032 : 0.017, 10, 8);
      const mats = palette.map((c) => solid(c));
      for (let i = 0; i < count; i++) {
        const y = 0.85 - (1.6 * i) / count, r = Math.sqrt(1 - y * y), a = i * 2.39996;
        const x = Math.cos(a) * r, z = Math.abs(Math.sin(a) * r);
        if (Math.hypot(x, y) < 0.42 && z > 0.6) continue; // jangan menutupi wajah
        const o = new THREE.Mesh(geo, mats[i % mats.length]);
        if (detail === 'sprinkles') o.geometry = geo.clone().rotateZ(i);
        anchor(m, o, x, y, look.id === 'donut' ? 0.9 : z, 0.01);
      }
    } else if (detail === 'leaf' || detail === 'crown') {
      const tall = detail === 'crown';
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * Math.PI * 2;
        const l = ball(tall ? 0.09 : 0.14, leaf, 1, tall ? 3.4 : 2, 0.35);
        const holder = new THREE.Group();
        l.position.y = tall ? 0.24 : 0.1;
        holder.add(l);
        holder.rotation.set(Math.sin(a) * (tall ? 0.55 : 1.2), 0, -Math.cos(a) * (tall ? 0.55 : 1.2));
        const top = new THREE.Group();
        top.add(holder);
        anchor(m, top, 0, 1, 0, -0.04, true);
      }
    } else if (detail === 'calyx') { // kelopak stroberi: daun hijau pipih melingkar + tangkai
      const green = solid('#2f9e3c', { roughness: 0.45, clearcoat: 0.4 });
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2 + 0.3;
        const l = ball(0.17, green, 1.5, 2.1, 0.13);
        l.position.y = 0.2;
        const holder = new THREE.Group();
        holder.add(l);
        holder.rotation.set(Math.sin(a) * 1.0, 0, -Math.cos(a) * 1.0);
        const top = new THREE.Group();
        top.add(holder);
        anchor(m, top, 0, 1, 0, -0.04, true);
      }
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.16, 10), green);
      stem.position.y = 0.1;
      const top = new THREE.Group();
      top.add(stem);
      anchor(m, top, 0, 1, 0, -0.02, true);
    } else if (detail === 'stem') { // apel bening: tangkai melengkung + daun
      const part = clearPart(look.color);
      const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [-0.03, 0.3, 0], [0.03, 0.5, 0], [0.12, 0.66, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      const top = new THREE.Group();
      top.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 20, 0.055, 10), part));
      const leafMesh = ball(0.3, part, 1, 0.38, 0.1);
      leafMesh.position.set(0.32, 0.42, 0);
      leafMesh.rotation.z = 0.45;
      top.add(leafMesh);
      anchor(m, top, 0, 1, 0, -0.1, true);
    } else if (detail === 'question') { // tanda tanya timbul di tutup kotak
      const mat = solid(look.color, { roughness: 0.5, clearcoat: 0.5 });
      const pts = [];
      for (let k = 0; k <= 12; k++) { const t = 150 - (k / 12) * 230; pts.push([Math.cos((t * Math.PI) / 180) * 0.21, 0.12 + Math.sin((t * Math.PI) / 180) * 0.22]); }
      pts.push([0, -0.12], [0, -0.2]);
      const mark = new THREE.Group();
      mark.add(stroke(pts, 0.07, mat));
      const dot = ball(0.085, mat, 1, 1, 0.8);
      dot.position.set(0, -0.36, 0);
      mark.add(dot);
      anchor(m, mark, 0, -0.18, 1, 0.01);
    } else if (detail === 'pit') {
      anchor(m, ball(0.34, solid('#7a4a26', { roughness: 0.3 }), 1, 1.05, 0.55), 0, -0.55, 0.85, -0.05);
    } else if (detail === 'beads') {
      const count = 90;
      const beads = new THREE.InstancedMesh(new THREE.SphereGeometry(0.115, 18, 14), solid('#ffffff', { emissiveIntensity: 0.2 }), count);
      const home = [];
      for (let i = 0; i < count; i++) {
        const y = 1 - (2 * (i + 0.5)) / count, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = 0.3 + 0.48 * ((i * 0.618) % 1);
        home.push(new THREE.Vector3(Math.cos(a) * r * d, y * d, Math.sin(a) * r * d));
        beads.setColorAt(i, new THREE.Color(['#ff5fa2', '#ffffff', '#35c6e8', '#ffe45a'][i % 4]));
      }
      m.beads = { mesh: beads, home };
      m.group.add(beads);
    }
  }

  // Gelembung udara dan glitter di dalam gel memberi kesan kedalaman.
  function addInclusions(m) {
    const count = 70;
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8),
      solid('#ffffff', { roughness: 0.02, metalness: 0.6, emissive: '#ffffff', emissiveIntensity: 0.25 }), count);
    const items = Array.from({ length: count }, (_, i) => {
      const y = 1 - (2 * (i + 0.5)) / count, r = Math.sqrt(1 - y * y), a = i * 2.39996, d = 0.2 + 0.45 * ((i * 0.618) % 1);
      return { at: new THREE.Vector3(Math.cos(a) * r * d, y * d, Math.sin(a) * r * d - 0.1), size: i % 9 ? 0.008 + 0.008 * ((i * 0.37) % 1) : 0.035 };
    });
    m.inclusions = { mesh, items };
    m.group.add(mesh);
  }

  function popit(look) {
    const group = new THREE.Group();
    const outline = new THREE.Shape();
    for (let i = 0; i <= 90; i++) {
      const a = (i / 90) * Math.PI * 2, r = shapeRadius(look.shape, a);
      outline[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, -Math.sin(a) * r);
    }
    const slab = new THREE.Mesh(
      new THREE.ExtrudeGeometry(outline, { depth: 0.14, bevelThickness: 0.07, bevelSize: 0.05, bevelSegments: 5 }),
      solid(look.color, { transmission: 0.55, thickness: 0.2, roughness: 0.25 }));
    slab.position.z = -0.14;
    group.add(slab);
    const domeGeo = new THREE.SphereGeometry(0.15, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2);
    const domes = popLayout(look.shape).map((d) => {
      const color = look.shape === 'icecream' ? HUES[d.row % 6] : look.shape === 'watermelon' && d.row >= 6 ? '#2fae4a' : look.color;
      const mesh = new THREE.Mesh(domeGeo, solid(color, { transmission: 0.6, thickness: 0.15, roughness: 0.1, side: THREE.DoubleSide }));
      mesh.position.set(d.x, -d.y, 0.08);
      group.add(mesh);
      return { mesh, x: d.x, y: -d.y, in: false, held: false, z: 1 };
    });
    return { group, domes, anchors: [], eyes: [], soft: null };
  }

  function disposeModel() {
    if (!model) return;
    scene.remove(model.group);
    model.group.traverse((o) => {
      o.geometry?.dispose();
      if (o.material && o.material !== ink && o.material !== white) { o.material.map?.dispose(); o.material.dispose(); }
    });
    model = null;
  }

  // Foto jadi sablon berwarna: lapisan bening di atas kaca, memakai geometri yang sama sehingga ikut penyok/meregang.
  function addPhoto(m, photo) {
    const geometry = m.mesh.geometry, p = geometry.attributes.position;
    let mx = 0.01, my = 0.01;
    for (let i = 0; i < p.count; i++) if (p.getZ(i) > 0) { mx = Math.max(mx, Math.abs(p.getX(i))); my = Math.max(my, Math.abs(p.getY(i))); }
    const k = Math.min(1, (0.85 * mx) / DECAL_EX, (0.85 * my) / DECAL_EY), ex = DECAL_EX * k, ey = DECAL_EY * k;
    const uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) {
      const front = p.getZ(i) > 0;
      uv[i * 2] = front ? (p.getX(i) / ex + 1) / 2 : -1;
      uv[i * 2 + 1] = front ? (p.getY(i) / ey + 1) / 2 : -1;
    }
    geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    const map = new THREE.CanvasTexture(photo);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    const print = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({
      map, transparent: true, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.08, opacity: 0.95,
      polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false,
    }));
    m.group.add(print);
  }

  function setLook(look) {
    disposeModel();
    if (look.detail === 'popit') model = popit(look);
    else {
      const geometry = bodyGeometry(look);
      const material = look.material === 'silicone' ? siliconeMaterial(look.color) : look.material === 'clear' ? clearMaterial(look.color) : glassMaterial(look.color);
      const mesh = new THREE.Mesh(geometry, material);
      const group = new THREE.Group();
      group.add(mesh);
      const soft = createSoft(Float32Array.from(geometry.attributes.position.array));
      if (look.id === 'gel-pink') { // susu-bening seperti benda aslinya
        Object.assign(mesh.material, { transmission: 0.86, roughness: 0.16, attenuationDistance: 240, emissiveIntensity: 0.24 });
      }
      model = { group, mesh, soft, anchors: [], eyes: [], beads: null, gel: !look.material && (['grape', 'pineapple', 'strawberry'].includes(look.shape) || look.detail === 'beads') };
      model.lobes = look.shape === 'gelball';
      if (look.photo) addPhoto(model, look.photo); // foto menggantikan wajah
      else addFace(model, look);
      addDetails(model, look);
      // Donat berlubang dan gel manik sudah punya isian sendiri.
      if (!look.material && look.id !== 'donut' && look.detail !== 'beads' && !['banana', 'carrot'].includes(look.shape)) addInclusions(model);
    }
    model.velocity = { x: 0, y: 0, px: null, py: null };
    scene.add(model.group);
  }

  const world = (p) => ({ x: p.x - w / 2, y: h / 2 - p.y });
  const up = new THREE.Vector3(0, 0, 1), normal = new THREE.Vector3(), matrix = new THREE.Matrix4();

  // input koordinat layar (px); mengembalikan { squish, pops }.
  function frame({ cx, cy, R, squeeze, axis, fingers, tap, dt, video }) {
    background(video);
    const at = world({ x: cx, y: cy });
    const local = fingers.map((f) => { const p = world(f); return { x: (p.x - at.x) / R, y: (p.y - at.y) / R }; });
    tips.forEach((t, i) => {
      t.visible = i < fingers.length && !tap;
      if (t.visible) { const p = world(fingers[i]); t.position.set(p.x, p.y, R * 1.2); t.scale.setScalar((dist - R * 1.2) / dist); }
    });

    const m = model;
    const g = m.group;
    g.position.set(at.x, at.y, 0);
    g.scale.setScalar(R);
    // Goyang saat digerakkan.
    const vel = m.velocity;
    if (vel.px !== null && dt > 0) {
      const k = 1 - Math.exp(-6 * dt);
      vel.x += ((at.x - vel.px) / dt / R - vel.x) * k;
      vel.y += ((at.y - vel.py) / dt / R - vel.y) * k;
    }
    vel.px = at.x;
    vel.py = at.y;
    const clamp = (v) => Math.max(-0.35, Math.min(0.35, v));
    g.rotation.set(clamp(-vel.y * 0.09), clamp(vel.x * 0.12) + Math.sin(performance.now() / 1400) * 0.12, clamp(-vel.x * 0.07));

    let pops = 0;
    if (m.domes) {
      for (const d of m.domes) {
        const touching = local.some((f) => Math.hypot(f.x - d.x, f.y - d.y) < 0.19);
        if (touching && !d.held) { d.in = !d.in; pops++; }
        d.held = touching;
        d.z += ((d.in ? -0.8 : 1) - d.z) * (1 - Math.exp(-30 * dt));
        d.mesh.scale.z = d.z;
      }
      g.scale.set(R * (1 - 0.08 * squeeze), R * (1 + 0.05 * squeeze), R);
    } else {
      const geometry = m.mesh.geometry;
      const position = geometry.attributes.position;
      // Gel cair kembali hampir seketika (terukur di rekaman); yang lain slow-rise 5 dtk.
      // Diam & sudah pulih: jaring tidak berubah, lewati deformasi + normal (hemat baterai/CPU).
      const rest = !squeeze && !fingers.length && m.soft.s === 0 && m.soft.squish < 1e-4 && m.settled;
      m.settled = !squeeze && !fingers.length;
      if (!rest) {
        deform(m.soft, { squeeze, axis: -axis, fingers: local, gel: m.gel, lobes: m.lobes, recover: m.lobes ? 0.3 : undefined }, dt, position.array);
        position.needsUpdate = true;
        geometry.computeVertexNormals();
      }
      for (const a of rest ? [] : m.anchors) {
        normal.fromBufferAttribute(geometry.attributes.normal, a.index);
        a.object.position.fromBufferAttribute(position, a.index).addScaledVector(normal, a.lift);
        if (!a.upright) a.object.quaternion.setFromUnitVectors(up, normal);
      }
      const squished = m.soft.squish > 0.55;
      for (const e of m.eyes) { e.open.visible = !squished; e.shut.visible = squished; }
      for (const inner of [m.inclusions]) {
        if (!inner) continue;
        const s = m.soft.squish, c = Math.cos(-axis), sn = Math.sin(-axis);
        inner.items.forEach(({ at, size }, i) => {
          const u = (at.x * c + at.y * sn) * (1 - 0.4 * s), v = (-at.x * sn + at.y * c) * (1 + 0.35 * s);
          matrix.makeScale(size, size, size).setPosition(u * c - v * sn, u * sn + v * c, at.z);
          inner.mesh.setMatrixAt(i, matrix);
        });
        inner.mesh.instanceMatrix.needsUpdate = true;
      }
      if (m.beads) {
        const s = m.soft.squish, c = Math.cos(-axis), sn = Math.sin(-axis);
        m.beads.home.forEach((p, i) => {
          const u = (p.x * c + p.y * sn) * (1 - 0.4 * s), v = (-p.x * sn + p.y * c) * (1 + 0.4 * s);
          m.beads.mesh.setMatrixAt(i, matrix.makeTranslation(u * c - v * sn, u * sn + v * c, p.z));
        });
        m.beads.mesh.instanceMatrix.needsUpdate = true;
      }
    }
    renderer.render(scene, camera);
    return { squish: m.soft?.squish ?? squeeze, pops };
  }

  return { resize, setLook, frame };
}
