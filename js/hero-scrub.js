/* Pickora — scroll-scrub hero (One table. Three buys.) */
(function () {
  var track = document.getElementById("scrubTrack");
  var video = document.getElementById("scrubVideo");
  var poster = document.getElementById("scrubPoster");
  var chips = Array.prototype.slice.call(document.querySelectorAll("#scrubChips .scrub-chip"));
  if (!track || !video || !chips.length) return;

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var progress = 0;
  var targetProgress = 0;
  var ticking = false;
  var duration = 0;
  var BEAT_THRESHOLDS = [0.15, 0.40, 0.70]; // mirrors film brief

  function clamp(n, a, b) {
    return Math.max(a, Math.min(b, n));
  }

  function beatIndex(p) {
    if (p < BEAT_THRESHOLDS[0]) return -1;
    if (p < BEAT_THRESHOLDS[1]) return 0;
    if (p < BEAT_THRESHOLDS[2]) return 1;
    return 2;
  }

  function setActiveChip(idx) {
    chips.forEach(function (chip, i) {
      chip.setAttribute("aria-selected", i === idx ? "true" : "false");
    });
  }

  function applyProgress(p) {
    progress = clamp(p, 0, 1);
    if (duration > 0 && !reduceMotion.matches) {
      try {
        video.currentTime = progress * duration;
      } catch (e) {}
    }
    setActiveChip(beatIndex(progress));
  }

  function measureScrollProgress() {
    var rect = track.getBoundingClientRect();
    var travel = Math.max(1, rect.height - window.innerHeight);
    var raw = (-rect.top) / travel;
    return clamp(raw, 0, 1);
  }

  function tick() {
    var next = progress + (targetProgress - progress) * 0.35;
    if (Math.abs(targetProgress - next) < 0.001) next = targetProgress;
    applyProgress(next);
    if (Math.abs(targetProgress - progress) > 0.001) {
      requestAnimationFrame(tick);
    } else {
      ticking = false;
    }
  }

  function onScroll() {
    if (reduceMotion.matches) return;
    targetProgress = measureScrollProgress();
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(tick);
    }
  }

  function jumpTo(p, navigateHref) {
    applyProgress(p);
    if (!reduceMotion.matches) {
      var rect = track.getBoundingClientRect();
      var travel = Math.max(1, rect.height - window.innerHeight);
      var top = window.scrollY + rect.top + p * travel;
      window.scrollTo({ top: top, behavior: "smooth" });
    }
    if (navigateHref) {
      window.setTimeout(function () {
        window.location.href = navigateHref;
      }, reduceMotion.matches ? 0 : 280);
    }
  }

  chips.forEach(function (chip) {
    chip.addEventListener("mouseenter", function () {
      if (reduceMotion.matches) return;
      var p = parseFloat(chip.getAttribute("data-progress") || "0");
      targetProgress = p;
      applyProgress(p);
    });
    chip.addEventListener("click", function () {
      var p = parseFloat(chip.getAttribute("data-progress") || "0");
      var href = chip.getAttribute("data-href") || "";
      jumpTo(p, href);
    });
  });

  function enablePosterFallback() {
    if (poster) poster.hidden = false;
    video.setAttribute("hidden", "");
  }

  function initVideo() {
    video.pause();
    video.muted = true;
    var ready = function () {
      duration = video.duration || 0;
      if (!(duration > 0) || !isFinite(duration)) {
        enablePosterFallback();
        applyProgress(0.22);
        return;
      }
      applyProgress(reduceMotion.matches ? 0.22 : measureScrollProgress());
    };
    if (video.readyState >= 1) ready();
    else video.addEventListener("loadedmetadata", ready, { once: true });
    video.addEventListener("error", enablePosterFallback, { once: true });
  }

  if (reduceMotion.matches) {
    enablePosterFallback();
    applyProgress(0.22);
  } else {
    initVideo();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    onScroll();
  }
})();
