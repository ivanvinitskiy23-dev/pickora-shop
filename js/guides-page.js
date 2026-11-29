/* Guides index — search + category filter (live /articles/ categories) + live count */
(function () {
  "use strict";

  var search = document.getElementById("guidesSearch");
  var countEl = document.getElementById("guidesCount");
  var empty = document.getElementById("guidesEmpty");
  var filters = [].slice.call(document.querySelectorAll(".guides-index-filter"));
  var cards = [].slice.call(document.querySelectorAll(".guides-index-card"));
  var activeFilter = "all";

  /* Same category set as the live /articles/ filter row */
  var CATS = [
    "audio",
    "electronics",
    "mobile",
    "kitchen",
    "cleaning",
    "smart-home",
    "fitness",
    "wearables",
    "pets",
    "home"
  ];
  var CAT_LABEL = {
    audio: "Audio",
    electronics: "Electronics",
    mobile: "Mobile",
    kitchen: "Kitchen",
    cleaning: "Cleaning",
    "smart-home": "Smart Home",
    fitness: "Fitness",
    wearables: "Wearables",
    pets: "Pets",
    home: "Home"
  };

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, " ");
  }

  function catsOf(card) {
    return (card.getAttribute("data-categories") || "").split(/\s+/).filter(Boolean);
  }

  function categoryCounts() {
    var c = {};
    CATS.forEach(function (k) {
      c[k] = 0;
    });
    cards.forEach(function (card) {
      catsOf(card).forEach(function (k) {
        if (k in c) c[k] += 1;
      });
    });
    return c;
  }

  function seedCounts() {
    var c = categoryCounts();
    filters.forEach(function (btn) {
      var f = btn.getAttribute("data-filter");
      var span = f === "all" ? btn.querySelector("[data-count]") : btn.querySelector('[data-cat="' + f + '"]');
      var n = f === "all" ? cards.length : c[f] || 0;
      if (span) span.textContent = n;
      /* Keep all chips (0 cats stay — more articles coming); mark empty for quieter style */
      if (f !== "all") btn.classList.toggle("is-empty", n === 0);
    });
  }

  function apply() {
    var q = norm(search && search.value);
    var tokens = q ? q.split(" ") : [];
    var visible = 0;

    cards.forEach(function (card) {
      var cats = catsOf(card);
      var catOk = activeFilter === "all" || cats.indexOf(activeFilter) !== -1;
      var hay = norm(
        (card.getAttribute("data-search") || "") +
          " " +
          cats
            .map(function (k) {
              return CAT_LABEL[k] || k;
            })
            .join(" ") +
          " " +
          card.textContent.replace(/\s+/g, " ")
      );
      var qOk =
        !tokens.length ||
        tokens.every(function (t) {
          return hay.indexOf(t) !== -1;
        });
      var ok = catOk && qOk;
      card.hidden = !ok;
      if (ok) visible += 1;
    });

    if (countEl) {
      var label = activeFilter === "all" ? "" : " · " + (CAT_LABEL[activeFilter] || activeFilter);
      countEl.textContent = visible + " guide" + (visible === 1 ? "" : "s") + label;
    }
    if (empty) empty.hidden = visible !== 0;
  }

  function setFilter(f) {
    activeFilter = f || "all";
    filters.forEach(function (b) {
      var active = b.getAttribute("data-filter") === activeFilter;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-selected", String(active));
    });
    apply();
  }

  filters.forEach(function (btn) {
    btn.addEventListener("click", function () {
      setFilter(btn.getAttribute("data-filter") || "all");
    });
  });

  if (search) {
    search.addEventListener("input", apply);
    search.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        search.value = "";
        apply();
        search.blur();
      }
    });
  }

  [].slice.call(document.querySelectorAll("[data-reset]")).forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (search) search.value = "";
      setFilter("all");
    });
  });

  seedCounts();
  apply();
})();