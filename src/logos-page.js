import * as THREE from 'three';
import { createLogo, makeEnv, MARKS, NAMES } from './logos.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const DESC = {
  a: 'Eén vast blok. Van voren zie je een 1, van opzij een playknop. Sleep hem een kwartslag naar links.',
  b: 'De O van ONEMANCREW als echte lens. Het diafragma opent en in het licht staat de 1.',
  c: 'Eén mannetje met een camera als hoofd. In rust vormt hij een 1, en hij kijkt waar jij bent.'
};
const canvas = $('#view'), r = new THREE.WebGLRenderer({ canvas, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2));
r.toneMapping = THREE.NeutralToneMapping;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(12, 1, .1, 50), env = makeEnv(r); scene.background = new THREE.Color(0xd07335);
scene.add(new THREE.HemisphereLight(0xffffff, 0xd07335, .55)); const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-4.5, 4, 4); scene.add(key);
let logo, t0, drag = 0, vel = 0, down = null, held = false, prev = 0, angle = 0, kind = "a", active = false, px = 0, py = 0;
function set(k) {
  if (!MARKS[k]) k = 'a'; kind = k;
  if (logo) scene.remove(logo.group); logo = createLogo(k, env); scene.add(logo.group); t0 = performance.now(); drag = 0; vel = 0; held = false;
  $('#name').textContent = NAMES[k]; $('#desc').textContent = DESC[k]; $('#use').href = $('#back').href = `index.html?logo=${k}`;
  $$('[data-m]').forEach(e => e.innerHTML = MARKS[k].replace(/<g class="m-play">.*?<\/g>/, '')); $$('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
}
$$('[data-k]').forEach(b => { b.innerHTML = MARKS[b.dataset.k].replace(/<g class="m-play">.*?<\/g>/, ''); b.setAttribute('aria-label', NAMES[b.dataset.k]); b.onclick = () => set(b.dataset.k); });
let start = new URLSearchParams(location.search).get('logo'); try { start ||= localStorage.getItem('omc-logo'); } catch {}
set(start);
canvas.onpointerdown = e => { down = e.clientX; if (!held && kind === 'a') drag = angle; held = true; canvas.setPointerCapture(e.pointerId); };
canvas.onpointermove = e => { active = true; px = e.clientX / innerWidth * 2 - 1; py = 1 - e.clientY / innerHeight * 2; if (down !== null) { vel = (e.clientX - down) * .008; drag += vel; down = e.clientX; } };
canvas.onpointerup = canvas.onpointercancel = () => down = null;
const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; const tall = w < h; cam.position.set(0, .5, tall ? 22 : 14.5); cam.lookAt(0, tall ? -.25 : 0, 0); cam.setViewOffset(w, h, tall ? 0 : -w * .2, 0, w, h); }; size(); addEventListener('resize', size);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
r.setAnimationLoop(() => { const t = still ? 6 : (performance.now() - t0) / 1000; const now = performance.now(), dt = Math.min(.05, (now - prev) / 1000); prev = now;
  // Na loslaten veert hij naar de dichtstbijzijnde kant: 1 of play
  if (down === null && held) { const w = drag + vel * 14, full = Math.PI * 2, near = o => Math.round((w - o) / full) * full + o, one = near(0), play = near(-Math.PI / 2), goal = kind !== 'a' || Math.abs(w - one) < Math.abs(w - play) ? one : play; drag += (goal - drag) * (1 - Math.exp(-5 * dt)); vel *= Math.exp(-3 * dt); } angle = logo.update({ free: held, t, px: down === null ? px : 0, py, drag, active, dt, tease: !held && !still }); r.render(scene, cam); });
window.__lab = { set, angle: () => angle, turn: a => { drag = a; held = true; down = 0; } };
