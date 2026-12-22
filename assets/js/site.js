/* ==========================================================================
   PINK PALACE VINTAGE BOUTIQUE — behaviour
   No dependencies. Header state, menu, reveal, parallax, the hero film,
   Fort Myers opening-day status.

   The hero film is drawn, not filmed: a plum-dark room at dusk, one warm
   arched window, garments on a rail, dust in the beam. It loops on a fixed
   22s cycle in which every animated value is a function of loop position,
   so the last frame hands back to the first without a seam.
   ========================================================================== */

(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  function $(sel) { return document.querySelector(sel); }
  function $all(sel) {
    return Array.prototype.slice.call(document.querySelectorAll(sel));
  }
  function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }

  /* ======================================================================
     1. Reveal on entry
     ====================================================================== */
  var revealables = $all(".reveal");
  function revealAll() {
    for (var i = 0; i < revealables.length; i++) revealables[i].classList.add("is-in");
  }

  if ("IntersectionObserver" in window && !reduceMotion.matches) {
    var revealer = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          entries[i].target.classList.add("is-in");
          revealer.unobserve(entries[i].target);
        }
      }
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.08 });

    for (var r = 0; r < revealables.length; r++) revealer.observe(revealables[r]);

    // Belt and braces: never leave the page blank if the observer never fires.
    window.setTimeout(function () {
      var stillHidden = $all(".reveal:not(.is-in)");
      for (var k = 0; k < stillHidden.length; k++) {
        var box = stillHidden[k].getBoundingClientRect();
        if (box.top < window.innerHeight) stillHidden[k].classList.add("is-in");
      }
    }, 2500);
  } else {
    revealAll();
  }

  // A jump to an anchor can skip sections the observer never saw. Sweep once
  // the scroll has settled, so nothing lands on a blank block.
  function revealInView() {
    var hidden = $all(".reveal:not(.is-in)");
    for (var i = 0; i < hidden.length; i++) {
      var box = hidden[i].getBoundingClientRect();
      if (box.top < window.innerHeight * 0.98) hidden[i].classList.add("is-in");
    }
  }

  var jumpLinks = $all('a[href^="#"]');
  for (var j = 0; j < jumpLinks.length; j++) {
    jumpLinks[j].addEventListener("click", function () {
      window.setTimeout(revealInView, 120);
      window.setTimeout(revealInView, 780);
    });
  }
  window.addEventListener("hashchange", function () { window.setTimeout(revealInView, 780); });

  // A deep link that lands mid-page should show its section straight away.
  if (window.location.hash && window.location.hash.length > 1) {
    window.setTimeout(revealInView, 400);
    window.setTimeout(revealInView, 1300);
  }

  // The hero's entrance is a CSS animation. If it is throttled or dropped
  // (a tab that loads in the background, a blocked animation), the copy would
  // otherwise stay at opacity 0, so hand it over to a plain visible state.
  var heroEl = $(".hero");
  if (heroEl) {
    window.setTimeout(function () { heroEl.classList.add("is-settled"); }, 2400);
  }

  /* ======================================================================
     2. Masthead
     ====================================================================== */
  var header = $("#js-header");

  function paintHeader() {
    if (!header) return;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    header.classList.toggle("is-stuck", y > 64);
  }

  /* ======================================================================
     3. Small-screen menu
     ====================================================================== */
  var burger = $("#js-burger");
  var menu = $("#js-menu");
  var menuTimer = null;

  function openMenu() {
    if (!menu || !burger) return;
    window.clearTimeout(menuTimer);
    menu.hidden = false;
    document.body.classList.add("menu-open");
    burger.setAttribute("aria-expanded", "true");
    burger.setAttribute("aria-label", "Close menu");
    // next frame, so the transition runs
    window.requestAnimationFrame(function () {
      menu.classList.add("is-open");
    });
    var first = menu.querySelector("a");
    if (first) window.setTimeout(function () { first.focus(); }, 120);
  }

  function closeMenu() {
    if (!menu || !burger) return;
    menu.classList.remove("is-open");
    document.body.classList.remove("menu-open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Open menu");
    menuTimer = window.setTimeout(function () { menu.hidden = true; }, 380);
  }

  if (burger && menu) {
    burger.addEventListener("click", function () {
      if (burger.getAttribute("aria-expanded") === "true") {
        closeMenu();
        burger.focus();
      } else {
        openMenu();
      }
    });

    var menuLinks = $all("#js-menu a");
    for (var ml = 0; ml < menuLinks.length; ml++) {
      menuLinks[ml].addEventListener("click", function () { closeMenu(); });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && burger.getAttribute("aria-expanded") === "true") {
        closeMenu();
        burger.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900 && burger.getAttribute("aria-expanded") === "true") closeMenu();
    });
  }

  /* ======================================================================
     4. Parallax — three depths in the hero, two in the palace figure.
        Transform only, one rAF per scroll frame, measured in document
        coordinates so a transform never feeds back into its own input.
     ====================================================================== */
  var viewportH = window.innerHeight;
  var depthsRaw = [];

  function docTop(el) {
    var top = 0;
    while (el) { top += el.offsetTop; el = el.offsetParent; }
    return top;
  }

  function buildDepths() {
    depthsRaw = [];
    viewportH = window.innerHeight;
    var nodes = $all("[data-depth]");
    for (var i = 0; i < nodes.length; i++) {
      var f = parseFloat(nodes[i].getAttribute("data-depth"));
      if (!f) continue;
      depthsRaw.push({
        el: nodes[i],
        f: f,
        top: docTop(nodes[i]),
        h: nodes[i].offsetHeight
      });
    }
  }

  var queued = false;

  function paintParallax() {
    queued = false;
    if (reduceMotion.matches) return;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    var mid = y + viewportH / 2;

    for (var i = 0; i < depthsRaw.length; i++) {
      var d = depthsRaw[i];
      var centre = d.top + d.h / 2;
      var shift = clamp((centre - mid) * d.f, -220, 220);
      d.el.style.transform = "translate3d(0," + shift.toFixed(2) + "px,0)";
    }
  }

  function requestParallax() {
    if (queued) return;
    queued = true;
    window.requestAnimationFrame(paintParallax);
  }

  buildDepths();

  window.addEventListener("scroll", function () {
    paintHeader();
    paintDock();
    requestParallax();
  }, { passive: true });

  window.addEventListener("resize", function () {
    buildDepths();
    requestParallax();
  });

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener("change", function (e) {
      if (e.matches) {
        for (var i = 0; i < depthsRaw.length; i++) depthsRaw[i].el.style.transform = "";
      } else {
        buildDepths();
        requestParallax();
      }
    });
  }

  paintHeader();
  requestParallax();

  /* ======================================================================
     5. The film
     ====================================================================== */
  var canvas = document.getElementById("js-film");

  function startFilm() {
    if (!canvas || !canvas.getContext) return;
    var ctx = canvas.getContext("2d", { alpha: false });
    if (!ctx) return;

    var LOOP = 22000;            // one seamless cycle
    var W = 1, H = 1, DPR = 1;
    var bgGrad = null, light = null, vignette = null, grainPattern = null;
    var garments = [];
    var motes = [];
    var raf = 0, started = 0, running = false, onScreen = true;

    /* ---- deterministic noise so the room is the same room every visit --- */
    var seed = 20240517;
    function rand() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }

    function offscreen(w, h) {
      var c = document.createElement("canvas");
      c.width = Math.max(1, Math.round(w * DPR));
      c.height = Math.max(1, Math.round(h * DPR));
      var x = c.getContext("2d");
      x.setTransform(DPR, 0, 0, DPR, 0, 0);
      return { canvas: c, ctx: x };
    }

    /* ---- geometry, shared by every pass ------------------------------- */
    var geo = {};
    function layoutGeometry() {
      var portrait = H > W * 1.15;
      geo.portrait = portrait;
      geo.floor = H * 0.82;

      geo.wx = portrait ? W * 0.80 : W * 0.775;               // window centre
      geo.ww = portrait ? Math.min(W * 0.165, H * 0.135)      // half width
                        : Math.min(W * 0.185, H * 0.30);
      geo.wBottom = portrait ? H * 0.525 : H * 0.655;
      geo.wTop = geo.wBottom - geo.ww * 1.62;

      geo.railY = portrait ? H * 0.185 : H * 0.255;
      geo.railX0 = -W * 0.04;
      geo.railX1 = portrait ? W * 0.665 : W * 0.60;

      var railFade = ctx.createLinearGradient(geo.railX0, 0, geo.railX1, 0);
      railFade.addColorStop(0, "rgba(26,9,19,0.92)");
      railFade.addColorStop(0.72, "rgba(26,9,19,0.9)");
      railFade.addColorStop(1, "rgba(26,9,19,0)");
      geo.rail = railFade;

      var railEdge = ctx.createLinearGradient(geo.railX0, 0, geo.railX1, 0);
      railEdge.addColorStop(0, "rgba(255,222,188,0.26)");
      railEdge.addColorStop(0.6, "rgba(255,222,188,0.18)");
      railEdge.addColorStop(1, "rgba(255,222,188,0)");
      geo.railEdge = railEdge;
    }

    /* ---- the light: window, beam, floor pool, string lights ------------ */
    function buildLight() {
      var o = offscreen(W, H);
      var g = o.ctx;

      // ambient bloom around the window
      g.globalCompositeOperation = "lighter";
      var bloom = g.createRadialGradient(
        geo.wx, geo.wBottom - geo.ww, 0,
        geo.wx, geo.wBottom - geo.ww, Math.max(W, H) * 0.9
      );
      bloom.addColorStop(0, "rgba(255,222,186,0.46)");
      bloom.addColorStop(0.30, "rgba(233,158,146,0.16)");
      bloom.addColorStop(0.62, "rgba(150,60,86,0.06)");
      bloom.addColorStop(1, "rgba(60,20,40,0)");
      g.fillStyle = bloom;
      g.fillRect(0, 0, W, H);

      // the arch itself
      g.globalCompositeOperation = "source-over";
      function archPath(c) {
        c.beginPath();
        c.moveTo(geo.wx - geo.ww, geo.wBottom);
        c.lineTo(geo.wx - geo.ww, geo.wTop + geo.ww);
        c.arc(geo.wx, geo.wTop + geo.ww, geo.ww, Math.PI, 0);
        c.lineTo(geo.wx + geo.ww, geo.wBottom);
        c.closePath();
      }

      var glass = g.createLinearGradient(0, geo.wTop, 0, geo.wBottom);
      glass.addColorStop(0, "rgba(255,240,216,0.9)");
      glass.addColorStop(0.45, "rgba(255,210,168,0.86)");
      glass.addColorStop(0.82, "rgba(238,152,142,0.62)");
      glass.addColorStop(1, "rgba(198,96,110,0.4)");
      archPath(g);
      g.fillStyle = glass;
      g.fill();

      // a hot core inside the pane, and edges that fall into shadow
      g.save();
      archPath(g);
      g.clip();
      var core = g.createRadialGradient(
        geo.wx - geo.ww * 0.18, geo.wTop + geo.ww * 1.15, 0,
        geo.wx - geo.ww * 0.18, geo.wTop + geo.ww * 1.15, geo.ww * 1.9
      );
      core.addColorStop(0, "rgba(255,250,238,0.55)");
      core.addColorStop(0.5, "rgba(255,226,196,0.12)");
      core.addColorStop(1, "rgba(255,206,180,0)");
      g.globalCompositeOperation = "lighter";
      g.fillStyle = core;
      g.fillRect(0, 0, W, H);

      g.globalCompositeOperation = "source-over";
      var edge = g.createLinearGradient(geo.wx - geo.ww, 0, geo.wx + geo.ww, 0);
      edge.addColorStop(0, "rgba(38,13,26,0.4)");
      edge.addColorStop(0.22, "rgba(38,13,26,0)");
      edge.addColorStop(0.8, "rgba(38,13,26,0)");
      edge.addColorStop(1, "rgba(26,8,18,0.5)");
      g.fillStyle = edge;
      g.fillRect(0, 0, W, H);

      var floorShadow = g.createLinearGradient(0, geo.wBottom - geo.ww * 0.35, 0, geo.wBottom);
      floorShadow.addColorStop(0, "rgba(24,8,18,0)");
      floorShadow.addColorStop(1, "rgba(24,8,18,0.28)");
      g.fillStyle = floorShadow;
      g.fillRect(0, 0, W, H);
      g.restore();

      // the sill the window sits on
      g.fillStyle = "rgba(18,6,14,0.55)";
      g.fillRect(geo.wx - geo.ww - W * 0.008, geo.wBottom, geo.ww * 2 + W * 0.016, Math.max(4, H * 0.009));
      g.fillStyle = "rgba(255,214,178,0.18)";
      g.fillRect(geo.wx - geo.ww - W * 0.008, geo.wBottom, geo.ww * 2 + W * 0.016, 1);

      // mullions
      g.globalCompositeOperation = "source-over";
      g.strokeStyle = "rgba(32,12,24,0.5)";
      g.lineWidth = Math.max(1.4, W * 0.0022);
      g.beginPath();
      g.moveTo(geo.wx, geo.wTop + 2);
      g.lineTo(geo.wx, geo.wBottom);
      g.moveTo(geo.wx - geo.ww, geo.wTop + geo.ww * 1.3);
      g.lineTo(geo.wx + geo.ww, geo.wTop + geo.ww * 1.3);
      g.stroke();
      g.strokeStyle = "rgba(32,12,24,0.34)";
      g.lineWidth = Math.max(1, W * 0.0013);
      g.beginPath();
      g.moveTo(geo.wx - geo.ww, geo.wTop + geo.ww * 0.62);
      g.lineTo(geo.wx + geo.ww, geo.wTop + geo.ww * 0.62);
      g.stroke();

      // the shaft of light thrown down-left. An elliptical radial wash, so it
      // has no geometric edge to give it away as a shape.
      g.globalCompositeOperation = "lighter";
      var beamLen = Math.max(W, H) * 1.1;
      g.save();
      g.translate(geo.wx - geo.ww * 0.25, geo.wBottom);
      g.rotate(Math.PI * 0.83);
      g.scale(1, 0.46);
      var beam = g.createRadialGradient(0, 0, 0, 0, 0, beamLen * 0.78);
      beam.addColorStop(0, "rgba(255,216,180,0.20)");
      beam.addColorStop(0.3, "rgba(255,200,174,0.075)");
      beam.addColorStop(0.68, "rgba(255,192,170,0.02)");
      beam.addColorStop(1, "rgba(255,192,170,0)");
      g.fillStyle = beam;
      g.beginPath();
      g.arc(0, 0, beamLen, 0, Math.PI * 2);
      g.fill();
      g.restore();

      // pool on the floor
      var pool = g.createRadialGradient(
        geo.wx - geo.ww * 0.5, H * 0.93, 0,
        geo.wx - geo.ww * 0.5, H * 0.93, W * 0.6
      );
      pool.addColorStop(0, "rgba(255,198,164,0.30)");
      pool.addColorStop(0.45, "rgba(226,132,140,0.10)");
      pool.addColorStop(1, "rgba(200,100,120,0)");
      g.fillStyle = pool;
      g.fillRect(0, H * 0.68, W, H * 0.32);

      // string lights across the top — the market, after hours
      var bulbs = 8;
      g.globalCompositeOperation = "lighter";
      for (var i = 0; i < bulbs; i++) {
        var t = i / (bulbs - 1);
        var x = W * (0.06 + t * 0.88);
        var sag = Math.sin(t * Math.PI) * H * 0.055;
        var y = H * 0.055 + sag;
        var r = Math.max(12, W * (0.009 + rand() * 0.007));
        var bulb = g.createRadialGradient(x, y, 0, x, y, r * 4.4);
        bulb.addColorStop(0, "rgba(255,238,206,0.95)");
        bulb.addColorStop(0.16, "rgba(255,206,160,0.5)");
        bulb.addColorStop(0.5, "rgba(226,146,140,0.13)");
        bulb.addColorStop(1, "rgba(226,146,140,0)");
        g.fillStyle = bulb;
        g.beginPath();
        g.arc(x, y, r * 4.4, 0, Math.PI * 2);
        g.fill();
      }

      light = o.canvas;
    }

    /* ---- the room behind everything ------------------------------------ */
    function buildBackground() {
      bgGrad = ctx.createLinearGradient(0, 0, 0, H);
      bgGrad.addColorStop(0, "#170A14");
      bgGrad.addColorStop(0.42, "#22101D");
      bgGrad.addColorStop(0.72, "#2C1322");
      bgGrad.addColorStop(1, "#180A13");
    }

    /* ---- garments ------------------------------------------------------ */
    function buildGarments() {
      garments = [];
      var scale = geo.portrait
        ? Math.min(H * 0.30, W * 0.66)
        : Math.min(H * 0.52, W * 0.30);

      var xs = geo.portrait
        ? [W * 0.18, W * 0.37, W * 0.56]
        : [W * 0.40, W * 0.505, W * 0.60];

      var specs = [
        { x: xs[0], s: scale * 0.9,  phase: 0.0,  kind: "dress" },
        { x: xs[1], s: scale * 1.0,  phase: 0.62, kind: "coat" },
        { x: xs[2], s: scale * 0.74, phase: 0.28, kind: "hat" }
      ];

      // The rim is defined in the garment's own 100 x 200 grid, because the
      // gradient is resolved in the local space of the scaled context.
      for (var i = 0; i < specs.length; i++) {
        var g = specs[i];
        var k = g.s / 200;
        garments.push({
          x: g.x, y: geo.railY, k: k, kind: g.kind,
          phase: g.phase,
          sway: 0.016 + (i * 0.004)
        });
      }
    }

    function garmentPath(c, kind) {
      c.beginPath();
      if (kind === "dress") {
        // a strapless evening dress: flat yoke, narrow waist, full skirt
        c.moveTo(40, 18);
        c.bezierCurveTo(44, 15, 56, 15, 60, 18);
        c.lineTo(63, 23);
        c.bezierCurveTo(64, 38, 62, 50, 61, 60);
        c.lineTo(64, 62);
        c.bezierCurveTo(74, 94, 80, 134, 82, 168);
        c.bezierCurveTo(66, 175, 34, 175, 18, 168);
        c.bezierCurveTo(20, 134, 26, 94, 36, 62);
        c.lineTo(39, 60);
        c.bezierCurveTo(38, 50, 36, 38, 37, 23);
        c.closePath();
      } else if (kind === "coat") {
        // a long coat: sloped shoulders, straight sides, hem at the knee
        c.moveTo(34, 22);
        c.lineTo(41, 15);
        c.lineTo(50, 12);
        c.lineTo(59, 15);
        c.lineTo(66, 22);
        c.lineTo(68, 46);
        c.lineTo(71, 74);
        c.lineTo(73, 104);
        c.lineTo(70, 152);
        c.lineTo(30, 152);
        c.lineTo(27, 104);
        c.lineTo(29, 74);
        c.lineTo(32, 46);
        c.closePath();
      } else {
        // a wide-brimmed hat, hung by its crown
        c.moveTo(50, 20);
        c.bezierCurveTo(40, 20, 33, 30, 33, 46);
        c.lineTo(16, 50);
        c.bezierCurveTo(16, 57, 30, 61, 50, 61);
        c.bezierCurveTo(70, 61, 84, 57, 84, 50);
        c.lineTo(67, 46);
        c.bezierCurveTo(67, 30, 60, 20, 50, 20);
        c.closePath();
      }
    }

    /* ---- dust ---------------------------------------------------------- */
    function buildMotes() {
      motes = [];
      var count = W < 780 ? 34 : 58;
      for (var i = 0; i < count; i++) {
        motes.push({
          x: W * (0.18 + rand() * 0.78),
          y0: rand() * H * 1.3,
          r: 0.7 + rand() * 1.9,
          off: rand(),
          amp: 6 + rand() * 24,
          alpha: 0.14 + rand() * 0.5,
          speed: 0.55 + rand() * 0.75
        });
      }
    }

    /* ---- grain + vignette ---------------------------------------------- */
    function buildGrain() {
      var tile = document.createElement("canvas");
      tile.width = 128; tile.height = 128;
      var tx = tile.getContext("2d");
      var img = tx.createImageData(128, 128);
      var data = img.data;
      for (var i = 0; i < data.length; i += 4) {
        var v = 96 + Math.floor(rand() * 96);
        data[i] = v; data[i + 1] = v; data[i + 2] = v;
        data[i + 3] = 190;
      }
      tx.putImageData(img, 0, 0);
      grainPattern = ctx.createPattern(tile, "repeat");
    }

    function buildVignette() {
      var o = offscreen(W, H);
      var g = o.ctx;
      var v = g.createRadialGradient(
        W * 0.60, H * 0.42, Math.min(W, H) * 0.18,
        W * 0.60, H * 0.42, Math.max(W, H) * 0.92
      );
      v.addColorStop(0, "rgba(10,4,10,0)");
      v.addColorStop(0.55, "rgba(10,4,10,0.24)");
      v.addColorStop(1, "rgba(8,3,9,0.86)");
      g.fillStyle = v;
      g.fillRect(0, 0, W, H);
      vignette = o.canvas;
    }

    /* ---- size ---------------------------------------------------------- */
    function resize() {
      var host = canvas.parentNode;
      var box = host ? host.getBoundingClientRect() : { width: 1200, height: 800 };
      var w = Math.max(320, Math.round(box.width));
      var h = Math.max(320, Math.round(box.height));
      var dpr = Math.min(window.devicePixelRatio || 1, 2);

      // keep the fill rate sane on large phone screens
      var maxPixels = 2600000;
      if (w * h * dpr * dpr > maxPixels) dpr = Math.sqrt(maxPixels / (w * h));

      W = w; H = h; DPR = dpr;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;

      layoutGeometry();
      buildBackground();
      buildLight();
      buildGarments();
      buildMotes();
      buildGrain();
      buildVignette();
    }

    /* ---- one frame ----------------------------------------------------- */
    function drawAt(loopPos) {
      var p = loopPos % 1;
      var twoPi = Math.PI * 2;
      var ang = Math.sin(p * twoPi);

      var camX = Math.sin(p * twoPi) * W * 0.007;
      var camY = Math.cos(p * twoPi) * H * 0.005;
      var camZ = 1 + Math.sin(p * twoPi + 0.6) * 0.012;

      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;

      // room
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.translate(W / 2 + camX, H * 0.55 + camY);
      ctx.scale(camZ, camZ);
      ctx.translate(-W / 2, -H * 0.55);

      // light breathes, very slightly
      var breathe = 0.94 + Math.sin(p * twoPi) * 0.06;
      ctx.globalAlpha = breathe;
      ctx.globalCompositeOperation = "lighter";
      if (light) ctx.drawImage(light, 0, 0, W, H);

      // the rail
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      ctx.strokeStyle = geo.rail || "rgba(28,10,20,0.9)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(geo.railX0, geo.railY);
      ctx.lineTo(geo.railX1, geo.railY);
      ctx.stroke();
      ctx.strokeStyle = geo.railEdge || "rgba(255,222,188,0.22)";
      ctx.lineWidth = 0.8;
      ctx.stroke();

      // garments, swinging on their hangers
      for (var i = 0; i < garments.length; i++) {
        var g = garments[i];
        var sway = Math.sin((p + g.phase) * twoPi) * g.sway + ang * 0.004;

        ctx.save();
        ctx.translate(g.x, g.y - 4 * g.k);
        ctx.rotate(sway);
        ctx.scale(g.k, g.k);

        garmentPath(ctx, g.kind);
        ctx.fillStyle = "rgba(14,6,13,0.94)";
        ctx.fill();

        // edge light on the window side, kept as a plain wash so it stays a
        // highlight rather than an outline drawn round the shape
        ctx.strokeStyle = "rgba(255,214,178,0.07)";
        ctx.lineWidth = 4 / g.k;
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,222,190,0.2)";
        ctx.lineWidth = 1.1 / g.k;
        ctx.stroke();

        // hanger
        ctx.strokeStyle = "rgba(226,190,150,0.35)";
        ctx.lineWidth = 1.6 / g.k;
        ctx.beginPath();
        ctx.moveTo(50, 4);
        ctx.lineTo(50, 14);
        ctx.stroke();

        ctx.restore();
      }

      // dust in the beam
      ctx.globalCompositeOperation = "lighter";
      for (var m = 0; m < motes.length; m++) {
        var mo = motes[m];
        var ph = (p * mo.speed + mo.off) % 1;
        var y = H * 1.12 - ph * H * 1.34;
        var x = mo.x + Math.sin((p + mo.off) * twoPi) * mo.amp;
        var near = clamp((x / W - 0.16) / 0.72, 0, 1);
        var a = mo.alpha * (0.18 + 0.82 * near) * (0.6 + 0.4 * Math.sin((p + mo.off) * twoPi * 2));
        if (a <= 0.01) continue;
        ctx.globalAlpha = clamp(a, 0, 0.8);
        ctx.fillStyle = "rgba(255,236,208,0.95)";
        ctx.beginPath();
        ctx.arc(x, y, mo.r, 0, twoPi);
        ctx.fill();
      }

      ctx.restore();

      // vignette + grain over the whole frame
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      if (vignette) ctx.drawImage(vignette, 0, 0, W, H);

      if (grainPattern) {
        var gx = Math.floor(rand() * 128);
        var gy = Math.floor(rand() * 128);
        ctx.save();
        ctx.globalCompositeOperation = "overlay";
        ctx.globalAlpha = 0.42;
        ctx.translate(-gx, -gy);
        ctx.fillStyle = grainPattern;
        ctx.fillRect(0, 0, W + 128, H + 128);
        ctx.restore();
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    }

    /* ---- the clock ----------------------------------------------------- */
    var elapsedBase = 0;      // where the loop was when it last paused
    var startedAt = 0;

    function tick(now) {
      if (!running) return;
      var elapsed = (elapsedBase + (now - startedAt)) % LOOP;
      drawAt(elapsed / LOOP);
      raf = window.requestAnimationFrame(tick);
    }

    function play() {
      if (running || reduceMotion.matches) return;
      running = true;
      startedAt = window.performance && window.performance.now
        ? window.performance.now()
        : Date.now();
      raf = window.requestAnimationFrame(tick);
    }

    function pause() {
      if (running) {
        var now = window.performance && window.performance.now
          ? window.performance.now()
          : Date.now();
        elapsedBase = (elapsedBase + (now - startedAt)) % LOOP;
      }
      running = false;
      if (raf) window.cancelAnimationFrame(raf);
      raf = 0;
    }

    resize();
    drawAt(0);

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        onScreen = entries[0].isIntersecting;
        if (onScreen && !document.hidden) play(); else pause();
      }, { rootMargin: "160px 0px" }).observe(canvas);
    } else {
      play();
    }

    document.addEventListener("visibilitychange", function () {
      if (document.hidden) pause();
      else if (onScreen) play();
    });

    if (reduceMotion.addEventListener) {
      reduceMotion.addEventListener("change", function (e) {
        if (e.matches) { pause(); drawAt(0); }
        else if (onScreen) play();
      });
    }

    // redraw the still frame on resize when motion is reduced
    var resizeTimer = 0;
    window.addEventListener("resize", function () {
      window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () {
        var wasRunning = running;
        pause();
        resize();
        if (reduceMotion.matches || !wasRunning) drawAt(elapsedBase / LOOP);
        if (!reduceMotion.matches && onScreen) play();
      }, 220);
    });
  }

  if (canvas) {
    try { startFilm(); } catch (err) { /* the SVG poster stands in */ }
  }

  /* ======================================================================
     6. Dock
     ====================================================================== */
  var dock = $("#js-dock");

  function paintDock() {
    if (!dock) return;
    var y = window.pageYOffset || document.documentElement.scrollTop || 0;
    dock.classList.toggle("is-visible", y > window.innerHeight * 0.7);
  }
  paintDock();

  /* ======================================================================
     7. Fort Myers time, today's row, and an honest open/closed line
     ====================================================================== */
  var OPEN_DAYS = { 0: true, 5: true, 6: true };   // Sunday, Friday, Saturday
  var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  var clockEl = $("#js-clock");
  var zoneEl = $("#js-zone");
  var statusEl = $("#js-status");
  var statusText = $("#js-status-text");
  var weekRows = $all("#js-week li");
  var yearEl = $("#js-year");

  function fortMyersNow() {
    var now = new Date();
    var day = now.getDay();
    var hours = now.getHours();
    var minutes = now.getMinutes();
    var zone = "ET";
    try {
      var parts = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York",
        hour12: false, weekday: "short", hour: "2-digit", minute: "2-digit"
      }).formatToParts(now);
      var map = {};
      for (var i = 0; i < parts.length; i++) map[parts[i].type] = parts[i].value;
      var idx = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(map.weekday);
      if (idx > -1) day = idx;
      hours = parseInt(map.hour, 10) % 24;
      minutes = parseInt(map.minute, 10);
    } catch (err) { /* fall back to the device clock */ }

    try {
      var z = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/New_York", timeZoneName: "short"
      }).formatToParts(now).filter(function (p) { return p.type === "timeZoneName"; })[0].value;
      zone = z === "EDT" || z === "EST" ? z : (z.indexOf("-04") > -1 ? "EDT" : "EST");
    } catch (err2) { /* keep ET */ }

    return { day: day, hours: hours, minutes: minutes, zone: zone };
  }

  function nextOpenDay(day) {
    for (var i = 1; i <= 7; i++) {
      var d = (day + i) % 7;
      if (OPEN_DAYS[d]) return d;
    }
    return 5;
  }

  function renderTime() {
    var now = fortMyersNow();
    var h12 = now.hours % 12 || 12;
    var mm = now.minutes < 10 ? "0" + now.minutes : String(now.minutes);
    var meridiem = now.hours < 12 ? "am" : "pm";

    if (clockEl) {
      clockEl.textContent = h12 + ":" + mm + " " + meridiem;
      clockEl.setAttribute("datetime", "T" + (now.hours < 10 ? "0" : "") + now.hours + ":" + mm);
    }
    if (zoneEl) zoneEl.textContent = now.zone;

    for (var i = 0; i < weekRows.length; i++) {
      weekRows[i].classList.toggle(
        "is-today",
        Number(weekRows[i].getAttribute("data-day")) === now.day
      );
    }

    if (statusEl && statusText) {
      if (OPEN_DAYS[now.day]) {
        statusEl.setAttribute("data-open", "true");
        statusText.textContent = "Shopping day today — confirm hours by phone";
      } else {
        statusEl.setAttribute("data-open", "false");
        statusText.textContent = "Closed today · opens " + DAY_NAMES[nextOpenDay(now.day)];
      }
    }
  }

  renderTime();
  window.setInterval(renderTime, 60000);

  if (yearEl) yearEl.textContent = String(new Date().getFullYear());
})();
