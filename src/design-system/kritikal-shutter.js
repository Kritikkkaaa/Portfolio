/* Kritikal shutter: every page change on the site closes like a camera iris
   to the point you clicked (0.25s), the screen is bordeaux for an instant,
   and the next page opens from that same point (0.25s).
   Laptop only for now; off for reduced motion. Load it first thing in <head>, without defer. */
(function () {
  var MS = 250, COLOR = '#5a1626', KEY = 'kshut';
  var mq = window.matchMedia;
  function on() {
    return mq && mq('(min-width: 768px)').matches && !mq('(prefers-reduced-motion: reduce)').matches;
  }
  var root = document.documentElement;
  var css = document.createElement('style');
  css.textContent =
    'html.kshut::after{content:"";position:fixed;inset:0;z-index:2147483647;background:' + COLOR +
    ';clip-path:var(--kshut-hole,none);pointer-events:all}';
  document.head.appendChild(css);

  // The bordeaux layer with a round hole of radius r at (x, y): the page shows only through the hole.
  function hole(x, y, r) {
    var w = innerWidth, h = innerHeight;
    root.style.setProperty('--kshut-hole', r <= 0 ? 'none' :
      "path(evenodd,'M0 0H" + w + 'V' + h + 'H0Z M' + (x - r) + ' ' + y +
      'a' + r + ' ' + r + ' 0 1 0 ' + 2 * r + ' 0a' + r + ' ' + r + ' 0 1 0 ' + -2 * r + " 0Z')");
  }
  function far(x, y) { // the hole must start big enough to show the whole screen
    return Math.ceil(Math.max(Math.hypot(x, y), Math.hypot(innerWidth - x, y),
      Math.hypot(x, innerHeight - y), Math.hypot(innerWidth - x, innerHeight - y))) + 2;
  }
  function run(from, to, ease, done) {
    var t0 = performance.now(), x = run.x, y = run.y, over = false;
    function end() { if (over) return; over = true; hole(x, y, to); done(); }
    (function step(now) {
      if (over) return;
      var k = Math.min(1, (now - t0) / MS);
      hole(x, y, from + (to - from) * ease(k));
      if (k < 1) requestAnimationFrame(step); else end();
    })(t0);
    setTimeout(end, MS + 150); // a hidden or busy tab can pause frames: never leave the screen covered
  }
  var easeIn = function (t) { return t * t * t; };            // closing speeds up into the dot
  var easeOut = function (t) { return 1 - Math.pow(1 - t, 3); }; // opening starts fast and settles

  // Arriving: start fully closed, then open from where the last click was.
  var saved = null;
  try { saved = JSON.parse(sessionStorage.getItem(KEY) || 'null'); sessionStorage.removeItem(KEY); } catch (e) {}
  if (saved && Date.now() - saved.t < 4000 && on()) {
    root.classList.add('kshut');
    var open = function () {
      run.x = saved.x * innerWidth; run.y = saved.y * innerHeight;
      run(0, far(run.x, run.y), easeOut, function () { root.classList.remove('kshut'); root.style.removeProperty('--kshut-hole'); });
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { requestAnimationFrame(open); });
    else requestAnimationFrame(open);
  }

  // Back and forward can restore a page frozen mid-close: open it straight away.
  addEventListener('pageshow', function (e) {
    if (e.persisted) { root.classList.remove('kshut'); root.style.removeProperty('--kshut-hole'); }
  });

  // Leaving: on window, so any page script that handles the click itself has already had its turn.
  var leaving = false;
  addEventListener('click', function (e) {
    if (leaving || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !on()) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a || a.hasAttribute('download') || (a.target && a.target !== '_self')) return;
    var url = new URL(a.href, location.href);
    if (url.origin !== location.origin) return;                              // leaving the site: no shutter
    if (url.pathname === location.pathname && url.search === location.search) return; // same page, maybe a #jump
    e.preventDefault();
    leaving = true;
    var x = e.clientX, y = e.clientY;
    if (!e.detail) { var b = a.getBoundingClientRect(); x = b.left + b.width / 2; y = b.top + b.height / 2; } // keyboard
    try { sessionStorage.setItem(KEY, JSON.stringify({ x: x / innerWidth, y: y / innerHeight, t: Date.now() })); } catch (err) {}
    run.x = x; run.y = y;
    root.classList.add('kshut');
    run(far(x, y), 0, easeIn, function () { hole(0, 0, 0); location.href = url.href; setTimeout(function () { leaving = false; }, 1500); });
  });
})();
