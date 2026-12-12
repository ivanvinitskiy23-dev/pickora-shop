/* ============================================================
   Pickora homepage prototype — site script
   Modules: theme, sound, nav, hero loft, products, reviews,
            top picks, FAQ
   Plain script (no modules) so the page also runs from file://
   ============================================================ */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var MOODS = ["day", "rain", "night"];

  /* Re-assert theme ASAP (boot script in <head> already set it; keep in sync) */
  (function earlyTheme() {
    var t = "day";
    try {
      var s = localStorage.getItem("pickora_proto_theme");
      if (s === "day" || s === "rain" || s === "night") t = s;
    } catch (err) {}
    if (window.__PICKORA_THEME__ === "day" || window.__PICKORA_THEME__ === "rain" || window.__PICKORA_THEME__ === "night") {
      t = window.__PICKORA_THEME__;
    }
    document.documentElement.setAttribute("data-theme", t);
  })();

  /* ---------- shared sound ---------- */
  var sound = (function () {
    var on = false;
    var ctx = null;

    function play(kind) {
      if (!on) return;
      try {
        if (!ctx) {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          ctx = new AC();
        }
        if (ctx.state === "suspended") ctx.resume();
        var now = ctx.currentTime;

        if (kind === "tape" || kind === "paper") {
          var len = kind === "tape" ? 0.2 : 0.06;
          var buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * len), ctx.sampleRate);
          var data = buf.getChannelData(0);
          for (var i = 0; i < data.length; i++) {
            data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) * (kind === "tape" ? 1 : 0.5);
          }
          var src = ctx.createBufferSource();
          src.buffer = buf;
          var flt = ctx.createBiquadFilter();
          flt.type = "bandpass";
          flt.frequency.setValueAtTime(kind === "tape" ? 1600 : 1150, now);
          if (kind === "tape") flt.frequency.linearRampToValueAtTime(2400, now + 0.18);
          var ng = ctx.createGain();
          ng.gain.setValueAtTime(kind === "tape" ? 0.11 : 0.09, now);
          ng.gain.exponentialRampToValueAtTime(0.001, now + len);
          src.connect(flt);
          flt.connect(ng);
          ng.connect(ctx.destination);
          src.start();
          return;
        }

        var map = {
          pop: [540, 0.08, "triangle", 0.08],
          snap: [220, 0.07, "sine", 0.1],
          lamp: [460, 0.05, "sine", 0.06],
          dog: [580, 0.08, "triangle", 0.07]
        };
        var cfg = map[kind] || map.pop;
        var osc = ctx.createOscillator();
        var g = ctx.createGain();
        osc.type = cfg[2];
        osc.frequency.setValueAtTime(cfg[0], now);
        g.gain.setValueAtTime(cfg[3], now);
        g.gain.exponentialRampToValueAtTime(0.001, now + cfg[1]);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start();
        osc.stop(now + cfg[1]);
      } catch (err) {
        /* audio is a nice-to-have */
      }
    }

    return {
      play: play,
      isOn: function () {
        return on;
      },
      toggle: function () {
        on = !on;
        if (on) play("lamp");
        return on;
      }
    };
  })();

  /* ---------- theme (day / rain / night on <html>) ---------- */
  var theme = (function () {
    var KEY = "pickora_proto_theme";
    var LABELS = { day: "Day", rain: "Rain", night: "Night" };
    var current = "day";
    var listeners = [];
    var scenic = document.getElementById("scenicSwitch");

    function syncScenic(mood) {
      if (!scenic) return;
      scenic.setAttribute("data-mood", mood);
      scenic.setAttribute("aria-valuenow", String(MOODS.indexOf(mood)));
      scenic.setAttribute("aria-valuetext", LABELS[mood] || mood);
    }

    function set(mood, quiet) {
      if (MOODS.indexOf(mood) === -1) mood = "day";
      current = mood;
      document.documentElement.setAttribute("data-theme", mood);
      syncScenic(mood);
      try {
        localStorage.setItem(KEY, mood);
      } catch (err) {}
      if (!quiet) sound.play("lamp");
      listeners.forEach(function (fn) {
        fn(mood);
      });
    }

    if (scenic) {
      scenic.querySelectorAll(".scenic-hit").forEach(function (hit) {
        hit.addEventListener("click", function (e) {
          e.stopPropagation();
          set(hit.getAttribute("data-mood"));
        });
      });
      scenic.addEventListener("click", function (e) {
        if (e.target.classList && e.target.classList.contains("scenic-hit")) return;
        var rect = scenic.getBoundingClientRect();
        var x = (e.clientX - rect.left) / rect.width;
        set(x < 0.33 ? "day" : x < 0.66 ? "rain" : "night");
      });
      scenic.addEventListener("keydown", function (e) {
        if (e.key === "ArrowRight" || e.key === "ArrowUp") {
          e.preventDefault();
          set(MOODS[(MOODS.indexOf(current) + 1) % MOODS.length]);
        } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
          e.preventDefault();
          set(MOODS[(MOODS.indexOf(current) + MOODS.length - 1) % MOODS.length]);
        } else if (e.key === "Home") {
          e.preventDefault();
          set("day");
        } else if (e.key === "End") {
          e.preventDefault();
          set("night");
        }
      });
    }

    var stored = null;
    try {
      stored = localStorage.getItem(KEY);
    } catch (err) {}

    return {
      set: set,
      get: function () {
        return current;
      },
      cycle: function () {
        set(MOODS[(MOODS.indexOf(current) + 1) % MOODS.length]);
      },
      onChange: function (fn) {
        listeners.push(fn);
      },
      init: function () {
        set(stored || window.__PICKORA_THEME__ || "day", true);
        /* Enable theme transitions only after first paint (avoids refresh flash) */
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            document.documentElement.classList.add("is-theme-ready");
          });
        });
      }
    };
  })();

  /* ---------- header: sound, mobile nav, hide-on-scroll ---------- */
  (function header() {
    var hdr = document.querySelector(".site-header");
    var sfxBtn = document.getElementById("sfxToggleBtn");
    function sfxLabel(on) {
      var narrow = window.matchMedia("(max-width: 560px)").matches;
      if (narrow) return on ? "On" : "SFX";
      return on ? "Sound on" : "Sound";
    }
    function syncSfxLabel() {
      if (!sfxBtn) return;
      var on = sfxBtn.getAttribute("aria-pressed") === "true";
      sfxBtn.textContent = sfxLabel(on);
    }
    if (sfxBtn) {
      syncSfxLabel();
      sfxBtn.addEventListener("click", function () {
        var on = sound.toggle();
        sfxBtn.setAttribute("aria-pressed", String(on));
        sfxBtn.textContent = sfxLabel(on);
      });
      window.addEventListener("resize", syncSfxLabel);
    }

    var toggle = document.getElementById("navToggle");
    var nav = document.getElementById("mobileNav");
    var lockY = 0;
    var navOpen = false;
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var phoneMq = window.matchMedia("(max-width: 640px)");
    var lastY = window.scrollY || 0;
    var ticking = false;

    function blockTouch(e) {
      if (e.target.closest && e.target.closest(".mobile-nav")) return;
      e.preventDefault();
    }

    function setNavOpen(open) {
      if (!nav || !toggle || open === navOpen) return;
      navOpen = open;
      nav.classList.toggle("is-open", open);
      if (open) nav.removeAttribute("hidden");
      else nav.setAttribute("hidden", "");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.textContent = open ? "Close" : "Menu";

      if (open) {
        lockY = window.scrollY || window.pageYOffset || 0;
        document.documentElement.classList.add("nav-lock");
        document.addEventListener("touchmove", blockTouch, { passive: false });
        if (hdr) {
          hdr.classList.add("is-nav-open", "is-solid");
          hdr.classList.remove("is-hidden");
        }
      } else {
        document.documentElement.classList.remove("nav-lock");
        document.removeEventListener("touchmove", blockTouch);
        if (hdr) hdr.classList.remove("is-nav-open");
        var html = document.documentElement;
        var prev = html.style.scrollBehavior;
        html.style.scrollBehavior = "auto";
        window.scrollTo(0, lockY);
        html.style.scrollBehavior = prev;
        lastY = lockY;
        if (hdr && lockY > 24) hdr.classList.add("is-solid");
        else if (hdr) hdr.classList.remove("is-solid", "is-hidden");
      }
    }

    function close() {
      setNavOpen(false);
    }

    if (toggle && nav) {
      toggle.addEventListener("click", function (e) {
        e.preventDefault();
        e.stopPropagation();
        setNavOpen(!navOpen);
      });

      nav.addEventListener("click", function (e) {
        if (e.target.closest("a")) close();
      });

      document.addEventListener("keydown", function (e) {
        if (e.key === "Escape") close();
      });
    }

    /*
      Soft bar hide-on-scroll: tablet/desktop only.
      On phone it fights the Menu button (bar slides away mid-gesture) —
      keep the bar pinned so Menu/Close always behave the same.
    */
    if (hdr && !reduceMotion) {
      window.addEventListener(
        "scroll",
        function () {
          if (navOpen || ticking || phoneMq.matches) return;
          ticking = true;
          requestAnimationFrame(function () {
            ticking = false;
            if (navOpen || phoneMq.matches) return;
            var y = window.scrollY || 0;
            var delta = y - lastY;
            if (y < 24) {
              hdr.classList.remove("is-hidden", "is-solid");
            } else {
              hdr.classList.add("is-solid");
              if (delta > 8 && y > 80) hdr.classList.add("is-hidden");
              else if (delta < -6) hdr.classList.remove("is-hidden");
            }
            lastY = y;
          });
        },
        { passive: true }
      );

      function onPhoneChange() {
        if (phoneMq.matches && hdr) hdr.classList.remove("is-hidden");
      }
      if (phoneMq.addEventListener) phoneMq.addEventListener("change", onPhoneChange);
      else if (phoneMq.addListener) phoneMq.addListener(onPhoneChange);
      onPhoneChange();
    }
  })();

  /* ============================================================
     HERO — clay loft unpacking (adapted from v07)
     ============================================================ */
  (function heroLoft() {
    var legacyLoft = document.getElementById("legacyLoft");
    var roomFrame = document.getElementById("roomFrame");
    /* Loft removed from homepage — skip entire module when markup is absent/hidden */
    if (!legacyLoft || legacyLoft.hasAttribute("hidden") || !roomFrame) return;

    var SURFACES = [
      { id: "left-shelf", label: "Kitchen shelf", xMin: 2.5, xMax: 32.5, y: 40.9 },
      { id: "counter", label: "Kitchen counter", xMin: 8.0, xMax: 32.5, y: 61.9 },
      { id: "windowsill", label: "Windowsill", xMin: 42.0, xMax: 58.0, y: 59.5 },
      { id: "right-shelf", label: "Walnut shelf", xMin: 69.0, xMax: 93.5, y: 41.0 },
      { id: "credenza", label: "Walnut credenza", xMin: 69.0, xMax: 93.5, y: 66.8 },
      { id: "floor-left", label: "Kitchen floor", xMin: 6.0, xMax: 28.0, y: 90.5 },
      { id: "floor-rug", label: "Rug", xMin: 33.0, xMax: 66.0, y: 93.2 },
      { id: "floor-right", label: "Loft floor", xMin: 71.0, xMax: 91.0, y: 90.5 }
    ];
    var ALL_SURFACES = SURFACES.map(function (s) {
      return s.id;
    });
    var SHELF_COUNTER = ["left-shelf", "counter", "windowsill", "right-shelf", "credenza", "floor-left", "floor-right"];

    var COVERS = {
      microwaves: "https://pickora.shop/wp-content/uploads/2026/11/best-microwaves-2026-cover.webp",
      dogcam: "https://pickora.shop/wp-content/uploads/2026/11/best-dog-camera-2026-cover.webp",
      choose: "https://pickora.shop/wp-content/uploads/2026/11/how-to-choose-a-pet-camera-cover.webp",
      budget: "https://pickora.shop/wp-content/uploads/2026/11/best-budget-pet-camera-2026-cover.webp"
    };

    var PRODUCTS = [
      {
        id: "microwave", name: "Countertop microwave", sprite: "assets/v07/microwave.png",
        live: true, wPct: 12.0, allowed: ["counter", "credenza", "floor-left"], defSurf: "counter", defX: 15.8,
        cover: COVERS.microwaves, url: "https://pickora.shop/best-microwaves-2026/",
        desc: "Fits a real 10.5\" dinner plate, has a one-touch mute button for late nights, and leaves the rear vents breathing room."
      },
      {
        id: "petcam", name: "Smart pet camera", sprite: "assets/v07/petcam.png",
        live: true, wPct: 4.8, allowed: SHELF_COUNTER, defSurf: "credenza", defX: 74.5,
        cover: COVERS.dogcam, url: "https://pickora.shop/best-dog-camera-2026/",
        desc: "Quiet fixed-lens camera with reliable treat tossing, local microSD storage and no forced monthly plan."
      },
      {
        id: "espresso", name: "Espresso machine", sprite: "assets/v07/espresso.png",
        live: false, wPct: 7.3, allowed: ["counter", "credenza", "floor-left"], defSurf: "counter", defX: 27.5,
        cover: COVERS.microwaves, url: "#reviews",
        desc: "Brushed stainless housing, a real 58mm portafilter and fast heat-up for compact loft counters."
      },
      {
        id: "dishes", name: "Speckled stoneware set", sprite: "assets/v07/dishes.png",
        live: false, wPct: 9.5, allowed: ["left-shelf", "right-shelf", "counter", "credenza"], defSurf: "left-shelf", defX: 11.5,
        cover: COVERS.microwaves, url: "#reviews",
        desc: "Cream speckled stoneware — nested bowls, a mug, and two plates that sit cleanly on an open kitchen shelf."
      },
      {
        id: "jars", name: "Oak-lid pantry jars", sprite: "assets/v07/jars.webp",
        live: false, wPct: 8.0, allowed: ["left-shelf", "right-shelf", "counter", "windowsill"], defSurf: "left-shelf", defX: 25.0,
        cover: COVERS.microwaves, url: "#reviews",
        desc: "Airtight glass pantry jars with oak lids — coffee beans on the left, rolled oats on the right."
      },
      {
        id: "miniplants", name: "Windowsill herb & succulent", sprite: "assets/v07/miniplants.png",
        live: false, wPct: 8.6, allowed: ["windowsill", "left-shelf", "right-shelf", "credenza", "counter"], defSurf: "windowsill", defX: 50.0,
        cover: COVERS.choose, url: "#reviews",
        desc: "A pair of matte planters sized for a sunny loft windowsill."
      },
      {
        id: "frame", name: "Walnut art frame", sprite: "assets/v07/frame.png",
        live: false, wPct: 6.4, allowed: ["right-shelf", "left-shelf", "credenza", "windowsill"], defSurf: "right-shelf", defX: 75.5,
        cover: COVERS.choose, url: "#reviews",
        desc: "Mid-century walnut frame with non-glare matte glass for warm living-room shelving."
      },
      {
        id: "ereader", name: "E-reader & books", sprite: "assets/v07/ereader.png",
        live: false, wPct: 9.2, allowed: ["right-shelf", "credenza", "windowsill", "left-shelf"], defSurf: "right-shelf", defX: 86.5,
        cover: COVERS.choose, url: "#reviews",
        desc: "Glare-free e-reader on an oak stand, paired with clothbound bedside books."
      },
      {
        id: "lamp", name: "Amber mushroom lamp", sprite: "assets/v07/lamp.png",
        live: false, wPct: 6.4, allowed: SHELF_COUNTER, defSurf: "credenza", defX: 87.5,
        cover: COVERS.choose, url: "#reviews",
        desc: "Honey-amber glass dome on brushed brass — switch to Rain or Night and it glows."
      },
      {
        id: "purifier", name: "HEPA air purifier", sprite: "assets/v07/purifier.png",
        live: false, wPct: 6.4, allowed: ALL_SURFACES, defSurf: "floor-left", defX: 10.5,
        cover: COVERS.choose, url: "#reviews",
        desc: "Whisper-quiet sleep mode for pet dander and cooking smells, with affordable replacement filters."
      },
      {
        id: "feeder", name: "Smart pet feeder", sprite: "assets/v07/feeder.png",
        live: false, wPct: 6.8, allowed: ["floor-left", "floor-rug", "floor-right"], defSurf: "floor-left", defX: 23.0,
        cover: COVERS.budget, url: "#reviews",
        desc: "Stainless bowl with a jam-free kibble rotor and battery backup — Biscuit perks up when you place it."
      },
      {
        id: "robovac", name: "Robot vacuum", sprite: "assets/v07/robovac.png",
        live: false, wPct: 9.4, allowed: ["floor-left", "floor-rug", "floor-right"], defSurf: "floor-right", defX: 81.5,
        cover: COVERS.dogcam, url: "#reviews",
        desc: "Low-profile flat-floor robot vac that handles retriever fur without a monthly map plan."
      }
    ];

    var STORE_KEY = "pickora_proto_loft_v11";
    var DOG_STORE_KEY = "pickora_proto_dog_v1";

    /* Sofa line spans seat cushion left → right armrest — must exist before loadDogPos() */
    var DOG_SURFACES = [
      { id: "sofa", label: "Sofa", xMin: 36, xMax: 64, y: 76.8 },
      { id: "floor-rug", label: "Rug", xMin: 33, xMax: 66, y: 93.2 },
      { id: "floor-left", label: "Kitchen floor", xMin: 8, xMax: 30, y: 91.0 },
      { id: "floor-right", label: "Loft floor", xMin: 68, xMax: 90, y: 91.0 }
    ];

    var LOFT_VIBES = [
      "Fresh move-in morning",
      "Rainy-day loft sanctuary",
      "Devoted cozy dog parent",
      "Morning coffee ritualist",
      "Curated bookworm loft",
      "Golden-hour night owl",
      "Calm everyday minimalist",
      "Sunday slow-kitchen mood",
      "Plant-parent windowsill softie",
      "Vinyl-and-velvet evening",
      "Soft-lamp reading nest",
      "Pet-cam anxious softie",
      "Espresso-before-email type",
      "Shelf-stylist maximalist",
      "Barefoot rug philosopher",
      "Rain-on-glass daydreamer",
      "Countertop gear romantic",
      "Quiet loft introvert",
      "Postcard-ready homebody",
      "Biscuit’s favorite roommate"
    ];

    function loadPlaced() {
      try {
        return JSON.parse(localStorage.getItem(STORE_KEY) || "{}");
      } catch (err) {
        return {};
      }
    }
    function savePlaced() {
      try {
        localStorage.setItem(STORE_KEY, JSON.stringify(placed));
      } catch (err) {}
    }
    function clampDogToSurface(x, y, surf) {
      return {
        x: Math.max(surf.xMin + 1.5, Math.min(surf.xMax - 1.5, x)),
        y: surf.y,
        surfId: surf.id
      };
    }

    function dogSurfaceById(id) {
      for (var i = 0; i < DOG_SURFACES.length; i++) {
        if (DOG_SURFACES[i].id === id) return DOG_SURFACES[i];
      }
      return null;
    }

    /* Always returns a surface — magnet to sofa / nearest floor line (no floating) */
    function findDogSnap(x, y) {
      var best = null;
      var bestDist = Infinity;
      DOG_SURFACES.forEach(function (s) {
        var cx = Math.max(s.xMin, Math.min(s.xMax, x));
        var dist = Math.abs(y - s.y) * 1.6 + Math.abs(x - cx) * 0.55;
        if (s.id === "sofa" && y < 86 && x >= s.xMin - 4 && x <= s.xMax + 4) {
          dist *= 0.55;
        }
        if (dist < bestDist) {
          bestDist = dist;
          best = s;
        }
      });
      return best;
    }

    function nearestDogSnap(x, y) {
      var s = findDogSnap(x, y) || DOG_SURFACES[1];
      return clampDogToSurface(x, y, s);
    }

    function loadDogPos() {
      try {
        var raw = JSON.parse(localStorage.getItem(DOG_STORE_KEY) || "null");
        if (raw && typeof raw.x === "number" && typeof raw.y === "number") {
          /* Prefer the surface they were saved on — don't re-magnet away from sofa */
          var savedSurf = dogSurfaceById(raw.surfId);
          if (savedSurf) return clampDogToSurface(raw.x, savedSurf.y, savedSurf);
          return nearestDogSnap(raw.x, raw.y);
        }
      } catch (err) {}
      return { x: 48, y: 93.2, surfId: "floor-rug" };
    }
    function saveDogPos() {
      try {
        localStorage.setItem(DOG_STORE_KEY, JSON.stringify(dogPos));
      } catch (err) {}
    }

    var placed = loadPlaced();
    var selectedId = null;
    var dogPose = "sleep";
    var dogTimer = null;
    var dogPos = loadDogPos();
    function rand(a, b) {
      return a + Math.random() * (b - a);
    }
    function pick(arr) {
      return arr[Math.floor(Math.random() * arr.length)];
    }
    function slugifyVibe(name) {
      return String(name || "loft")
        .toLowerCase()
        .replace(/[’']/g, "")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 48) || "loft";
    }

    var roomViewport = document.getElementById("roomViewport");
    var surfacesLayer = document.getElementById("surfacesLayer");
    var itemsLayer = document.getElementById("itemsLayer");
    var catalogStrip = document.getElementById("catalogStrip");
    var kraftBox = document.getElementById("kraftBox");
    var tapeTrack = document.getElementById("tapeTrack");
    var tapeStrip = document.getElementById("tapeStrip");
    var boxArena = document.getElementById("boxArena");
    var clayDogBtn = document.getElementById("clayDogBtn");
    var clayDogImg = document.getElementById("clayDogImg");
    var petBubble = document.getElementById("petBubble");
    var playBall = document.getElementById("playBall");
    var unboxFloorCue = document.getElementById("unboxFloorCue");
    var postcardMsg = document.getElementById("postcardMsg");

    /* ---- dog ---- */
    function setDogPose(pose, bubbleText, revertMs) {
      dogPose = pose;
      clearTimeout(dogTimer);
      clayDogBtn.classList.remove("pose-sleep", "pose-alert", "pose-happy");
      clayDogBtn.classList.add("pose-" + pose);
      clayDogImg.src = "assets/v07/dog-" + pose + ".png";
      petBubble.textContent = bubbleText;
      if (revertMs > 0) {
        dogTimer = setTimeout(function () {
          setDogPose("sleep", theme.get() === "night" ? "zzz" : "cozy", 0);
        }, revertMs);
      }
    }

    function applyDogPos() {
      if (!clayDogBtn) return;
      clayDogBtn.style.left = dogPos.x + "%";
      clayDogBtn.style.top = dogPos.y + "%";
      clayDogBtn.classList.toggle("on-sofa", dogPos.surfId === "sofa");
      clayDogBtn.classList.add("is-dog-ready");
      /* Enable left/top slide only after first paint — no boot jump from floor → saved */
      if (!clayDogBtn.classList.contains("is-dog-motion")) {
        requestAnimationFrame(function () {
          requestAnimationFrame(function () {
            if (clayDogBtn) clayDogBtn.classList.add("is-dog-motion");
          });
        });
      }
    }

    function tossBallToDog() {
      setDogPose("alert", "Ball?!", 0);
      var x0 = Math.max(8, dogPos.x - 28);
      var y0 = Math.min(88, dogPos.y - 12);
      var x1 = dogPos.x;
      var y1 = Math.max(18, dogPos.y - 8);
      var xm = (x0 + x1) / 2;
      var ym = Math.min(y0, y1) - 16;
      playBall.style.setProperty("--ball-x0", x0.toFixed(1) + "%");
      playBall.style.setProperty("--ball-y0", y0.toFixed(1) + "%");
      playBall.style.setProperty("--ball-xm", xm.toFixed(1) + "%");
      playBall.style.setProperty("--ball-ym", ym.toFixed(1) + "%");
      playBall.style.setProperty("--ball-x1", x1.toFixed(1) + "%");
      playBall.style.setProperty("--ball-y1", y1.toFixed(1) + "%");
      playBall.classList.remove("is-flying");
      void playBall.offsetWidth;
      playBall.classList.add("is-flying");
      sound.play("pop");
      setTimeout(function () {
        sound.play("dog");
        setDogPose("happy", "Woof!", 1900);
      }, 460);
    }

    /* drag Biscuit on floor / sofa; tap without drag = toss */
    (function bindDogDrag() {
      if (!clayDogBtn) return;
      applyDogPos();
      var dragMoved = 0;
      clayDogBtn.addEventListener("pointerdown", function (e) {
        if (e.button != null && e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        clayDogBtn.setPointerCapture(e.pointerId);
        clayDogBtn.classList.add("is-dragging");
        roomFrame.classList.add("is-dragging-any");
        renderSurfaceGuides(
          DOG_SURFACES.map(function (s) {
            return s.id;
          }),
          dogPos.surfId
        );
        /* temporarily allow sofa guides in surfaces layer */
        dragMoved = 0;
        var startX = e.clientX;
        var startY = e.clientY;
        var liveX = dogPos.x;
        var liveY = dogPos.y;

        function onMove(ev) {
          dragMoved = Math.sqrt(Math.pow(ev.clientX - startX, 2) + Math.pow(ev.clientY - startY, 2));
          var rect = roomFrame.getBoundingClientRect();
          liveX = Math.max(10, Math.min(90, ((ev.clientX - rect.left) / rect.width) * 100));
          liveY = Math.max(58, Math.min(96, ((ev.clientY - rect.top) / rect.height) * 100));
          var preview = nearestDogSnap(liveX, liveY);
          /* soft pull toward the nearest line while dragging */
          clayDogBtn.style.left = liveX + "%";
          clayDogBtn.style.top = liveY + "%";
          clayDogBtn.classList.toggle("on-sofa", preview.surfId === "sofa");
          renderSurfaceGuides(
            DOG_SURFACES.map(function (s) {
              return s.id;
            }),
            preview.surfId
          );
        }

        function onUp() {
          clayDogBtn.classList.remove("is-dragging");
          roomFrame.classList.remove("is-dragging-any");
          roomFrame.classList.remove("is-tap-move");
          if (dragMoved < 8) {
            tossBallToDog();
          } else {
            dogPos = nearestDogSnap(liveX, liveY);
            sound.play("snap");
            setDogPose("happy", dogPos.surfId === "sofa" ? "Sofa!" : "Comfy!", 1800);
            saveDogPos();
            applyDogPos();
          }
          renderSurfaceGuides(null, null);
          surfacesLayer.innerHTML = "";
          clayDogBtn.removeEventListener("pointermove", onMove);
          clayDogBtn.removeEventListener("pointerup", onUp);
          clayDogBtn.removeEventListener("pointercancel", onUp);
        }

        clayDogBtn.addEventListener("pointermove", onMove);
        clayDogBtn.addEventListener("pointerup", onUp);
        clayDogBtn.addEventListener("pointercancel", onUp);
      });
    })();

    var tossBtn = document.getElementById("tossBallBtn");
    if (tossBtn) tossBtn.addEventListener("click", tossBallToDog);

    setInterval(function () {
      if (dogPose === "sleep" && theme.get() !== "night") setDogPose("alert", "Hello", 3600);
    }, 13000);

    /* ---- rain over the window ---- */
    var rainCanvas = document.getElementById("rainCanvas");
    var rCtx = rainCanvas.getContext("2d");
    var raindrops = [];
    for (var d = 0; d < 44; d++) {
      raindrops.push({
        x: Math.random() * 190,
        y: Math.random() * 240,
        len: 8 + Math.random() * 14,
        spd: 2.3 + Math.random() * 2.8
      });
    }

    function tickRain() {
      if (theme.get() === "rain" && !reduceMotion.matches) {
        rainCanvas.width = 190;
        rainCanvas.height = 240;
        rCtx.clearRect(0, 0, 190, 240);
        rCtx.strokeStyle = "rgba(220, 238, 255, 0.58)";
        rCtx.lineWidth = 1.3;
        for (var i = 0; i < raindrops.length; i++) {
          var drop = raindrops[i];
          rCtx.beginPath();
          rCtx.moveTo(drop.x, drop.y);
          rCtx.lineTo(drop.x - 1.5, drop.y + drop.len);
          rCtx.stroke();
          drop.y += drop.spd;
          drop.x -= 0.35;
          if (drop.y > 245) {
            drop.y = -12;
            drop.x = Math.random() * 195;
          }
        }
      }
      requestAnimationFrame(tickRain);
    }
    requestAnimationFrame(tickRain);

    /* ---- vibe (15–20 lines; stable for a room fingerprint, reshuffles when room changes) ---- */
    function computeRoomVibe() {
      var keys = Object.keys(placed).sort();
      var mood = theme.get();
      if (keys.length === 0) return LOFT_VIBES[0];
      var seed = mood + "|" + keys.join(",") + "|" + (dogPos.surfId || "");
      var hash = 0;
      for (var i = 0; i < seed.length; i++) hash = (hash * 33 + seed.charCodeAt(i)) >>> 0;
      return LOFT_VIBES[hash % LOFT_VIBES.length];
    }

    function refreshVibe() {
      var el = document.getElementById("roomVibeName");
      if (el) el.textContent = computeRoomVibe();
    }

    /* ---- surfaces ---- */
    function renderSurfaceGuides(allowedIds, activeSnapId) {
      surfacesLayer.innerHTML = "";
      var pool = SURFACES.slice();
      /* dog may sit on sofa — inject a guide when allowed */
      if (allowedIds && allowedIds.indexOf("sofa") > -1) {
        pool = pool.concat(DOG_SURFACES.filter(function (s) {
          return s.id === "sofa";
        }));
      }
      pool.forEach(function (s) {
        if (allowedIds && allowedIds.indexOf(s.id) === -1) return;
        var div = document.createElement("div");
        div.className = "surface-guide" + (s.id === activeSnapId ? " is-active-snap" : "");
        div.style.left = s.xMin + "%";
        div.style.width = s.xMax - s.xMin + "%";
        div.style.top = s.y + "%";
        div.innerHTML = '<span class="surface-label">' + s.label + "</span>";
        div.addEventListener("click", function (ev) {
          if (!selectedId || !placed[selectedId]) return;
          var rect = roomFrame.getBoundingClientRect();
          var clickX = ((ev.clientX - rect.left) / rect.width) * 100;
          var clampedX = Math.max(s.xMin + 2, Math.min(s.xMax - 2, clickX));
          placed[selectedId] = {
            x: clampedX,
            y: sitY(productById(selectedId), s.y),
            surfId: s.id,
            onFloor: false
          };
          savePlaced();
          roomFrame.classList.remove("is-tap-move");
          sound.play("snap");
          if (selectedId === "feeder" || selectedId === "petcam") setDogPose("happy", "Yay!", 2200);
          renderAll();
        });
        surfacesLayer.appendChild(div);
      });
    }

    function findSnapSurface(xPct, yPct, allowedIds) {
      var best = null;
      var bestDist = Infinity;
      SURFACES.forEach(function (s) {
        if (allowedIds && allowedIds.indexOf(s.id) === -1) return;
        var clampedX = Math.max(s.xMin + 2, Math.min(s.xMax - 2, xPct));
        var dist = Math.sqrt(Math.pow((clampedX - xPct) * 0.7, 2) + Math.pow((s.y - yPct) * 1.4, 2));
        if (dist < bestDist) {
          bestDist = dist;
          best = { surf: s, x: clampedX, y: s.y };
        }
      });
      return best;
    }

    /* ---- mobile camera (phone = full loft only; cam strip hidden in CSS) ---- */
    var camBtns = [].slice.call(document.querySelectorAll(".cam-btn"));
    function isPhoneLoft() {
      return window.matchMedia("(max-width: 640px)").matches;
    }
    function setMobileCam(cam) {
      if (isPhoneLoft()) cam = "full";
      camBtns.forEach(function (b) {
        b.setAttribute("aria-pressed", String(b.dataset.cam === cam));
      });
      if (cam === "full") {
        roomViewport.classList.remove("is-zoomed");
        roomViewport.scrollLeft = 0;
      } else {
        roomViewport.classList.add("is-zoomed");
        requestAnimationFrame(function () {
          var maxScroll = Math.max(0, roomViewport.scrollWidth - roomViewport.clientWidth);
          if (cam === "kitchen") roomViewport.scrollLeft = 0;
          else if (cam === "center") roomViewport.scrollLeft = Math.round(maxScroll * 0.5);
          else if (cam === "credenza") roomViewport.scrollLeft = maxScroll;
        });
      }
    }
    camBtns.forEach(function (b) {
      b.addEventListener("click", function () {
        setMobileCam(b.dataset.cam);
      });
    });
    setMobileCam("full");
    window.addEventListener("resize", function () {
      if (isPhoneLoft()) setMobileCam("full");
    });

    /* ---- selection / catalogue ---- */
    function productById(id) {
      for (var i = 0; i < PRODUCTS.length; i++) {
        if (PRODUCTS[i].id === id) return PRODUCTS[i];
      }
      return null;
    }

    function sitY(product, surfaceY) {
      return surfaceY + (product && product.sitBias ? product.sitBias : 0);
    }

    function selectProduct(id) {
      var p = productById(id);
      if (!p) return;
      selectedId = id;
      [].slice.call(itemsLayer.querySelectorAll(".placed-item")).forEach(function (el) {
        el.classList.toggle("is-selected", el.dataset.id === id);
      });
      [].slice.call(catalogStrip.querySelectorAll(".cat-pill")).forEach(function (el) {
        var on = el.dataset.id === id;
        el.classList.toggle("is-selected", on);
        el.setAttribute("aria-pressed", String(on));
      });
    }

    /* Random delivery order — spawn spot stays fixed (kitchen floor) */
    var parcelOrder = [];
    function shuffleParcelOrder() {
      parcelOrder = PRODUCTS.map(function (p) {
        return p.id;
      });
      for (var i = parcelOrder.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var tmp = parcelOrder[i];
        parcelOrder[i] = parcelOrder[j];
        parcelOrder[j] = tmp;
      }
    }
    shuffleParcelOrder();

    function getNextUnboxed() {
      for (var i = 0; i < parcelOrder.length; i++) {
        var p = productById(parcelOrder[i]);
        if (p && !placed[p.id]) return p;
      }
      return null;
    }

    function renderParcelBox() {
      var count = Object.keys(placed).length;
      var next = getNextUnboxed();
      var hasUnplaced = Object.keys(placed).some(function (k) {
        return placed[k].onFloor;
      });
      unboxFloorCue.classList.toggle("is-visible", hasUnplaced);
      refreshVibe();

      if (next) {
        document.getElementById("parcelKicker").textContent =
          "Delivery queue · parcel " + (count + 1) + " of " + PRODUCTS.length;
        document.getElementById("nextParcelTitle").textContent = next.name;
        document.getElementById("nextParcelCat").textContent =
          "Pickora parcel #" + String(count + 1).padStart(2, "0");
        document.getElementById("roomStatusTag").textContent = hasUnplaced
          ? "Item on the floor — drag it onto a shelf or counter"
          : PRODUCTS.length - count + " parcels left · peel tape below";
        tapeTrack.style.pointerEvents = "auto";
        tapeStrip.textContent = "Peel tape →";
        tapeStrip.style.transform = "";
        tapeStrip.style.opacity = "1";
      } else {
        document.getElementById("parcelKicker").textContent = "All 12 parcels unboxed";
        document.getElementById("nextParcelTitle").textContent = "Loft styled ✓";
        document.getElementById("nextParcelCat").textContent = "Ready to save the PNG";
        document.getElementById("roomStatusTag").textContent = "Loft complete (12/12) · save your postcard";
        tapeTrack.style.pointerEvents = "none";
        tapeStrip.style.opacity = "0";
      }
    }

    function renderCatalogStrip() {
      catalogStrip.innerHTML = "";
      PRODUCTS.forEach(function (p) {
        var isPlaced = Boolean(placed[p.id]);
        var btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.id = p.id;
        btn.className = "cat-pill" + (isPlaced ? " is-placed" : "") + (selectedId === p.id ? " is-selected" : "");
        btn.setAttribute("aria-pressed", String(selectedId === p.id));
        btn.innerHTML =
          '<span class="cat-mark" aria-hidden="true">' +
          (isPlaced ? "✓" : "") +
          '</span><span class="cat-name"></span>';
        btn.querySelector(".cat-name").textContent = p.name;
        btn.addEventListener("click", function () {
          if (!isPlaced) unboxToFloor(p.id);
          else selectProduct(p.id);
        });
        catalogStrip.appendChild(btn);
      });
    }

    function renderPlacedItems() {
      itemsLayer.innerHTML = "";
      Object.keys(placed).forEach(function (id, idx) {
        var pos = placed[id];
        var p = productById(id);
        if (!p) return;
        var el = document.createElement("div");
        el.className =
          "placed-item" + (selectedId === id ? " is-selected" : "") + (pos.onFloor ? " is-unplaced" : "");
        el.dataset.id = id;
        el.style.width = p.wPct + "%";
        el.style.left = pos.x + "%";
        el.style.top = pos.y + "%";
        el.style.zIndex = String(15 + Math.round(pos.y * 0.2) + idx);
        el.innerHTML =
          '<img src="' + p.sprite + '" alt="' + p.name + '" draggable="false" />' +
          '<span class="item-hover-label">' + (pos.onFloor ? "Drag me · " + p.name : p.name) + "</span>";

        el.addEventListener("pointerdown", function (e) {
          e.preventDefault();
          selectProduct(id);
          el.setPointerCapture(e.pointerId);
          el.classList.add("is-dragging");
          roomFrame.classList.add("is-dragging-any");
          renderSurfaceGuides(p.allowed, pos.surfId);
          if (id === "feeder" || id === "petcam") setDogPose("alert", "Ooh!", 0);

          var startX = e.clientX;
          var startY = e.clientY;
          var liveX = pos.x;
          var liveY = pos.y;
          var movedDist = 0;

          function onMove(ev) {
            movedDist = Math.sqrt(Math.pow(ev.clientX - startX, 2) + Math.pow(ev.clientY - startY, 2));
            var rect = roomFrame.getBoundingClientRect();
            liveX = Math.max(4, Math.min(96, ((ev.clientX - rect.left) / rect.width) * 100));
            liveY = Math.max(18, Math.min(96, ((ev.clientY - rect.top) / rect.height) * 100));
            el.style.left = liveX + "%";
            el.style.top = liveY + "%";
            var snap = findSnapSurface(liveX, liveY, p.allowed);
            renderSurfaceGuides(p.allowed, snap ? snap.surf.id : null);
          }

          function onUp() {
            el.classList.remove("is-dragging");
            roomFrame.classList.remove("is-dragging-any");
            if (movedDist < 6) {
              var active = roomFrame.classList.toggle("is-tap-move");
              if (active) renderSurfaceGuides(p.allowed, pos.surfId);
            } else {
              roomFrame.classList.remove("is-tap-move");
              var snap = findSnapSurface(liveX, liveY, p.allowed);
              if (snap) {
                placed[id] = {
                  x: snap.x,
                  y: sitY(p, snap.y),
                  surfId: snap.surf.id,
                  onFloor: false
                };
                sound.play("snap");
                if (id === "feeder" || id === "petcam") {
                  sound.play("dog");
                  setDogPose("happy", "Yay!", 2200);
                }
              } else {
                placed[id] = { x: liveX, y: liveY, surfId: null, onFloor: false };
              }
              savePlaced();
              renderAll();
            }
            el.removeEventListener("pointermove", onMove);
            el.removeEventListener("pointerup", onUp);
            el.removeEventListener("pointercancel", onUp);
          }

          el.addEventListener("pointermove", onMove);
          el.addEventListener("pointerup", onUp);
          el.addEventListener("pointercancel", onUp);
        });

        itemsLayer.appendChild(el);
      });
    }

    function renderAll() {
      renderPlacedItems();
      renderCatalogStrip();
      renderParcelBox();
      refreshVibe();
      applyDogPos();
    }

    /* ---- unboxing ---- */
    var isAnimatingBox = false;

    function spawnKraftPuff() {
      for (var i = 0; i < 8; i++) {
        var dot = document.createElement("span");
        dot.className = "puff-dot";
        dot.style.setProperty("--tx", (Math.random() - 0.5) * 140 + "px");
        dot.style.setProperty("--ty", -35 - Math.random() * 65 + "px");
        dot.style.setProperty("--rot", (Math.random() - 0.5) * 260 + "deg");
        boxArena.appendChild(dot);
        (function (node) {
          setTimeout(function () {
            node.remove();
          }, 580);
        })(dot);
      }
    }

    /* Fixed drop zone — kitchen floor (left), slight stack offset only */
    function floorSpawnSpot() {
      var n = Object.keys(placed).length;
      return {
        x: 14 + (n % 3) * 1.1,
        y: 92.5,
        surfId: "floor-left",
        onFloor: true
      };
    }

    function unboxToFloor(id) {
      var p = productById(id);
      if (!p || placed[id]) return;
      placed[id] = floorSpawnSpot();
      savePlaced();
      renderAll();
      selectProduct(id);
      setDogPose("alert", "New box!", 2000);
      if (isPhoneLoft()) setMobileCam("full");
      sound.play("pop");
    }

    function triggerBoxOpen() {
      var next = getNextUnboxed();
      if (!next || isAnimatingBox) return;
      isAnimatingBox = true;
      sound.play("tape");
      kraftBox.classList.add("is-opening");
      spawnKraftPuff();
      setTimeout(function () {
        unboxToFloor(next.id);
        setTimeout(function () {
          kraftBox.classList.remove("is-opening");
          isAnimatingBox = false;
          renderParcelBox();
        }, 240);
      }, 260);
    }

    var tapeDragStart = null;
    tapeTrack.addEventListener("pointerdown", function (e) {
      if (isAnimatingBox || !getNextUnboxed()) return;
      tapeTrack.setPointerCapture(e.pointerId);
      tapeDragStart = e.clientX;
    });
    tapeTrack.addEventListener("pointermove", function (e) {
      if (tapeDragStart === null || isAnimatingBox) return;
      var pct = Math.min(1, Math.max(0, e.clientX - tapeDragStart) / 90);
      tapeStrip.style.transform =
        "translateX(" + pct * 38 + "px) scaleX(" + (1 - pct * 0.55) + ") rotate(" + pct * 8 + "deg)";
      if (pct >= 0.7) {
        tapeDragStart = null;
        triggerBoxOpen();
      }
    });
    tapeTrack.addEventListener("pointerup", function (e) {
      if (tapeDragStart === null) return;
      var delta = Math.abs(e.clientX - tapeDragStart);
      tapeDragStart = null;
      if (delta < 18) triggerBoxOpen();
      else tapeStrip.style.transform = "";
    });
    tapeTrack.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        triggerBoxOpen();
      }
    });

    /* ---- postcard PNG (label reads "Pickora Shop") ---- */
    function loadImg(src) {
      return new Promise(function (resolve) {
        var img = new Image();
        img.onload = function () {
          resolve(img);
        };
        img.onerror = function () {
          resolve(null);
        };
        img.src = src;
      });
    }

    var postcardBtn = document.getElementById("downloadPostcardBtn");
    if (postcardBtn) {
      postcardBtn.addEventListener("click", function () {
        var label = postcardBtn.textContent;
        postcardBtn.textContent = "Rendering…";
        renderPostcard()
          .then(function (msg) {
            if (postcardMsg) postcardMsg.textContent = msg;
          })
          .catch(function () {
            if (postcardMsg) {
              postcardMsg.textContent =
                "Browsers block saving a canvas built from local files over file://. Serve the folder (python -m http.server) and the PNG downloads.";
            }
          })
          .then(function () {
            postcardBtn.textContent = label;
          });
      });
    }

    function renderPostcard() {
      var W = 1600;
      var H = 1040;
      var pad = 42;
      var roomW = W - pad * 2;
      var roomH = Math.round((roomW * 9) / 16);
      var canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      var ctx = canvas.getContext("2d");
      var mood = theme.get();

      ctx.fillStyle = "#fdfbf7";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#d8d1c4";
      ctx.lineWidth = 2;
      ctx.strokeRect(pad - 2, pad - 2, roomW + 4, roomH + 4);

      var bgMap = { day: "imgLoftDay", rain: "imgLoftRain", night: "imgLoftNight" };
      var bgImg = document.getElementById(bgMap[mood]);
      ctx.save();
      ctx.beginPath();
      ctx.rect(pad, pad, roomW, roomH);
      ctx.clip();
      ctx.drawImage(bgImg, pad, pad, roomW, roomH);

      var entries = Object.keys(placed)
        .map(function (id) {
          return { id: id, pos: placed[id] };
        })
        .sort(function (a, b) {
          return a.pos.y - b.pos.y;
        });

      var chain = Promise.resolve();
      entries.forEach(function (entry) {
        chain = chain.then(function () {
          var p = productById(entry.id);
          if (!p) return null;
          return loadImg(p.sprite).then(function (img) {
            if (!img) return;
            var drawW = (p.wPct / 100) * roomW;
            var drawH = drawW * (img.naturalHeight / (img.naturalWidth || 1));
            var cx = pad + (entry.pos.x / 100) * roomW;
            var by = pad + (entry.pos.y / 100) * roomH;
            ctx.fillStyle = "rgba(22, 18, 12, 0.3)";
            ctx.beginPath();
            ctx.ellipse(cx, by - 2, drawW * 0.4, 5, 0, 0, Math.PI * 2);
            ctx.fill();
            if (mood === "night" && entry.id !== "lamp") ctx.filter = "brightness(0.78) sepia(0.16)";
            else if (mood === "rain" && entry.id !== "lamp") ctx.filter = "brightness(0.9)";
            ctx.drawImage(img, cx - drawW / 2, by - drawH, drawW, drawH);
            ctx.filter = "none";
          });
        });
      });

      return chain
        .then(function () {
          return loadImg("assets/v07/dog-" + dogPose + ".png");
        })
        .then(function (dogImg) {
          if (dogImg) {
            var onSofa = dogPos.surfId === "sofa";
            var dw = roomW * (onSofa ? 0.094 : dogPose === "sleep" ? 0.112 : 0.098);
            var dh = dw * (dogImg.naturalHeight / (dogImg.naturalWidth || 1));
            var dx = pad + roomW * ((dogPos.x || 48) / 100);
            var dy = pad + roomH * ((dogPos.y || 93.2) / 100);
            ctx.fillStyle = "rgba(22, 18, 12, 0.28)";
            ctx.beginPath();
            ctx.ellipse(dx, dy - 2, dw * 0.4, 6, 0, 0, Math.PI * 2);
            ctx.fill();
            if (mood === "night") ctx.filter = "brightness(0.78) sepia(0.16)";
            ctx.drawImage(dogImg, dx - dw / 2, dy - dh, dw, dh);
            ctx.filter = "none";
          }
          ctx.restore();

          /* colophon strip — the stamp says "Pickora Shop" */
          var baseY = pad + roomH + 62;
          var wordmark = "Pickora Shop";
          ctx.textAlign = "left";
          ctx.fillStyle = "#14181a";
          ctx.font = "700 42px Georgia, serif";
          ctx.fillText(wordmark, pad, baseY);
          var wordWidth = ctx.measureText(wordmark).width;

          ctx.fillStyle = "#5c6160";
          ctx.font = "500 18px monospace";
          ctx.fillText("PICKORA.SHOP  ·  HONEST AMAZON BUYING GUIDES", pad + wordWidth + 26, baseY - 6);

          ctx.textAlign = "right";
          var accentPaint =
            (getComputedStyle(document.documentElement).getPropertyValue("--accent") || "").trim() ||
            "#c9861a";
          ctx.fillStyle = accentPaint;
          ctx.font = "700 18px monospace";
          ctx.fillText("MY LOFT · " + computeRoomVibe().toUpperCase(), W - pad, baseY - 12);
          ctx.fillStyle = "#5c6160";
          ctx.font = "500 15px monospace";
          ctx.fillText(
            Object.keys(placed).length + "/" + PRODUCTS.length + " UNPACKED · " + mood.toUpperCase() + " MODE",
            W - pad,
            baseY + 14
          );

          var vibeName = computeRoomVibe();
          var fileName = "pickora-loft-" + slugifyVibe(vibeName) + ".png";
          var url = canvas.toDataURL("image/png");
          var link = document.createElement("a");
          link.download = fileName;
          link.href = url;
          document.body.appendChild(link);
          link.click();
          link.remove();
          sound.play("pop");
          return "Saved as " + fileName + " — loft vibe “" + vibeName + "”.";
        });
    }

    /* ---- mood hotspots + secondary tools ---- */
    document.getElementById("lampHotspot").addEventListener("click", function () {
      theme.cycle();
    });
    document.getElementById("windowHotspot").addEventListener("click", function () {
      theme.cycle();
    });

    document.getElementById("autoArrangeBtn").addEventListener("click", function () {
      PRODUCTS.forEach(function (p) {
        var surf = SURFACES.filter(function (s) {
          return s.id === p.defSurf;
        })[0] || SURFACES[0];
        placed[p.id] = { x: p.defX, y: sitY(p, surf.y), surfId: surf.id, onFloor: false };
      });
      savePlaced();
      sound.play("pop");
      setDogPose("happy", "Cozy!", 2400);
      renderAll();
      selectProduct("microwave");
    });

    document.getElementById("repackAllBtn").addEventListener("click", function () {
      placed = {};
      selectedId = null;
      shuffleParcelOrder();
      savePlaced();
      sound.play("snap");
      setDogPose("sleep", "zzz", 0);
      renderAll();
    });

    /* ---- theme reacts inside the loft too ---- */
    theme.onChange(function (mood) {
      roomFrame.classList.remove("mode-day", "mode-rain", "mode-night");
      roomFrame.classList.add("mode-" + mood);
      if (dogPose === "sleep") petBubble.textContent = mood === "night" ? "zzz" : "cozy";
      refreshVibe();
    });

    renderAll();
    var firstPlaced = Object.keys(placed)[0];
    if (firstPlaced) selectProduct(firstPlaced);
  })();

  /* ============================================================
     PRODUCTS — live Popular Categories (no campaign still)
     ============================================================ */
  (function products() {
    var catIndex = document.getElementById("catIndex");
    if (!catIndex) return;

    /* Copy + URLs from https://pickora.shop/ */
    var CATS = [
      {
        name: "Consumer Electronics",
        line: "Laptops, tablets, headphones and gadgets",
        url: "/consumer-electronics/",
        still: "assets/v07/cats/cat-electronics.webp"
      },
      {
        name: "Home & Kitchen",
        line: "Coffee, air fryers and kitchen essentials",
        url: "/home-kitchen/",
        still: "assets/v07/cats/cat-kitchen.webp",
        stillPos: "center 65%"
      },
      {
        name: "Fitness & Health",
        line: "Home gym equipment and wellness products",
        url: "/fitness-health/",
        still: "assets/v07/cats/cat-fitness.webp",
        stillPos: "center 70%"
      },
      {
        name: "Pet Supplies",
        line: "Pet beds, feeders, grooming tools and toys",
        url: "/pet-supplies/",
        still: "assets/v07/cats/cat-pets.webp",
        stillPos: "center 55%"
      }
    ];

    catIndex.innerHTML = CATS.map(function (c, i) {
      var n = String(i + 1).padStart(2, "0");
      var media = c.still
        ? '<img class="cat-still" src="' + c.still + '" alt="" loading="lazy"' +
          (c.stillPos ? ' style="object-position:' + c.stillPos + '"' : "") + " />"
        : '<div class="cat-stub" data-stub="' + n + '"><span class="cat-stub-label">Stub · ' + c.name + "</span></div>";
      return (
        '<div class="cat-row" data-i="' + i + '">' +
        '<a class="cat-row-main" href="' + c.url + '">' +
        '<span class="n">' + n + "</span>" +
        '<span class="t">' + c.name + "</span>" +
        '<span class="k">' + c.line + "</span>" +
        "</a>" +
        '<div class="strip" aria-hidden="true">' +
        '<div class="strip-in">' + media + "</div>" +
        "</div>" +
        "</div>"
      );
    }).join("");

    var headMeta = document.querySelector("#products .products-head-meta");
    var catRows = [].slice.call(catIndex.querySelectorAll(".cat-row"));
    var thumbH = 26;

    function scrubRail(i, active) {
      if (!headMeta) return;
      if (!active) {
        headMeta.classList.remove("is-scrubbing");
        headMeta.style.removeProperty("--rail-y");
        return;
      }
      var max = Math.max(0, headMeta.clientHeight - thumbH);
      var y = catRows.length > 1 ? (i / (catRows.length - 1)) * max : 0;
      headMeta.classList.add("is-scrubbing");
      headMeta.style.setProperty("--rail-y", Math.round(y) + "px");
    }

    /* Touch: tap row chrome (not the outbound link alone) toggles still open */
    catRows.forEach(function (row) {
      var i = Number(row.getAttribute("data-i") || 0);
      row.addEventListener("pointerenter", function () {
        if (window.matchMedia("(hover: hover)").matches) {
          catIndex.querySelectorAll(".cat-row.is-open").forEach(function (r) {
            if (r !== row) r.classList.remove("is-open");
          });
          row.classList.add("is-open");
          scrubRail(i, true);
        }
      });
      row.addEventListener("pointerleave", function () {
        if (window.matchMedia("(hover: hover)").matches) {
          row.classList.remove("is-open");
          scrubRail(i, false);
        }
      });
      row.querySelector(".cat-row-main").addEventListener("click", function (e) {
        if (window.matchMedia("(hover: hover)").matches) return;
        /* first tap opens still; second tap (when open) follows link */
        if (!row.classList.contains("is-open")) {
          e.preventDefault();
          catIndex.querySelectorAll(".cat-row.is-open").forEach(function (r) {
            r.classList.remove("is-open");
          });
          row.classList.add("is-open");
          scrubRail(i, true);
        }
      });
    });
  })();

  /* ============================================================
     LATEST REVIEWS — crate + search + mini preview
     (adapted from Listening Crate; flip/label bugs fixed)
     ============================================================ */
  (function reviews() {
    var crateStage = document.getElementById("crateStage");
    if (!crateStage) return;

    var catalog = window.PICKORA_REVIEWS || { featured: [], all: [] };
    var FEATURED = (catalog.featured && catalog.featured.length ? catalog.featured : catalog.all || []).slice();
    var ALL = (catalog.all && catalog.all.length ? catalog.all : FEATURED).slice();

    var cratePosition = document.getElementById("cratePosition");
    var btnPrev = document.getElementById("btnPrev");
    var btnNext = document.getElementById("btnNext");
    var flipCard = document.getElementById("flipCard");
    var btnFlip = document.getElementById("btnFlipSleeve");
    var matSideLabel = document.getElementById("matSideLabel");
    var matImg = document.getElementById("matImg");
    var matTitle = document.getElementById("matTitle");
    var matSummary = document.getElementById("matSummary");
    var matClerkNote = document.getElementById("matClerkNote");
    var matLink = document.getElementById("matLink");
    var linerTitle = document.getElementById("linerTitle");
    var linerCat = document.getElementById("linerCat");
    var linerList = document.getElementById("linerList");
    var searchInput = document.getElementById("reviewSearch");
    var searchCount = document.getElementById("searchCount");
    var hits = document.getElementById("reviewHits");
    var crateBin = crateStage.closest(".crate-bin");

    var visible = FEATURED.slice();
    var activeIndex = 0;
    var isFlipped = false;
    var sleeveEls = [];
    var wheelLock = 0;

    function tabLeft(idx, total) {
      if (total <= 1) return 6;
      var span = Math.min(72, 8 + total * 9);
      return 5 + (idx / Math.max(1, total - 1)) * span;
    }

    function buildSleeves() {
      [].slice.call(crateStage.querySelectorAll(".crate-sleeve")).forEach(function (el) {
        el.remove();
      });
      sleeveEls = visible.map(function (s, idx) {
        var el = document.createElement("div");
        el.className = "crate-sleeve";
        el.setAttribute("role", "button");
        el.tabIndex = 0;
        el.setAttribute("aria-label", "Select sleeve: " + s.title);
        el.innerHTML =
          '<span class="sleeve-tab" style="left:' + tabLeft(idx, visible.length) + '%">' + s.tab + "</span>" +
          '<span class="sleeve-art"><img src="' + s.img + '" alt="' + s.title + ' cover" loading="lazy" />' +
          '<span class="clerk-sticker">' + s.sticker + "</span></span>" +
          '<span class="sleeve-foot"><span><span class="sleeve-cat">' + s.cat + "</span>" +
          '<span class="sleeve-title">' + s.title + "</span></span>" +
          '<a class="sleeve-pull" href="' + s.url + '">Full →</a></span>';
        el.addEventListener("click", function (e) {
          if (e.target.closest && e.target.closest("a.sleeve-pull")) return;
          setActive(idx);
        });
        el.addEventListener("keydown", function (e) {
          if (e.target.closest && e.target.closest("a.sleeve-pull")) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            setActive(idx);
          }
        });
        var pull = el.querySelector("a.sleeve-pull");
        if (pull) {
          pull.addEventListener("click", function (e) {
            e.stopPropagation();
          });
        }
        crateStage.appendChild(el);
        return el;
      });
      crateStage.classList.toggle("is-empty", visible.length === 0);
    }

    function renderHits() {
      if (!hits) return;
      hits.innerHTML = visible
        .map(function (s, idx) {
          return (
            '<button class="hit-pill" type="button" data-i="' + idx + '"' +
            (idx === activeIndex ? ' aria-current="true"' : "") +
            ">" + s.title + "</button>"
          );
        })
        .join("");
      [].slice.call(hits.querySelectorAll(".hit-pill")).forEach(function (b) {
        b.addEventListener("click", function () {
          setActive(Number(b.dataset.i));
        });
      });
    }

    /* fix: the mat always returns to the front cover when the sleeve
       changes, so a liner-note label never belongs to the previous guide */
    function setFlipped(next, quiet) {
      isFlipped = Boolean(next);
      flipCard.classList.toggle("is-flipped", isFlipped);
      btnFlip.setAttribute("aria-pressed", String(isFlipped));
      btnFlip.textContent = isFlipped ? "Flip to front cover" : "Flip to liner notes";
      matSideLabel.textContent = isFlipped ? "On the mat · back liner notes" : "On the mat · front sleeve";
      if (!quiet) sound.play("paper");
    }

    function setActive(index, quiet) {
      if (!visible.length) {
        cratePosition.textContent = "No sleeves match";
        btnPrev.disabled = true;
        btnNext.disabled = true;
        return;
      }
      var clamped = Math.max(0, Math.min(visible.length - 1, index));
      if (clamped !== activeIndex && !quiet) sound.play("paper");
      activeIndex = clamped;

      sleeveEls.forEach(function (el, k) {
        var diff = k - activeIndex;
        if (diff < 0) {
          el.dataset.state = "passed";
          el.style.transform = "translate3d(0, 38px, 90px) rotateX(-74deg) scale(1.03)";
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          el.style.filter = "brightness(1)";
          el.style.zIndex = String(20 + k);
          el.setAttribute("aria-hidden", "true");
          el.tabIndex = -1;
        } else if (diff === 0) {
          el.dataset.state = "active";
          el.style.transform = "translate3d(0, 0, 0) rotateX(0deg) scale(1)";
          el.style.opacity = "1";
          el.style.pointerEvents = "auto";
          el.style.filter = "brightness(1)";
          el.style.zIndex = "10";
          el.removeAttribute("aria-hidden");
          el.tabIndex = 0;
        } else {
          el.dataset.state = "behind";
          el.style.transform =
            "translate3d(0, " + -diff * 24 + "px, " + -diff * 55 + "px) rotateX(-4deg) scale(" + (1 - diff * 0.045) + ")";
          el.style.opacity = String(Math.max(0.55, 1 - diff * 0.16));
          el.style.pointerEvents = "auto";
          el.style.filter = "brightness(" + (1 - diff * 0.12) + ")";
          el.style.zIndex = String(10 - diff);
          el.removeAttribute("aria-hidden");
          el.tabIndex = 0;
        }
      });

      var s = visible[activeIndex];
      cratePosition.textContent =
        "Sleeve " + String(activeIndex + 1).padStart(2, "0") + " of " + String(visible.length).padStart(2, "0") +
        " · ← / → or click";
      btnPrev.disabled = activeIndex === 0;
      btnNext.disabled = activeIndex === visible.length - 1;

      matImg.src = s.img;
      matImg.alt = s.title + " cover";
      matTitle.textContent = s.title;
      matSummary.textContent = s.summary;
      matClerkNote.textContent = s.clerkNote;
      matLink.href = s.url;
      linerTitle.textContent = s.title + " — liner notes";
      linerCat.textContent = s.cat;
      linerList.innerHTML = (s.tracks || [])
        .map(function (t) {
          return (
            '<li class="track-item"><span class="track-side">' + t.side + "</span>" +
            '<div><span class="track-label">' + t.label + "</span>" +
            '<span class="track-text">' + t.text + "</span></div></li>"
          );
        })
        .join("");

      setFlipped(false, true);
      renderHits();
    }

    function applySearch(raw) {
      var q = (raw || "").trim().toLowerCase();
      /* empty → featured 7; query → search entire live catalog */
      visible = !q
        ? FEATURED.slice()
        : ALL.filter(function (g) {
            return (g.title + " " + g.cat + " " + g.keywords + " " + g.summary + " " + g.hub).toLowerCase().indexOf(q) > -1;
          });
      /* re-number tabs for current visible set */
      visible = visible.map(function (g, i) {
        return Object.assign({}, g, {
          tab: String(i + 1).padStart(2, "0") + " · " + (g.tabLabel || g.title)
        });
      });
      buildSleeves();
      if (searchCount) {
        searchCount.textContent = !q
          ? FEATURED.length + " featured · " + ALL.length + " searchable"
          : visible.length + (visible.length === 1 ? " guide matches " : " guides match ") + "“" + raw.trim() + "”";
      }
      if (visible.length) setActive(0, true);
      else {
        renderHits();
        setActive(0, true);
      }
    }

    btnPrev.addEventListener("click", function () {
      setActive(activeIndex - 1);
    });
    btnNext.addEventListener("click", function () {
      setActive(activeIndex + 1);
    });
    btnFlip.addEventListener("click", function () {
      setFlipped(!isFlipped);
    });

    crateStage.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowDown") {
        e.preventDefault();
        setActive(activeIndex + 1);
      } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
        e.preventDefault();
        setActive(activeIndex - 1);
      }
    });

    /* hover crate / tabs → mouse wheel flips sleeves;
       at first/last sleeve, do NOT trap the wheel — page can keep scrolling */
    function onCrateWheel(e) {
      if (!visible.length) return;
      var goingNext = e.deltaY > 0 || e.deltaX > 0;
      var goingPrev = e.deltaY < 0 || e.deltaX < 0;
      if (goingNext && activeIndex >= visible.length - 1) return;
      if (goingPrev && activeIndex <= 0) return;
      if (!goingNext && !goingPrev) return;
      e.preventDefault();
      var now = Date.now();
      if (now - wheelLock < 160) return;
      wheelLock = now;
      if (goingNext) setActive(activeIndex + 1);
      else setActive(activeIndex - 1);
    }
    crateStage.addEventListener("wheel", onCrateWheel, { passive: false });
    if (crateBin) crateBin.addEventListener("wheel", onCrateWheel, { passive: false });

    /* Touch swipe on crate (phones / tablets) */
    var touchX = null;
    var touchY = null;
    crateStage.addEventListener(
      "touchstart",
      function (e) {
        if (!e.changedTouches || !e.changedTouches[0]) return;
        touchX = e.changedTouches[0].clientX;
        touchY = e.changedTouches[0].clientY;
      },
      { passive: true }
    );
    crateStage.addEventListener(
      "touchend",
      function (e) {
        if (touchX == null || !e.changedTouches || !e.changedTouches[0]) return;
        var dx = e.changedTouches[0].clientX - touchX;
        var dy = e.changedTouches[0].clientY - touchY;
        touchX = null;
        touchY = null;
        if (Math.abs(dx) < 42 || Math.abs(dx) < Math.abs(dy) * 1.15) return;
        if (dx < 0) setActive(activeIndex + 1);
        else setActive(activeIndex - 1);
      },
      { passive: true }
    );

    if (searchInput) {
      searchInput.addEventListener("input", function () {
        applySearch(searchInput.value);
      });
      searchInput.addEventListener("keydown", function (e) {
        if (e.key === "Escape") {
          searchInput.value = "";
          applySearch("");
        }
      });
    }

    buildSleeves();
    setActive(0, true);
  })();

  /* ============================================================
     TOP PICKS — expanding lookbook blades
     ============================================================ */
  (function picks() {
    var stage = document.getElementById("bladeStage");
    if (!stage) return;

    /* Live top picks from pickora.shop/assets/data/top-picks.json */
    var BLADES = [
      {
        num: "01",
        short: "Ninja DZ550",
        name: "Ninja Foodi DZ550",
        cat: "Home & Kitchen",
        note: "Our pick when one basket is not enough — cook two sides at once without babysitting the counter.",
        ref: "Best Air Fryers 2026",
        img: "/wp-content/uploads/2026/09/top-pick-ninja-dz550.webp",
        amazon: "https://amzn.to/4vOr083",
        guide: "/best-air-fryers-of-2026-which-one-should-you-buy/"
      },
      {
        num: "02",
        short: "Sony XM6",
        name: "Sony WH-1000XM6",
        cat: "Consumer Electronics",
        note: "The safest flagship bet for travel and focus — strong hush, solid multipoint, and a battery that lasts.",
        ref: "Best ANC Headphones 2026",
        img: "/wp-content/uploads/2026/09/top-pick-sony-xm6.webp",
        amazon: "https://www.amazon.com/s?k=Sony+WH-1000XM6",
        guide: "/best-noise-cancelling-headphones-2026/"
      },
      {
        num: "03",
        short: "OXO Brew",
        name: "OXO Brew 9-Cup",
        cat: "Home & Kitchen",
        note: "For daily drip that stays hot and tastes even — a calm, reliable brew station without capsule clutter.",
        ref: "Best Coffee Makers 2026",
        img: "/wp-content/uploads/2026/09/top-pick-oxo-brew.webp",
        amazon: "https://www.amazon.com/s?k=OXO+Brew+9-Cup+Coffee+Maker",
        guide: "/best-coffee-makers-2026/"
      },
      {
        num: "04",
        short: "Roborock S8",
        name: "Roborock S8 Pro Ultra",
        cat: "Home & Kitchen",
        note: "Worth it if you want floors handled between deep cleans — vac, mop, and a dock that empties itself.",
        ref: "Best Robot Vacuums 2026",
        img: "/wp-content/uploads/2026/09/top-pick-roborock.webp",
        amazon: "https://amzn.to/43Efa4h",
        guide: "/best-robot-vacuums-2026-top-8-models-tested-honest-reviews/"
      },
      {
        num: "05",
        short: "Furbo 360",
        name: "Furbo 360 Dog Camera",
        cat: "Pet Supplies",
        note: "Best when you want more than a live feed — treat toss and bark alerts keep you connected while away.",
        ref: "Best Pet Cameras 2026",
        img: "/wp-content/uploads/2026/09/top-pick-furbo-360.webp",
        amazon: "https://amzn.to/4uCT4KF",
        guide: "/best-pet-cameras-2026-top-7-smart-cameras-for-dogs-and-cats-tested-honest-reviews/"
      }
    ];

    var active = 0;

    function openBlade(idx) {
      active = idx;
      [].slice.call(stage.querySelectorAll(".blade")).forEach(function (b, i) {
        var isOpen = i === idx;
        b.classList.toggle("is-open", isOpen);
        b.querySelector(".blade-spine").setAttribute("aria-expanded", String(isOpen));
      });
    }

    BLADES.forEach(function (item, idx) {
      var el = document.createElement("article");
      el.className = "blade" + (idx === 0 ? " is-open" : "");
      el.innerHTML =
        '<img class="blade-bg" src="' + item.img + '" alt="' + item.name + '" loading="lazy" />' +
        '<button class="blade-spine" type="button" aria-expanded="' + (idx === 0) + '" aria-label="Inspect ' + item.name + '">' +
        '<span class="spine-num">' + item.num + "</span>" +
        '<span class="spine-title">' + item.short + "</span></button>" +
        '<div class="blade-panel">' +
        '<div class="panel-meta"><span>' + item.num + " / 0" + BLADES.length + "</span><span>" + item.cat + "</span></div>" +
        '<h3 class="panel-name">' + item.name + "</h3>" +
        '<p class="panel-note">' + item.note + "</p>" +
        '<div class="panel-foot">' +
        '<a class="panel-cta" href="' + item.amazon + '" target="_blank" rel="sponsored nofollow noopener noreferrer">Buy on Amazon ↗</a>' +
        '<a class="panel-guide" href="' + item.guide + '">Read guide →</a>' +
        "</div></div>";
      el.querySelector(".blade-spine").addEventListener("click", function () {
        openBlade(idx);
      });
      stage.appendChild(el);
    });

    stage.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") openBlade((active + 1) % BLADES.length);
      if (e.key === "ArrowLeft") openBlade((active - 1 + BLADES.length) % BLADES.length);
    });
  })();

  /* ============================================================
     FAQ — docket rows
     ============================================================ */
  (function faq() {
    var host = document.getElementById("faqRows");
    if (!host) return;
    var rows = [].slice.call(host.querySelectorAll(".q-row"));
    var status = document.getElementById("docketStatus");

    function open(target) {
      rows.forEach(function (row) {
        var btn = row.querySelector(".q-row-btn");
        var isTarget = row === target;
        row.dataset.open = isTarget ? "true" : "false";
        btn.setAttribute("aria-expanded", String(isTarget));
      });
      if (status) {
        status.textContent = "Docket: " + target.querySelector(".txt span").textContent.trim();
      }
    }

    rows.forEach(function (row) {
      row.querySelector(".q-row-btn").addEventListener("click", function () {
        if (row.dataset.open === "true") {
          row.dataset.open = "false";
          row.querySelector(".q-row-btn").setAttribute("aria-expanded", "false");
          if (status) status.textContent = rows.length + " questions on the desk";
          return;
        }
        open(row);
      });
    });
  })();

  /* ---- boot ---- */
  theme.init();

  /* ============================================================
     Cookie consent (Warm Print) — same duty as live pickora-consent.js
     ============================================================ */
  (function consent() {
    var KEY = "pk_consent";
    var root = document.documentElement;
    var host = location.hostname || "";
    var isLab =
      host === "127.0.0.1" ||
      host === "localhost" ||
      host === "[::1]";

    /* Lab prototype: never mount the bar — it fought scroll restore / footer */
    if (isLab) {
      root.classList.remove("pk-consent-open");
      try {
        localStorage.setItem(
          KEY,
          JSON.stringify({
            analytics_storage: "denied",
            ad_storage: "denied",
            ad_user_data: "denied",
            ad_personalization: "denied",
            lab: true
          })
        );
      } catch (eLab) {}
      var leftover = document.getElementById("pk-consent");
      if (leftover) leftover.remove();
      return;
    }

    try {
      var existing = localStorage.getItem(KEY);
      if (existing) {
        root.classList.remove("pk-consent-open");
        try {
          var saved = JSON.parse(existing);
          if (saved && saved.analytics_storage && typeof gtag === "function") {
            gtag("consent", "update", saved);
          }
        } catch (eSaved) {}
        return;
      }
    } catch (e) {
      root.classList.remove("pk-consent-open");
      return;
    }

    var box = document.createElement("div");
    box.id = "pk-consent";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-live", "polite");
    box.setAttribute("aria-label", "Cookie consent");
    box.innerHTML =
      "<p>We use cookies to measure traffic and improve our reviews. " +
      'Read our <a href="https://pickora.shop/privacy-policy/">Privacy Policy</a>.</p>' +
      '<div class="pk-actions">' +
      '<button id="pk-reject" type="button">Reject</button>' +
      '<button id="pk-accept" type="button">Accept</button>' +
      "</div>";
    document.body.appendChild(box);
    root.classList.add("pk-consent-open");

    function decide(granted) {
      var state = {
        analytics_storage: granted ? "granted" : "denied",
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
      };
      try {
        localStorage.setItem(KEY, JSON.stringify(state));
      } catch (e) {}
      if (typeof gtag === "function") gtag("consent", "update", state);
      root.classList.remove("pk-consent-open");
      box.remove();
    }

    document.getElementById("pk-accept").addEventListener("click", function () {
      decide(true);
    });
    document.getElementById("pk-reject").addEventListener("click", function () {
      decide(false);
    });
  })();

  /* ============================================================
     Affiliate click, read-depth & outbound tracking (GA4)
     Uses event delegation so dynamic /ideas/ lightbox CTAs are tracked too
     ============================================================ */
  (function analytics() {
    if (typeof window.gtag !== "function") {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
    }

    var AFFILIATE_HOSTS = [
      "amzn.to",
      "amazon.com",
      "www.amazon.com",
      "amazon.co.uk",
      "geni.us",
      "walmart.com",
      "www.walmart.com",
      "goto.walmart.com",
      "goto.target.com",
      "bestbuy.com",
      "www.bestbuy.com"
    ];

    function getHost(url) {
      try {
        return new URL(url, location.href).hostname.toLowerCase();
      } catch (e) {
        return "";
      }
    }

    function isAffiliateHost(host) {
      return AFFILIATE_HOSTS.indexOf(host) !== -1;
    }

    function resolveProductName(link) {
      var row = link.closest ? link.closest(".pd3-glass-row") : null;
      var nameEl = row && row.querySelector ? row.querySelector(".pd3-pick-name") : null;
      var clean = "";
      if (nameEl && typeof nameEl.cloneNode === "function") {
        var clone = nameEl.cloneNode(true);
        var nums = clone.querySelectorAll ? clone.querySelectorAll(".pd3-pick-num") : [];
        for (var i = 0; i < nums.length; i++) { if (nums[i].remove) nums[i].remove(); }
        clean = (clone.textContent || "").trim(); }
      if (!clean && nameEl) {
        clean = (nameEl.textContent || "").trim();
        var numEl = nameEl.querySelector ? nameEl.querySelector(".pd3-pick-num") : null;
        var numTxt = numEl ? (numEl.textContent || "").trim() : "";
        if (numTxt && clean.indexOf(numTxt) === 0) clean = clean.slice(numTxt.length).trim(); }
      if (clean) return clean.slice(0, 100);
      var card = link.closest ? link.closest("article, .pk-mw-pick, .pk-product-card, .ideas-lb-prod, li, tr, section") : null;
      var h = card && card.querySelector ? card.querySelector("h2, h3, h4, .ideas-lb-prod-name, strong") : null;
      if (h && h.textContent && h.textContent.trim()) return h.textContent.trim().slice(0, 100);
      var label = (link.textContent || "").trim();
      if (label && label.length > 2) return label.slice(0, 100);
      var img = link.querySelector ? link.querySelector("img") : null;
      return (img && img.alt) ? img.alt.slice(0, 100) : "unknown";
    }

    document.addEventListener("click", function (e) {
      var link = e.target && e.target.closest ? e.target.closest("a[href]") : null;
      if (!link) return;
      var href = link.href || "";
      if (!/^https?:/i.test(href)) return;
      var host = getHost(href);
      if (!host || host === location.hostname.toLowerCase()) return;

      if (isAffiliateHost(host)) {
        var name = resolveProductName(link);
        var brand = host.indexOf("walmart") !== -1 ? "Walmart" : (host.indexOf("bestbuy") !== -1 ? "BestBuy" : "Amazon");
        gtag("event", "select_item", {
          item_list_name: document.title.slice(0, 100),
          items: [{
            item_id: href.split("/").pop().split("?")[0],
            item_name: name,
            item_brand: brand,
            item_category: (location.pathname.split("/")[1] || "home")
          }]
        });
        gtag("event", "affiliate_click", {
          product_name: name,
          destination_url: href,
          destination_host: host,
          source_page: location.pathname + (location.hash || ""),
          link_text: (link.textContent || "").trim().slice(0, 80)
        });
      } else {
        gtag("event", "outbound_click", { destination: host, url: href });
      }
    }, { passive: true });

    var milestones = [25, 50, 75, 90, 100];
    var reached = {};
    var ticking = false;
    function checkScroll() {
      var doc = document.documentElement;
      var scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) { ticking = false; return; }
      var pct = Math.round((window.scrollY / scrollable) * 100);
      for (var i = 0; i < milestones.length; i++) {
        var m = milestones[i];
        if (pct >= m && !reached[m]) {
          reached[m] = true;
          gtag("event", "read_depth", { percent: m, page_path: location.pathname });
        }
      }
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) {
        window.requestAnimationFrame(checkScroll);
        ticking = true;
      }
    }, { passive: true });

    var seconds = 0;
    var timer = setInterval(function () {
      if (document.visibilityState !== "visible") return;
      seconds += 15;
      if (seconds === 30 || seconds === 60 || seconds === 180) {
        gtag("event", "engaged_read", { seconds: seconds, page_path: location.pathname });
      }
      if (seconds >= 180) clearInterval(timer);
    }, 15000);
  })();
})();
