/*
  The site's motion, run by GSAP (js/gsap-3.12.5.min.js and js/ScrollTrigger-3.12.5.min.js).

  The page is complete without this file: every part is visible in the HTML and CSS alone,
  so if a script fails to load, nothing stays hidden. What it adds:

  - Home page: the orb intro. A floating orb of amber light turns into the E&E logo, then flies
    into the gold of the "&" until the page shows through (the portfolio's fly-in, 10% quicker).
  - Every page: the particle field drifts behind everything. The header's contents drop in and
    the hero comes in: the words rise (on the home page the heading sharpens as it rises) and the
    logo on the right sharpens into place with a sweep of light. Hovering the logo makes it lean
    towards the pointer, with a light that follows the pointer across it.
  - Everywhere: hovering or tabbing to a service (in the tiles or the menu) plays its icon
    again. The menu's items drop in when it opens. FAQ answers slide open and shut.
  - Phones: the Call / Text bar slides up once the top of the page has scrolled away.

  People who've asked their device for less motion get none of this: things simply appear
  and change state at once, the icons hold still and the call bar stays put. Headings and
  paragraphs are never animated letter by letter; text at most fades in with its section.
*/
(function () {
  "use strict";

  var root = document.documentElement;
  if (!window.gsap) {
    // GSAP didn't load. The CSS shows everything on its own after a moment.
    return;
  }
  var gsap = window.gsap;
  if (window.ScrollTrigger) {
    gsap.registerPlugin(window.ScrollTrigger);
  }

  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var arrive = "expo.out";

  // ---------- Each service's icon gesture ----------
  // One short, one-off move per trade. Each returns a paused timeline, played on landing,
  // hover and keyboard focus. A gesture already playing finishes before it can start again.
  var gestures = {
    electrical: function (icon) {
      // The bolt strikes from the ground up: it's drawn in from its bottom tip to the top,
      // speeding up as it climbs, then flashes once and settles. immediateRender: false keeps
      // the bolt whole until the strike actually plays.
      return gsap.timeline({ paused: true })
        .fromTo(icon,
          { clipPath: "inset(100% 0% 0% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: 0.24, ease: "power2.in", immediateRender: false })
        .to(icon, { scale: 1.22, duration: 0.07, ease: "power2.out" })
        .to(icon, { opacity: 0.55, duration: 0.05, ease: "none", yoyo: true, repeat: 1 }, "<")
        .to(icon, { scale: 1, duration: 0.3, ease: "power3.out" })
        .set(icon, { clearProps: "clipPath" });
    },
    maintenance: function (icon) {
      // The wrench tightens a nut: a nut pops into its jaw, the wrench ratchets it three
      // clicks (turning together, then the wrench snaps back while the nut stays put), the
      // nut pulses tight and vanishes, and the wrench twirls once like a tool being flipped.
      // (The nut is in the HTML, hidden by the CSS until this plays.)
      var wrench = icon.querySelector(".wrench");
      var nut = icon.querySelector(".wrench-nut");
      var job = gsap.timeline({ paused: true });
      if (!wrench || !nut) {
        return job;
      }
      var jaw = "14.6 9.4";
      job.fromTo(nut,
        { scale: 0, opacity: 0, svgOrigin: jaw },
        { scale: 1, opacity: 1, svgOrigin: jaw, duration: 0.22, ease: "back.out(2)", immediateRender: false }, 0);
      [0, 1, 2].forEach(function (click) {
        var at = 0.26 + click * 0.26;
        job
          .to([wrench, nut], { rotation: "-=30", svgOrigin: jaw, duration: 0.16, ease: "power2.inOut" }, at)
          .to(wrench, { rotation: "+=30", svgOrigin: jaw, duration: 0.08, ease: "power1.out" }, at + 0.17);
      });
      return job
        .to(nut, { scale: 1.3, svgOrigin: jaw, duration: 0.08, ease: "power2.out" }, 1.06)
        .to(nut, { scale: 0.4, opacity: 0, svgOrigin: jaw, duration: 0.2, ease: "power2.in" }, 1.14)
        .to(wrench, { rotation: -360, svgOrigin: "12 12", duration: 0.5, ease: "power2.inOut" }, 1.12)
        .set([wrench, nut], { clearProps: "transform,opacity" });
    },
    trees: function (icon) {
      // A little tree removal: the branches are stripped from the bottom up, the top is
      // lowered down the trunk, the bare pole timbers over, and a fresh tree grows back.
      // (The icon is drawn in those parts in the HTML, and looks whole without this.)
      var lowLeft = icon.querySelector(".tree-low.tree-left");
      var lowRight = icon.querySelector(".tree-low.tree-right");
      var highLeft = icon.querySelector(".tree-high.tree-left");
      var highRight = icon.querySelector(".tree-high.tree-right");
      var top = icon.querySelector(".tree-top");
      var pole = icon.querySelector(".tree-pole");
      var removal = gsap.timeline({ paused: true });
      if (!lowLeft || !lowRight || !highLeft || !highRight || !top || !pole) {
        return removal;
      }
      var parts = [lowLeft, lowRight, highLeft, highRight, top, pole];

      /** One side of a layer of branches, cut and dropping away from the trunk. */
      function strip(branch, side, at) {
        removal.to(branch, {
          x: 3.5 * side, y: 4, rotation: 35 * side, opacity: 0,
          svgOrigin: "12 " + (branch.classList.contains("tree-low") ? "17" : "11"),
          duration: 0.3, ease: "power2.in"
        }, at);
      }

      strip(lowLeft, -1, 0);
      strip(lowRight, 1, 0.06);
      strip(highLeft, -1, 0.28);
      strip(highRight, 1, 0.34);
      removal
        // The top is lowered down the pole, like it's on a rope, and set on the ground.
        .to(top, { y: 13, duration: 0.42, ease: "sine.inOut" }, 0.6)
        .to(top, { opacity: 0, duration: 0.12 }, 0.96)
        // Timber! The bare pole falls over from its base and lands.
        .to(pole, { rotation: 88, svgOrigin: "12 22", duration: 0.36, ease: "power2.in" }, 1.04)
        .to(pole, { rotation: 82, svgOrigin: "12 22", duration: 0.08, ease: "power1.out" }, 1.4)
        .to(pole, { opacity: 0, duration: 0.14 }, 1.44)
        // A new tree grows back from the ground.
        .set(parts, { clearProps: "transform,opacity" }, 1.58)
        .fromTo(icon,
          { scale: 0, transformOrigin: "50% 100%" },
          { scale: 1, duration: 0.38, ease: "back.out(1.6)", immediateRender: false }, 1.58);
      return removal;
    },
    concrete: function (icon) {
      // The wall goes up: the footing pours in from the left, then each block drops onto it
      // one by one, the bottom row left to right, then the top row, landing with a little
      // squash. (The icon is drawn as the footing and five blocks in the HTML, bottom row
      // first, and looks whole without this.)
      var footing = icon.querySelector(".wall-footing");
      var bricks = gsap.utils.toArray(icon.querySelectorAll(".wall-brick"));
      var wall = gsap.timeline({ paused: true });
      if (!footing || bricks.length !== 5) {
        return wall;
      }
      // Everything starts out of place. immediateRender: false keeps the wall whole until
      // the build actually plays.
      wall
        .set(footing, { scaleX: 0, svgOrigin: "2 21", immediateRender: false }, 0)
        .set(bricks, { y: -7, opacity: 0, immediateRender: false }, 0)
        .to(footing, { scaleX: 1, svgOrigin: "2 21", duration: 0.3, ease: "power3.out" }, 0);
      bricks.forEach(function (brick, index) {
        var at = 0.24 + index * 0.13;
        wall
          .to(brick, { opacity: 1, duration: 0.08 }, at)
          .to(brick, { y: 0, duration: 0.2, ease: "power2.in" }, at)
          .to(brick, { scaleY: 0.8, scaleX: 1.06, transformOrigin: "50% 100%", duration: 0.05, ease: "power1.out" }, at + 0.2)
          .to(brick, { scaleY: 1, scaleX: 1, duration: 0.16, ease: "power2.out" }, at + 0.25);
      });
      return wall.set(bricks.concat(footing), { clearProps: "transform,opacity" });
    },
    remodels: function (icon) {
      // The house goes up piece by piece: the two walls rise from the ground, the beam over
      // the door drops in, then the roof lands on top and the whole house settles.
      // (The icon is drawn in those four parts in the HTML, and looks whole without this.)
      var walls = icon.querySelectorAll(".house-wall");
      var lintel = icon.querySelector(".house-lintel");
      var roof = icon.querySelector(".house-roof");
      gsap.set(icon, { transformOrigin: "50% 100%" });
      var build = gsap.timeline({ paused: true });
      if (walls.length !== 2 || !lintel || !roof) {
        return build;
      }
      // Each piece starts out of place. immediateRender: false keeps the house whole until
      // the build actually plays.
      build
        .set(walls, { scaleY: 0, transformOrigin: "50% 100%", immediateRender: false }, 0)
        .set(lintel, { y: -5, opacity: 0, immediateRender: false }, 0)
        .set(roof, { y: -9, opacity: 0, immediateRender: false }, 0)
        // About 1.7 seconds in all, slow enough to watch each piece go on.
        .to(walls, { scaleY: 1, duration: 0.45, ease: "power3.out", stagger: 0.18 }, 0)
        .to(lintel, { y: 0, opacity: 1, duration: 0.3, ease: "power2.out" }, 0.5)
        .to(roof, { opacity: 1, duration: 0.12 }, 0.78)
        .to(roof, { y: 0, duration: 0.4, ease: "power2.in" }, 0.78)
        .to(icon, { scaleY: 0.88, scaleX: 1.07, duration: 0.08, ease: "power1.out" }, 1.18)
        .to(icon, { scaleY: 1, scaleX: 1, duration: 0.45, ease: "power3.out" }, 1.26);
      return build;
    }
  };

  /** The service a link points to ("electrical", "trees"...), from its address. */
  function serviceOf(link) {
    var href = (link.getAttribute("href") || "").replace(/^\.?\//, "");
    return gestures[href] ? href : null;
  }

  /** Gives a link's icon its gesture, played on hover and focus. Returns the timeline. */
  function wireGesture(link, icon) {
    var service = serviceOf(link);
    if (!service || !icon) {
      return null;
    }
    var gesture = gestures[service](icon);
    function play() {
      if (!gesture.isActive()) {
        gesture.restart();
      }
    }
    link.addEventListener("pointerenter", function (event) {
      if (event.pointerType === "mouse") {
        play();
      }
    });
    link.addEventListener("focus", play);
    return gesture;
  }

  var tileGestures = new Map();
  if (!calm) {
    document.querySelectorAll(".picker-option").forEach(function (tile) {
      var gesture = wireGesture(tile, tile.querySelector(".picker-icon"));
      if (gesture) {
        tileGestures.set(tile, gesture);
      }
    });
    document.querySelectorAll(".nav-service").forEach(function (link) {
      wireGesture(link, link.querySelector("svg"));
    });
  }

  // ---------- Every page: the header and the hero come in ----------
  // Until this script adds "motion-on" to the page, the CSS holds back the header's contents,
  // the inner pages' logo and the phone call bar (see "Motion" in style.css), and shows them
  // anyway after two seconds if it never comes. The entrances below set their starting points
  // in the same go, so the page is never drawn between the CSS letting go and GSAP taking over.
  // On the home page they wait for the orb intro to uncover the page.
  var hero = document.querySelector(".hero");
  var home = hero && hero.classList.contains("hero-intro") ? hero : null;
  var header = document.querySelector(".site-header");
  var headerBits = header ? header.querySelectorAll(".brand, .header-links li, .header-status, .header-inner > .button-small, .menu-button") : [];
  var late = performance.now() > 1600;
  var staged = hero && !calm && !late;
  var heroBits = [];
  var heroLogo = hero ? hero.querySelector(".hero-logo") : null;

  if (staged) {
    if (home) {
      // The home hero, like the portfolio's: the label, then the two lines of the heading
      // sharpen as they rise, then the line under it, the buttons and "Scroll".
      heroBits = [".hero-status", ".hero-line", ".hero-intro .lead", ".hero-actions > *", ".hero-scroll"];
      gsap.set(".hero-status", { opacity: 0, y: 10 });
      gsap.set(".hero-line", { opacity: 0, y: 26, filter: "blur(8px)" });
      gsap.set(".hero-intro .lead", { opacity: 0, y: 16 });
      gsap.set(".hero-actions > *", { opacity: 0, y: 18, transition: "none" });
      gsap.set(".hero-scroll", { opacity: 0 });
    } else {
      // An inner page's words wait a beat below.
      heroBits = hero.querySelectorAll(".hero-inner > *");
      gsap.set(heroBits, { opacity: 0, y: 18, transition: "none" });
    }
    // The logo starts too big, blurred and unseen.
    if (heroLogo) {
      gsap.set(heroLogo, { opacity: 0, scale: 1.14, filter: "blur(10px)" });
    }
    gsap.set(headerBits, { opacity: 0, y: -22, transition: "none" });
  } else {
    // Too late to stage an entrance the visitor half saw, or less motion: show it all as it is.
    staged = false;
  }
  root.classList.add("motion-on");

  function enterHero() {
    if (!staged) {
      return;
    }
    staged = false;
    var show = gsap.timeline({ defaults: { ease: arrive } });
    if (home) {
      show
        .to(".hero-status", { opacity: 1, y: 0, duration: 0.6, clearProps: "transform" }, 0)
        .to(".hero-line", { opacity: 1, y: 0, filter: "blur(0px)", duration: 0.9, stagger: 0.12, clearProps: "filter,transform" }, 0.08)
        .to(".hero-intro .lead", { opacity: 1, y: 0, duration: 0.7, clearProps: "transform" }, 0.4)
        .to(".hero-actions > *", { opacity: 1, y: 0, duration: 0.7, stagger: 0.08, clearProps: "transform,transition" }, 0.5)
        .to(".hero-scroll", { opacity: 1, duration: 0.8, clearProps: "opacity" }, 1.1);
    } else {
      show.to(heroBits, { opacity: 1, y: 0, duration: 0.7, stagger: 0.07, clearProps: "transform,transition" }, 0.1);
    }
    if (heroLogo) {
      var at = home ? 0.3 : 0;
      show
        .to(heroLogo, { opacity: 1, scale: 1, filter: "blur(0px)", duration: 1.1, ease: "power3.out", clearProps: "opacity,transform,filter" }, at)
        // Once it's in, one sweep of light across it.
        // (At 250% wide, 90% puts the band just off the logo's left edge and 10% just off its right.)
        .fromTo(heroLogo, { "--shine-x": "90%", "--shine-o": 1 },
          { "--shine-x": "10%", duration: 1, ease: "power1.inOut", immediateRender: false }, at + 0.9)
        .set(heroLogo, { "--shine-o": 0 });
    }
    // The header's contents drop in one after another, and an amber line draws across under it and fades.
    if (header) {
      show
        .to(headerBits, { opacity: 1, y: 0, duration: 0.6, stagger: 0.07, clearProps: "transform,opacity,transition" }, 0.05)
        .fromTo(header, { "--line-s": 0, "--line-o": 1 },
          { "--line-s": 1, duration: 0.7, ease: "power2.inOut", immediateRender: false }, 0.25)
        .to(header, { "--line-o": 0, duration: 0.7, ease: "power1.out" }, 1.05);
    }
  }

  // ---------- Every hero: the logo leans towards the pointer ----------
  // On hover the CSS lifts the logo, grows its glow and sweeps a band of light over it
  // (style.css, "Hero logo"). This adds the lean: the logo tips up to 10 degrees towards the
  // pointer, and a warm light follows the pointer across it. Mouse and trackpad only.
  if (heroLogo && !calm && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var art = heroLogo.querySelector(".hero-logo-art");
    var lean = { rx: 0, ry: 0, gx: 50, gy: 40 };
    var setLean = function () {
      art.style.setProperty("--rx", lean.rx.toFixed(2) + "deg");
      art.style.setProperty("--ry", lean.ry.toFixed(2) + "deg");
      art.style.setProperty("--gx", lean.gx.toFixed(1) + "%");
      art.style.setProperty("--gy", lean.gy.toFixed(1) + "%");
    };
    heroLogo.addEventListener("pointermove", function (event) {
      var r = heroLogo.getBoundingClientRect();
      var x = (event.clientX - r.left) / r.width;
      var y = (event.clientY - r.top) / r.height;
      gsap.to(lean, {
        rx: (0.5 - y) * 20, ry: (x - 0.5) * 20, gx: x * 100, gy: y * 100,
        duration: 0.5, ease: "power3.out", overwrite: true, onUpdate: setLean
      });
    });
    heroLogo.addEventListener("pointerleave", function () {
      gsap.to(lean, { rx: 0, ry: 0, gx: 50, gy: 40, duration: 0.9, ease: "elastic.out(1, 0.5)", overwrite: true, onUpdate: setLean });
    });
  }

  // ---------- Home page: the orb intro ----------
  // The first thing you see (index.html, style.css "Orb intro"): an orb of amber light, a few
  // thousand points on a turning sphere, floating gently. The points fly apart and land as the
  // E&E logo, which sharpens into the real picture. After a short rest it flies into the gold
  // of the "&", faster and faster, until the page shows through. The fly-in is the portfolio's
  // (its Rubik's cube flies into the green the same way), 10% quicker.
  //
  // The page doesn't scroll underneath while it plays. Scrolling or pressing a key hurries it
  // along; Tab or Escape hurries it most. It's skipped when you arrive at a #section link, and
  // never runs for less motion (the CSS never shows the cover then).
  var intro = document.querySelector(".orb-intro");
  if (intro) {
    if (!calm && !location.hash) {
      playIntro(intro);
    } else {
      intro.remove();
      enterHero();
    }
  } else {
    enterHero();
  }

  function playIntro(intro) {
    intro.classList.add("is-live");
    root.classList.add("intro-lock");
    // A reload starts at the top too, with the intro, instead of jumping back down the page.
    if ("scrollRestoration" in history) {
      history.scrollRestoration = "manual";
    }
    window.scrollTo(0, 0);

    var FLOAT = 1.5;    // seconds the orb floats before it turns into the logo
    var MORPH = 1.7;    // seconds the points take to fly into the logo's shape
    var RESOLVE = 0.45; // seconds the points take to hand over to the sharp logo
    var HOLD = 0.35;    // seconds the logo rests before flying in (the portfolio's)
    var REVEAL = 2.4 * 0.9; // seconds the fly-in and fade take: the portfolio's 2.4, 10% quicker

    var small = window.matchMedia("(max-width: 700px)").matches;
    var COUNT = small ? 1700 : 3200;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var canvas = document.createElement("canvas");
    var ctx = canvas.getContext("2d");
    intro.appendChild(canvas);

    var W = 0, H = 0;
    function size() {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    size();

    // E&E's colours for the orb: the spark, the amber and the hot orange.
    var SPARK = [255, 241, 184], AMBER = [245, 179, 1], HOT = [255, 122, 24];
    function mix(a, b, k) {
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
    }

    // Each point's place on the sphere (a Fibonacci spiral, so they're evenly spread), its
    // colour, and later its spot and colour in the logo.
    var pts = [];
    var golden = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < COUNT; i++) {
      var y = 1 - (i / (COUNT - 1)) * 2;
      var r = Math.sqrt(1 - y * y);
      var th = golden * i;
      var k = Math.min(1, Math.max(0, 0.5 - y * 0.35 + (Math.random() - 0.5) * 0.5));
      pts.push({
        sx: Math.cos(th) * r, sy: y, sz: Math.sin(th) * r,
        c: k < 0.5 ? mix(SPARK, AMBER, k * 2) : mix(AMBER, HOT, k * 2 - 1),
        size: 1 + Math.pow(Math.random(), 2) * 1.8,
        delay: Math.random() * 0.35,
        swirl: (Math.random() - 0.5) * 2,
        tx: 0, ty: 0, tc: null
      });
    }

    // The logo, measured once it loads: where it sits on screen and which of its pixels are solid.
    var logo = new Image();
    var box = null;     // { x, y, w, h } of the logo on screen
    var focus = null;   // the middle of the "&", which the fly-in heads for, and how wide the "&" is
    var step = 4;       // the size of one logo point on screen
    var logoReady = false;
    logo.decoding = "async";
    logo.src = "logo.webp";

    function layoutLogo() {
      var ratio = logo.naturalWidth / logo.naturalHeight;
      var w = Math.min(W * (small ? 0.84 : 0.62), 640, H * 0.6 * ratio);
      var h = w / ratio;
      box = { x: (W - w) / 2, y: (H - h) / 2, w: w, h: h };
    }

    function measureLogo() {
      layoutLogo();
      // Read the logo's pixels at a size small enough to scan quickly.
      var sw = Math.round(Math.min(box.w, 420));
      var sh = Math.round(sw * box.h / box.w);
      var scan = document.createElement("canvas");
      scan.width = sw;
      scan.height = sh;
      var sctx = scan.getContext("2d", { willReadFrequently: true });
      sctx.drawImage(logo, 0, 0, sw, sh);
      var data;
      try {
        data = sctx.getImageData(0, 0, sw, sh).data;
      } catch (error) {
        return false;
      }
      var solid = [];
      var gold = [];
      for (var yy = 0; yy < sh; yy += 1) {
        for (var xx = 0; xx < sw; xx += 1) {
          var o = (yy * sw + xx) * 4;
          if (data[o + 3] > 150) {
            solid.push(o);
            if (data[o] > 200 && data[o + 1] > 140 && data[o + 2] < 90) {
              gold.push(o);
            }
          }
        }
      }
      if (!solid.length) {
        return false;
      }
      // Each point gets a random solid pixel; the points are about the size it takes to fill the logo.
      var scale = box.w / sw;
      step = Math.max(1.6, Math.sqrt(solid.length / COUNT) * scale * 1.05);
      pts.forEach(function (p) {
        var o = solid[Math.floor(Math.random() * solid.length)];
        var px = (o / 4) % sw, py = Math.floor(o / 4 / sw);
        p.tx = box.x + (px + 0.5) * scale;
        p.ty = box.y + (py + 0.5) * scale;
        p.tc = [data[o], data[o + 1], data[o + 2]];
      });
      // The fly-in's target: the middle of the "&". It's the one solid patch of gold in the
      // middle of the logo, so start at the gold nearest the middle, take every gold pixel joined
      // to it, and aim at the centre of the box round them.
      var isGold = function (x, y) {
        var q = (y * sw + x) * 4;
        return data[q + 3] > 150 && data[q] > 190 && data[q + 1] > 130 && data[q + 2] < 110;
      };
      var mx = Math.round(sw * 0.5), my = Math.round(sh * 0.47);
      var seed = null;
      for (var rad = 0; rad < sw * 0.12 && !seed; rad++) {
        for (var ang = 0; ang < 360 && !seed; ang += 6) {
          var sx = Math.round(mx + Math.cos(ang * Math.PI / 180) * rad);
          var sy = Math.round(my + Math.sin(ang * Math.PI / 180) * rad);
          if (isGold(sx, sy)) {
            seed = [sx, sy];
          }
        }
      }
      var amp = null;
      if (seed) {
        // Kept inside the logo's middle, so the fill can't run off into the gold banner below.
        var x0 = Math.round(sw * 0.3), x1 = Math.round(sw * 0.7);
        var y0 = Math.round(sh * 0.3), y1 = Math.round(sh * 0.62);
        var seen = new Uint8Array(sw * sh);
        var stack = [seed];
        var minX = sw, maxX = 0, minY = sh, maxY = 0;
        seen[seed[1] * sw + seed[0]] = 1;
        while (stack.length) {
          var c = stack.pop();
          minX = Math.min(minX, c[0]);
          maxX = Math.max(maxX, c[0]);
          minY = Math.min(minY, c[1]);
          maxY = Math.max(maxY, c[1]);
          for (var d = 0; d < 4; d++) {
            var nx = c[0] + (d === 0 ? 1 : d === 1 ? -1 : 0);
            var ny = c[1] + (d === 2 ? 1 : d === 3 ? -1 : 0);
            if (nx >= x0 && nx <= x1 && ny >= y0 && ny <= y1 && !seen[ny * sw + nx] && isGold(nx, ny)) {
              seen[ny * sw + nx] = 1;
              stack.push([nx, ny]);
            }
          }
        }
        var aw = (maxX - minX) / sw;
        // A believable "&": wider than a sliver, narrower than the whole middle.
        if (aw > 0.08 && aw < 0.36) {
          amp = { fx: (minX + maxX + 1) / 2 / sw, fy: (minY + maxY + 1) / 2 / sh, w: aw };
        }
      }
      // If it can't be found, the middle of the "&" as it sits in today's logo.
      focus = amp || { fx: 0.495, fy: 0.473, w: 0.23 };
      return true;
    }

    logo.onload = function () {
      logoReady = measureLogo();
      if (!logoReady) {
        skipMorph();
      }
    };
    logo.onerror = skipMorph;

    // What the timeline moves; draw() reads it every frame.
    var state = { appear: 0, morph: 0, resolve: 0, fade: 0 };
    var t0 = performance.now();
    var pace = 1;
    var done = false;
    var seq = gsap.timeline({ paused: true });
    var revealing = null;

    function ease(x) {
      // power3.inOut
      return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    }

    function draw() {
      var t = (performance.now() - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      var R = Math.min(W, H) * (small ? 0.26 : 0.2);
      var cx = W / 2;
      // Floating: the orb bobs gently up and down.
      var cy = H / 2 + Math.sin(t * 1.5) * Math.min(14, H * 0.015);
      var ry = t * 0.55, rx = 0.38;
      var cosY = Math.cos(ry), sinY = Math.sin(ry), cosX = Math.cos(rx), sinX = Math.sin(rx);
      var m = logoReady ? state.morph : 0;
      var a = state.appear * (1 - state.resolve);

      // The orb's soft glow, fading as it turns into the logo.
      var glow = state.appear * (1 - Math.min(1, m * 1.6));
      if (glow > 0.01) {
        var g = ctx.createRadialGradient(cx, cy, 0, cx, cy, R * 1.9);
        g.addColorStop(0, "rgba(245, 179, 1, " + (0.22 * glow) + ")");
        g.addColorStop(0.45, "rgba(255, 122, 24, " + (0.08 * glow) + ")");
        g.addColorStop(1, "rgba(255, 122, 24, 0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }

      if (a > 0.003) {
        var grow = 0.6 + 0.4 * state.appear;
        for (var i = 0; i < pts.length; i++) {
          var p = pts[i];
          // Turn the sphere point, then tilt it towards you.
          var x1 = p.sx * cosY + p.sz * sinY;
          var z1 = -p.sx * sinY + p.sz * cosY;
          var y1 = p.sy * cosX - z1 * sinX;
          var z2 = p.sy * sinX + z1 * cosX;
          var depth = z2 * 0.5 + 0.5; // 0 at the back, 1 at the front
          var ox = cx + x1 * R * grow;
          var oy = cy + y1 * R * grow;
          var alpha = 0.25 + 0.75 * depth;
          var s = p.size * (0.7 + 0.6 * depth);
          var col = p.c;
          var x = ox, yv = oy;
          if (m > 0) {
            var local = Math.min(1, Math.max(0, (m * 1.35 - p.delay) / 1));
            var e = ease(local);
            // A little sideways swing on the way, so they swirl into place rather than slide.
            var swing = Math.sin(e * Math.PI) * p.swirl * R * 0.35;
            x = ox + (p.tx - ox) * e + swing;
            yv = oy + (p.ty - oy) * e - swing * 0.4;
            alpha = alpha + (1 - alpha) * e;
            s = s + (step - s) * e;
            col = mix(p.c, p.tc, e);
          }
          ctx.globalAlpha = alpha * a;
          ctx.fillStyle = "rgb(" + (col[0] | 0) + "," + (col[1] | 0) + "," + (col[2] | 0) + ")";
          ctx.fillRect(x - s / 2, yv - s / 2, s, s);
        }
        ctx.globalAlpha = 1;
      }

      // The real logo, sharpening in over the points.
      if (logoReady && state.resolve > 0 && !img) {
        ctx.globalAlpha = state.resolve;
        ctx.drawImage(logo, box.x, box.y, box.w, box.h);
        ctx.globalAlpha = 1;
      }
    }

    function skipMorph() {
      // No logo to turn into: the orb just fades and the page shows.
      logoReady = false;
      if (seq) {
        seq.kill();
      }
      gsap.to(state, { appear: 0, duration: 0.5, ease: "power1.in" });
      gsap.to(intro, { opacity: 0, duration: 0.6, delay: 0.3, ease: "sine.inOut", onStart: enterHero, onComplete: finish });
    }

    // ----- The fly-in -----
    // The canvas hands over to an <img> of the logo in exactly the same spot, which the zoom then
    // scales: a plain 2D scale, light to draw even at 60x.
    var img = null;
    var zoom = { z: 0 };
    var reveal = null;

    function cover() {
      // Big enough that a sliver of the "&" (a fifteenth of its width) covers the whole screen.
      var patch = focus.w * box.w / 15;
      return (Math.hypot(W, H) / patch) * 1.25;
    }

    function setZoom() {
      gsap.set(img, { scale: Math.pow(cover(), zoom.z) });
    }

    function startReveal() {
      if (done || !logoReady) {
        return;
      }
      img = document.createElement("img");
      img.src = logo.src;
      img.alt = "";
      intro.appendChild(img);
      placeImg();
      gsap.ticker.remove(draw);
      ctx.clearRect(0, 0, W, H);
      canvas.remove();

      // The zoom grows the scale exponentially (each moment multiplies it by the same amount), so
      // it feels like moving forward at a steady speed instead of creeping, then lurching at the end.
      reveal = gsap.timeline({ paused: true })
        .to(zoom, { z: 1, duration: 0.8, ease: "sine.inOut", onUpdate: setZoom }, 0)
        .to(intro, { opacity: 0, duration: 0.35, ease: "sine.inOut" }, 0.65);

      revealing = gsap.to(reveal, {
        progress: 1,
        duration: REVEAL,
        ease: "power1.inOut",
        onUpdate: function () {
          // The hero starts coming in while the gold still fills the screen, so it's mid-entrance
          // as the page shows through.
          if (reveal.progress() > 0.55) {
            enterHero();
          }
        },
        onComplete: finish
      });
      revealing.timeScale(pace);
    }

    function placeImg() {
      gsap.set(img, {
        left: box.x, top: box.y, width: box.w, height: box.h,
        transformOrigin: (focus.fx * 100) + "% " + (focus.fy * 100) + "%"
      });
    }

    function onResize() {
      size();
      if (logoReady) {
        measureLogo();
        if (img) {
          placeImg();
          setZoom();
        }
      }
    }

    seq
      .to(state, { appear: 1, duration: 0.9, ease: "power2.out" }, 0)
      .to(state, { morph: 1, duration: MORPH, ease: "none" }, FLOAT)
      .to(state, { resolve: 1, duration: RESOLVE, ease: "sine.inOut" }, FLOAT + MORPH - 0.15)
      .add(startReveal, FLOAT + MORPH - 0.15 + RESOLVE + HOLD);

    gsap.ticker.add(draw);
    seq.play();
    window.addEventListener("resize", onResize);

    // Scrolling or a key press hurries it along: everything speeds up smoothly rather than
    // jumping. Tab or Escape hurries it most.
    function hurry(speed) {
      if (done || pace >= speed) {
        return;
      }
      pace = speed;
      gsap.to(seq, { timeScale: speed, duration: 0.5, ease: "sine.in" });
      if (revealing) {
        gsap.to(revealing, { timeScale: speed, duration: 0.4, ease: "sine.in" });
      }
    }

    function onWheel(event) {
      event.preventDefault();
      if (event.deltaY > 0) {
        hurry(3);
      }
    }

    var lastY = null;
    function onTouchStart(event) {
      lastY = event.touches[0].clientY;
    }
    function onTouchMove(event) {
      event.preventDefault();
      var y = event.touches[0].clientY;
      if (lastY !== null && lastY - y > 4) {
        hurry(3);
      }
      lastY = y;
    }

    var KEYS = { ArrowDown: 1, PageDown: 1, " ": 1, End: 1 };
    function onKey(event) {
      if (event.key === "Escape" || event.key === "Tab") {
        hurry(6); // Tab isn't stopped, so it still lands on "Skip to content"
        return;
      }
      if (!(event.key in KEYS)) {
        return;
      }
      event.preventDefault();
      hurry(3);
    }

    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);

    // All the way in: the intro goes and the page scrolls normally again.
    function finish() {
      if (done) {
        return;
      }
      done = true;
      enterHero();
      gsap.ticker.remove(draw);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("resize", onResize);
      intro.remove();
      root.classList.remove("intro-lock");
      if (window.ScrollTrigger) {
        window.ScrollTrigger.refresh();
      }
    }
  }

  // ---------- Every page: the particle field behind the page ----------
  // The portfolio's field, in E&E's colours: a few thousand points of light drift through a slow
  // noise field in spark, amber and orange, brightest where the noise bunches them into ribbons.
  // They lean away from the cursor and slide a little as you scroll. One WebGL draw a frame; it pauses when the tab is hidden, and for
  // less motion it paints one still frame. Without WebGL the CSS glow (body::before) is still there.
  (function particleField() {
    var canvas = document.createElement("canvas");
    canvas.className = "gl-canvas";
    canvas.setAttribute("aria-hidden", "true");
    var gl = canvas.getContext("webgl", { antialias: false, alpha: true, premultipliedAlpha: true });
    if (!gl) {
      return;
    }

    var NOISE = [
      "vec3 m289(vec3 x){return x-floor(x*(1./289.))*289.;}",
      "vec2 m289(vec2 x){return x-floor(x*(1./289.))*289.;}",
      "vec3 perm(vec3 x){return m289(((x*34.)+1.)*x);}",
      "float snoise(vec2 v){",
      " const vec4 C=vec4(.211324865405187,.366025403784439,-.577350269189626,.024390243902439);",
      " vec2 i=floor(v+dot(v,C.yy)); vec2 x0=v-i+dot(i,C.xx);",
      " vec2 i1=(x0.x>x0.y)?vec2(1.,0.):vec2(0.,1.);",
      " vec4 x12=x0.xyxy+C.xxzz; x12.xy-=i1; i=m289(i);",
      " vec3 p=perm(perm(i.y+vec3(0.,i1.y,1.))+i.x+vec3(0.,i1.x,1.));",
      " vec3 m=max(.5-vec3(dot(x0,x0),dot(x12.xy,x12.xy),dot(x12.zw,x12.zw)),0.); m=m*m; m=m*m;",
      " vec3 x=2.*fract(p*C.www)-1.; vec3 h=abs(x)-.5; vec3 ox=floor(x+.5); vec3 a0=x-ox;",
      " m*=1.79284291400159-.85373472095314*(a0*a0+h*h);",
      " vec3 g; g.x=a0.x*x0.x+h.x*x0.y; g.yz=a0.yz*x12.xz+h.yz*x12.yw;",
      " return 130.*dot(m,g);}"
    ].join("\n");

    var VERT = [
      "attribute vec4 aSeed;",       // xy: start spot (-1..1), z: speed, w: size
      "uniform float uTime; uniform float uAspect; uniform float uScroll; uniform float uDpr;",
      "uniform vec2 uMouse;",
      "varying vec3 vColor; varying float vAlpha;",
      NOISE,
      "void main(){",
      " vec2 p=aSeed.xy; float t=uTime*.04;",
      " p.x=mod(p.x+1.+uTime*.006*aSeed.z,2.)-1.;",   // a slow drift to the right, wrapping round
      " p.y=mod(p.y+1.-uScroll*.18*aSeed.z,2.)-1.;",   // a little parallax as the page scrolls
      " vec2 q=vec2(p.x*uAspect,p.y);",
      " p+=.11*vec2(snoise(q*1.1+vec2(t,0.)),snoise(q*1.1+vec2(17.,t)));",
      " vec2 away=vec2((p.x-uMouse.x)*uAspect,p.y-uMouse.y); float d=length(away);",
      " p+=normalize(away+1e-4)*.09*smoothstep(.32,0.,d)/vec2(uAspect,1.);",
      " float band=snoise(vec2(p.x*uAspect,p.y)*1.4+vec2(-t*.7,t*.4));",
      " vAlpha=smoothstep(-.35,.7,band)*(.3+.6*aSeed.w);",
      " float k=clamp(p.x*.5+.5+.25*band,0.,1.);",
      " vec3 spark=vec3(1.,.945,.722), amber=vec3(.961,.702,.004), hot=vec3(1.,.478,.094);",
      " vColor=k<.5?mix(spark,amber,k*2.):mix(amber,hot,k*2.-1.);",
      " gl_Position=vec4(p,0.,1.);",
      " gl_PointSize=(1.3+aSeed.w*2.8)*uDpr;",
      "}"
    ].join("\n");

    var FRAG = [
      "precision mediump float;",
      "varying vec3 vColor; varying float vAlpha;",
      "void main(){",
      " float d=length(gl_PointCoord-.5)*2.;",
      " float a=vAlpha*pow(max(1.-d,0.),1.6);",
      " gl_FragColor=vec4(vColor*a,a);",
      "}"
    ].join("\n");

    function shader(type, src) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return gl.getShaderParameter(sh, gl.COMPILE_STATUS) ? sh : null;
    }
    var vs = shader(gl.VERTEX_SHADER, "precision highp float;\n" + VERT);
    var fs = shader(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) {
      return;
    }
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      return;
    }
    gl.useProgram(prog);

    var small = window.matchMedia("(max-width: 700px)").matches;
    var COUNT = small ? 5000 : 14000;
    var seeds = new Float32Array(COUNT * 4);
    for (var i = 0; i < COUNT; i++) {
      seeds[i * 4] = Math.random() * 2 - 1;
      seeds[i * 4 + 1] = Math.random() * 2 - 1;
      seeds[i * 4 + 2] = 0.4 + Math.random() * 0.9;
      seeds[i * 4 + 3] = Math.pow(Math.random(), 2.2);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, seeds, gl.STATIC_DRAW);
    var aSeed = gl.getAttribLocation(prog, "aSeed");
    gl.enableVertexAttribArray(aSeed);
    gl.vertexAttribPointer(aSeed, 4, gl.FLOAT, false, 0, 0);

    var u = {};
    ["uTime", "uAspect", "uScroll", "uDpr", "uMouse"].forEach(function (n) {
      u[n] = gl.getUniformLocation(prog, n);
    });

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE); // light adds up where the points overlap
    gl.clearColor(0, 0, 0, 0);

    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    function size() {
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform1f(u.uAspect, window.innerWidth / window.innerHeight);
      gl.uniform1f(u.uDpr, dpr);
    }
    size();
    document.body.insertBefore(canvas, document.body.firstChild);

    var mouse = { x: 9, y: 9 }, eased = { x: 9, y: 9 };
    var t0 = performance.now(), raf = 0;

    function draw(now) {
      eased.x += (mouse.x - eased.x) * 0.06;
      eased.y += (mouse.y - eased.y) * 0.06;
      var max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      gl.uniform1f(u.uTime, calm ? 40 : (now - t0) / 1000 + 40);
      gl.uniform1f(u.uScroll, window.scrollY / max);
      gl.uniform2f(u.uMouse, eased.x, eased.y);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.POINTS, 0, COUNT);
    }
    function loop(now) {
      draw(now);
      raf = requestAnimationFrame(loop);
    }

    window.addEventListener("resize", function () {
      size();
      if (calm) {
        draw(performance.now());
      }
    });
    if (calm) {
      draw(performance.now());
      return;
    }
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      window.addEventListener("pointermove", function (e) {
        mouse.x = e.clientX / window.innerWidth * 2 - 1;
        mouse.y = 1 - e.clientY / window.innerHeight * 2;
        if (eased.x > 5) {
          eased.x = mouse.x;
          eased.y = mouse.y;
        }
      }, { passive: true });
    }
    document.addEventListener("visibilitychange", function () {
      cancelAnimationFrame(raf);
      if (!document.hidden) {
        raf = requestAnimationFrame(loop);
      }
    });
    raf = requestAnimationFrame(loop);
  })();

  // ---------- The menu: items drop in when it opens ----------
  // The panel itself fades and drops in through CSS (@starting-style in style.css). Tweening the
  // popover element from script makes Chrome close it again, so GSAP only moves what's inside.
  var menu = document.getElementById("site-menu");
  if (menu && !calm) {
    menu.addEventListener("toggle", function (event) {
      if (event.newState !== "open") {
        return;
      }
      gsap.fromTo(menu.querySelectorAll(".nav-heading, .nav-service, .nav-links a, .nav-contact"),
        { opacity: 0, y: -6 },
        // The whole cascade is in within about a third of a second, Call and Text included.
        { opacity: 1, y: 0, duration: 0.24, ease: arrive, stagger: { amount: 0.1 }, clearProps: "transform,opacity" });
    });
  }

  // ---------- FAQ: answers slide open and shut ----------
  // The <details> still opens and closes on its own; this only animates the answer's height.
  document.querySelectorAll("details.faq").forEach(function (item) {
    var summary = item.querySelector("summary");
    var answer = summary && summary.nextElementSibling;
    if (!answer) {
      return;
    }
    summary.addEventListener("click", function (event) {
      if (calm) {
        return;
      }
      event.preventDefault();
      gsap.killTweensOf(answer);
      var reopening = item.classList.contains("closing");
      if (!item.open || reopening) {
        // Opening, or reopening one that's still sliding shut (from wherever it has got to).
        item.classList.remove("closing");
        item.open = true;
        gsap.fromTo(answer,
          reopening ? { overflow: "hidden" } : { height: 0, opacity: 0, overflow: "hidden" },
          { height: "auto", opacity: 1, duration: 0.32, ease: "power3.out", clearProps: "height,opacity,overflow" });
      } else {
        item.classList.add("closing");
        gsap.to(answer, {
          height: 0, opacity: 0, overflow: "hidden", duration: 0.22, ease: "power2.in",
          onComplete: function () {
            item.open = false;
            item.classList.remove("closing");
            gsap.set(answer, { clearProps: "height,opacity,overflow" });
          }
        });
      }
    });
  });

  if (!window.ScrollTrigger || calm) {
    return;
  }

  // Nothing fades or rises in on scroll: content sits ready when you get to it.
  // (Scroll reveals were taken out on purpose, from the taste-skill pass.)

  // ---------- Phones: the call bar slides up once the hero is gone ----------
  var bar = document.querySelector(".call-bar");
  if (bar) {
    gsap.matchMedia().add("(max-width: 680px)", function () {
      var hidden = { yPercent: 110, duration: 0.3, ease: "power2.in" };
      var shown = { yPercent: 0, duration: 0.45, ease: arrive };
      gsap.set(bar, { yPercent: window.scrollY > 400 ? 0 : 110 });
      var trigger = window.ScrollTrigger.create({
        start: 400,
        onEnter: function () { gsap.to(bar, shown); },
        onLeaveBack: function () { gsap.to(bar, hidden); }
      });
      return function () {
        trigger.kill();
        gsap.set(bar, { clearProps: "transform" });
      };
    });
  }
})();
