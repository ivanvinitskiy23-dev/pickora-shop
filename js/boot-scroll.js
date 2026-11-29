/* Per-path scroll restore — include early in <body> on every page */
(function () {
  var key =
    window.__PICKORA_SCROLL_KEY__ ||
    "pickora_scroll_y:" + (location.pathname || "/");
  var y = window.__PICKORA_SCROLL_Y__ || 0;
  var root = document.documentElement;
  var done = false;
  var prevBehavior = "";

  function lockBehavior() {
    prevBehavior = root.style.scrollBehavior;
    root.style.scrollBehavior = "auto";
  }

  function unlockBehavior() {
    root.style.scrollBehavior = prevBehavior || "";
  }

  function maxY() {
    return Math.max(0, root.scrollHeight - window.innerHeight);
  }

  function apply() {
    if (y <= 0) return;
    lockBehavior();
    var target = Math.min(y, maxY());
    root.scrollTop = target;
    if (document.body) document.body.scrollTop = target;
    window.scrollTo(0, target);
  }

  function canReach() {
    return maxY() >= y - 8;
  }

  function closeEnough() {
    return Math.abs((window.scrollY || root.scrollTop || 0) - Math.min(y, maxY())) < 48;
  }

  function unveil() {
    if (done) return;
    done = true;
    apply();
    root.classList.remove("is-scroll-pending");
    unlockBehavior();
  }

  function tick() {
    apply();
    if (y <= 80) {
      unveil();
      return;
    }
    if (canReach() && closeEnough()) {
      unveil();
      return;
    }
    requestAnimationFrame(tick);
  }

  lockBehavior();
  apply();
  requestAnimationFrame(tick);
  window.addEventListener("load", function () {
    apply();
    if (canReach() && closeEnough()) unveil();
    else setTimeout(unveil, 50);
  });
  setTimeout(unveil, 1200);

  var saveTimer;
  function saveScroll() {
    if (root.classList.contains("is-scroll-pending")) return;
    try {
      sessionStorage.setItem(key, String(window.scrollY | 0));
      /* drop legacy cross-page key so old boots cannot leak home Y */
      sessionStorage.removeItem("pickora_scroll_y");
    } catch (e) {}
  }
  window.addEventListener(
    "scroll",
    function () {
      clearTimeout(saveTimer);
      saveTimer = setTimeout(saveScroll, 80);
    },
    { passive: true }
  );
  window.addEventListener("pagehide", saveScroll);
})();
