/* Ideas · Story-Ring Dock + Darkroom Cinema Lightbox */
(function () {
  var FILTER_LABELS = {
    all: "All Ideas",
    work: "Work & Study",
    kitchen: "Kitchen & Dining",
    home: "Home & Comfort",
    travel: "Travel & EDC",
    beauty: "Self-Care & Beauty",
    gifts: "Gifts & Gadgets",
    leisure: "Leisure & Hobby"
  };

  /* Live pin detail payload (content/pins.json); board order reshuffled on load */
  var IDEAS_PINS = [
    {
      slug: "carry-on-night-edc",
      category: "travel",
      title: "Carry-on night EDC — sling, bottle & power bank",
      popupDesc: "Carry-on night: soft light, open bag, and the EDC essentials you actually pack for a short trip. Sling, power bank, earbuds, and flat toiletries — a recreatable packing scene, not luxury luggage porn.",
      img: "https://pickora.shop/wp-content/uploads/2026/10/carry-on-night-edc-ideas.webp",
      alt: "Open carry-on and travel EDC essentials laid out on a bed in soft evening light",
      products: [
        { name: "Peak Design Everyday Sling 6L", url: "https://www.amazon.com/s?k=Peak+Design+Everyday+Sling+6L" },
        { name: "Yeti Rambler 26 oz Bottle", url: "https://www.amazon.com/s?k=Yeti+Rambler+26+oz+Bottle" },
        { name: "Anker 737 Power Bank (PowerCore 24K)", url: "https://www.amazon.com/s?k=Anker+737+Power+Bank+PowerCore+24K" }
      ]
    },
    {
      slug: "kitchen-weeknight-staples",
      category: "kitchen",
      title: "Weeknight kitchen staples",
      popupDesc: "Weeknight meal prep made simple: a lived-in kitchen counter with the staples you actually reach for after work. Soft evening light, chopping board ready, dinner underway — recreatable tools for real weeknights, not a show kitchen.",
      img: "https://pickora.shop/wp-content/uploads/2026/10/kitchen-weeknight-staples-ideas-nowm.webp",
      alt: "Lived-in kitchen counter with weeknight cooking staples under soft evening light",
      products: [
        { name: "Instant Pot Duo", url: "https://www.amazon.com/s?k=Instant+Pot+Duo" },
        { name: "Zwilling Knife Block", url: "https://www.amazon.com/s?k=Zwilling+Knife+Block" },
        { name: "Lodge Cast Iron", url: "https://www.amazon.com/s?k=Lodge+Cast+Iron" },
        { name: "Ball Mason Jars", url: "https://www.amazon.com/s?k=Ball+Mason+Jars" }
      ]
    },
    {
      slug: "sunlit-simplicity",
      category: "work",
      title: "Sunlit Simplicity",
      popupDesc: "Find your flow in a space defined by light and clarity. Minimalist Apple tech meets the organic warmth of a Japandi-inspired workspace.",
      img: "https://pickora.shop/wp-content/uploads/2026/07/Desk_with_MacBook_and_keyboard_202607011350.webp",
      alt: "Minimalist Japandi home office setup featuring an Apple MacBook Pro on an aluminum Rain Design mStand laptop stand",
      products: [
        { name: "Apple MacBook Pro (Space Gray)", url: "https://amzn.to/4xXKw3B" },
        { name: "Rain Design mStand Laptop Stand", url: "https://amzn.to/3SGEAfk" },
        { name: "Keychron K3 Ultra-Slim Wireless Mechanical Keyboard", url: "https://amzn.to/4xUKp9f" }
      ]
    },
    {
      slug: "morning-alchemist",
      category: "kitchen",
      title: "The Morning Alchemist",
      popupDesc: "Elevate your morning ritual with precision-engineered tools that double as kitchen sculpture. This minimalist setup blends raw concrete textures with high-tech temperature control for a sensory coffee experience.",
      img: "https://pickora.shop/wp-content/uploads/2026/07/Digen_image_1782918584661.webp",
      alt: "Minimalist coffee setup featuring a Fellow Stagg white electric kettle and Ember smart mug",
      products: [
        { name: "Greater Goods Electric Gooseneck Kettle", url: "https://amzn.to/4fdWjU9" },
        { name: "Ember Temperature Control Smart", url: "https://amzn.to/4va01TF" },
        { name: "Maestri House S2", url: "https://amzn.to/4vIRTus" }
      ]
    },
    {
      slug: "neon-noir-command",
      category: "work",
      title: "Neon Noir Command",
      popupDesc: "Embrace the night with a setup built for deep focus and futuristic vibes. A stealthy, all-black battle station illuminated by the glow of the screen.",
      img: "https://pickora.shop/wp-content/uploads/2026/07/Desk_setup_with_cyan_reflection_202607011648.webp",
      alt: "Monitor setup",
      products: [
        { name: "Razer Huntsman Mini Analog Keyboard", url: "https://amzn.to/4gbXtAA" },
        { name: "Logitech MX Master 3S Mouse (Graphite)", url: "https://amzn.to/4gb4B05" },
        { name: "BenQ ScreenBar Halo with Wireless Controller", url: "https://amzn.to/4wm4lAd" }
      ]
    },
    {
      slug: "scholars-corner",
      category: "work",
      title: "The Scholar’s Corner",
      popupDesc: "Disconnect from the noise and reconnect with tactile craftsmanship. A warm, inviting desk that blends timeless analog tools with modern tech.",
      img: "https://pickora.shop/wp-content/uploads/2026/07/Digen_image_1782915940164.webp",
      alt: "Cozy dark academia study setup featuring an Azio Retro Classic mechanical keyboard",
      products: [
        { name: "Harber London Leather Desk Mat (Cognac)", url: "https://amzn.to/4wjIRDW" },
        { name: "Azio Retro Classic Mechanical Keyboard (Elwood)", url: "https://amzn.to/3Tdmf9O" },
        { name: "Industrial Edison Bulb Desk Lamp (Brass)", url: "https://amzn.to/4p2YRIi" }
      ]
    },
    {
      slug: "midnight-speakeasy",
      category: "kitchen",
      title: "The Midnight Speakeasy",
      popupDesc: "Transform your home bar into a moody lounge with shadow-heavy aesthetics and smoke-infused mixology. Precision ice-shaping and premium glassware turn every drink into a cinematic event.",
      img: "https://pickora.shop/wp-content/uploads/2026/07/A_moody_cinematic_close-up_of_202607011921.webp",
      alt: "Moody home bar scene with a cocktail smoker kit",
      products: [
        { name: "Cocktail Smoker Kit", url: "https://amzn.to/4fdAgNp" },
        { name: "Viski Admiral Decanter", url: "https://amzn.to/4gRAVFr" },
        { name: "Ice Ball Press Kit", url: "https://amzn.to/4eZ1KFr" }
      ]
    },
    {
      slug: "plaster-mohair-hideaway",
      category: "home",
      title: "Plaster & Mohair Hideaway",
      popupDesc: "Designed for the ultimate introvert, this cavernous reading nook is tucked beneath a sweeping architectural staircase. Walls of seamless, bone-colored Tadelakt plaster meet a cool slate flagstone floor, while a plush rust-toned mohair armchair invites you to stay.",
      img: "https://pickora.shop/wp-content/uploads/2026/07/Sleek_Dyson_Hot_Cool_purifier_standing_on_slate_flagstone_flooring_beside.webp",
      alt: "Sleek Dyson Hot+Cool purifier beside a rust-colored mohair armchair",
      products: [
        { name: "Dyson Purifier Hot+Cool Formaldehyde", url: "https://amzn.to/4f7U97d" },
        { name: "Kindle Scribe", url: "https://amzn.to/3RwqKfg" },
        { name: "DREO Space Heater", url: "https://amzn.to/4w2Q5g6" }
      ]
    }
  ];

  var filters = document.getElementById("ideasFilters");
  var board = document.getElementById("ideasBoard");
  var empty = document.getElementById("ideasEmpty");
  var lightbox = document.getElementById("ideasLightbox");
  var stage = document.getElementById("ideasLightboxStage");

  var activeSlug = null;
  var lastFocus = null;
  /* Same flag as live categories (`PICKORA_SHUFFLE_PINS`) */
  var PICKORA_SHUFFLE_PINS = true;

  function boardPins() {
    return board ? Array.prototype.slice.call(board.querySelectorAll(".ideas-pin")) : [];
  }

  /* Fisher–Yates — live categories shuffle on every refresh */
  function shufflePinsOnLoad() {
    if (!PICKORA_SHUFFLE_PINS || !board) return;
    var pins = boardPins();
    var i;
    var j;
    var tmp;
    for (i = pins.length - 1; i > 0; i -= 1) {
      j = Math.floor(Math.random() * (i + 1));
      tmp = pins[i];
      pins[i] = pins[j];
      pins[j] = tmp;
    }
    pins.forEach(function (pin) { board.appendChild(pin); });

    /* Keep lightbox filmstrip order in sync with the wall */
    var bySlug = {};
    IDEAS_PINS.forEach(function (p) { bySlug[p.slug] = p; });
    IDEAS_PINS = pins.map(function (el) {
      return bySlug[el.getAttribute("data-pin-slug")];
    }).filter(Boolean).concat(
      IDEAS_PINS.filter(function (p) {
        return !pins.some(function (el) {
          return el.getAttribute("data-pin-slug") === p.slug;
        });
      })
    );
  }

  shufflePinsOnLoad();

  /* ---------- Story-Ring filters (2-row wrap — no drag/swipe) ---------- */
  if (filters && board) {
    function countFor(filter) {
      var pins = boardPins();
      if (filter === "all") return pins.length;
      var n = 0;
      pins.forEach(function (pin) {
        if ((pin.getAttribute("data-category") || "") === filter) n += 1;
      });
      return n;
    }

    function refreshCounts() {
      filters.querySelectorAll(".ideas-filter").forEach(function (btn) {
        var filter = btn.getAttribute("data-filter") || "all";
        var cnt = btn.querySelector("[data-cnt]");
        if (cnt) cnt.textContent = String(countFor(filter));
      });
    }

    function apply(filter) {
      var visible = 0;
      boardPins().forEach(function (pin) {
        var cat = pin.getAttribute("data-category") || "";
        var show = filter === "all" || cat === filter;
        pin.hidden = !show;
        if (show) visible += 1;
      });
      filters.querySelectorAll(".ideas-filter").forEach(function (btn) {
        btn.setAttribute("aria-selected", String(btn.getAttribute("data-filter") === filter));
      });
      if (empty) {
        empty.hidden = visible > 0;
        var kicker = empty.querySelector(".ideas-empty-kicker");
        var title = empty.querySelector(".ideas-empty-title");
        if (kicker) kicker.textContent = "Coming soon · " + (FILTER_LABELS[filter] || filter);
        if (title) title.textContent = "No visual boards in " + (FILTER_LABELS[filter] || "this filter") + " yet";
      }
    }

    filters.addEventListener("click", function (e) {
      var btn = e.target.closest(".ideas-filter");
      if (!btn || !filters.contains(btn)) return;
      apply(btn.getAttribute("data-filter") || "all");
    });

    if (empty) {
      empty.addEventListener("click", function (e) {
        if (!e.target.closest("[data-reset-filter]")) return;
        apply("all");
      });
    }

    refreshCounts();
    apply("all");
  }

  /* ---------- Darkroom Cinema Lightbox ---------- */
  if (!lightbox || !stage) return;

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function padPlate(n) {
    return n < 10 ? "0" + n : String(n);
  }

  function pinIndex(slug) {
    for (var i = 0; i < IDEAS_PINS.length; i += 1) {
      if (IDEAS_PINS[i].slug === slug) return i;
    }
    return -1;
  }

  function renderDarkroom(idx) {
    var p = IDEAS_PINS[idx];
    var cat = FILTER_LABELS[p.category] || p.category;
    var products = p.products.map(function (pr, k) {
      return (
        '<div class="pd3-glass-row">' +
          '<div>' +
            '<span class="pd3-pick-name"><span class="pd3-pick-num">' + padPlate(k + 1) + "</span>" + escapeHtml(pr.name) + "</span>" +
          "</div>" +
          '<a class="ab-btn primary" href="' + escapeHtml(pr.url) + '" target="_blank" rel="sponsored noopener noreferrer">' +
            "<span>View</span><span class=\"ab-btn-arr\" aria-hidden=\"true\"><i>→</i><i>→</i></span>" +
          "</a>" +
        "</div>"
      );
    }).join("");

    var strip = IDEAS_PINS.map(function (pin, k) {
      return (
        '<button type="button" class="pd3-sth' + (k === idx ? " is-on" : "") + '" data-pd-pick="' + k + '" title="' + escapeHtml(pin.title) + '">' +
          '<img src="' + escapeHtml(pin.img) + '" alt="" loading="lazy" />' +
        "</button>"
      );
    }).join("");

    return (
      '<article class="pd3-box">' +
        '<div class="pd3-main">' +
          '<div class="pd3-photo"><img src="' + escapeHtml(p.img) + '" alt="' + escapeHtml(p.alt) + '" /></div>' +
          '<div class="pd3-info">' +
            "<div>" +
              '<span class="pd3-kicker">Plate ' + padPlate(idx + 1) + " · " + escapeHtml(cat) + "</span>" +
              '<h2 id="ideasLightboxTitle">' + escapeHtml(p.title) + "</h2>" +
              '<p class="pd3-lead">' + escapeHtml(p.popupDesc) + "</p>" +
              '<div class="pd3-picks">' + products + "</div>" +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="pd3-strip" aria-label="All looks">' + strip + "</div>" +
      "</article>"
    );
  }

  function bindStage() {
    stage.querySelectorAll("[data-pd-pick]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var k = Number(btn.getAttribute("data-pd-pick"));
        if (!IDEAS_PINS[k]) return;
        openPin(IDEAS_PINS[k].slug);
      });
    });
  }

  function openPin(slug, pushHash) {
    var idx = pinIndex(slug);
    if (idx < 0) return;
    if (pushHash !== false && location.hash !== "#" + slug) {
      history.replaceState(null, "", "#" + slug);
    }
    if (!activeSlug) lastFocus = document.activeElement;
    activeSlug = slug;
    stage.innerHTML = renderDarkroom(idx);
    bindStage();
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.classList.add("is-lightbox-open");
    var closeBtn = lightbox.querySelector("[data-close-lightbox]");
    if (closeBtn) closeBtn.focus();
  }

  function closePin() {
    if (!activeSlug) return;
    activeSlug = null;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.classList.remove("is-lightbox-open");
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
    if (lastFocus && typeof lastFocus.focus === "function") lastFocus.focus();
  }

  function lightboxFocusables() {
    return Array.prototype.slice.call(
      lightbox.querySelectorAll(
        'button:not([disabled]), [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )
    ).filter(function (el) {
      return el.offsetParent !== null || el === lightbox.querySelector("[data-close-lightbox]");
    });
  }

  if (board) {
    board.addEventListener("click", function (e) {
      var link = e.target.closest(".ideas-pin-link");
      if (!link || !board.contains(link)) return;
      /* Modified-click / middle-click → live categories URL (real funnel) */
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button === 1) return;
      var pin = link.closest(".ideas-pin");
      var slug = pin && pin.getAttribute("data-pin-slug");
      if (!slug || pinIndex(slug) < 0) return;
      e.preventDefault();
      openPin(slug);
    });
  }

  lightbox.addEventListener("click", function (e) {
    if (e.target === lightbox) closePin();
    if (e.target.closest("[data-close-lightbox]")) closePin();
  });

  window.addEventListener("keydown", function (e) {
    if (!activeSlug) return;
    if (e.key === "Escape") {
      e.preventDefault();
      closePin();
      return;
    }
    if (e.key === "Tab") {
      var nodes = lightboxFocusables();
      if (!nodes.length) return;
      var first = nodes[0];
      var last = nodes[nodes.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
      return;
    }
    var idx = pinIndex(activeSlug);
    if (idx < 0) return;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      openPin(IDEAS_PINS[(idx + 1) % IDEAS_PINS.length].slug);
    }
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      openPin(IDEAS_PINS[(idx - 1 + IDEAS_PINS.length) % IDEAS_PINS.length].slug);
    }
  });

  window.addEventListener("hashchange", function () {
    var s = location.hash.replace(/^#/, "");
    if (s && pinIndex(s) >= 0) openPin(s, false);
    else if (!s) closePin();
  });

  var boot = location.hash.replace(/^#/, "");
  if (boot && pinIndex(boot) >= 0) openPin(boot, false);
})();
