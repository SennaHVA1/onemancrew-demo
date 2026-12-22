// De drie logo's als echte 3D-modellen. Elk model is ongeveer 2 hoog, met het midden op 0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const ONE = [[.46, -1], [.46, 1], [-.02, 1], [-.64, .52], [-.64, 0], [-.18, .34], [-.18, -1]];
const TRI_D = 1.74; // diepte: van opzij een gelijkzijdige driehoek
export const NAMES = { a: '1 wordt play', b: 'De lens', c: 'Het mannetje' };

// Platte versies, zelfde vormen
const pts = a => a.map(([x, y]) => `${(50 + x * 44).toFixed(1)},${(50 - y * 44).toFixed(1)}`).join(' ');
const oneHole = 'M' + ONE.map(([x, y]) => `${(51 + x * 24).toFixed(1)} ${(50 - y * 25).toFixed(1)}`).join('L') + 'Z';
export const MARKS = {
  a: `<svg viewBox="0 0 100 100" aria-hidden="true"><g class="m-one"><polygon fill="currentColor" points="${pts([[.46, 0], [.46, 1], [-.02, 1], [-.64, .52], [-.64, 0], [-.18, .34], [-.18, 0]])}"/><polygon fill="currentColor" opacity=".62" points="${pts([[.46, 0], [.46, -1], [-.18, -1], [-.18, 0]])}"/></g><g class="m-play"><polygon fill="currentColor" points="14,6 90,50 14,50"/><polygon fill="currentColor" opacity=".62" points="14,94 90,50 14,50"/></g></svg>`,
  b: `<svg viewBox="0 0 100 100" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M50 3a47 47 0 1 0 0 94a47 47 0 1 0 0-94ZM50 11a39 39 0 1 1 0 78a39 39 0 1 1 0-78Z"/><path fill="currentColor" fill-rule="evenodd" d="M50 16a34 34 0 1 0 0 68a34 34 0 1 0 0-68Z${oneHole}"/></svg>`,
  c: `<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="currentColor"><circle cx="47" cy="13" r="10"/><circle cx="68" cy="11" r="8"/><rect x="36" y="23" width="42" height="26"/><polygon points="33,29 33,43 14,51 14,21"/><rect x="45" y="52" width="24" height="33"/><rect x="31" y="85" width="52" height="11"/></g></svg>`
};

export function makeEnv(renderer) {
  const p = new THREE.PMREMGenerator(renderer);
  const t = p.fromScene(new RoomEnvironment(), .04).texture;
  p.dispose();
  return t;
}

const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };

function chiselOne() {
  // Voorvlak ligt op z = d * (1 - |y|): van voren een 1, van opzij precies een driehoek.
  const d = TRI_D, z = y => -d / 2 + d * (1 - Math.abs(y)), v = [], col = [];
  let tone = 1; const tri = (...p) => p.forEach(q => { v.push(...q); col.push(tone, tone, tone); });
  const up = [[.46, 0], [.46, 1], [-.02, 1], [-.64, .52], [-.64, 0], [-.18, .34], [-.18, 0]];
  const low = [[-.18, -1], [.46, -1], [.46, 0], [-.18, 0]];
  for (const poly of [up, low]) {
    tone = poly === low ? .5 : 1; // zelfde tweekleur als het platte logo
    const c = poly.map(q => new THREE.Vector2(...q));
    if (THREE.ShapeUtils.isClockWise(c)) c.reverse();
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(c, [])) {
      const [A, B, C] = [c[i], c[j], c[k]];
      tri([A.x, A.y, z(A.y)], [B.x, B.y, z(B.y)], [C.x, C.y, z(C.y)]);
      tri([A.x, A.y, -d / 2], [C.x, C.y, -d / 2], [B.x, B.y, -d / 2]);
    }
  }
  const o = [[.46, -1], [.46, 0], [.46, 1], [-.02, 1], [-.64, .52], [-.64, 0], [-.18, .34], [-.18, 0], [-.18, -1]];
  tone = .82;
  o.forEach((a, i) => {
    const b = o[(i + 1) % o.length];
    const a0 = [a[0], a[1], -d / 2], b0 = [b[0], b[1], -d / 2], a1 = [a[0], a[1], z(a[1])], b1 = [b[0], b[1], z(b[1])];
    tri(a0, b0, b1); tri(a0, b1, a1);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

export function createLogo(kind, env) {
  const group = new THREE.Group(), inner = new THREE.Group();
  group.add(inner);
  const paper = new THREE.MeshPhysicalMaterial({ color: 0xdde1d8, roughness: .38, clearcoat: .5, clearcoatRoughness: .25, envMap: env, envMapIntensity: .4, side: kind === 'a' ? THREE.DoubleSide : THREE.FrontSide });
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x101310, roughness: .32, metalness: .5, clearcoat: .7, envMap: env, envMapIntensity: .9 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x07140c, roughness: .04, metalness: .2, clearcoat: 1, envMap: env, envMapIntensity: 2.2 });
  const add = (geo, mat, parent = inner, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
  };
  let update = () => {}, portal;

  if (kind === 'a') {
    paper.vertexColors = true; add(chiselOne(), paper).castShadow = false;
    // De schaduw komt van een dunne, onzichtbare 1 die niet meedraait: ook als play blijft de schaduw een 1.
    add(new THREE.ExtrudeGeometry(new THREE.Shape(ONE.map(p => new THREE.Vector2(...p))), { depth: .06, bevelEnabled: false }), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), group, 0, 0, -.5);
    portal = { type: 'tri', pts: [[-.18, 1, -TRI_D / 2], [-.18, 0, TRI_D / 2], [-.18, -1, -TRI_D / 2]].map(p => new THREE.Vector3(...p)) };
    // turn: 0 = de 1, 1 = play
    // In rust draait hij af en toe zelf even naar play en terug, zodat je de truc ontdekt.
    update = ({ t, turn = 0, px = 0, drag = 0, face = 0, tease = true }) => {
      const c = t % 8, k = tease ? smooth(3.4, 4.4, c) - smooth(5.6, 6.6, c) : 0, q = turn + (1 - turn) * k;
      inner.rotation.y = drag + (1 - q) * (face + px * .16 + Math.sin(t * .6) * .05) + q * (Math.PI / 2 + face * (1 - turn));
      inner.scale.x = 1 - turn * .7; // dunner, zodat de driehoek in perspectief strak blijft
    };
  }

  if (kind === 'b') {
    const L = [[.76, .36], [.8, .42], [.95, .42], [1, .37], [1, .12], [.95, .09], [.95, -.2], [1, -.23], [1, -.4], [.9, -.46], [.7, -.46], [.7, .1], [.76, .16], [.76, .36]].map(p => new THREE.Vector2(...p));
    const barrel = add(new THREE.LatheGeometry(L, 96), paper);
    paper.side = THREE.DoubleSide; barrel.rotation.x = Math.PI / 2;
    const n = 64, ribs = new THREE.InstancedMesh(new THREE.BoxGeometry(.045, .05, .27), dark, n), o = new THREE.Object3D();
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.position.set(Math.cos(a) * .965, Math.sin(a) * .965, -.055); o.rotation.z = a + Math.PI / 2; o.updateMatrix(); ribs.setMatrixAt(i, o.matrix); }
    inner.add(ribs);
    const plate = new THREE.Shape().absarc(0, 0, .765, 0, Math.PI * 2);
    plate.holes.push(new THREE.Path(ONE.map(([x, y]) => new THREE.Vector2(x * .5 + .03, y * .53))));
    add(new THREE.ExtrudeGeometry(plate, { depth: .05, bevelEnabled: false, curveSegments: 64 }), dark, inner, 0, 0, .16);
    const iris = new THREE.ShaderMaterial({
      uniforms: { r: { value: 0 } },
      vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 p;uniform float r;void main(){float m=-9.,id=0.;for(int i=0;i<7;i++){float a=float(i)*.8976+r*1.4;float d=dot(p,vec2(cos(a),sin(a)));if(d>m){m=d;id=float(i);}}
        float open=smoothstep(r+.006,r-.006,m);vec3 blade=vec3(.05,.065,.055)*(1.+.35*mod(id,2.))+smoothstep(.03,.0,m-r)*.12;gl_FragColor=vec4(mix(blade,vec3(.96,.98,.93),open),1.);}`
    });
    add(new THREE.CircleGeometry(.74, 64), iris, inner, 0, 0, .1).castShadow = false;
    add(new THREE.CircleGeometry(.95, 48), dark, inner, 0, 0, -.45).rotation.y = Math.PI;
    portal = { type: 'circle', c: new THREE.Vector3(0, 0, .3), e: new THREE.Vector3(0, .76, .3) };
    update = ({ t, turn = 0, px = 0, py = 0, drag = 0 }) => {
      inner.rotation.y = drag + (1 - turn) * (-.38 + px * .4 + Math.sin(t * .5) * .06); inner.rotation.x = (1 - turn) * -py * .2;
      iris.uniforms.r.value = Math.max(turn * .8, smooth(.6, 1.8, t) * (.6 + Math.sin(t * .8) * .16));
    };
  }

  if (kind === 'c') {
    add(new RoundedBoxGeometry(1.04, .24, .72, 4, .05), paper, inner, .06, -.88);
    add(new RoundedBoxGeometry(.5, 1.2, .46, 4, .05), paper, inner, .1, -.2);
    add(new THREE.CylinderGeometry(.15, .15, .14, 32), dark, inner, .1, .44);
    const head = new THREE.Group(); head.position.set(.1, .72, 0); inner.add(head);
    add(new RoundedBoxGeometry(.5, .46, .8, 4, .05), paper, head);
    const cyl = (r1, r2, h, z, mat, y = 0) => { const m = add(new THREE.CylinderGeometry(r1, r2, h, 48), mat, head, 0, y, z); m.rotation.x = Math.PI / 2; return m; };
    cyl(.17, .17, .2, .48, dark); cyl(.27, .19, .24, .67, paper); cyl(.225, .225, .03, .785, glass);
    const reels = [[.26, -.24], [.21, .23]].map(([r, z]) => {
      const g = new THREE.Group(); g.position.set(0, .2 + r, z); head.add(g);
      const m = add(new THREE.CylinderGeometry(r, r, .16, 40), paper, g); m.rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, h = add(new THREE.CylinderGeometry(r * .2, r * .2, .012, 20), dark, g, s * .082, Math.cos(a) * r * .58, Math.sin(a) * r * .58); h.rotation.z = Math.PI / 2; }
      return g;
    });
    const rec = add(new THREE.SphereGeometry(.03, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff3b24 }), head, .17, .15, .41);
    portal = { type: 'circle', c: new THREE.Vector3(0, 0, .8), e: new THREE.Vector3(0, .225, .8), node: head };
    let yaw = -1.1, pitch = 0;
    update = ({ t, turn = 0, px = 0, py = 0, drag = 0, active = false }) => {
      // In rust wijst de lens naar links: samen met het lijf vormt dat een 1.
      const ty = active ? px * 1.15 - .15 : -1.1 + Math.sin(t * .7) * .12, tp = active ? -py * .45 : Math.sin(t * 1.1) * .05;
      yaw += (ty - yaw) * .09; pitch += (tp - pitch) * .09;
      inner.rotation.y = drag; head.rotation.order = 'YXZ';
      head.rotation.y = yaw * (1 - turn); head.rotation.x = pitch * (1 - turn);
      reels.forEach((g, i) => g.rotation.x = t * (i ? 1.3 : 1));
      rec.visible = t % 1.2 < .75;
    };
  }
  return { group, inner, portal, update };
}
