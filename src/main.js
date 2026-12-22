import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { ShadowStage } from './scene.js';
import { MARKS } from './logos.js';

gsap.registerPlugin(ScrollTrigger);
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const play = v => { if (!still) v.play().catch(() => {}); };

/* ---------- logokeuze ---------- */
let kind = new URLSearchParams(location.search).get('logo');
try { kind = kind || localStorage.getItem('omc-logo'); } catch {}
if (!MARKS[kind]) kind = 'a';
let stage;
function setLogo(k) {
  kind = k; $('[data-mark]').innerHTML = MARKS[k];
  $$('[data-logo]').forEach(b => b.setAttribute('aria-pressed', b.dataset.logo === k));
  $('link[rel=icon]').href = 'data:image/svg+xml,' + encodeURIComponent(MARKS[k].replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg" color="#d07335"').replace(/<g class="m-play">.*?<\/g>/, ''));
  try { localStorage.setItem('omc-logo', k); } catch {}
  if (stage) { stage.setLogo(k); if (still) stage.render(true); }
}
$$('[data-logo]').forEach(b => { b.innerHTML = MARKS[b.dataset.logo].replace(/<g class="m-play">.*?<\/g>/, ''); b.onclick = () => { setLogo(b.dataset.logo); if (scrollY > innerHeight) go(0); }; });
setLogo(kind);

/* ---------- scroll ---------- */
const lenis = still ? null : new Lenis({ lerp: .11 });
if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
const go = (y, immediate = false) => lenis ? lenis.scrollTo(y, { immediate, force: true }) : scrollTo(0, y);

/* ---------- opening: schaduwcrew, dan door het logo de showreel in ---------- */
const hero = $('#crew'), reel = $('#reel'), reelV = $('video', reel), copy = $('.hero-copy'), stageEl = $('.stage');
try { stage = new ShadowStage($('#stage'), kind); }
catch (e) { console.warn('Geen WebGL, foto als vervanging', e); $('#stage').remove(); stageEl.style.background = 'center/cover url(assets/img/bts-05-1440.webp)'; }
let heroP = 0, shownP = 0, heroOn = true;
ScrollTrigger.create({ trigger: hero, start: 'top top', end: 'bottom bottom', onUpdate: s => heroP = s.progress, onRefresh: s => heroP = s.progress });
new IntersectionObserver(([e]) => { heroOn = e.isIntersecting; heroOn ? play(reelV) : reelV.pause(); }).observe(hero);

function clipFrom(p) {
  const g = ease(.37, .74, p), W = innerWidth, H = stageEl.clientHeight;
  if (g <= 0) { reel.style.visibility = 'hidden'; return; }
  reel.style.visibility = 'visible';
  if (g >= 1) { reel.style.clipPath = 'none'; reel.style.opacity = 1; return; }
  // Zoomt met een vaste factor per stap, dat voelt gelijkmatiger dan een vaste stap in pixels
  const o = stage ? stage.outline() : { type: 'circle', c: [W / 2, H / 2], r: 1 }, s = Math.pow(Math.hypot(W, H) * .53 / o.r, g), mx = (W / 2 - o.c[0]) * g, my = (H / 2 - o.c[1]) * g;
  reel.style.opacity = Math.min(1, g * 14);
  reel.style.clipPath = o.type === 'poly'
    ? `polygon(${o.pts.map(([x, y]) => `${(o.c[0] + (x - o.c[0]) * s + mx).toFixed(1)}px ${(o.c[1] + (y - o.c[1]) * s + my).toFixed(1)}px`).join(',')})`
    : `circle(${o.r * s}px at ${o.c[0] + mx}px ${o.c[1] + my}px)`;
}
if (still) stage?.render(true);
else gsap.ticker.add((_, ms) => {
  if (!heroOn) return;
  shownP += (heroP - shownP) * (1 - Math.exp(-Math.min(ms, 50) / 110)); if (Math.abs(heroP - shownP) < .0004) shownP = heroP;
  const out = ease(.03, .2, shownP);
  copy.style.opacity = 1 - out; copy.style.transform = `translateX(${-out * 12}vw)`; stageEl.style.setProperty('--shade', 1 - out);
  if (stage && shownP < .75) { stage.p = shownP; stage.render(); }
  clipFrom(shownP); reel.style.setProperty('--in', ease(.74, .86, shownP));
});
addEventListener('pointermove', e => { if (!stage || (e.pointerType === 'touch' && scrollY > innerHeight)) return; stage.active = true; stage.mouse = { x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }; }, { passive: true });
addEventListener('resize', () => { stage?.resize(); if (still) stage?.render(true); });

/* ---------- aftiteling ---------- */
const rows = $$('.credits dl div'), pics = $$('.credits-pic img');
const light = i => { rows.forEach((r, j) => r.classList.toggle('on', i === j)); pics.forEach((r, j) => r.classList.toggle('on', i === j)); };
light(0);
rows.forEach((r, i) => ScrollTrigger.create({ trigger: r, start: 'top 62%', end: 'bottom 62%', onToggle: s => s.isActive && light(i) }));

/* ---------- diensten en montage: video speelt alleen in beeld ---------- */
const strips = $$('.strip'), touch = matchMedia('(max-width:767px)');
let servicesOn = false;
const syncStrips = () => strips.forEach(s => { const v = $('video', s); servicesOn && s.classList.contains('on') ? play(v) : v.pause(); });
const pickStrip = s => { strips.forEach(x => x.classList.toggle('on', x === s)); syncStrips(); };
strips.forEach(s => { s.addEventListener('pointerenter', e => e.pointerType === 'mouse' && pickStrip(s)); s.addEventListener('focus', () => pickStrip(s)); s.addEventListener('click', () => pickStrip(s)); });
new IntersectionObserver(([e]) => { servicesOn = e.isIntersecting; syncStrips(); }, { threshold: .1 }).observe($('.strips'));
if (touch.matches) { const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && pickStrip(e.target)), { rootMargin: '-45% 0px -45% 0px' }); strips.forEach(s => io.observe(s)); }

const grade = $('#grade'), range = $('input', grade), wipe = v => { range.value = v; grade.style.setProperty('--x', v + '%'); };
let touched = false;
range.addEventListener('input', () => { touched = true; grade.style.setProperty('--x', range.value + '%'); });
new IntersectionObserver(([e]) => e.isIntersecting ? play($('video', grade)) : $('video', grade).pause()).observe(grade);
// Laat een keer zien dat je kunt slepen: het ruwe beeld wordt weggeveegd tijdens het binnenscrollen
if (!still) ScrollTrigger.create({ trigger: grade, start: 'top 85%', end: 'top 10%', onUpdate: s => { if (!touched) wipe(96 - s.progress * 50); } });

/* ---------- werk ---------- */
const player = $('#player'), pv = $('video', player);
$('#open-mileway').onclick = () => { pv.src ||= 'assets/video/mileway-onboarding-web.mp4'; player.showModal(); lenis?.stop(); pv.play().catch(() => {}); };
$('#close-player').onclick = () => player.close();
player.onclick = e => { if (e.target === player) player.close(); };
player.onclose = () => { pv.pause(); lenis?.start(); };

/* ---------- filmklapper ---------- */
let ac;
function sound(kind) {
  try {
    ac ||= new AudioContext();
    const n = ac.createBufferSource(), b = ac.createBuffer(1, ac.sampleRate * .16, ac.sampleRate), d = b.getChannelData(0), f = ac.createBiquadFilter(), g = ac.createGain();
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (kind === 'clap' ? 500 : 900));
    n.buffer = b; f.type = 'bandpass'; f.frequency.value = kind === 'clap' ? 1700 : 130; g.gain.value = kind === 'clap' ? 1.3 : 1.6; n.connect(f).connect(g).connect(ac.destination); n.start();
  } catch {}
}
const slate = $('#slate'), done = $('#done');
slate.addEventListener('submit', e => {
  e.preventDefault();
  const naam = slate.naam.value.trim(), mailOk = /^\S+@\S+\.\S+$/.test(slate.email.value);
  $('#e-naam').textContent = naam ? '' : 'Vul je naam in.'; $('#e-mail').textContent = mailOk ? '' : 'Vul een geldig e-mailadres in.';
  slate.naam.setAttribute('aria-invalid', !naam); slate.email.setAttribute('aria-invalid', !mailOk);
  if (!naam || !mailOk) return (naam ? slate.email : slate.naam).focus();
  slate.classList.add('clap'); setTimeout(() => sound('clap'), still ? 0 : 80);
  setTimeout(() => {
    done.replaceChildren(Object.assign(document.createElement('b'), { textContent: `${naam},\nscene 1, take 1.` }), Object.assign(document.createElement('p'), { textContent: 'Dit is een demo, dus er is niets verstuurd. Op de echte site krijgt Jaimy nu jouw aanvraag.' }), Object.assign(document.createElement('button'), { type: 'button', className: 'btn', textContent: 'Nog een take', onclick() { done.classList.remove('show'); slate.classList.remove('clap'); slate.naam.focus(); } }));
    done.classList.add('show'); done.focus({ preventScroll: true });
  }, still ? 0 : 420);
});

/* ---------- montagetijdlijn als navigatie ---------- */
const track = $('#track'), head = $('#head'), tc = $('#tc'), max = () => document.documentElement.scrollHeight - innerHeight;
const defs = $$('[data-clip]').map(el => ({ el, id: el.id, name: el.dataset.clip, thumb: el.dataset.thumb }));
defs.splice(1, 0, { el: hero, id: 'showreel', name: 'Showreel', thumb: 'assets/img/bts-05-480.webp', at: .8 });
defs[1].thumb = 'assets/img/frame-reel.jpg';
const clips = defs.map(d => {
  const a = document.createElement('a'); a.className = 'clip'; a.href = '#' + (d.at ? 'crew' : d.id); a.draggable = false; a.setAttribute('aria-label', d.name); a.innerHTML = `<span>${d.name}</span>`;
  /\./.test(d.thumb) ? a.style.backgroundImage = `url(${d.thumb})` : a.dataset.t = d.thumb;
  a.onclick = e => { e.preventDefault(); if (e.detail === 0) go(d.y); }; // muis gaat via de scrubber, dit is voor toetsenbord
  track.append(a); return a;
});
function layout() {
  const m = max(), span = hero.offsetHeight - innerHeight;
  defs.forEach(d => { const y = d.el.getBoundingClientRect().top + scrollY; d.y = Math.min(m, d.at && !still ? y + span * d.at : d.at ? innerHeight : y); });
  defs.forEach((d, i) => { const from = i === 1 && !still ? d.y * .55 : d.y, next = i === 0 ? defs[1].y * (still ? 1 : .55) : i < defs.length - 1 ? defs[i + 1].y : m; d.from = i ? from : 0; d.to = Math.max(next, d.from + 1); clips[i].style.flex = `${d.to - d.from} 1 0px`; });
}
// Tussen klem en scroll wordt per clip omgerekend, zodat de speelkop precies klopt met de tussenruimtes
const toX = y => { const i = Math.max(0, defs.findLastIndex(d => y >= d.from)), c = clips[i], d = defs[i]; return [c.offsetLeft + clamp((y - d.from) / (d.to - d.from)) * c.offsetWidth, i]; };
const toY = x => { let i = clips.findLastIndex(c => x >= c.offsetLeft); i = Math.max(0, i); const c = clips[i], d = defs[i]; return d.from + clamp((x - c.offsetLeft) / c.offsetWidth) * (d.to - d.from); };
let last = -1;
gsap.ticker.add(() => {
  const y = scrollY; if (y === last) return; last = y; document.body.classList.toggle('past', y > hero.offsetHeight - innerHeight * .15);
  const [x, i] = toX(y); head.style.transform = `translateX(${x}px)`;
  clips.forEach((c, j) => { c.classList.toggle('on', i === j); i === j ? c.setAttribute('aria-current', 'true') : c.removeAttribute('aria-current'); });
  const fr = Math.round(y / Math.max(1, max()) * 60 * 25), z = n => String(n).padStart(2, '0'); // de site duurt precies een minuut op 25 fps
  tc.textContent = `${z(Math.floor(fr / 1500))}:${z(Math.floor(fr / 25) % 60)}:${z(fr % 25)}`;
});
let drag = null;
track.addEventListener('pointerdown', e => { if (e.button) return; drag = { x: e.clientX, moved: false }; track.setPointerCapture(e.pointerId); });
track.addEventListener('pointermove', e => { if (!drag) return; if (Math.abs(e.clientX - drag.x) > 4) drag.moved = true; if (drag.moved) go(toY(e.clientX - track.getBoundingClientRect().left), true); });
track.addEventListener('pointerup', e => {
  if (drag && !drag.moved) { const x = e.clientX - track.getBoundingClientRect().left, i = Math.max(0, clips.findLastIndex(c => x >= c.offsetLeft)); go(defs[i].y); }
  drag = null;
});
track.addEventListener('pointercancel', () => drag = null);
$$('a[href="#klapper"],a.brand').forEach(a => a.addEventListener('click', e => { e.preventDefault(); go(a.matches('.brand') ? 0 : defs.at(-1).y); }));
ScrollTrigger.addEventListener('refresh', () => { layout(); last = -1; }); layout();
addEventListener('load', () => ScrollTrigger.refresh()); document.fonts?.ready.then(() => ScrollTrigger.refresh());

/* ---------- typ "lebron" (of tik drie keer op het grote woord onderaan) ---------- */
const cv = $('#balls'), cx = cv.getContext('2d'); let balls = [], raining = false;
function ball(b) {
  cx.save(); cx.translate(b.x, b.y); cx.rotate(b.a);
  const g = cx.createRadialGradient(-b.r * .3, -b.r * .35, b.r * .1, 0, 0, b.r); g.addColorStop(0, '#f79a4c'); g.addColorStop(1, '#b9501a');
  cx.fillStyle = g; cx.strokeStyle = '#1c0f08'; cx.lineWidth = b.r * .065; cx.beginPath(); cx.arc(0, 0, b.r, 0, 7); cx.fill(); cx.stroke(); cx.clip();
  cx.beginPath(); cx.moveTo(-b.r, 0); cx.lineTo(b.r, 0); cx.moveTo(0, -b.r); cx.lineTo(0, b.r); cx.stroke();
  for (const s of [-1, 1]) { cx.beginPath(); cx.arc(s * b.r * 1.25, 0, b.r * .85, 0, 7); cx.stroke(); } cx.restore();
}
function lebron() {
  if (raining) return; raining = true; cv.style.display = 'block'; cv.width = innerWidth; cv.height = innerHeight;
  const R = clamp(innerWidth / 22, 26, 64);
  balls = Array.from({ length: 23 }, (_, i) => ({ x: Math.random() * innerWidth, y: -R - i * 90, vx: (Math.random() - .5) * 9, vy: 4, r: R * (.8 + Math.random() * .4), a: 0 }));
  const t0 = performance.now(), floor = innerHeight - $('#timeline').offsetHeight; let bonk = 0;
  (function step() {
    const t = performance.now() - t0; cx.clearRect(0, 0, cv.width, cv.height);
    for (const b of balls) {
      b.vy += .75; b.x += b.vx; b.y += b.vy; b.a += b.vx * .02;
      if (t < 6500 && b.y > floor - b.r) { b.y = floor - b.r; if (b.vy > 7 && t - bonk > 60) { bonk = t; sound('bonk'); } b.vy *= -.74; b.vx *= .985; }
      if (b.x < b.r || b.x > innerWidth - b.r) { b.vx *= -1; b.x = clamp(b.x, b.r, innerWidth - b.r); } ball(b);
    }
    if (t < 8200) requestAnimationFrame(step); else { cv.style.display = 'none'; raining = false; }
  })();
}
let typed = '', taps = 0;
addEventListener('keydown', e => { if (e.target.matches?.('input,textarea') || e.key.length > 1) return; typed = (typed + e.key.toLowerCase()).slice(-6); if (typed === 'lebron') lebron(); });
$('#giant').addEventListener('click', () => { if (++taps % 3 === 0) lebron(); });
window.__omc = { stage, set p(v) { heroP = shownP = v; }, defs, go, lebron };
