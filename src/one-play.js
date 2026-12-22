// Logo 1: één star object, de doorsnede van een geëxtrudeerde 1 en een geëxtrudeerde driehoek.
// Voorvlak (z = +) is een vlakke 1, rechter zijvlak (x = +) is een vlakke play. Er vervormt niets.
import * as THREE from 'three';

export const ONE = [[.5, -1], [.5, 1], [.02, 1], [-.56, .56], [-.56, .06], [-.14, .38], [-.14, -1]];
const EDGE = .035, R1 = .07, R2 = .085, H = 1 + .732 * R2, D = H * Math.sqrt(3), BASE = (D - R2) / 2, TIP = BASE - D;
const TRI = [[BASE, -H], [BASE, H], [TIP, 0]]; // in (z, y): punt naar achteren
export const smoother = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };

// Veelhoek met afgeronde hoeken, eventueel naar binnen verschoven
function outline(V, R, inset = 0, arc = 12) {
  const out = [];
  V.forEach((v, i) => {
    const a = V[(i + V.length - 1) % V.length], b = V[(i + 1) % V.length], l1 = Math.hypot(v[0] - a[0], v[1] - a[1]), l2 = Math.hypot(b[0] - v[0], b[1] - v[1]);
    const d1 = [(v[0] - a[0]) / l1, (v[1] - a[1]) / l1], d2 = [(b[0] - v[0]) / l2, (b[1] - v[1]) / l2];
    const th = Math.atan2(d1[0] * d2[1] - d1[1] * d2[0], d1[0] * d2[0] + d1[1] * d2[1]), s = Math.sign(th), t = R * Math.tan(Math.abs(th) / 2), n1 = [d1[1], -d1[0]];
    const c = [v[0] - d1[0] * t - n1[0] * R * s, v[1] - d1[1] * t - n1[1] * R * s];
    for (let k = 0; k <= arc; k++) { const q = th * k / arc, n = [n1[0] * Math.cos(q) - n1[1] * Math.sin(q), n1[0] * Math.sin(q) + n1[1] * Math.cos(q)]; out.push([c[0] + n[0] * (R * s - inset), c[1] + n[1] * (R * s - inset)]); }
  });
  return out;
}
export const oneOutline = () => outline(ONE, R1), playOutline = () => outline(TRI, R2);
export const svgPath = (pts, dx = 0) => 'M' + pts.map(([x, y]) => `${(50 + (x + dx) * 46).toFixed(1)} ${(50 - y * 46).toFixed(1)}`).join('L') + 'Z';
export const PLAY_IN = { z: BASE - D / 3, r: D / 3 }; // ingeschreven cirkel, voor de zoom naar de showreel
export const FACE = .5;

// Afstand (negatief = binnen) en richting tot een gesloten lijn
const hit = [0, 0, 0];
function dist(L, x, y) {
  let best = 1e9, bx = 0, by = 0, inside = false;
  for (let i = 0, j = L.length - 1; i < L.length; j = i++) {
    const ax = L[j][0], ay = L[j][1], cx = L[i][0], cy = L[i][1], ex = cx - ax, ey = cy - ay, px = x - ax, py = y - ay;
    const t = Math.min(1, Math.max(0, (px * ex + py * ey) / (ex * ex + ey * ey || 1))), dx = px - ex * t, dy = py - ey * t, d = dx * dx + dy * dy;
    if (d < best) { best = d; bx = dx; by = dy; }
    if (ay > y !== cy > y && x < ex * (y - ay) / ey + ax) inside = !inside;
  }
  const d = Math.sqrt(best) || 1e-9, s = inside ? -1 : 1; hit[0] = d * s; hit[1] = bx / d * s; hit[2] = by / d * s; return hit;
}

let cached;
export function onePlayGeometry() {
  if (cached) return cached.clone();
  const A = outline(ONE, R1, EDGE), B = outline(TRI, R2, EDGE), h = .0172;
  const min = [-.64, -1.06, -BASE - .08], n = [Math.ceil(1.22 / h), Math.ceil(2.12 / h), Math.ceil((2 * BASE + .16) / h)];
  const [nx, ny, nz] = n, U = new Float32Array(nx * ny), W = new Float32Array(nz * ny);
  for (let y = 0; y < ny; y++) { const Y = min[1] + y * h; for (let x = 0; x < nx; x++) U[y * nx + x] = dist(A, min[0] + x * h, Y)[0]; for (let z = 0; z < nz; z++) W[y * nz + z] = dist(B, min[2] + z * h, Y)[0]; }
  const join = (u, v) => (u > 0 && v > 0 ? Math.hypot(u, v) : Math.max(u, v)) - EDGE;
  const F = new Float32Array(nx * ny * nz), at = (x, y, z) => (z * ny + y) * nx + x;
  for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) { const v = W[y * nz + z]; for (let x = 0; x < nx; x++) F[at(x, y, z)] = join(U[y * nx + x], v); }

  // Surface nets: een punt per cel op de rand, daarna exact op het oppervlak gelegd met de echte normaal
  const id = new Int32Array(F.length).fill(-1), pos = [], nor = [], idx = [];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    let neg = 0, c = 0, sx = 0, sy = 0, sz = 0; const f = [];
    for (let k = 0; k < 8; k++) { f[k] = F[at(x + (k & 1), y + (k >> 1 & 1), z + (k >> 2))]; if (f[k] < 0) neg++; }
    if (!neg || neg === 8) continue;
    for (let k = 0; k < 8; k++) for (const b of [1, 2, 4]) { if (k & b) continue; const g = f[k | b]; if (f[k] < 0 === g < 0) continue; const t = f[k] / (f[k] - g); sx += (k & 1) + (b === 1 ? t : 0); sy += (k >> 1 & 1) + (b === 2 ? t : 0); sz += (k >> 2) + (b === 4 ? t : 0); c++; }
    let X = min[0] + (x + sx / c) * h, Y = min[1] + (y + sy / c) * h, Z = min[2] + (z + sz / c) * h, gx, gy, gz;
    for (let it = 0; it < 5; it++) {
      const [u, ux, uy] = dist(A, X, Y), [v, vz, vy] = dist(B, Z, Y);
      if (u > 0 && v > 0) { const l = Math.hypot(u, v); gx = u * ux / l; gy = (u * uy + v * vy) / l; gz = v * vz / l; } else if (u > v) { gx = ux; gy = uy; gz = 0; } else { gx = 0; gy = vy; gz = vz; }
      const q = gx * gx + gy * gy + gz * gz, d = join(u, v) / q; if (it < 4) { X -= gx * d; Y -= gy * d; Z -= gz * d; }
    }
    const l = Math.hypot(gx, gy, gz); id[at(x, y, z)] = pos.length / 3; pos.push(X, Y, Z); nor.push(gx / l, gy / l, gz / l);
  }
  const quad = (a, b, c, d, flip) => flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d);
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) {
    const s = F[at(x, y, z)] < 0;
    if (s !== F[at(x + 1, y, z)] < 0) quad(id[at(x, y - 1, z - 1)], id[at(x, y, z - 1)], id[at(x, y, z)], id[at(x, y - 1, z)], !s);
    if (s !== F[at(x, y + 1, z)] < 0) quad(id[at(x - 1, y, z - 1)], id[at(x - 1, y, z)], id[at(x, y, z)], id[at(x, y, z - 1)], !s);
    if (s !== F[at(x, y, z + 1)] < 0) quad(id[at(x - 1, y - 1, z)], id[at(x, y - 1, z)], id[at(x, y, z)], id[at(x - 1, y, z)], !s);
  }
  cached = new THREE.BufferGeometry();
  cached.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); cached.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); cached.setIndex(idx);
  return cached.clone();
}
