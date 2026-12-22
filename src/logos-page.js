import * as THREE from 'three';
import { createLogo, makeEnv, MARKS, NAMES } from './logos.js';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const DESC = {
  a: 'Van voren een 1, van opzij een playknop. Eén massief blok, geen truc. Sleep hem een kwartslag om het te zien.',
  b: 'De O van ONEMANCREW als echte lens. Het diafragma opent en in het licht staat de 1.',
  c: 'Eén mannetje met een camera als hoofd. In rust vormt hij een 1, en hij kijkt waar jij bent.'
};
const canvas = $('#view'), r = new THREE.WebGLRenderer({ canvas, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(12, 1, .1, 50), env = makeEnv(r); scene.background = new THREE.Color(0x00b843);
scene.add(new THREE.HemisphereLight(0xffffff, 0x00a03a, .55)); const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 4, 5); scene.add(key);
let logo, t0, drag = 0, vel = 0, down = null, active = false, px = 0, py = 0;
function set(k) {
  if (!MARKS[k]) k = 'a';
  if (logo) scene.remove(logo.group); logo = createLogo(k, env); scene.add(logo.group); t0 = performance.now(); drag = 0; vel = 0;
  $('#name').textContent = NAMES[k]; $('#desc').textContent = DESC[k]; $('#use').href = $('#back').href = `index.html?logo=${k}`;
  $$('[data-m]').forEach(e => e.innerHTML = MARKS[k].replace(/<g class="m-play">.*?<\/g>/, '')); $$('[data-k]').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === k));
}
$$('[data-k]').forEach(b => { b.innerHTML = MARKS[b.dataset.k].replace(/<g class="m-play">.*?<\/g>/, ''); b.setAttribute('aria-label', NAMES[b.dataset.k]); b.onclick = () => set(b.dataset.k); });
let start = new URLSearchParams(location.search).get('logo'); try { start ||= localStorage.getItem('omc-logo'); } catch {}
set(start);
canvas.onpointerdown = e => { down = e.clientX; canvas.setPointerCapture(e.pointerId); };
canvas.onpointermove = e => { active = true; px = e.clientX / innerWidth * 2 - 1; py = 1 - e.clientY / innerHeight * 2; if (down !== null) { vel = (e.clientX - down) * .008; drag += vel; down = e.clientX; } };
canvas.onpointerup = canvas.onpointercancel = () => down = null;
const size = () => { const w = canvas.clientWidth, h = canvas.clientHeight; r.setSize(w, h, false); cam.aspect = w / h; const tall = w < h; cam.position.set(0, .5, tall ? 22 : 14.5); cam.lookAt(0, tall ? -.25 : 0, 0); cam.setViewOffset(w, h, tall ? 0 : -w * .2, 0, w, h); }; size(); addEventListener('resize', size);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
r.setAnimationLoop(() => { const t = still ? 6 : (performance.now() - t0) / 1000; if (down === null) { drag += vel; vel *= .95; } logo.update({ t, px: down === null ? px : 0, py, drag, active }); r.render(scene, cam); });
window.__lab = { set, turn: a => { drag = a; } };
