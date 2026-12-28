// Gull scene: a seagull that flies with the reader, and a striped boat on two-colour waves at the end.
// Self-contained: no libraries, no images (the gull and boat are drawn here, originals).
// Connect it to any work page with mountGullScene({...}). See README.md in this folder.

const INK = '#1d1a22';

export const defaults = {
  startPerch: '.tldr',   // the gull flies in from the top and sits on this
  endPerch: '#like',     // ...and finishes here; clicking it sends the gull away
  sections: '.chap',     // it swoops across the page in the gaps between these
  wavesFrom: 0.7,        // waves start moving once this much of the page is read
  idleMs: 2000,          // reader stops for this long: the gull leaves by the top corner
  size: 0.85             // gull size (phones get 0.75 of this)
};

const CSS = `
.gs-gull{position:fixed;left:0;top:0;width:0;height:0;overflow:visible;pointer-events:none;z-index:55}
.gs-gull svg{overflow:visible;display:block}
.gs-gull .l{stroke:${INK};stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.gs-sea{position:relative;width:100%;height:300px;overflow:hidden;pointer-events:none;isolation:isolate}
.gs-sea svg{display:block;width:100%;height:100%}
.gs-sea .w{mix-blend-mode:multiply}
@media (max-width:767px){.gs-sea{height:220px}}
`;

// drawn facing right, feet at 0,0
const GULL = `
<svg width="1" height="1"><g class="flip">
  <path class="l farwing" fill="#e4dfe4"/>
  <g class="legs" fill="none"><path class="l" d="M-3 -12 L-5 -1 M-9 0 L0 0 M-5 -1 L-1 1"/><path class="l" d="M6 -12 L5 -1 M1 0 L11 0 M5 -1 L10 2"/></g>
  <path class="l" fill="#fdfbf8" d="M17 -36 C23 -28 22 -13 8 -10 C-6 -7 -20 -12 -32 -17 L-46 -14 L-42 -19 L-47 -22 L-33 -23 C-20 -25 -6 -38 11 -41 Z"/>
  <g class="head"><path class="l" fill="#fdfbf8" d="M9 -37 C9 -49 17 -53 23 -52 C29 -51 32 -46 31 -42 L46 -39 C47 -38 46 -36 45 -35 L43 -37 L30 -36 C27 -31 21 -29 17 -30"/>
    <path class="l" fill="none" d="M31 -40 L41 -38"/><circle cx="39" cy="-38" r="1" fill="#c4161c"/>
    <ellipse class="eye" cx="24" cy="-44" rx="1.7" ry="1.7" fill="${INK}"/></g>
  <g class="folded"><path class="l" fill="#d9d4da" d="M12 -31 C-2 -36 -22 -28 -40 -20 L-54 -11 L-34 -14 C-18 -11 3 -13 10 -21 Z"/>
    <path fill="${INK}" d="M-54 -11 L-39 -20 L-36 -14 Z"/><path class="l" fill="none" d="M-2 -22 C-12 -20 -22 -18 -30 -16 M2 -27 C-10 -26 -20 -23 -26 -20"/></g>
  <g class="spread"><path class="l wing" fill="#fdfbf8"/><path class="tip" fill="${INK}"/><path class="l feathers" fill="none"/></g>
</g></svg>`;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (k) => k * k * (3 - 2 * k);
const bez = (a, b, c, d, k) => { const m = 1 - k; return m * m * m * a + 3 * m * m * k * b + 3 * m * k * k * c + k * k * k * d; };
const f = (n) => n.toFixed(1);

export function mountGullScene(options = {}) {
  const o = { ...defaults, ...options };
  const q = (s) => (typeof s === 'string' ? document.querySelector(s) : s);
  const start = q(o.startPerch), end = q(o.endPerch);
  const sections = [...document.querySelectorAll(o.sections)];
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);

  const sea = makeSea(o.after ? q(o.after) : null);
  if (end) end.style.marginTop = '48px'; // headroom for the gull to sit on the button

  const layer = document.createElement('div');
  layer.className = 'gs-gull';
  layer.setAttribute('aria-hidden', 'true');
  layer.innerHTML = GULL;
  document.body.appendChild(layer);
  const $ = (c) => layer.querySelector('.' + c);
  const el = { flip: $('flip'), far: $('farwing'), legs: $('legs'), head: $('head'), eye: $('eye'), folded: $('folded'), spread: $('spread'), wing: $('wing'), tip: $('tip'), feathers: $('feathers') };

  const size = () => (innerWidth < 768 ? o.size * 0.75 : o.size);
  const g = { x: innerWidth * 0.2, y: -90, vx: 0, vy: 0, face: 1, tilt: 0, phase: 0, open: 1, brake: 0, look: 0 };
  let state = 'none', flight = null, lastScroll = performance.now(), mouse = null, hopAt = 0, last = performance.now(), raf = 0, chase = 0;

  // where it can sit (screen positions, read every frame so it rides along with the page)
  const perches = {
    card: () => { const r = start.getBoundingClientRect(); return { x: r.right - Math.min(110, r.width * 0.18), y: r.top + 1 }; },
    like: () => { const r = end.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + 1 }; }
  };
  const corner = () => ({ x: innerWidth + 110, y: -80 });
  const below = () => ({ x: innerWidth * 0.66, y: innerHeight + 130 });

  // while reading: rides the right margin, and crosses the page in the gap between two sections
  function route() {
    const wide = innerWidth >= 768;
    const right = wide ? Math.min(innerWidth - 60, innerWidth / 2 + 640) : innerWidth - 34;
    let x = right + Math.sin(scrollY / 170) * (wide ? 26 : 8);
    let y = innerHeight * 0.4 + Math.sin(scrollY / 250) * innerHeight * 0.12;
    for (const s of sections.slice(1)) {
      const edge = s.getBoundingClientRect().top;
      const near = smooth(clamp(1 - Math.abs(edge - innerHeight * 0.5) / (innerHeight * 0.34), 0, 1));
      if (near > 0) { x = lerp(x, innerWidth * (wide ? 0.2 : 0.3), near); y = lerp(y, edge + 20, near); }
    }
    return { x, y };
  }

  // a swoop: leaves with a few flaps, dives past the line, brakes with wings up, then settles
  function fly(dest, ms, then, { dive = 110, land = false } = {}) {
    const from = { x: g.x, y: g.y };
    flight = { from, dest, t0: performance.now(), ms, then, dive, land };
    state = 'flying';
  }

  const want = () => {
    if (end && end.getBoundingClientRect().top < innerHeight * 0.86) return 'like';
    if (start && scrollY < 60) return 'card';
    return 'follow';
  };

  function goTo(where) {
    if (where === 'follow') { chase = performance.now(); state = 'follow'; flight = null; return; }
    const d = perches[where]();
    fly(perches[where], clamp(Math.hypot(d.x - g.x, d.y - g.y) * 2.2, 900, 1900), () => { state = where; }, { land: true });
  }

  function step(now) {
    raf = requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const px = g.x, py = g.y;
    const target = want();
    const idle = now - lastScroll > o.idleMs;
    let flap = 0, open = 1, brake = 0;

    // decide
    if (state === 'follow' && target !== 'follow') goTo(target);
    else if (state === 'follow' && idle) { state = 'leaving'; fly(corner, 1500, () => { state = 'away'; }, { dive: 60 }); }
    else if ((state === 'card' || state === 'like') && target !== state) goTo(target);
    else if ((state === 'away' || (state === 'gone' && target !== 'like')) && !idle) { if (state === 'gone') { g.x = corner().x; g.y = corner().y; } goTo(target); }
    else if (state === 'leaving' && !idle) goTo(target);

    if (state === 'flying') {
      const t = clamp((now - flight.t0) / flight.ms, 0, 1);
      const k = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2.4) / 2;
      const to = flight.dest();
      const side = Math.sign(to.x - flight.from.x) || 1;
      g.x = bez(flight.from.x, lerp(flight.from.x, to.x, 0.25), to.x - side * 130, to.x, k);
      g.y = bez(flight.from.y, Math.max(flight.from.y, to.y) + flight.dive * (to.y > flight.from.y ? 0.2 : -0.4), to.y + (flight.land ? flight.dive * 0.45 : 0), to.y, k);
      brake = flight.land ? clamp((t - 0.72) / 0.28, 0, 1) : 0;
      flap = t < 0.28 ? 1 : brake > 0 ? 1 : 0.12;
      if (t >= 1) { const then = flight.then; flight = null; then(); }
    } else if (state === 'follow') {
      const to = route();
      const catching = clamp((now - chase) / 900, 0.25, 1);
      const stiff = 14 * catching, damp = 2 * Math.sqrt(stiff) * 0.82;
      g.vx += ((to.x - g.x) * stiff - g.vx * damp) * dt;
      g.vy += ((to.y - g.y) * stiff - g.vy * damp) * dt;
      g.x += g.vx * dt; g.y += g.vy * dt;
      flap = g.vy < -40 ? 1 : Math.abs(g.vx) + Math.abs(g.vy) > 320 ? 0.6 : 0.15;
    } else if (state === 'card' || state === 'like') {
      const p = perches[state]();
      g.x = p.x; g.y = p.y; open = 0;
      // small signs of life
      const c = now % 7000;
      g.look = c > 2600 && c < 3900 ? -16 : c > 5200 && c < 5900 ? 12 : 0;
      if (mouse) {
        const near = Math.hypot(mouse.x - g.x, mouse.y - (g.y - 24));
        if (near < 34 && now - hopAt > 1400) hopAt = now;
      }
      const hop = now - hopAt;
      if (hop < 520) { g.y -= Math.sin((hop / 520) * Math.PI) * 18; open = 1; flap = 1; }
      else if (now % 9000 < 420) { open = 1; flap = 0.5; } // a ruffle
    } else { open = 1; }

    if (state === 'flying' || state === 'follow') { g.vx = (g.x - px) / Math.max(dt, 0.001); g.vy = (g.y - py) / Math.max(dt, 0.001); }

    draw(now, dt, flap, open, brake);
    sea.tick(now);
  }

  function draw(now, dt, flap, open, brake) {
    const flying = open > 0.5;
    g.phase += dt * (flap > 0.8 ? 17 : flap > 0.4 ? 11 : 5);
    if (flying && Math.abs(g.vx) > 30) g.face = Math.sign(g.vx);
    if (!flying) g.face = state === 'card' ? -1 : 1;
    const nose = flying ? clamp((g.vy * 0.06), -26, 30) : 0;
    g.tilt += ((brake > 0 ? -28 * brake : nose) - g.tilt) * Math.min(1, dt * 8);

    // wing angle: positive is up. Glide holds them out; braking throws them high.
    let a = 0.46 + Math.sin(g.phase) * (0.12 + flap * 0.95);
    if (brake > 0) a = lerp(a, 1.15 + Math.sin(g.phase * 1.3) * 0.45, brake);
    const a2 = a - Math.cos(g.phase) * 0.45 * flap;
    // long, narrow gull wings; the far one reaches forward (dir -1) so both show, as in her references
    const wing = (sx, sy, k, dir = 1) => {
      const ex = sx - 17 * k * dir, ey = sy - 40 * k * Math.sin(a), tx = ex - 50 * k * dir, ty = ey - 46 * k * Math.sin(a2) + 5;
      const X = (x) => f(x), d = dir;
      return {
        d: `M${X(sx + 11 * d)} ${f(sy)} Q${X(ex + 11 * d)} ${f(ey - 9)} ${X(tx)} ${f(ty)} Q${X(ex - 8 * d)} ${f(ey + 9)} ${X(sx - 17 * d)} ${f(sy + 4)} Z`,
        tip: `M${X(tx)} ${f(ty)} Q${X(lerp(tx, ex + 11 * d, 0.3))} ${f(lerp(ty, ey - 9, 0.42))} ${X(lerp(tx, ex, 0.34))} ${f(lerp(ty, ey, 0.32))} L${X(lerp(tx, ex - 8 * d, 0.22))} ${f(lerp(ty, ey + 7, 0.28))} Z`,
        feathers: `M${X(sx - 4 * d)} ${f(sy)} Q${X(ex - 2 * d)} ${f(ey + 3)} ${X(lerp(tx, ex, 0.45))} ${f(lerp(ty, ey, 0.45))}`
      };
    };
    if (flying) {
      const near = wing(1, -28, 1);
      el.wing.setAttribute('d', near.d); el.tip.setAttribute('d', near.tip); el.feathers.setAttribute('d', near.feathers);
      el.far.setAttribute('d', wing(6, -33, 0.85, -1).d);
    }
    el.spread.style.display = el.far.style.display = flying ? '' : 'none';
    el.folded.style.display = flying ? 'none' : '';
    el.legs.style.display = !flying || brake > 0.15 || state === 'card' || state === 'like' ? '' : 'none';
    el.legs.setAttribute('transform', brake > 0 ? `rotate(${f(-24 * brake)} 0 -12)` : '');

    let look = 0;
    if (!flying) look = mouse && Math.hypot(mouse.x - g.x, mouse.y - g.y) < 320 ? clamp(Math.atan2(mouse.y - (g.y - 40), Math.abs(mouse.x - g.x) + 60) * 40, -22, 20) : g.look;
    el.head.setAttribute('transform', `rotate(${f(look)} 16 -34)`);
    el.eye.setAttribute('ry', now % 3800 < 130 ? '0.2' : '1.7');

    const s = size();
    el.flip.setAttribute('transform', `scale(${f(s * g.face)} ${f(s)}) rotate(${f(g.tilt)} 0 -24)`);
    layer.style.transform = `translate3d(${f(g.x)}px,${f(g.y)}px,0)`;
  }

  const onScroll = () => { lastScroll = performance.now(); if (still) place(); };
  const onMouse = (e) => { mouse = { x: e.clientX, y: e.clientY }; };
  // a new like sends it away; clicking again (already liked) calls it back, and it stays sitting
  let leaving = false;
  const onLike = () => {
    if (still) return;
    if (end.getAttribute('aria-pressed') === 'true') {
      if (state === 'gone' || state === 'away' || state === 'leaving' || leaving) { leaving = false; goTo('like'); }
      return;
    }
    leaving = true;
    fly(below, 1500, () => { leaving = false; state = 'gone'; lastScroll = 0; }, { dive: -150 });
  };
  addEventListener('scroll', onScroll, { passive: true });
  if (fine) addEventListener('pointermove', onMouse, { passive: true });
  if (end) end.addEventListener('click', onLike, { capture: true }); // before the page marks it liked

  // less motion asked for: the gull simply sits where it belongs
  function place() {
    const where = want();
    layer.style.display = where === 'follow' ? 'none' : '';
    if (where === 'follow') return;
    state = where;
    Object.assign(g, perches[where]());
    draw(1000, 0, 0, 0, 0);
  }

  if (still) { place(); sea.draw(0); }
  else {
    // flies in from the top as the page loads
    if (want() === 'card') fly(perches.card, 2300, () => { state = 'card'; }, { dive: 150, land: true });
    else goTo(want());
    raf = requestAnimationFrame(step);
  }

  function makeSea(after) {
    const box = document.createElement('div');
    box.className = 'gs-sea';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = `<svg preserveAspectRatio="none">
      <path class="w" data-w="0" fill="#9fb4ff" fill-opacity=".22"/>
      <path class="w" data-w="1" fill="#5a1626" fill-opacity=".08"/>
      <g class="boat">
        <path d="M2 -150 C-14 -108 -40 -68 -66 -20 L4 -17 Z" fill="#fdfbf8"/>
        <g fill="none" stroke="#b3263f" stroke-linecap="round">
          <path d="M-4 -131 q4 -1 8 1" stroke-width="3"/><path d="M-11 -114 q8 -2 15 2" stroke-width="4.5"/><path d="M-20 -97 q12 -2 24 3" stroke-width="5.5"/>
          <path d="M-30 -80 q16 -1 34 3" stroke-width="6.5"/><path d="M-40 -63 q21 -1 44 4" stroke-width="7"/><path d="M-50 -46 q26 0 54 4" stroke-width="7.5"/><path d="M-60 -29 q30 0 63 4" stroke-width="8"/>
        </g>
        <path d="M11 -128 C18 -86 34 -54 52 -20 L14 -18 Z" fill="#c9c3cb"/>
        <path d="M-68 -10 L64 -8 C62 4 58 14 53 20 L-52 18 C-60 10 -65 0 -68 -10 Z" fill="#8d8892"/>
        <path d="M-62 -3 C-20 -6 22 0 60 -3" fill="none" stroke="#fdfbf8" stroke-width="1.5" opacity=".6"/>
      </g>
      <path class="w" data-w="2" fill="#9fb4ff" fill-opacity=".24"/>
      <path class="w" data-w="3" fill="#5a1626" fill-opacity=".11"/>
    </svg>`;
    if (after) after.after(box); else document.body.appendChild(box);
    const svg = box.querySelector('svg'), paths = [...box.querySelectorAll('.w')], boat = box.querySelector('.boat');
    //           height, swell, length, speed, offset
    const waves = [[0.48, 15, 520, -0.7, 0], [0.57, 18, 640, -0.55, 2.1], [0.68, 14, 430, -1.1, 4.2], [0.79, 12, 560, -0.85, 1.2]];
    const at = (w, x, t, H) => H * w[0] + Math.sin((x / w[2]) * Math.PI * 2 + t * w[3] + w[4]) * w[1] + Math.sin((x / (w[2] * 0.47)) * Math.PI * 2 - t * w[3] * 1.6) * w[1] * 0.3;
    let clock = 0, prev = 0, swell = 0, sail = null, seen = false;
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(box);
    const draw = (t) => {
      const W = box.clientWidth, H = box.clientHeight;
      if (!W) return;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      waves.forEach((w, i) => {
        let d = `M0 ${H} L0 ${f(at(w, 0, t, H))}`;
        for (let x = 24; x <= W + 24; x += 24) d += ` L${x} ${f(at(w, x, t, H))}`;
        paths[i].setAttribute('d', d + ` L${W + 24} ${H} Z`);
      });
      // the boat sails forward on the water under it, and comes round again from the left
      const k = W < 768 ? 0.75 : 1, w = waves[2];
      if (sail === null) sail = W * 0.24 + 80;
      const x = (sail % (W + 160)) - 80; // 80 = half the boat, so it leaves fully before looping
      const y = at(w, x, t, H) - 8, slope = (at(w, x + 50, t, H) - at(w, x - 50, t, H)) / 100;
      boat.setAttribute('transform', `translate(${f(x)} ${f(y)}) rotate(${f(Math.atan(slope) * 40)}) scale(${k})`);
    };
    draw(0);
    addEventListener('resize', () => draw(clock));
    return {
      box, draw,
      tick(now) {
        const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 0; prev = now;
        const read = scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight);
        swell += ((read >= o.wavesFrom ? 1 : 0) - swell) * Math.min(1, dt * 1.6); // eases into motion
        if (swell < 0.01 || !seen) return;
        clock += dt * swell;
        sail = (sail ?? 0) + dt * swell * (box.clientWidth < 768 ? 34 : 55); // px a second
        draw(clock);
      }
    };
  }

  return function destroy() {
    cancelAnimationFrame(raf);
    removeEventListener('scroll', onScroll);
    removeEventListener('pointermove', onMouse);
    if (end) end.removeEventListener('click', onLike, { capture: true });
    layer.remove(); sea.box.remove(); style.remove();
  };
}
