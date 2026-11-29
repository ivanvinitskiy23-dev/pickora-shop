/* Vanilla port of nilbuild/page-mascot (MIT) + drag-to-park anywhere on the page */
(function () {
  "use strict";
  var root = document.getElementById("pageMascot");
  if (!root) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    root.setAttribute("data-static", "true");
  }

  var STORAGE_KEY = "pickora_proto_mascot_pos_v2";
  var DIRECTIONS = [
    "up-left", "up", "up-right",
    "left", "center", "right",
    "down-left", "down", "down-right",
  ];
  var REACTIONS = [
    "blink", "heart", "sparkle",
    "surprised", "wink", "bashful",
    "sleepy", "dizzy", "delighted",
  ];
  var CLOCKWISE = [
    "right", "down-right", "down", "down-left",
    "left", "up-left", "up", "up-right",
  ];
  var SECTOR = (Math.PI * 2) / CLOCKWISE.length;
  var HYSTERESIS = 0.12;
  var DEAD_ZONE = 70;
  var PAYOFFS = ["heart", "sparkle", "delighted"];
  var BOOP_PAYOFF = 120;
  var BOOP_END = 560;
  var SQUASH_MS = 420;
  var DIZZY_AFTER = 4;
  var DIZZY_WINDOW = 1600;
  var DIZZY_END = 1100;
  var DRAG_THRESHOLD = 6;
  var SQUASH = [
    { transform: "scale(1, 1)", easing: "ease-in" },
    { transform: "scale(1.10, 0.86)", offset: 0.18, easing: "ease-out" },
    { transform: "scale(0.95, 1.08)", offset: 0.45, easing: "ease-in-out" },
    { transform: "scale(1.03, 0.97)", offset: 0.72, easing: "ease-in-out" },
    { transform: "scale(1, 1)" },
  ];

  var directionsUrl = root.getAttribute("data-directions");
  var reactionsUrl = root.getAttribute("data-reactions");
  var size = parseInt(root.getAttribute("data-size") || "120", 10);
  if (window.matchMedia("(max-width: 720px)").matches) size = Math.min(size, 88);
  var label = root.getAttribute("data-label") || "fox";

  var btn = document.createElement("button");
  btn.type = "button";
  btn.className = "page-mascot-btn";
  btn.setAttribute(
    "aria-label",
    "Boop the " + label + ". Drag to move around the page. Double-click to reset."
  );
  btn.style.width = size + "px";
  btn.style.height = size + "px";

  var squash = document.createElement("span");
  squash.className = "page-mascot-squash";

  var dirLayer = document.createElement("span");
  dirLayer.className = "page-mascot-layer is-dir";
  dirLayer.style.backgroundImage = "url(" + directionsUrl + ")";

  var reactLayer = document.createElement("span");
  reactLayer.className = "page-mascot-layer is-react";
  reactLayer.style.backgroundImage = "url(" + reactionsUrl + ")";
  reactLayer.style.opacity = "0";

  squash.appendChild(dirLayer);
  squash.appendChild(reactLayer);
  btn.appendChild(squash);
  root.appendChild(btn);

  function cellStyle(index) {
    return (index % 3) * 50 + "% " + Math.floor(index / 3) * 50 + "%";
  }
  function setDirection(name) {
    dirLayer.style.backgroundPosition = cellStyle(DIRECTIONS.indexOf(name));
  }
  function setReaction(name) {
    if (!name) {
      reactLayer.style.opacity = "0";
      dirLayer.style.opacity = "1";
      return;
    }
    reactLayer.style.backgroundPosition = cellStyle(REACTIONS.indexOf(name));
    reactLayer.style.opacity = "1";
    dirLayer.style.opacity = "0";
  }
  function wrap(angle) {
    return Math.atan2(Math.sin(angle), Math.cos(angle));
  }

  setDirection("center");
  setReaction(null);

  /* ---- position / drag ---- */
  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }
  function defaultPos() {
    /* Bottom-left park — keep fully inside the viewport */
    var pad = 16;
    return {
      left: pad,
      top: Math.max(pad, window.innerHeight - size - pad - 8),
    };
  }
  function applyPos(pos) {
    var pad = 8;
    var left = clamp(pos.left, pad, window.innerWidth - size - pad);
    var top = clamp(pos.top, pad, window.innerHeight - size - pad);
    root.style.left = left + "px";
    root.style.top = top + "px";
    root.style.right = "auto";
    root.style.bottom = "auto";
    root.classList.add("is-parked");
    return { left: left, top: top };
  }
  function savePos(pos) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(pos));
    } catch (e) {}
  }
  function loadPos() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      var p = JSON.parse(raw);
      if (typeof p.left === "number" && typeof p.top === "number") return p;
    } catch (e) {}
    return null;
  }
  function resetPos() {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    applyPos(defaultPos());
  }

  var start = loadPos() || defaultPos();
  applyPos(start);

  var drag = null;
  var moved = false;
  var suppressClick = false;

  btn.addEventListener("pointerdown", function (e) {
    if (e.button != null && e.button !== 0) return;
    moved = false;
    suppressClick = false;
    var box = root.getBoundingClientRect();
    drag = {
      id: e.pointerId,
      ox: e.clientX - box.left,
      oy: e.clientY - box.top,
      sx: e.clientX,
      sy: e.clientY,
    };
    root.classList.add("is-dragging");
    try {
      btn.setPointerCapture(e.pointerId);
    } catch (err) {}
  });

  btn.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    if (Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > DRAG_THRESHOLD) {
      moved = true;
      suppressClick = true;
    }
    if (!moved) return;
    applyPos({
      left: e.clientX - drag.ox,
      top: e.clientY - drag.oy,
    });
  });

  function endDrag(e) {
    if (!drag || (e && e.pointerId !== drag.id)) return;
    if (moved) {
      var box = root.getBoundingClientRect();
      savePos(applyPos({ left: box.left, top: box.top }));
    }
    root.classList.remove("is-dragging");
    drag = null;
  }
  btn.addEventListener("pointerup", endDrag);
  btn.addEventListener("pointercancel", endDrag);

  window.addEventListener(
    "resize",
    function () {
      var box = root.getBoundingClientRect();
      applyPos({ left: box.left, top: box.top });
    },
    { passive: true }
  );

  btn.addEventListener("dblclick", function (e) {
    e.preventDefault();
    resetPos();
  });

  /* ---- look-at cursor ---- */
  var canTrack = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  var sector = -1;
  var pointer = null;
  function aim() {
    if (!pointer || root.classList.contains("is-dragging")) return;
    var box = btn.getBoundingClientRect();
    var dx = pointer.x - (box.left + box.width / 2);
    var dy = pointer.y - (box.top + box.height / 2);
    if (Math.hypot(dx, dy) < DEAD_ZONE) {
      sector = -1;
      setDirection("center");
      return;
    }
    var angle = Math.atan2(dy, dx);
    if (sector !== -1 && Math.abs(wrap(angle - sector * SECTOR)) < SECTOR / 2 + HYSTERESIS) {
      return;
    }
    sector = (Math.round(angle / SECTOR) + CLOCKWISE.length) % CLOCKWISE.length;
    setDirection(CLOCKWISE[sector]);
  }
  if (canTrack && root.getAttribute("data-static") !== "true") {
    window.addEventListener(
      "pointermove",
      function (e) {
        pointer = { x: e.clientX, y: e.clientY };
        if (!drag) aim();
      },
      { passive: true }
    );
    window.addEventListener("scroll", aim, { passive: true });
  }

  /* ---- boop (skip if this was a drag) ---- */
  var timers = [];
  var boops = { count: 0, at: 0 };
  btn.addEventListener("click", function (e) {
    if (suppressClick) {
      suppressClick = false;
      e.preventDefault();
      e.stopPropagation();
      return;
    }
    timers.forEach(clearTimeout);
    timers = [];
    function later(ms, next) {
      timers.push(setTimeout(function () { setReaction(next); }, ms));
    }
    var now = Date.now();
    boops.count = now - boops.at < DIZZY_WINDOW ? boops.count + 1 : 1;
    boops.at = now;
    if (boops.count >= DIZZY_AFTER) {
      boops.count = 0;
      setReaction("dizzy");
      later(DIZZY_END, null);
    } else {
      setReaction("blink");
      later(BOOP_PAYOFF, PAYOFFS[(boops.count - 1) % PAYOFFS.length]);
      later(BOOP_END, null);
    }
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (squash.animate) squash.animate(SQUASH, { duration: SQUASH_MS, easing: "linear" });
  });
})();
