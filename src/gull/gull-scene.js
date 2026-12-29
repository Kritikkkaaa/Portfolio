// Gull scene: a seagull that flies while the reader scrolls and rests on the nearest box when they pause, and a striped boat on two-colour waves at the end.
// Self-contained: no libraries, no images (the gull and boat are drawn here, originals).
// Connect it to any work page with mountGullScene({...}). See README.md in this folder.

const INK = '#1d1a22';

export const defaults = {
  perches: '.tldr, .stats, .proof, [data-perch]', // boxes it can rest on; it flies in to the first on load
  endPerch: '#like',     // the like button wins whenever it is on screen
  pauseMs: 1200,         // no scrolling for this long counts as reading: the gull lands
  wavesFrom: 0.7,        // waves start moving once this much of the page is read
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
  const end = q(o.endPerch);
  const boxes = [...document.querySelectorAll(o.perches)];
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
  let state = 'roam', seat = null, flight = null, mouse = null, armed = true, last = performance.now(), raf = 0;
  let lastScroll = -1e9, liftedAt = 0, likeSince = 0, circleFrom = 0, until = 0, along = 0.8, facing = -1;

  // where it sits on a box: a random point along the top, read every frame so it rides along with the page
  const spot = (box) => {
    const r = box.getBoundingClientRect();
    return { x: box === end ? r.left + r.width / 2 : r.left + r.width * along, y: r.top + 1 };
  };
  const onScreen = (box) => {
    const r = box.getBoundingClientRect();
    return r.width > 0 && r.top >= 70 && r.top <= innerHeight * (box === end ? 0.9 : 0.92);
  };
  const nearest = () => {
    const far = (b) => { const r = b.getBoundingClientRect(); return Math.hypot(clamp(g.x, r.left, r.right) - g.x, r.top - g.y); };
    return boxes.filter(onScreen).sort((a, b) => far(a) - far(b))[0] || null;
  };
  const corner = () => ({ x: innerWidth + 110, y: -80 });
  const below = () => ({ x: innerWidth * 0.66, y: innerHeight + 130 });
  const above = (box, t) => {
    const p = spot(box), y = Math.max(96, p.y - 115);
    const aside = y > p.y - 70 ? 110 : 0; // no room overhead (box near the top of the screen): circle off to the side
    return { x: p.x + aside + Math.cos(t * 3.2) * 34, y: y + Math.sin(t * 3.2) * 14 };
  };
  // while scrolling it wanders across the screen
  const wander = (now) => ({
    x: innerWidth * (0.5 + 0.38 * Math.sin(scrollY / 380 + now / 2600)),
    y: innerHeight * (0.42 + 0.22 * Math.sin(scrollY / 230 + now / 1900))
  });
  // paused with no box in view: it waits in the right margin
  const margin = (now) => ({
    x: (innerWidth >= 768 ? Math.min(innerWidth - 70, innerWidth / 2 + 640) : innerWidth - 40) + Math.sin(now / 900) * 14,
    y: innerHeight * 0.4 + Math.sin(now / 600) * 10
  });

  // a swoop: leaves with a few flaps, dives past the line, brakes with wings up, then settles
  function fly(dest, ms, then, { dive = 110, land = false, box = null, liked = false, startled = false } = {}) {
    const from = { x: g.x, y: g.y };
    flight = { from, dest, t0: performance.now(), ms, then, dive, land, box, liked, startled };
    state = 'flying';
  }

  function landOn(box, ms, dive = 110) {
    if (state === 'gone') Object.assign(g, corner());
    seat = box;
    along = 0.12 + Math.random() * 0.76;
    facing = Math.random() < 0.5 ? -1 : 1;
    const d = spot(box);
    fly(() => spot(box), ms || clamp(Math.hypot(d.x - g.x, d.y - g.y) * 1.8, 750, 1600), () => { state = 'sit'; }, { dive, land: true, box });
  }

  function takeOff() {
    if (state === 'gone') Object.assign(g, corner());
    else if (state === 'sit') { g.vx = 0; g.vy = -260; } // a little hop off the box
    seat = null; flight = null; state = 'roam';
    liftedAt = performance.now();
  }

  function startle() {
    if (state !== 'sit' || !armed) return;
    armed = false;
    const box = seat;
    until = performance.now() + 3000;
    fly(() => above(box, 0), 520, () => { state = 'startled'; circleFrom = performance.now(); }, { dive: -70, startled: true });
  }

  const nearGull = (x, y, reach) => Math.hypot(x - g.x, y - (g.y - 20)) < reach;

  function step(now) {
    raf = requestAnimationFrame(step);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const px = g.x, py = g.y;
    let flap = 0, open = 1, brake = 0;

    // decide: the like button wins when it shows; otherwise fly while scrolling, land when the reader pauses
    const scrolling = now - lastScroll < o.pauseMs;
    const likeUp = !!end && onScreen(end);
    if (!likeUp) likeSince = 0; else if (!likeSince) likeSince = now;
    if (likeUp) {
      if (now - likeSince > 150 && state !== 'gone' && seat !== end && !(flight && flight.liked)) landOn(end);
    } else if (scrolling) {
      if (state !== 'roam' && !(flight && flight.liked)) takeOff();
    } else if (state === 'roam') {
      const box = nearest();
      if (box) landOn(box);
    }
    if ((state === 'sit' || state === 'startled') && !onScreen(seat)) takeOff();

    if (state === 'flying') {
      const t = clamp((now - flight.t0) / flight.ms, 0, 1);
      const k = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2.4) / 2;
      const to = flight.dest();
      const side = Math.sign(to.x - flight.from.x) || 1;
      g.x = bez(flight.from.x, lerp(flight.from.x, to.x, 0.25), to.x - side * (flight.startled ? 20 : 130), to.x, k);
      g.y = bez(flight.from.y, Math.max(flight.from.y, to.y) + flight.dive * (to.y > flight.from.y ? 0.2 : -0.4), to.y + (flight.land ? flight.dive * 0.45 : 0), to.y, k);
      brake = flight.land ? clamp((t - 0.72) / 0.28, 0, 1) : 0;
      flap = flight.startled || t < 0.28 || brake > 0 ? 1 : 0.12;
      if (t >= 1) { const then = flight.then; flight = null; then(); }
    } else if (state === 'roam') {
      const to = scrolling ? wander(now) : margin(now);
      const stiff = 9, damp = 2 * Math.sqrt(stiff) * 0.85;
      g.vx += ((to.x - g.x) * stiff - g.vx * damp) * dt;
      g.vy += ((to.y - g.y) * stiff - g.vy * damp) * dt;
      g.x += g.vx * dt; g.y += g.vy * dt;
      flap = now - liftedAt < 600 || g.vy < -40 ? 1 : Math.abs(g.vx) + Math.abs(g.vy) > 320 ? 0.6 : 0.3;
    } else if (state === 'startled') {
      if (now > until) landOn(seat);
      else { Object.assign(g, above(seat, (now - circleFrom) / 1000)); flap = 1; }
    } else if (state === 'sit') {
      const p = spot(seat);
      g.x = p.x; g.y = p.y; open = 0;
      // small signs of life
      const c = now % 7000;
      g.look = c > 2600 && c < 3900 ? -16 : c > 5200 && c < 5900 ? 12 : 0;
      if (now % 9000 < 420) { open = 1; flap = 0.5; } // a ruffle
      // the mouse has to leave and come back before it can startle the gull again
      if (!mouse || !nearGull(mouse.x, mouse.y, 48)) armed = true;
      else if (nearGull(mouse.x, mouse.y, 30)) startle();
    }

    if (state === 'flying' || state === 'startled') { g.vx = (g.x - px) / Math.max(dt, 0.001); g.vy = (g.y - py) / Math.max(dt, 0.001); }

    draw(now, dt, flap, open, brake);
    sea.tick(now);
  }

  function draw(now, dt, flap, open, brake) {
    const flying = open > 0.5;
    g.phase += dt * (flap > 0.8 ? 17 : flap > 0.4 ? 11 : 5);
    if (flying && Math.abs(g.vx) > 30) g.face = Math.sign(g.vx);
    if (!flying) g.face = facing;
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
    el.legs.style.display = !flying || brake > 0.15 || state === 'sit' ? '' : 'none';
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
  const onTap = (e) => { if (e.pointerType === 'touch' && nearGull(e.clientX, e.clientY, 36)) { armed = true; startle(); } };
  // a new like sends it away; clicking again (already liked) calls it back, and it stays sitting
  const onLike = () => {
    if (still) return;
    if (end.getAttribute('aria-pressed') === 'true') {
      if (seat !== end) landOn(end);
      return;
    }
    seat = null;
    fly(below, 1500, () => { state = 'gone'; }, { dive: -150, liked: true });
  };
  addEventListener('scroll', onScroll, { passive: true });
  if (fine) addEventListener('pointermove', onMouse, { passive: true });
  addEventListener('pointerdown', onTap, { passive: true });
  if (end) end.addEventListener('click', onLike, { capture: true }); // before the page marks it liked

  // less motion asked for: the gull simply sits where it belongs
  function place() {
    const box = end && onScreen(end) ? end : seat && onScreen(seat) ? seat : nearest();
    layer.style.display = box ? '' : 'none';
    if (!box) return;
    if (box !== seat) { along = 0.12 + Math.random() * 0.76; facing = Math.random() < 0.5 ? -1 : 1; }
    seat = box; state = 'sit';
    Object.assign(g, spot(box));
    draw(1000, 0, 0, 0, 0);
  }

  if (still) { place(); sea.draw(0); }
  else {
    // flies in from the top as the page loads
    const first = nearest();
    if (first) landOn(first, 2300, 150);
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
    removeEventListener('pointerdown', onTap);
    if (end) end.removeEventListener('click', onLike, { capture: true });
    layer.remove(); sea.box.remove(); style.remove();
  };
}
