// Logo 1: voorkant een 1, achterkant een play. De omtrek hangt af van de draaihoek,
// dus op elk moment is het een gesloten, massief object met echte afgeronde randen.
import * as THREE from 'three';

export const ONE = [[.5, -1], [.5, 1], [.02, 1], [-.56, .56], [-.56, .06], [-.14, .38], [-.14, -1]];
// Play staat gespiegeld (punt naar links), want je ziet hem van achteren. De vlag van de 1 groeit uit tot de punt.
const BASE = .68, H = .99, TIP = -1.03, on = f => [TIP + (BASE - TIP) * f, -H * f];
const PLAY = [[BASE, -H], [BASE, H], [(BASE + TIP) / 2, H / 2], [TIP, 0], on(.32), on(.47), on(.64)];
const ARC = 12, BEVEL = 10, N = ONE.length * (ARC + 1);
const mix = (a, b, t) => a + (b - a) * t;
const smoother = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };

// Punten plus exacte normalen van de omtrek, met afgeronde hoeken
export function outline(m) {
  const V = ONE.map((p, i) => [mix(p[0], PLAY[i][0], m), mix(p[1], PLAY[i][1], m)]), R = mix(.085, .17, m), out = [];
  V.forEach((v, i) => {
    const a = V[(i + V.length - 1) % V.length], b = V[(i + 1) % V.length];
    const l1 = Math.hypot(v[0] - a[0], v[1] - a[1]), l2 = Math.hypot(b[0] - v[0], b[1] - v[1]);
    const d1 = [(v[0] - a[0]) / l1, (v[1] - a[1]) / l1], d2 = [(b[0] - v[0]) / l2, (b[1] - v[1]) / l2];
    const th = Math.atan2(d1[0] * d2[1] - d1[1] * d2[0], d1[0] * d2[0] + d1[1] * d2[1]), tan = Math.tan(Math.abs(th) / 2);
    const t = Math.min(R * tan, .47 * Math.min(l1, l2)), r = tan > 1e-5 ? t / tan : 0, s = Math.sign(th) || 1;
    const n1 = [d1[1], -d1[0]], c = [v[0] - d1[0] * t - n1[0] * r * s, v[1] - d1[1] * t - n1[1] * r * s];
    for (let k = 0; k <= ARC; k++) {
      const q = th * k / ARC, n = [n1[0] * Math.cos(q) - n1[1] * Math.sin(q), n1[0] * Math.sin(q) + n1[1] * Math.cos(q)];
      out.push([c[0] + n[0] * r * s, c[1] + n[1] * r * s, n[0], n[1]]);
    }
  });
  return out;
}

export const svgPath = (m, sx = 1) => 'M' + outline(m).map(([x, y]) => `${(50 + x * sx * 46).toFixed(1)} ${(50 - y * 46).toFixed(1)}`).join('L') + 'Z';

export class OnePlayGeometry extends THREE.BufferGeometry {
  constructor() {
    super();
    const rings = 2 * (BEVEL + 1), count = N * rings + 2 * N;
    this.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(count * 3), 3).setUsage(THREE.DynamicDrawUsage));
    this.side = [];
    for (let r = 0; r < rings - 1; r++) for (let i = 0; i < N; i++) { const j = (i + 1) % N, a = r * N + i, b = r * N + j, c = a + N, d = b + N; this.side.push(a, b, d, a, d, c); }
    this.setIndex(new THREE.BufferAttribute(new Uint16Array(this.side.length + 6 * N), 1).setUsage(THREE.DynamicDrawUsage));
    this.index.array.set(this.side); this.m = -1; this.morph(0);
    this.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1.6);
  }
  morph(m) {
    if (Math.abs(m - this.m) < 1e-4) return; this.m = m;
    const P = this.attributes.position, Q = this.attributes.normal, o = this.points = outline(m), h = this.h = mix(.27, .25, m), b = .07, rings = 2 * (BEVEL + 1);
    let k = 0; const put = (x, y, z, nx, ny, nz) => { P.setXYZ(k, x, y, z); Q.setXYZ(k++, nx, ny, nz); };
    for (let r = 0; r < rings; r++) {
      const back = r <= BEVEL, f = (back ? 1 - r / BEVEL : (r - BEVEL - 1) / BEVEL) * Math.PI / 2, s = back ? -1 : 1, inn = b * (1 - Math.cos(f)), z = s * (h - b + b * Math.sin(f));
      for (const [x, y, nx, ny] of o) put(x - nx * inn, y - ny * inn, z, nx * Math.cos(f), ny * Math.cos(f), s * Math.sin(f));
    }
    const cap = o.map(([x, y, nx, ny]) => new THREE.Vector2(x - nx * b, y - ny * b));
    for (const s of [1, -1]) for (const c of cap) put(c.x, c.y, s * h, 0, 0, s);
    const I = this.index.array, f0 = N * rings; let w = this.side.length;
    for (const [x, y, z] of THREE.ShapeUtils.triangulateShape(cap, [])) { I[w++] = f0 + x; I[w++] = f0 + y; I[w++] = f0 + z; I[w++] = f0 + N + x; I[w++] = f0 + N + z; I[w++] = f0 + N + y; }
    this.setDrawRange(0, w); P.needsUpdate = Q.needsUpdate = this.index.needsUpdate = true;
  }
  // Hoek -> vorm. Rond de 1 en rond play blijft de vorm lang zuiver, de overgang zit in de zwaai.
  angle(a) { this.morph(smoother(((1 - Math.cos(a)) / 2 - .22) / .56)); }
}
export const PLAY_IN = (() => { const e = Math.hypot(BASE - TIP, H), r = 2 * H * (BASE - TIP) / 2 / (H + e); return { x: BASE - r, r }; })();
export { smoother };
