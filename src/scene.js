// Schaduwtheater: je ziet alleen het logo, maar onzichtbare crewleden werpen echte schaduwen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createLogo, makeEnv } from './logos.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const plain = g => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); return g; };
function limb(a, b, r1, r2 = r1) {
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r1, d.length(), 14);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1), d.clone().normalize()));
  g.translate(...a.clone().add(b).multiplyScalar(.5));
  return [g, new THREE.SphereGeometry(r1, 12, 10).translate(...a), new THREE.SphereGeometry(r2, 12, 10).translate(...b)].map(plain);
}
const box = (w, h, d, x, y, z = 0, rz = 0) => plain(new THREE.BoxGeometry(w, h, d).rotateZ(rz).translate(x, y, z));
const ball = (r, x, y, sx = 1, sy = 1) => plain(new THREE.SphereGeometry(r, 20, 16).scale(sx, sy, 1).translate(x, y, 0));

// f = kijkrichting (1 rechts, -1 links); poses zijn in profiel, dat leest het best als silhouet
function person({ f = 1, lean = 0, handA, elbowA, handB, elbowB, feet = [-.17, .2], cap = false, bun = false }) {
  const hip = V(0, .95), sh = V(lean * f, 1.46), hd = V((lean + .035) * f, 1.71), g = [];
  g.push(...limb(hip, sh, .125, .13), ...limb(V(-.05, .95), V(sh.x - .09, 1.42), .1, .1), ...limb(V(.05, .95), V(sh.x + .09, 1.42), .1, .1));
  g.push(...limb(sh, hd, .055), ball(.115, hd.x, hd.y + .01, .92, 1.16), ball(.03, hd.x + .105 * f, hd.y - .015));
  feet.forEach((x, i) => {
    const foot = V(x * f, .07), knee = V((x * .5 + .05) * f, .51);
    g.push(...limb(V(i ? .04 : -.04, .93), knee, .1, .07), ...limb(knee, foot, .068, .045), ...limb(foot, V(foot.x + .16 * f, .04), .045, .035));
  });
  for (const [e, h] of [[elbowA, handA], [elbowB, handB]]) if (h) g.push(...limb(V(sh.x, 1.43), e, .062, .05), ...limb(e, h, .048, .036), ball(.05, h.x, h.y));
  if (cap) g.push(ball(.122, hd.x, hd.y + .06, 1, .85), box(.17, .025, .12, hd.x + .14 * f, hd.y + .05, 0, -.12 * f));
  if (bun) g.push(ball(.07, hd.x - .1 * f, hd.y + .1));
  return g;
}

function crew() {
  const mat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  const make = parts => { const m = new THREE.Mesh(mergeGeometries(parts), mat); m.castShadow = true; m.frustumCulled = false; return m; };
  const wrap = (x, z, ...ms) => { const g = new THREE.Group(); g.userData = { x, z }; g.add(...ms); return g; };

  const boom = make([...limb(V(-.62, 1.8), V(2.05, 2.42), .014, .01), ...limb(V(1.93, 2.36), V(2.33, 2.22), .075, .075)]);
  const sound = wrap(-3.55, -.2, make([...person({ f: 1, elbowA: V(-.24, 1.72), handA: V(-.2, 1.9), elbowB: V(.3, 1.72), handB: V(.34, 2.02), feet: [-.24, .24] }), ball(.075, -.02, 1.72, .7, 1.1), box(.24, .2, .16, .17, 1.08)]), boom);

  const cam = wrap(-1.35, -.3, make([
    ...person({ f: 1, lean: .1, elbowA: V(.24, 1.2), handA: V(.5, 1.36), elbowB: V(.3, 1.28), handB: V(.62, 1.5), feet: [-.26, .12], bun: false }),
    box(.42, .25, .2, .74, 1.63), box(.2, .16, .18, .47, 1.66), box(.32, .035, .06, .72, 1.83), box(.03, .09, .05, .59, 1.79), box(.03, .09, .05, .86, 1.79),
    ...limb(V(.95, 1.63), V(1.14, 1.63), .075, .085), box(.09, .27, .26, 1.2, 1.63), box(.13, .015, .26, 1.27, 1.79, 0, .5), box(.03, .13, .1, .42, 1.8, 0, .2),
    box(.2, .09, .14, .76, 1.46), ...limb(V(.76, 1.42), V(.76, 1.12), .035), ...limb(V(.76, 1.3), V(.4, .02), .024, .016), ...limb(V(.76, 1.3), V(1.14, .02), .024, .016), ...limb(V(.76, 1.3), V(.8, .02), .024, .016), ...limb(V(.68, 1.46), V(.5, 1.36), .014)
  ]));

  const horn = plain(new THREE.CylinderGeometry(.045, .19, .42, 24).rotateZ(-Math.PI / 2 - .12).translate(-.46, 1.7, 0));
  const director = wrap(3.35, -.3, make([...person({ f: -1, elbowA: V(-.2, 1.38), handA: V(-.3, 1.62), elbowB: V(.27, 1.24), handB: V(.13, 1.02), cap: true }), horn]));

  const light = wrap(4.75, -.7, make([
    box(.1, .92, .8, -.32, 2.25, 0, .22), ...limb(V(-.3, 2.62), V(.05, 2.18), .02), ...limb(V(-.24, 1.86), V(.05, 2.14), .02), box(.26, .2, .2, .1, 2.17, 0, .22),
    plain(new THREE.CylinderGeometry(.4, .1, .32, 4, 1).rotateY(Math.PI / 4).rotateZ(Math.PI / 2 + .22).translate(-.14, 2.22, 0)),
    ...limb(V(.1, 2.1), V(.1, .5), .024), ...limb(V(.1, .62), V(-.34, .02), .018), ...limb(V(.1, .62), V(.52, .02), .018), ...limb(V(.1, .7), V(.14, .02), .018)
  ]));

  const rot = [-.4, .4].map(x => { const m = make([box(.4, .014, .05, 0, 0)]); m.position.set(x, .1, 0); return m; });
  const drone = wrap(-.1, -.2, make([ball(.15, 0, 0, 1.25, .5), ...limb(V(-.4, .06), V(.4, .06), .022), box(.05, .1, .05, -.4, .06), box(.05, .1, .05, .4, .06), ball(.065, .05, -.11), ...limb(V(-.12, -.04), V(-.2, -.19), .011), ...limb(V(.12, -.04), V(.2, -.19), .011), ...limb(V(-.28, -.19), V(-.1, -.19), .011), ...limb(V(.1, -.19), V(.28, -.19), .011)]), ...rot);
  return { all: [sound, cam, director, light, drone], boom, rot, drone, sound, cam, director, light };
}

export class ShadowStage {
  constructor(canvas, kind) {
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.small = matchMedia('(max-width: 767px)').matches;
    r.setPixelRatio(Math.min(devicePixelRatio, this.small ? 1.5 : 1.75));
    r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0x2a1206);
    this.camera = new THREE.PerspectiveCamera(32, 1, .1, 60);
    this.env = makeEnv(r);

    // Limbo: vloer die in de wand overloopt
    const prof = [V(0, 0, 9)]; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI / 2; prof.push(V(0, .9 - Math.cos(a) * .9, -2.1 - Math.sin(a) * .9)); } prof.push(V(0, 14, -3));
    const pos = [], idx = [];
    prof.forEach((p, i) => { pos.push(-16, p.y, p.z, 16, p.y, p.z); if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    const wall = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0xd07335, roughness: 1, toneMapped: false, side: THREE.DoubleSide })); wall.receiveShadow = true; s.add(wall);

    s.add(new THREE.HemisphereLight(0xffffff, 0xd07335, .5));
    const l = this.light = new THREE.SpotLight(0xffffff, 150, 0, .82, .6, 1.75);
    l.castShadow = true; l.shadow.mapSize.set(2048, 2048); l.shadow.camera.near = 1; l.shadow.camera.far = 22; l.shadow.bias = -.0006; l.shadow.normalBias = .02; l.shadow.radius = 3;
    s.add(l, l.target);
    this.crew = crew(); s.add(...this.crew.all);
    this.p = 0; this.mouse = { x: 0, y: 0 }; this.lp = { x: 0, y: 0 }; this.t0 = performance.now(); this.active = false;
    this.setLogo(kind); this.resize();
  }
  setLogo(kind) {
    this.kind = kind;
    if (this.logo) { this.scene.remove(this.logo.group); this.logo.group.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }
    this.logo = createLogo(kind, this.env); this.logo.group.traverse(o => o.material?.isMeshPhysicalMaterial && !o.material.userData.dim && (o.material.userData.dim = true, o.material.color.multiplyScalar(.52))); // de spot is fel, zo blijven de randen zichtbaar
    this.scene.add(this.logo.group); this.logoT = performance.now();
  }
  resize() {
    const el = this.renderer.domElement, w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight;
    this.w = w; this.h = h; this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h; this.tall = w / h < .9; this.camera.updateProjectionMatrix();
  }
  // Geeft de contour van het logo in schermpixels terug, voor de overgang naar de showreel
  outline() {
    const { portal, inner } = this.logo, node = portal.node || inner; node.updateWorldMatrix(true, false);
    const px = v => { v = v.clone().applyMatrix4(node.matrixWorld).project(this.camera); return [(v.x + 1) / 2 * this.w, (1 - v.y) / 2 * this.h]; };
    const c = px(portal.c), e = px(portal.e); return { type: portal.type, c, r: Math.hypot(c[0] - e[0], c[1] - e[1]), pts: portal.type === 'poly' ? portal.pts.map(px) : null };
  }
  render(still = false) {
    const now = performance.now(), dt = Math.min(.05, (now - (this.prev || now)) / 1000); this.prev = now;
    const follow = still ? 1 : 1 - Math.exp(-4.5 * dt); // zelfde snelheid op 60 en 240 Hz
    const t = still ? 6 : (now - this.t0) / 1000, p = this.p, ss = THREE.MathUtils.smoothstep, L = THREE.MathUtils.lerp;
    // Zolang niemand beweegt, loopt de lamp zelf rustig heen en weer
    const auto = { x: still ? -.35 : Math.sin(t * .45 - .6) * .6, y: still ? .1 : Math.sin(t * .31) * .3 }, target = this.active ? this.mouse : auto;
    this.lp.x += (target.x - this.lp.x) * follow; this.lp.y += (target.y - this.lp.y) * follow;
    const kind = this.kind, tall = this.tall, turn = THREE.MathUtils.smootherstep(p, .02, .38), spread = tall ? .5 : 1;

    this.camera.position.set(L(this.lp.x * .25, 0, turn), 1.95, tall ? 14.5 : 9.6); this.camera.lookAt(0, tall ? 1.55 : 1.95, -1);
    this.light.position.set(this.lp.x * 4.2 * (tall ? .5 : 1), 2.1 + this.lp.y * 1.5, tall ? 7 : 5.6);
    this.light.target.position.set(this.lp.x * -.6, 1.9, -3);
    this.light.intensity = (tall ? 190 : 132) * (still ? 1 : ss(t, .1, .9));

    const pop = still ? 1 : 1 - Math.pow(1 - Math.min(1, (now - this.logoT) / 900), 4);
    const lx = tall ? .1 : Math.min(1.75, this.camera.aspect * .95);
    this.logo.group.position.set(L(lx, 0, turn), L(1.16, 1.95, turn), kind === "a" ? .1 : .9);
    this.logo.group.scale.setScalar(1.12 * (.6 + .4 * pop));
    this.logo.update({ t: (now - this.logoT) / 1000 + (still ? 6 : 0), turn, px: this.lp.x, py: this.lp.y, active: this.active, face: -lx / 9.4, tease: !still, dt });

    // De crew stapt een voor een het licht in, en weer uit bij het scrollen
    const c = this.crew;
    c.all.forEach((g, i) => {
      const inn = still ? 1 : 1 - Math.pow(1 - THREE.MathUtils.clamp((t - 1.1 - i * .28) / 1.3, 0, 1), 3), out = ss(p, .05, .34), side = g.userData.x < 0 ? -1 : 1;
      g.position.set(g.userData.x * spread + side * ((1 - inn) * 7 + out * 7), 0, g.userData.z);
    });
    c.drone.position.x = (1.5 + Math.sin(t * .5) * .35) * spread; c.drone.position.y = 3.05 + Math.sin(t * 1.3) * .06 + (still ? 0 : (1 - ss(t, 2, 3.4)) * 3) + ss(p, .05, .34) * 3;
    c.drone.rotation.z = Math.cos(t * .5) * -.09; c.rot.forEach((m, i) => m.rotation.y = t * 31 * (i ? 1 : -1));
    c.boom.rotation.z = Math.sin(t * .8) * .018; c.director.rotation.z = Math.sin(t * 1.7) * .012; c.cam.rotation.y = Math.sin(t * .4) * .1;
    this.renderer.render(this.scene, this.camera);
  }
}
