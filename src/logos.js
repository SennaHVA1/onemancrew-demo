// De drie logo's als echte 3D-modellen. Elk model is ongeveer 2 hoog, met het midden op 0.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

import { ONE, FACE, PLAY_IN, onePlayGeometry, oneOutline, playOutline, svgPath, smoother } from './one-play.js';
export const NAMES = { a: '1 wordt play', b: 'De lens', c: 'Het mannetje' };

// Platte versies, zelfde vormen
const oneHole = 'M' + ONE.map(([x, y]) => `${(51 + x * 24).toFixed(1)} ${(50 - y * 25).toFixed(1)}`).join('L') + 'Z';
export const MARKS = {
  a: `<svg viewBox="0 0 100 100" aria-hidden="true"><g class="m-one"><path fill="currentColor" d="${svgPath(oneOutline())}"/></g><g class="m-play"><path fill="currentColor" d="${svgPath(playOutline().map(([z, y]) => [-z, y]))}"/></g></svg>`,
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


export function createLogo(kind, env) {
  const group = new THREE.Group(), inner = new THREE.Group();
  group.add(inner);
  const paper = new THREE.MeshPhysicalMaterial({ color: 0xdde1d8, roughness: .38, clearcoat: .5, clearcoatRoughness: .25, envMap: env, envMapIntensity: .4 });
  const dark = new THREE.MeshPhysicalMaterial({ color: 0x131110, roughness: .32, metalness: .5, clearcoat: .7, envMap: env, envMapIntensity: .9 });
  const glass = new THREE.MeshPhysicalMaterial({ color: 0x120d0a, roughness: .04, metalness: .2, clearcoat: 1, envMap: env, envMapIntensity: 2.2 });
  const add = (geo, mat, parent = inner, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
  };
  let update = () => {}, portal;

  if (kind === 'a') {
    const mat = new THREE.MeshPhysicalMaterial({ color: 0xd9d6d0, roughness: .3, clearcoat: 1, clearcoatRoughness: .12, envMap: env, envMapIntensity: .75 });
    add(onePlayGeometry(), mat).castShadow = false;
    // De schaduw komt van een onzichtbare 1 die niet meedraait: ook als play blijft de schaduw een 1.
    add(new THREE.ExtrudeGeometry(new THREE.Shape(oneOutline().map(p => new THREE.Vector2(...p))), { depth: .05, bevelEnabled: false }), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), group, 0, 0, -.3);
    portal = { type: 'poly', pts: playOutline().map(([z, y]) => new THREE.Vector3(FACE, y, z)), c: new THREE.Vector3(FACE, 0, PLAY_IN.z), e: new THREE.Vector3(FACE, PLAY_IN.r, PLAY_IN.z) };
    // In rust draait hij af en toe zelf naar play en terug. turn (scroll) en deze beweging lopen vloeiend in elkaar over.
    update = ({ t, turn = 0, px = 0, py = 0, drag = 0, face = 0, tease = true, free = false }) => {
      const c = t % 9, k = tease ? smoother((c - 3) / 1.7) - smoother((c - 6.4) / 1.7) : 0, q = turn + (1 - turn) * k, sway = (1 - turn) * (px * .22 + Math.sin(t * .7) * .07 - .26 * (1 - k) + .08 * k);
      // Een kwartslag: van het vlak met de 1 naar het vlak met de play
      const a = free ? drag : drag - q * Math.PI / 2 + sway; // free: precies de hoek die je sleept
      inner.rotation.set(free ? 0 : (1 - turn) * -py * .1, a + face * (1 - turn), 0); return a;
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
    update = ({ t, turn = 0, px = 0, py = 0, drag = 0, active = false, dt = 1 / 60 }) => {
      // In rust wijst de lens naar links: samen met het lijf vormt dat een 1.
      const ty = active ? px * 1.15 - .15 : -1.1 + Math.sin(t * .7) * .12, tp = active ? -py * .45 : Math.sin(t * 1.1) * .05;
      const f = 1 - Math.exp(-6 * dt); yaw += (ty - yaw) * f; pitch += (tp - pitch) * f;
      inner.rotation.y = drag; head.rotation.order = 'YXZ';
      head.rotation.y = yaw * (1 - turn); head.rotation.x = pitch * (1 - turn);
      reels.forEach((g, i) => g.rotation.x = t * (i ? 1.3 : 1));
      rec.visible = t % 1.2 < .75;
    };
  }
  return { group, inner, portal, update };
}
