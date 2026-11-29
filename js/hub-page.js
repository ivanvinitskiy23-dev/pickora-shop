/* Category hub — product search + Anchored Spine Shelf (electronics guides) */
(function () {
  "use strict";

  /* ---------- product filter ---------- */
  var search = document.getElementById("hubSearch");
  var countEl = document.getElementById("hubSearchCount");
  var cards = [].slice.call(document.querySelectorAll(".hub-poster, .hub-product"));

  function norm(s) {
    return String(s || "")
      .toLowerCase()
      .trim()
      .replace(/\s+/g, " ");
  }

  function applyProductSearch() {
    if (!search || !cards.length) return;
    var q = norm(search.value);
    var tokens = q ? q.split(" ") : [];
    var hits = 0;
    cards.forEach(function (card) {
      var hay = norm(card.getAttribute("data-search") + " " + card.textContent);
      var ok =
        !tokens.length ||
        tokens.every(function (t) {
          return hay.indexOf(t) !== -1;
        });
      card.hidden = !ok;
      if (ok) hits += 1;
    });
    if (countEl) {
      if (!q) {
        countEl.textContent = "";
      } else if (!hits) {
        countEl.textContent = "No products match — press Esc to clear";
      } else {
        countEl.textContent = hits + " product" + (hits === 1 ? "" : "s") + " match";
      }
    }
  }

  if (search) {
    search.addEventListener("input", applyProductSearch);
    search.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        search.value = "";
        applyProductSearch();
        search.blur();
      }
    });
  }

  /* PC-14 flip + PC-20 magnetic spotlight */
  function syncFlipHeight(card) {
    var flipper = card.querySelector(".hub-poster-flipper");
    var face = card.querySelector(".hub-poster-face");
    var back = card.querySelector(".hub-poster-back");
    if (!flipper || !face || !back) return;
    flipper.style.height = "auto";
    flipper.style.removeProperty("--flip-h");
    var h = Math.max(face.scrollHeight, back.scrollHeight, 220);
    flipper.style.setProperty("--flip-h", h + "px");
    flipper.style.height = h + "px";
  }

  [].slice.call(document.querySelectorAll(".hub-poster")).forEach(function (card) {
    syncFlipHeight(card);
    var btn = card.querySelector("[data-flipbtn]");
    if (btn) {
      btn.addEventListener("click", function () {
        var flipped = card.classList.toggle("is-flipped");
        btn.textContent = flipped ? "Back to Overview ↻" : "Flip to Verdict ↻";
        syncFlipHeight(card);
      });
    }
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", e.clientX - r.left + "px");
      card.style.setProperty("--my", e.clientY - r.top + "px");
    });
  });

  window.addEventListener("resize", function () {
    [].slice.call(document.querySelectorAll(".hub-poster")).forEach(syncFlipHeight);
  });

  /* Fullscreen image lightbox */
  (function lightbox() {
    var box = document.createElement("div");
    box.className = "hub-lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.setAttribute("aria-label", "Product image");
    box.hidden = true;
    box.innerHTML =
      '<button class="hub-lightbox-close" type="button" aria-label="Close">Close ✕</button>' +
      '<img class="hub-lightbox-img" alt="" />' +
      '<p class="hub-lightbox-caption" hidden></p>';
    document.body.appendChild(box);

    var img = box.querySelector(".hub-lightbox-img");
    var caption = box.querySelector(".hub-lightbox-caption");
    var closeBtn = box.querySelector(".hub-lightbox-close");
    var lastFocus = null;

    function open(src, alt, title) {
      lastFocus = document.activeElement;
      img.src = src;
      img.alt = alt || "";
      if (title) {
        caption.hidden = false;
        caption.textContent = title;
      } else {
        caption.hidden = true;
        caption.textContent = "";
      }
      box.hidden = false;
      requestAnimationFrame(function () {
        box.classList.add("is-open");
      });
      document.documentElement.classList.add("nav-lock");
      closeBtn.focus();
    }

    function close() {
      box.classList.remove("is-open");
      document.documentElement.classList.remove("nav-lock");
      setTimeout(function () {
        if (!box.classList.contains("is-open")) {
          box.hidden = true;
          img.removeAttribute("src");
        }
      }, 220);
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }

    [].slice.call(document.querySelectorAll(".hub-poster-media")).forEach(function (media) {
      media.setAttribute("role", "button");
      media.setAttribute("tabindex", "0");
      media.setAttribute("aria-label", "View image fullscreen");
      function launch() {
        var picture = media.querySelector("img");
        if (!picture) return;
        var card = media.closest(".hub-poster");
        var titleEl = card && card.querySelector(".hub-poster-face h2");
        open(picture.currentSrc || picture.src, picture.alt || "", titleEl ? titleEl.textContent : "");
      }
      media.addEventListener("click", launch);
      media.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          launch();
        }
      });
    });

    closeBtn.addEventListener("click", close);
    box.addEventListener("click", function (e) {
      if (e.target === box) close();
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && box.classList.contains("is-open")) close();
    });
  })();

  /* ---------- spine shelf (same as Products) ---------- */
  var rail = document.getElementById("productsGuidesRail");
  var countLabel = document.getElementById("guidesSpineCount");
  var prevBtn = document.getElementById("guidesSpinePrev");
  var nextBtn = document.getElementById("guidesSpineNext");
  if (!rail) return;

  var hubFilter = (document.documentElement.getAttribute("data-hub-filter") || "consumer-electronics").toLowerCase();

  var HUB_RULES = {
    "consumer-electronics": {
      hubMatch: /consumer electronics|electronics/,
      keywords: /earbud|headphone|keyboard|webcam|charger|power bank|monitor|airpods|anc|desk/,
      fallback: [
        {
          hub: "Consumer Electronics",
          title: "Best Wireless Earbuds 2026",
          img: "https://pickora.shop/wp-content/uploads/2026/06/Create_an_ultra-realistic_editorial_hero_202606141914-scaled.webp",
          url: "https://pickora.shop/best-wireless-earbuds-2026-top-7-models-tested-honest-reviews/"
        },
        {
          hub: "Consumer Electronics",
          title: "How to Choose Wireless Earbuds",
          img: "https://pickora.shop/wp-content/uploads/2026/09/how-to-choose-wireless-earbuds-cover.webp",
          url: "https://pickora.shop/how-to-choose-wireless-earbuds/"
        },
        {
          hub: "Consumer Electronics",
          title: "Best ANC Headphones 2026",
          img: "https://pickora.shop/wp-content/uploads/2026/09/best-noise-cancelling-headphones-2026-cover.webp",
          url: "https://pickora.shop/best-noise-cancelling-headphones-2026/"
        }
      ]
    },
    "home-kitchen": {
      hubMatch: /home\s*&\s*kitchen|home \/ kitchen|kitchen/,
      keywords: /microwave|blender|espresso|air fryer|kettle|toaster|robot vacuum|coffee|kitchen/,
      fallback: [
        {
          hub: "Home & Kitchen",
          title: "Best Microwaves of 2026",
          img: "https://pickora.shop/wp-content/uploads/2026/11/best-microwaves-2026-cover.webp",
          url: "https://pickora.shop/best-microwaves-2026/"
        },
        {
          hub: "Home & Kitchen",
          title: "Best Blenders for Smoothies 2026",
          img: "https://pickora.shop/wp-content/uploads/2026/11/best-blenders-for-smoothies-2026-cover.webp",
          url: "https://pickora.shop/best-blenders-for-smoothies-2026/"
        },
        {
          hub: "Home & Kitchen",
          title: "How to Choose a Robot Vacuum in 2026",
          img: "https://pickora.shop/wp-content/uploads/2026/11/how-to-choose-a-robot-vacuum-cover.webp",
          url: "https://pickora.shop/how-to-choose-a-robot-vacuum/"
        }
      ]
    },
    "fitness-health": {
      hubMatch: /fitness|health|wellness/,
      keywords: /fitness|dumbbell|scale|massage|oura|recovery|workout|bottle|health/,
      fallback: []
    },
    "pet-supplies": {
      hubMatch: /pet/,
      keywords: /pet|dog|cat|feeder|fountain|litter|furbo|tractive|camera/,
      fallback: [
        {
          hub: "Pet Supplies",
          title: "Best Dog Cameras of 2026",
          img: "https://pickora.shop/wp-content/uploads/2026/11/best-dog-camera-2026-cover.webp",
          url: "https://pickora.shop/best-dog-camera-2026/"
        },
        {
          hub: "Pet Supplies",
          title: "How to Choose a Pet Camera",
          img: "https://pickora.shop/wp-content/uploads/2026/11/how-to-choose-a-pet-camera-cover.webp",
          url: "https://pickora.shop/how-to-choose-a-pet-camera/"
        },
        {
          hub: "Pet Supplies",
          title: "Best Budget Pet Cameras 2026",
          img: "https://pickora.shop/wp-content/uploads/2026/11/best-budget-pet-camera-2026-cover.webp",
          url: "https://pickora.shop/best-budget-pet-camera-2026/"
        }
      ]
    }
  };

  function hubGuides() {
    var rule = HUB_RULES[hubFilter] || HUB_RULES["consumer-electronics"];
    var data = window.PICKORA_REVIEWS;
    var featured = (data && data.featured) || [];
    var seen = {};
    var list = featured.filter(function (g) {
      var hub = String(g.hub || g.cat || "").toLowerCase();
      var hay = [g.title, g.keywords, g.summary, hub].join(" ").toLowerCase();
      var ok = rule.hubMatch.test(hub) || rule.keywords.test(hay);
      if (!ok) return false;
      var id = g.id || g.url || g.title;
      if (seen[id]) return false;
      seen[id] = true;
      return true;
    });
    if (!list.length) return (rule.fallback || []).slice();
    /* If the bank is thin for this hub, top up with curated fallbacks */
    if (list.length < 3 && rule.fallback && rule.fallback.length) {
      rule.fallback.forEach(function (g) {
        var id = g.id || g.url || g.title;
        if (seen[id]) return;
        seen[id] = true;
        list.push(g);
      });
    }
    return list;
  }

  function renderRail(list) {
    if (countLabel) {
      countLabel.textContent = list.length
        ? "Current desk · 2026"
        : "No matches on this desk";
    }
    if (!list.length) {
      if (hubFilter === "fitness-health") {
        rail.innerHTML =
          '<p class="guides-spine-empty">No published fitness guides yet — product shortlists live below. <a class="guides-spine-browse" href="../guides/">Browse all guides →</a></p>';
        if (countLabel) countLabel.textContent = "Guides coming · 2026";
      } else {
        rail.innerHTML = '<p class="guides-spine-empty">No guides on this desk yet. <a class="guides-spine-browse" href="../guides/">Browse all guides →</a></p>';
      }
      return;
    }
    rail.innerHTML = list
      .map(function (g) {
        var tag = g.hub || g.cat || "Guide";
        var title = g.title || "Guide";
        var img = g.img || "";
        var url = g.url || "../guides/";
        return (
          '<a class="guides-spine-slip" href="' +
          url +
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

  renderRail(hubGuides());

  if (prevBtn) {
    prevBtn.addEventListener("click", function () {
      rail.scrollBy({ left: -240, behavior: "smooth" });
    });
  }
  if (nextBtn) {
    nextBtn.addEventListener("click", function () {
      rail.scrollBy({ left: 240, behavior: "smooth" });
    });
  }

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
})();
