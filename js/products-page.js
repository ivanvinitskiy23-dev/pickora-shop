/* Products page — category search + Anchored Spine Shelf guides */
(function () {
  "use strict";

  var rail = document.getElementById("productsGuidesRail");
  var countLabel = document.getElementById("guidesSpineCount");
  var search = document.getElementById("productsSearch");
  var countEl = document.getElementById("productsSearchCount");
  var cards = [].slice.call(document.querySelectorAll(".products-cat-card"));
  var prevBtn = document.getElementById("guidesSpinePrev");
  var nextBtn = document.getElementById("guidesSpineNext");
  var allGuides = [];

  function guides() {
    var data = window.PICKORA_REVIEWS;
    if (!data) return [];
    var list = (data.all && data.all.length) ? data.all : (data.featured || []);
    return list.slice();
  }

  function escapeAttr(s) {
    return String(s || "").replace(/"/g, "&quot;");
  }

  function renderRail(list) {
    if (!rail) return;
    if (countLabel) {
      countLabel.textContent = list.length
        ? "Current desk · 2026"
        : "No matches on this desk";
    }
    if (!list.length) {
      rail.innerHTML = '<p class="guides-spine-empty">No guides match that search.</p>';
      return;
    }
    rail.innerHTML = list
      .map(function (g) {
        var tag = g.hub || g.cat || "Guide";
        var title = g.title || "Guide";
        var img = g.img || "";
        var url = g.url || "../guides/";
        var hay = [title, tag, g.keywords || "", g.summary || ""].join(" ").toLowerCase();
        return (
          '<a class="guides-spine-slip" href="' +
          url +
          '" data-search="' +
          escapeAttr(hay) +
          '">' +
          "<div>" +
          '<span class="guides-spine-hub">' +
          tag +
          "</span>" +
          (img
            ? '<img class="guides-spine-cover" src="' +
              img +
              '" alt="" width="400" height="250" loading="lazy" decoding="async" />'
            : "") +
          '<h3 class="guides-spine-name">' +
          title +
          "</h3>" +
          "</div>" +
          '<span class="guides-spine-read">Read guide ↗</span>' +
          "</a>"
        );
      })
      .join("");
  }

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, " ");
  }

  function applySearch() {
    var q = norm(search && search.value);
    var tokens = q ? q.split(" ") : [];
    var catHits = 0;
    var guideHits = 0;

    cards.forEach(function (card) {
      var hay = norm(card.getAttribute("data-search") + " " + card.textContent);
      var ok =
        !tokens.length ||
        tokens.every(function (t) {
          return hay.indexOf(t) !== -1;
        });
      card.hidden = !ok;
      if (ok) catHits += 1;
    });

    var filtered = allGuides.filter(function (g) {
      if (!tokens.length) return true;
      var hay = norm([g.title, g.hub, g.cat, g.keywords, g.summary].join(" "));
      return tokens.every(function (t) {
        return hay.indexOf(t) !== -1;
      });
    });
    guideHits = filtered.length;
    renderRail(filtered);

    if (countEl) {
      if (!q) {
        countEl.textContent = "";
      } else if (!catHits && !guideHits) {
        countEl.textContent = "No matches — press Esc to clear";
      } else {
        countEl.textContent =
          catHits +
          " categor" +
          (catHits === 1 ? "y" : "ies") +
          ", " +
          guideHits +
          " guide" +
          (guideHits === 1 ? "" : "s");
      }
    }
  }

  allGuides = guides();
  renderRail(allGuides);

  if (prevBtn && rail) {
    prevBtn.addEventListener("click", function () {
      rail.scrollBy({ left: -240, behavior: "smooth" });
    });
  }
  if (nextBtn && rail) {
    nextBtn.addEventListener("click", function () {
      rail.scrollBy({ left: 240, behavior: "smooth" });
    });
  }

  /* Horizontal rail steals vertical wheel in Chromium — pass vertical intent to the page */
  if (rail) {
    rail.addEventListener(
      "wheel",
      function (e) {
        if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
        e.preventDefault();
        window.scrollBy(0, e.deltaY);
      },
      { passive: false }
    );
  }

  if (search) {
    search.addEventListener("input", applySearch);
    search.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        search.value = "";
        applySearch();
        search.blur();
      }
    });
  }
})();
