/* Pickora vibe hero — still always covers until canvas is painted (no black flash) */
(function () {
  var track = document.getElementById("vibeTrack");
  var stage = document.getElementById("vibeStage");
  var canvas = document.getElementById("vibeCanvas");
  var still = document.getElementById("vibeStill");
  if (!track || !stage || !canvas) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var FRAME_COUNT = 483;
  var FRAME_PAD = 4;
  var FRAME_BASE = "assets/hero/frames/f_";
  var STORE_KEY = "pickora_vibe_frame";
  var frames = new Array(FRAME_COUNT);
  var loading = new Array(FRAME_COUNT);
  var loaded = 0;
  var armed = false;
  var softLerp = false;
  var ctx = canvas.getContext("2d", { alpha: false });
  var targetProgress = 0;
  var displayProgress = 0;
  var lastIndex = -1;
  var looping = false;

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  var copy = {
    day: {
      kicker: "Pickora Shop",
      title: 'Clear reviews for<br /><em>smarter&nbsp;buys</em>',
      dek: "Honest product guides for home, tech, fitness, and pets — written so you can choose with less stress.",
      hint: "Scroll to play"
    },
    rain: {
      kicker: "Pickora Shop · Rain mode",
      title: 'Clear reviews for<br /><em>smarter&nbsp;buys</em>',
      dek: "Slow the scroll. Honest guides for home, tech, fitness, and pets — so a rainy pause becomes a smart pick.",
      hint: "Scroll to play"
    },
    night: {
      kicker: "Pickora Shop · Night mode",
      title: 'Clear reviews for<br /><em>smarter&nbsp;buys</em>',
      dek: "Honest product guides for home, tech, fitness, and pets — written for late browsing without the regret buy.",
      hint: "Scroll to play"
    }
  };

  var elKicker = document.getElementById("vibeKicker");
  var elTitle = document.getElementById("vibeTitle");
  var elDek = document.getElementById("vibeDek");
  var elHint = document.getElementById("vibeHint");

  function applyCopy(mood) {
    var c = copy[mood] || copy.day;
    if (elKicker) elKicker.textContent = c.kicker;
    if (elTitle) elTitle.innerHTML = c.title;
    if (elDek) elDek.textContent = c.dek;
    if (elHint) elHint.textContent = c.hint;
  }

  var STILLS = {
    day: "assets/hero/hero-girl-day.jpg",
    rain: "assets/hero/hero-girl-rain.jpg",
    night: "assets/hero/hero-girl-night.jpg"
  };

  function syncMood() {
    var mood = document.documentElement.getAttribute("data-theme") || "day";
    stage.setAttribute("data-mood", mood);
    applyCopy(mood);
    if (still) {
      var url = STILLS[mood] || STILLS.day;
      if (still.getAttribute("src") !== url) still.src = url;
    }
  }

  function measure() {
    var rect = track.getBoundingClientRect();
    var travel = Math.max(1, rect.height - window.innerHeight);
    return clamp((-rect.top) / travel, 0, 1);
  }

  function pad(n) {
    var s = String(n);
    while (s.length < FRAME_PAD) s = "0" + s;
    return s;
  }

  function indexFromProgress(p) {
    return clamp(Math.round(p * (FRAME_COUNT - 1)), 0, FRAME_COUNT - 1);
  }

  function frameUrl(idx0) {
    return FRAME_BASE + pad(idx0 + 1) + ".jpg";
  }

  function rememberFrame(idx0) {
    try {
      sessionStorage.setItem(STORE_KEY, String(idx0 + 1));
    } catch (e) {}
  }

  function restoreStillFromMemory() {
    if (!still) return 0;
    var n = 1;
    try {
      n = parseInt(sessionStorage.getItem(STORE_KEY) || "1", 10) || 1;
    } catch (e) {
      n = 1;
    }
    n = clamp(n, 1, FRAME_COUNT);
    // Only retarget if needed — avoid blanking a painted <img>
    var url = FRAME_BASE + pad(n) + ".jpg";
    if (still.getAttribute("src") !== url) {
      still.src = url;
    }
    return n - 1;
  }

  function nearestLoaded(i) {
    if (frames[i]) return i;
    var d;
    for (d = 1; d < FRAME_COUNT; d++) {
      if (i - d >= 0 && frames[i - d]) return i - d;
      if (i + d < FRAME_COUNT && frames[i + d]) return i + d;
    }
    return -1;
  }

  function drawIndex(i, force) {
    i = nearestLoaded(i);
    if (i < 0 || (!force && i === lastIndex)) return false;
    var img = frames[i];
    if (canvas.width !== img.naturalWidth || canvas.height !== img.naturalHeight) {
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
    }
    ctx.drawImage(img, 0, 0);
    lastIndex = i;
    rememberFrame(i);
    return true;
  }

  function snapToScroll() {
    targetProgress = measure();
    displayProgress = targetProgress;
    return drawIndex(indexFromProgress(displayProgress), true);
  }

  function tick() {
    displayProgress += (targetProgress - displayProgress) * 0.34;
    if (Math.abs(targetProgress - displayProgress) < 0.00025) {
      displayProgress = targetProgress;
    }
    drawIndex(indexFromProgress(displayProgress));
    if (Math.abs(targetProgress - displayProgress) > 0.00025) {
      requestAnimationFrame(tick);
    } else {
      looping = false;
    }
  }

  function onScroll() {
    if (!armed || reduce.matches) return;
    var p = measure();
    var jump = Math.abs(p - displayProgress) > 0.06;
    targetProgress = p;
    if (!softLerp || jump) {
      displayProgress = p;
      drawIndex(indexFromProgress(p), true);
      return;
    }
    if (!looping) {
      looping = true;
      requestAnimationFrame(tick);
    }
  }

  function revealCanvas() {
    if (armed) {
      snapToScroll();
      return;
    }
    if (!snapToScroll()) return;
    armed = true;
    stage.classList.add("is-frames-ready");
    // Paint under still, then lift canvas above — still never goes blank first
    requestAnimationFrame(function () {
      snapToScroll();
      requestAnimationFrame(function () {
        snapToScroll();
        stage.classList.add("is-frames-complete");
        window.setTimeout(function () {
          softLerp = true;
        }, 180);
      });
    });
  }

  function loadFrame(idx1, onDone) {
    var i = idx1 - 1;
    if (frames[i]) {
      if (onDone) onDone(i);
      return;
    }
    if (loading[i]) {
      if (onDone) {
        var prev = loading[i];
        loading[i] = function () {
          prev();
          onDone(i);
        };
      }
      return;
    }
    var img = new Image();
    img.decoding = "async";
    loading[i] = function () {};
    img.onload = function () {
      frames[i] = img;
      loaded += 1;
      var cb = loading[i];
      loading[i] = null;
      if (cb) cb();
      if (onDone) onDone(i);
      if (loaded >= FRAME_COUNT) stage.classList.add("is-frames-full");
    };
    img.onerror = function () {
      loaded += 1;
      loading[i] = null;
      if (onDone) onDone(-1);
    };
    img.src = frameUrl(i);
  }

  function preloadPriorityThenRest() {
    var center = indexFromProgress(measure()) + 1;
    var radius = 16;
    var order = [];
    var i;
    var d;
    order.push(center);
    for (d = 1; d <= radius; d++) {
      if (center - d >= 1) order.push(center - d);
      if (center + d <= FRAME_COUNT) order.push(center + d);
    }
    for (i = 1; i <= FRAME_COUNT; i++) {
      if (order.indexOf(i) === -1) order.push(i);
    }

    var primed = false;
    function onPriority() {
      if (primed) return;
      if (!frames[indexFromProgress(measure())]) return;
      primed = true;
      revealCanvas();
    }

    for (i = 0; i < Math.min(order.length, radius * 2 + 1); i++) {
      (function (idx1) {
        loadFrame(idx1, onPriority);
      })(order[i]);
    }

    var restAt = radius * 2 + 1;
    function pumpRest() {
      var end = Math.min(restAt + 24, order.length);
      for (; restAt < end; restAt++) loadFrame(order[restAt]);
      if (restAt < order.length) {
        if (window.requestIdleCallback) {
          window.requestIdleCallback(pumpRest, { timeout: 400 });
        } else {
          window.setTimeout(pumpRest, 32);
        }
      }
    }
    pumpRest();
  }

  syncMood();
  new MutationObserver(syncMood).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"]
  });

  if (reduce.matches) {
    canvas.setAttribute("hidden", "");
    return;
  }

  // Instant cover from last scrub pose (disk-cached) — kills frame-1 flash on refresh
  restoreStillFromMemory();

  requestAnimationFrame(function () {
    preloadPriorityThenRest();
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll, { passive: true });
  window.addEventListener("pageshow", function () {
    softLerp = false;
    restoreStillFromMemory();
    if (armed) snapToScroll();
    window.setTimeout(function () {
      softLerp = true;
      if (armed) snapToScroll();
    }, 180);
  });
})();
