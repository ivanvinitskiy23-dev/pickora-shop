/* ============================================================================
   Pickora Home Game Next-Gen — 3-Room Clay Decorator (js/home-game.js)
   Spec: AGENT-HOME-GAME-TZ.md (LOCKED 2026-11-21)
   - 3 real rooms: Kitchen (8), Living (8 + Biscuit + Toss ball), Computer (8)
   - Room picker first screen + smooth room switch motion
   - Phone (<=900px): single-frame tap-to-snap + float tray + overflow (no pan)
   - Desktop (>=901px): drag + soft magnet snap + shake on invalid slot
   - Item sheet: name + 1 short EN line + Remove (ZERO guide/affiliate links)
   - Collage PNG: ONLY fully completed rooms (placed === items.length)
   ============================================================================ */
(function () {
  "use strict";

  var STORE_KEY = "pickora_home_game_nextgen_v3"; /* v3: living-* bg + new surfaces */
  var MOODS = ["day", "rain", "night"];
  var ROOM_ORDER = ["kitchen", "living", "computer"];
  var phoneMq = window.matchMedia("(max-width: 900px)");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  var ROOMS = {
    kitchen: {
      id: "kitchen",
      label: "Kitchen",
      subtitle: "Warm oak counter & shelves",
      bgs: {
        day: "assets/v07/kitchen-day.jpg",
        rain: "assets/v07/kitchen-rain.jpg",
        night: "assets/v07/kitchen-night.jpg"
      },
      hasDog: false,
      surfaces: [
        { id: "k-shelf-l",   label: "Left Shelf",   x: 15, y: 40.2 },
        { id: "k-shelf-c",   label: "Center Shelf", x: 49, y: 40.2 },
        { id: "k-window",    label: "Windowsill",   x: 69, y: 54.5 },
        { id: "k-counter-l", label: "Left Counter", x: 18, y: 61.5 },
        { id: "k-counter-c", label: "Mid Counter",  x: 42, y: 61.5 },
        { id: "k-counter-r", label: "Right Counter",x: 64, y: 61.5 },
        { id: "k-sideboard", label: "Sideboard",    x: 89, y: 64.0 }
      ],
      items: [
        { id: "microwave",  name: "Countertop Microwave",  short: "Microwave", sprite: "assets/v07/microwave.png",  w: 10.8, defSurf: "k-counter-l", defX: 14, allowed: ["k-counter-l", "k-counter-c", "k-sideboard"], desc: "Compact matte microwave sized for everyday dinner plates." },
        { id: "espresso",   name: "Espresso Machine",      short: "Espresso",  sprite: "assets/v07/espresso.png",   w: 7.4,  defSurf: "k-counter-l", defX: 29, allowed: ["k-counter-l", "k-counter-c", "k-sideboard"], desc: "Brushed steel espresso maker with warm walnut portafilter." },
        { id: "dishes",     name: "Stoneware Bowls & Mugs",short: "Dishes",    sprite: "assets/v07/dishes.png",     w: 9.6,  defSurf: "k-shelf-l",   defX: 15, allowed: ["k-shelf-l", "k-shelf-c", "k-sideboard"],     desc: "Speckled cream stoneware set that stacks neatly on open shelves." },
        { id: "jars",       name: "Oak-Lid Pantry Jars",   short: "Jars",      sprite: "assets/v07/jars.png",       w: 7.4,  defSurf: "k-shelf-c",   defX: 49, allowed: ["k-shelf-c", "k-shelf-l", "k-counter-r"],     desc: "Airtight glass jars packed with roasted coffee beans and oats." },
        { id: "toaster",    name: "2-Slice Toaster",       short: "Toaster",   sprite: "assets/v07/toaster.png",    w: 6.8,  defSurf: "k-counter-c", defX: 44, allowed: ["k-counter-c", "k-counter-r", "k-sideboard"], desc: "Wide-slot matte toaster for sourdough and morning toast." },
        { id: "kettle",     name: "Gooseneck Kettle",      short: "Kettle",    sprite: "assets/v07/kettle.png",     w: 6.2,  defSurf: "k-counter-r", defX: 59, allowed: ["k-counter-r", "k-counter-c", "k-sideboard"], desc: "Quiet pour-over electric kettle with warm wooden handle." },
        { id: "miniplants", name: "Windowsill Herbs",      short: "Herbs",     sprite: "assets/v07/miniplants.png", w: 7.4,  defSurf: "k-window",    defX: 69, allowed: ["k-window", "k-shelf-l", "k-shelf-c"],        desc: "Pair of matte cream herb pots sized for sunny sills." },
        { id: "airfryer",   name: "Countertop Air Fryer",  short: "Air Fryer", sprite: "assets/v07/airfryer.png",   w: 7.6,  defSurf: "k-sideboard", defX: 89, allowed: ["k-sideboard", "k-counter-r", "k-counter-c"], desc: "Matte cream & steel air fryer for quick weeknight meals." }
      ],
      starter: ["espresso", "dishes", "jars"]
    },

    living: {
      id: "living",
      label: "Living",
      subtitle: "Cozy lounge & Biscuit’s corner",
      /* v2.1: dedicated living-*.jpg (NOT loft — loft has kitchen remnant) */
      bgs: {
        day: "assets/v07/living-day.jpg",
        rain: "assets/v07/living-rain.jpg",
        night: "assets/v07/living-night.jpg"
      },
      hasDog: true,
      /* Slot % tuned after NanoBanana drop — starting estimates for console|sofa|credenza layout */
      surfaces: [
        { id: "l-shelf-l",  label: "Left Shelf",   x: 18, y: 38.0 },
        { id: "l-shelf-r",  label: "Right Shelf",  x: 82, y: 38.0 },
        { id: "l-console",  label: "Oak Console",  x: 18, y: 64.5 },
        { id: "l-window",   label: "Window ledge", x: 50, y: 56.0 },
        { id: "l-credenza", label: "Credenza",     x: 82, y: 64.5 },
        { id: "l-floor-l",  label: "Left Floor",   x: 16, y: 90.5 },
        { id: "l-floor-r",  label: "Right Floor",  x: 84, y: 90.5 },
        { id: "l-rug",      label: "Rug",          x: 50, y: 88.0 }
      ],
      items: [
        { id: "petcam",   name: "Smart Pet Camera",    short: "Pet Cam",  sprite: "assets/v07/petcam.png",   w: 4.6, defSurf: "l-credenza", defX: 76, allowed: ["l-credenza", "l-shelf-r", "l-console", "l-shelf-l"], desc: "Quiet fixed-lens pet camera with treat dispenser." },
        { id: "lamp",     name: "Amber Mushroom Lamp", short: "Lamp",     sprite: "assets/v07/lamp.png",     w: 6.2, defSurf: "l-credenza", defX: 88, allowed: ["l-credenza", "l-console", "l-shelf-r"], desc: "Warm honey-amber glass dome that glows in Rain & Night." },
        { id: "ereader",  name: "E-Reader & Books",    short: "E-Reader", sprite: "assets/v07/ereader.png",  w: 8.4, defSurf: "l-shelf-r",  defX: 84, allowed: ["l-shelf-r", "l-shelf-l", "l-credenza", "l-console"], desc: "Glare-free e-reader on an oak stand with clothbound books." },
        { id: "frame",    name: "Walnut Art Frame",    short: "Frame",    sprite: "assets/v07/frame.png",    w: 6.0, defSurf: "l-shelf-l",  defX: 18, allowed: ["l-shelf-l", "l-shelf-r", "l-console", "l-credenza"], desc: "Mid-century solid walnut frame with matte glass." },
        { id: "purifier", name: "HEPA Air Purifier",   short: "Purifier", sprite: "assets/v07/purifier.png", w: 6.2, defSurf: "l-floor-l",  defX: 12, allowed: ["l-floor-l", "l-floor-r"], desc: "Whisper-quiet air purifier for pet dander and cozy nights." },
        { id: "feeder",   name: "Smart Pet Feeder",    short: "Feeder",   sprite: "assets/v07/feeder.png",   w: 6.6, defSurf: "l-floor-l",  defX: 24, allowed: ["l-floor-l", "l-rug", "l-floor-r"], desc: "Stainless kibble bowl — Biscuit perks right up when placed." },
        { id: "robovac",  name: "Robot Vacuum",        short: "RoboVac",  sprite: "assets/v07/robovac.png",  w: 8.6, defSurf: "l-floor-r",  defX: 82, allowed: ["l-floor-r", "l-floor-l", "l-rug"], desc: "Low-profile robot vac that gently patrols the living floor." },
        { id: "plant",    name: "Ficus Floor Plant",   short: "Plant",    sprite: "assets/v07/plant.png",    w: 7.6, defSurf: "l-floor-r",  defX: 70, allowed: ["l-floor-r", "l-floor-l"], desc: "Sculptural indoor ficus in a matte ceramic planter." }
      ],
      starter: ["petcam", "lamp", "ereader"]
    },

    computer: {
      id: "computer",
      label: "Computer",
      subtitle: "Minimalist oak desk & tech",
      bgs: {
        day: "assets/v07/desk-day.jpg",
        rain: "assets/v07/desk-rain.jpg",
        night: "assets/v07/desk-night.jpg"
      },
      hasDog: false,
      surfaces: [
        { id: "d-shelf-l", label: "Left Shelf",  x: 18, y: 37.8 },
        { id: "d-shelf-r", label: "Right Shelf", x: 82, y: 37.8 },
        { id: "d-window",  label: "Windowsill",  x: 50, y: 57.5 },
        { id: "d-desk-l",  label: "Desk Left",   x: 20, y: 65.5 },
        { id: "d-desk-c",  label: "Desk Center", x: 50, y: 65.5 },
        { id: "d-desk-r",  label: "Desk Right",  x: 80, y: 65.5 }
      ],
      items: [
        { id: "laptopstand", name: "Laptop & Aluminum Stand", short: "Laptop",    sprite: "assets/v07/laptopstand.png", w: 13.2, defSurf: "d-desk-c",  defX: 49, allowed: ["d-desk-c", "d-desk-l", "d-desk-r"],           desc: "Open laptop elevated cleanly on a brushed aluminum stand." },
        { id: "keyboard",    name: "Mechanical Keyboard",     short: "Keyboard",  sprite: "assets/v07/keyboard.png",    w: 12.0, defSurf: "d-desk-c",  defX: 48, allowed: ["d-desk-c", "d-desk-l", "d-desk-r"],           desc: "Compact 75% tactile mechanical keyboard with walnut accents." },
        { id: "desklamp",    name: "Warm Brass Desk Lamp",    short: "Desk Lamp", sprite: "assets/v07/desklamp.png",    w: 7.6,  defSurf: "d-desk-l",  defX: 19, allowed: ["d-desk-l", "d-desk-r", "d-shelf-l"],          desc: "Mid-century cream & brass lamp that warms up rainy evenings." },
        { id: "mouse",       name: "Ergonomic Wireless Mouse",short: "Mouse",     sprite: "assets/v07/mouse.png",       w: 4.4,  defSurf: "d-desk-c",  defX: 62, allowed: ["d-desk-c", "d-desk-r", "d-desk-l"],           desc: "Matte graphite wireless mouse with smooth scroll wheel." },
        { id: "webcam",      name: "Compact 4K Webcam",       short: "Webcam",    sprite: "assets/v07/webcam.png",      w: 5.6,  defSurf: "d-shelf-l", defX: 24, allowed: ["d-shelf-l", "d-shelf-r", "d-window"],         desc: "Crisp 4K desk webcam on a minimal weighted stand." },
        { id: "earbuds",     name: "Wireless Earbuds Case",   short: "Earbuds",   sprite: "assets/v07/earbuds.png",     w: 5.0,  defSurf: "d-desk-r",  defX: 73, allowed: ["d-desk-r", "d-desk-l", "d-shelf-r"],          desc: "Matte taupe charging case keeping everyday earbuds handy." },
        { id: "gancharger",  name: "GaN USB-C Charger",       short: "GaN Block", sprite: "assets/v07/gancharger.png",  w: 6.0,  defSurf: "d-shelf-r", defX: 72, allowed: ["d-shelf-r", "d-desk-r", "d-shelf-l"],         desc: "Compact GaN power block paired with a coiled braided cable." },
        { id: "powerbank",   name: "Digital Power Bank",      short: "Power Bank",sprite: "assets/v07/powerbank.png",   w: 4.6,  defSurf: "d-desk-r",  defX: 84, allowed: ["d-desk-r", "d-shelf-r", "d-window"],          desc: "High-capacity graphite power bank with subtle battery display." }
      ],
      starter: ["laptopstand", "keyboard", "desklamp"]
    }
  };

  /* ===================== STATE & PERSIST (§10) ===================== */
  function starterFor(room) {
    var map = {};
    var sy = {};
    room.surfaces.forEach(function (s) { sy[s.id] = s.y; });
    room.starter.forEach(function (id) {
      var it = room.items.find(function (x) { return x.id === id; });
      if (it) map[id] = { x: it.defX, y: sy[it.defSurf], surf: it.defSurf, rot: 0, fresh: false };
    });
    return map;
  }

  function defaultState() {
    return {
      rooms: {
        kitchen:  { placed: starterFor(ROOMS.kitchen) },
        living:   { placed: starterFor(ROOMS.living) },
        computer: { placed: starterFor(ROOMS.computer) }
      },
      lastRoom: null,
      mood: "day",
      tipsSeen: {},
      completedNotified: {}
    };
  }

  function loadState() {
    try {
      var raw = JSON.parse(localStorage.getItem(STORE_KEY) || "null");
      if (raw && raw.rooms && raw.rooms.kitchen && raw.rooms.living && raw.rooms.computer) return raw;
    } catch (e) {}
    return defaultState();
  }

  var state = loadState();
  var activeRoomId = null; // null = Picker screen first!
  var selectedTrayId = null;
  var activeSheetId = null;
  var sfxOn = false;
  var audioCtx = null;
  var toastTimer = null;

  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ===================== WEB AUDIO SFX (MUST-HAVE V1 §7) ===================== */
  function playSfx(kind) {
    if (!sfxOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === "suspended") audioCtx.resume();
      var now = audioCtx.currentTime;
      var osc = audioCtx.createOscillator();
      var g = audioCtx.createGain();
      var cfg = {
        select: [490, 0.06, "triangle"],
        place:  [270, 0.09, "sine"],
        nope:   [160, 0.08, "sawtooth"],
        dog:    [620, 0.10, "triangle"],
        ball:   [540, 0.12, "sine"],
        done:   [680, 0.16, "triangle"],
        mood:   [400, 0.06, "sine"]
      }[kind] || [440, 0.06, "sine"];
      osc.type = cfg[2];
      osc.frequency.setValueAtTime(cfg[0], now);
      osc.frequency.exponentialRampToValueAtTime(kind === "nope" ? cfg[0] * 0.72 : cfg[0] * 1.32, now + cfg[1]);
      g.gain.setValueAtTime(0.075, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + cfg[1]);
      osc.connect(g); g.connect(audioCtx.destination);
      osc.start(); osc.stop(now + cfg[1]);
    } catch (e) {}
  }

  /* ===================== DOM REFS ===================== */
  var elPickerView = document.getElementById("pickerView");
  var elPickerGrid = document.getElementById("pickerGrid");
  var elRoomView = document.getElementById("roomView");
  var elRoomTabs = document.getElementById("roomTabs");
  var elStageScene = document.getElementById("stageScene");
  var elBgDay = document.getElementById("bgDay");
  var elBgRain = document.getElementById("bgRain");
  var elBgNight = document.getElementById("bgNight");
  var elRain = document.getElementById("rainCanvas");
  var elItems = document.getElementById("itemsLayer");
  var elSlots = document.getElementById("slotsLayer");
  var elTray = document.getElementById("trayBar");
  var elCoachText = document.getElementById("coachText");
  var elDogBtn = document.getElementById("dogBtn");
  var elDogImg = document.getElementById("dogImg");
  var elDogBubble = document.getElementById("dogBubble");
  var elBall = document.getElementById("playBall");
  var elDeskToss = document.getElementById("deskTossBtn");
  var elMobToss = document.getElementById("mobileTossBtn");
  var elSheet = document.getElementById("itemSheet");
  var elOverflow = document.getElementById("overflowPop");
  var elToast = document.getElementById("toastMsg");

  function showToast(msg) {
    elToast.textContent = msg;
    elToast.classList.add("is-on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { elToast.classList.remove("is-on"); }, 2800);
  }

  function roomCount(roomId) {
    return Object.keys(state.rooms[roomId].placed || {}).length;
  }
  function isRoomFull(roomId) {
    return roomCount(roomId) >= ROOMS[roomId].items.length;
  }
  function fullRoomIds() {
    return ROOM_ORDER.filter(isRoomFull);
  }
  function curRoom() { return ROOMS[activeRoomId]; }
  function curPlaced() { return state.rooms[activeRoomId].placed; }
  function surfY(room, sid) {
    var s = room.surfaces.find(function (x) { return x.id === sid; });
    return s ? s.y : 61.5;
  }

  /* ===================== MOOD ===================== */
  function setMood(m, quiet) {
    if (MOODS.indexOf(m) === -1) m = "day";
    state.mood = m;
    saveState();
    document.documentElement.setAttribute("data-theme", m);
    document.querySelectorAll("[data-mood]").forEach(function (b) {
      b.setAttribute("aria-pressed", String(b.dataset.mood === m));
    });
    elBgDay.classList.toggle("is-on", m === "day");
    elBgRain.classList.toggle("is-on", m === "rain");
    elBgNight.classList.toggle("is-on", m === "night");
    elRain.classList.toggle("is-on", m === "rain" && !reduceMotion.matches);
    if (!quiet) playSfx("mood");
    if (!activeRoomId) renderPicker();
  }

  /* ===================== BISCUIT (LIVING ONLY + COACH §7) ===================== */
  function moveDog(pose, msg, xPct, yPct) {
    elDogImg.src = "assets/v07/dog-" + pose + ".png";
    elDogBubble.textContent = msg;
    elDogBtn.style.left = xPct + "%";
    elDogBtn.style.top = yPct + "%";
    playSfx("dog");
  }

  function tossBall() {
    if (activeRoomId !== "living") return;
    var tx = 22 + Math.random() * 56;
    elBall.style.left = tx + "%";
    elBall.style.top = "92%";
    elBall.classList.add("is-on");
    playSfx("ball");
    moveDog("alert", "ball!!", Math.max(18, Math.min(80, tx - 6)), 93.2);
    setTimeout(function () {
      moveDog("happy", "got it!", tx, 93.2);
      setTimeout(function () { elBall.classList.remove("is-on"); }, 900);
    }, 520);
  }

  function updateCoach(overrideText) {
    if (overrideText) {
      elCoachText.textContent = overrideText;
      return;
    }
    var fullCount = fullRoomIds().length;
    if (fullCount === 3) {
      elCoachText.textContent = "House complete — save your Warm Print postcard collage!";
      return;
    }
    if (activeRoomId && isRoomFull(activeRoomId)) {
      var left = 3 - fullCount;
      elCoachText.textContent = left === 2
        ? "Room complete! Two rooms still need your touch."
        : "Two rooms done! One room still needs your touch.";
      return;
    }
    if (selectedTrayId) {
      var it = curRoom().items.find(function (x) { return x.id === selectedTrayId; });
      elCoachText.textContent = "Tap a glowing blue spot to place " + (it ? it.short : "this item") + ".";
      return;
    }
    elCoachText.textContent = phoneMq.matches
      ? "Tap an item below, then tap a glowing spot."
      : "Drag items onto shelves or tap an item to see glowing spots.";
  }

  /* ===================== PICKER SCREEN (§6) ===================== */
  function renderPicker() {
    var fullN = fullRoomIds().length;
    document.getElementById("pickerCoachText").textContent = fullN === 3
      ? "All three rooms are styled! Revisit any room or save your postcard collage."
      : (fullN > 0
        ? fullN + " of 3 rooms complete — pick your next room to decorate."
        : "Welcome home! Pick a room to start decorating.");

    elPickerGrid.innerHTML = ROOM_ORDER.map(function (id) {
      var r = ROOMS[id];
      var cnt = roomCount(id);
      var full = cnt >= r.items.length;
      return '<button type="button" class="door-card" data-pick-room="' + id + '">' +
        '<div class="door-thumb">' +
          '<img src="' + r.bgs[state.mood] + '" alt="' + r.label + ' room" />' +
          '<span class="door-badge">' + (full ? "Complete ✓" : cnt + " / " + r.items.length) + '</span>' +
        '</div>' +
        '<div class="door-body">' +
          '<div><h2>' + r.label + '</h2><span>' + r.subtitle + '</span></div>' +
          '<span style="font-family:var(--font-mono);font-size:0.74rem;color:var(--accent);font-weight:700;">Enter →</span>' +
        '</div>' +
      '</button>';
    }).join("");

    elPickerGrid.querySelectorAll("[data-pick-room]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        enterRoom(btn.dataset.pickRoom, 0);
      });
    });
  }

  function showPicker() {
    activeRoomId = null;
    selectedTrayId = null;
    elSheet.hidden = true;
    elRoomView.hidden = true;
    elPickerView.hidden = false;
    renderPicker();
  }

  /* ===================== PLACE / REMOVE ITEMS ===================== */
  function spawnPuff(x, y) {
    if (reduceMotion.matches) return;
    var p = document.createElement("div");
    p.className = "land-puff";
    p.style.left = x + "%"; p.style.top = y + "%";
    elItems.appendChild(p);
    setTimeout(function () { p.remove(); }, 520);
  }

  function checkRoomProgressCelebration(roomId) {
    if (!isRoomFull(roomId)) return;
    var fullN = fullRoomIds().length;
    playSfx("done");
    if (fullN === 3) {
      updateCoach("House complete — save your Warm Print postcard!");
      showToast("All 3 rooms styled! Ready to save your collage PNG.");
    } else if (!state.completedNotified[roomId]) {
      state.completedNotified[roomId] = true;
      saveState();
      var rem = 3 - fullN;
      var msg = rem === 2
        ? ROOMS[roomId].label + " is complete! Two rooms still need you."
        : ROOMS[roomId].label + " is complete! One room left.";
      updateCoach(msg);
      showToast(msg);
    }
  }

  function placeItem(id, customSurf, customX) {
    var room = curRoom();
    var it = room.items.find(function (x) { return x.id === id; });
    if (!it) return;
    var surf = customSurf || it.defSurf;
    var x = customX != null ? customX : it.defX;
    var y = surfY(room, surf);
    var prev = curPlaced()[id];
    curPlaced()[id] = { x: x, y: y, surf: surf, rot: (prev && prev.rot) || 0, fresh: true };
    selectedTrayId = null;
    saveState();
    playSfx("place");
    spawnPuff(x, y);

    if (room.hasDog) {
      if (id === "feeder") moveDog("happy", "yum! kibble!", Math.min(x + 9, 44), 93.2);
      else if (id === "robovac") moveDog("alert", "woof?! vac!", 48, 77.2);
      else if (id === "lamp") moveDog("sleep", "warm glow", 54, 93.2);
      else moveDog("happy", "cozy!", 48, 93.2);
    }

    renderActiveRoom();
    checkRoomProgressCelebration(room.id);
    setTimeout(function () { if (curPlaced()[id]) curPlaced()[id].fresh = false; }, 560);
  }

  function removeItem(id) {
    delete curPlaced()[id];
    elSheet.hidden = true;
    activeSheetId = null;
    saveState();
    renderActiveRoom();
  }

  /* ===================== RENDERERS ===================== */
  function renderTabs() {
    elRoomTabs.innerHTML = ROOM_ORDER.map(function (id) {
      var r = ROOMS[id];
      var cnt = roomCount(id);
      var full = cnt >= r.items.length;
      return '<button type="button" class="room-tab' + (full ? " is-full" : "") + '" role="tab" data-rtab="' + id + '" aria-selected="' + (id === activeRoomId) + '">' +
        '<span>' + r.label + '</span><span class="cnt">' + (full ? "✓" : cnt + "/" + r.items.length) + '</span></button>';
    }).join("");

    elRoomTabs.querySelectorAll("[data-rtab]").forEach(function (b) {
      b.addEventListener("click", function () {
        var nextId = b.dataset.rtab;
        if (nextId === activeRoomId) return;
        var dir = ROOM_ORDER.indexOf(nextId) > ROOM_ORDER.indexOf(activeRoomId) ? 1 : -1;
        enterRoom(nextId, dir);
      });
    });
  }

  function openItemSheet(it) {
    activeSheetId = it.id;
    document.getElementById("sheetImg").src = it.sprite;
    document.getElementById("sheetTitle").textContent = it.name;
    document.getElementById("sheetDesc").textContent = it.desc;
    elSheet.hidden = false;
  }

  function renderItems() {
    var room = curRoom();
    var map = curPlaced();
    elItems.innerHTML = "";

    Object.keys(map).forEach(function (id) {
      var pos = map[id];
      var it = room.items.find(function (x) { return x.id === id; });
      if (!it) return;

      var el = document.createElement("div");
      var glowItem = (id === "lamp" || id === "desklamp");
      var rot = typeof pos.rot === "number" ? pos.rot : 0;
      el.className = "clay-item" + (pos.fresh ? " is-fresh" : "") + (id === "robovac" && !reduceMotion.matches ? " is-patrol" : "");
      el.style.left = pos.x + "%";
      el.style.top = pos.y + "%";
      el.style.width = it.w + "%";
      el.style.setProperty("--rot", rot + "deg");
      el.title = it.short + " — scroll to rotate";
      el.innerHTML =
        (id === "espresso" ? '<div class="fx-steam"><i></i><i></i></div>' : "") +
        (glowItem ? '<div class="fx-glow"></div>' : "") +
        '<img src="' + it.sprite + '" alt="' + it.name + '" />';

      // Wheel over item → rotate in 15° steps (desktop)
      el.addEventListener("wheel", function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (phoneMq.matches) return;
        var cur = curPlaced()[id];
        if (!cur) return;
        var step = e.deltaY > 0 ? 15 : -15;
        var next = ((typeof cur.rot === "number" ? cur.rot : 0) + step) % 360;
        if (next < 0) next += 360;
        cur.rot = next;
        el.style.setProperty("--rot", next + "deg");
        saveState();
      }, { passive: false });

      // Phone (<=900px): tap opens compact sheet; Desktop (>=901px): drag + soft magnet snap (shake on invalid)
      var sx = 0, sy = 0, moved = false;
      el.addEventListener("pointerdown", function (e) {
        e.stopPropagation();
        if (phoneMq.matches) return;
        sx = e.clientX; sy = e.clientY; moved = false;
        el.classList.add("is-dragging");
        el.setPointerCapture(e.pointerId);
      });
      el.addEventListener("pointermove", function (e) {
        if (!el.classList.contains("is-dragging")) return;
        if (Math.hypot(e.clientX - sx, e.clientY - sy) > 6) moved = true;
        var rect = elStageScene.getBoundingClientRect();
        var nx = Math.max(6, Math.min(94, ((e.clientX - rect.left) / rect.width) * 100));
        var ny = Math.max(24, Math.min(96, ((e.clientY - rect.top) / rect.height) * 100));
        el.style.left = nx + "%"; el.style.top = ny + "%";
      });
      el.addEventListener("pointerup", function (e) {
        if (phoneMq.matches) { openItemSheet(it); return; }
        if (!el.classList.contains("is-dragging")) return;
        el.classList.remove("is-dragging");
        if (!moved) { openItemSheet(it); return; }

        var rect = elStageScene.getBoundingClientRect();
        var nx = Math.max(7, Math.min(93, ((e.clientX - rect.left) / rect.width) * 100));
        var ny = ((e.clientY - rect.top) / rect.height) * 100;

        // Soft magnet to nearest valid surface; if dropped far from any valid surface -> shake & revert!
        var best = null, bestD = 999;
        room.surfaces.forEach(function (s) {
          if (it.allowed.indexOf(s.id) === -1) return;
          var d = Math.abs(s.y - ny) + Math.abs(s.x - nx) * 0.22;
          if (d < bestD) { bestD = d; best = s; }
        });

        if (!best || bestD > 26) {
          playSfx("nope");
          el.style.left = pos.x + "%";
          el.style.top = pos.y + "%";
          el.classList.add("is-shake");
          setTimeout(function () { el.classList.remove("is-shake"); }, 360);
          return;
        }

        var keepRot = (curPlaced()[id] && typeof curPlaced()[id].rot === "number") ? curPlaced()[id].rot : 0;
        curPlaced()[id] = { x: nx, y: best.y, surf: best.id, rot: keepRot, fresh: false };
        saveState();
        spawnPuff(nx, best.y);
        playSfx("place");
        renderItems();
      });

      elItems.appendChild(el);
    });
  }

  function renderSlots() {
    elSlots.innerHTML = "";
    if (!selectedTrayId) return;
    var room = curRoom();
    var it = room.items.find(function (x) { return x.id === selectedTrayId; });
    if (!it) return;

    it.allowed.forEach(function (surfId) {
      var s = room.surfaces.find(function (x) { return x.id === surfId; });
      if (!s) return;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "snap-slot";
      var tx = surfId === it.defSurf ? it.defX : s.x;
      btn.style.left = tx + "%";
      btn.style.top = (s.y - 1.2) + "%";
      btn.textContent = "+ " + s.label;
      btn.addEventListener("click", function (e) {
        e.stopPropagation();
        placeItem(it.id, surfId, tx);
      });
      elSlots.appendChild(btn);
    });
  }

  function renderTray() {
    var room = curRoom();
    var map = curPlaced();
    // Unplaced items first, placed dimmed at end (§3)
    var sorted = room.items.slice().sort(function (a, b) {
      return (map[a.id] ? 1 : 0) - (map[b.id] ? 1 : 0);
    });
    elTray.innerHTML = sorted.map(function (it) {
      var placed = !!map[it.id];
      var sel = selectedTrayId === it.id;
      return '<button type="button" class="tray-item' + (placed ? " is-placed" : "") + (sel ? " is-selected" : "") + '" data-tid="' + it.id + '">' +
        '<img src="' + it.sprite + '" alt="' + it.name + '" />' +
        '<span>' + it.short + '</span></button>';
    }).join("");

    elTray.querySelectorAll("[data-tid]").forEach(function (b) {
      b.addEventListener("click", function () {
        var id = b.dataset.tid;
        elSheet.hidden = true;
        if (selectedTrayId === id) {
          placeItem(id);
        } else {
          selectedTrayId = id;
          playSfx("select");
          renderTray();
          renderSlots();
          updateCoach();
        }
      });
    });
  }

  function renderActiveRoom() {
    renderTabs();
    renderItems();
    renderSlots();
    renderTray();
    updateCoach();
  }

  /* ===================== ROOM SWITCH WITH MOTION (§6) ===================== */
  function enterRoom(roomId, dir) {
    if (!ROOMS[roomId]) return;
    var firstEnter = !activeRoomId;
    activeRoomId = roomId;
    state.lastRoom = roomId;
    selectedTrayId = null;
    elSheet.hidden = true;
    saveState();

    elPickerView.hidden = true;
    elRoomView.hidden = false;

    var room = curRoom();
    var applyRoom = function () {
      elBgDay.src = room.bgs.day;
      elBgRain.src = room.bgs.rain;
      elBgNight.src = room.bgs.night;
      elDogBtn.hidden = !room.hasDog;
      elDeskToss.hidden = !room.hasDog;
      elMobToss.hidden = !room.hasDog;
      renderActiveRoom();
    };

    if (firstEnter || reduceMotion.matches) {
      applyRoom();
      return;
    }

    elStageScene.classList.add(dir >= 0 ? "slide-out-l" : "slide-out-r");
    setTimeout(function () {
      applyRoom();
      elStageScene.classList.remove("slide-out-l", "slide-out-r");
      elStageScene.classList.add("slide-in");
      requestAnimationFrame(function () {
        elStageScene.classList.remove("slide-in");
      });
    }, 170);
  }

  /* ===================== WARM PRINT PNG COLLAGE (§2 & §8) ===================== */
  function loadImage(src) {
    return new Promise(function (resolve) {
      var im = new Image();
      im.onload = function () { resolve(im); };
      im.onerror = function () { resolve(null); };
      im.src = src;
    });
  }

  function saveCollage() {
    var ready = fullRoomIds();
    if (!ready.length) {
      playSfx("nope");
      showToast("Fill a whole room to include it in your postcard.");
      return;
    }

    var panelW = 640, panelH = 360, gap = 24, pad = 36, footerH = 62;
    var totalW = pad * 2 + ready.length * panelW + (ready.length - 1) * gap;
    var totalH = pad * 2 + panelH + footerH;

    var cvs = document.createElement("canvas");
    cvs.width = totalW; cvs.height = totalH;
    var ctx = cvs.getContext("2d");

    // Warm Print Frame background
    ctx.fillStyle = state.mood === "night" ? "#151923" : (state.mood === "rain" ? "#e9eef3" : "#f5f1e9");
    ctx.fillRect(0, 0, totalW, totalH);
    ctx.strokeStyle = state.mood === "night" ? "#465775" : "#231f1a";
    ctx.lineWidth = 3;
    ctx.strokeRect(14, 14, totalW - 28, totalH - 28);

    var tasks = ready.map(function (rid, idx) {
      var r = ROOMS[rid];
      var ox = pad + idx * (panelW + gap);
      var oy = pad;
      var placedMap = state.rooms[rid].placed;
      var spriteIds = Object.keys(placedMap);
      var srcs = [r.bgs[state.mood]].concat(spriteIds.map(function (sid) {
        var it = r.items.find(function (x) { return x.id === sid; });
        return it ? it.sprite : "";
      }));
      if (r.hasDog) srcs.push("assets/v07/dog-happy.png");

      return Promise.all(srcs.map(loadImage)).then(function (imgs) {
        var bg = imgs[0];
        if (bg) ctx.drawImage(bg, ox, oy, panelW, panelH);
        spriteIds.forEach(function (sid, k) {
          var im = imgs[k + 1];
          var it = r.items.find(function (x) { return x.id === sid; });
          var pos = placedMap[sid];
          if (!im || !it || !pos) return;
          var x = ox + (pos.x / 100) * panelW;
          var y = oy + (pos.y / 100) * panelH;
          var w = (it.w / 100) * panelW;
          var h = (im.naturalHeight / Math.max(im.naturalWidth, 1)) * w;
          ctx.drawImage(im, x - w / 2, y - h, w, h);
        });
        if (r.hasDog) {
          var dogIm = imgs[imgs.length - 1];
          if (dogIm) {
            var dw = 0.135 * panelW;
            var dh = (dogIm.naturalHeight / Math.max(dogIm.naturalWidth, 1)) * dw;
            ctx.drawImage(dogIm, ox + 0.48 * panelW - dw / 2, oy + 0.932 * panelH - dh, dw, dh);
          }
        }
        ctx.strokeStyle = "rgba(35, 31, 26, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(ox, oy, panelW, panelH);

        ctx.fillStyle = state.mood === "night" ? "#f0f3f9" : "#1a1815";
        ctx.font = "600 15px 'Space Mono', monospace";
        ctx.fillText(r.label.toUpperCase(), ox, oy + panelH + 26);
      });
    });

    Promise.all(tasks).then(function () {
      ctx.fillStyle = state.mood === "night" ? "#98a4b8" : "#625c52";
      ctx.font = "700 18px 'Fraunces', Georgia, serif";
      ctx.textAlign = "right";
      ctx.fillText("pickora.shop · " + state.mood, totalW - pad, totalH - 28);

      var a = document.createElement("a");
      a.download = "pickora-home-" + state.mood + ".png";
      a.href = cvs.toDataURL("image/png");
      a.click();
      playSfx("done");
      showToast("Saved pickora-home-" + state.mood + ".png (" + ready.length + (ready.length === 1 ? " room)" : " rooms)"));
    });
  }

  /* ===================== CONTROLS & OVERFLOW ===================== */
  function toggleOverflow(force) {
    var open = force != null ? force : elOverflow.hidden;
    elOverflow.hidden = !open;
    document.getElementById("overflowBtn").setAttribute("aria-expanded", String(open));
  }

  document.querySelectorAll("[data-mood]").forEach(function (b) {
    b.addEventListener("click", function () { setMood(b.dataset.mood, false); });
  });
  document.getElementById("sfxBtn").addEventListener("click", function (e) {
    sfxOn = !sfxOn;
    e.currentTarget.setAttribute("aria-pressed", String(sfxOn));
    playSfx("select");
  });
  document.getElementById("tipsBtn").addEventListener("click", function () {
    if (!activeRoomId) showToast("Pick any of the 3 rooms to start decorating!");
    else {
      updateCoach("Tip: Tap an item below → tap a glowing spot. Fill a full room to save your postcard!");
      playSfx("select");
    }
  });
  document.getElementById("overflowBtn").addEventListener("click", function (e) {
    e.stopPropagation();
    toggleOverflow();
  });
  document.addEventListener("click", function (e) {
    if (!elOverflow.hidden && !e.target.closest("#overflowPop, #overflowBtn")) toggleOverflow(false);
  });

  document.getElementById("deskCollageBtn").addEventListener("click", saveCollage);
  document.getElementById("ovCollage").addEventListener("click", function () { toggleOverflow(false); saveCollage(); });
  document.getElementById("ovPicker").addEventListener("click", function () { toggleOverflow(false); showPicker(); });

  function autoFillCurrent() {
    if (!activeRoomId) { showToast("Enter a room first."); return; }
    var room = curRoom();
    room.items.forEach(function (it, i) {
      if (!curPlaced()[it.id]) setTimeout(function () { placeItem(it.id); }, i * 85);
    });
  }
  document.getElementById("deskAutoBtn").addEventListener("click", autoFillCurrent);
  document.getElementById("ovAuto").addEventListener("click", function () { toggleOverflow(false); autoFillCurrent(); });

  document.getElementById("ovRepackRoom").addEventListener("click", function () {
    toggleOverflow(false);
    if (!activeRoomId) return;
    state.rooms[activeRoomId].placed = {};
    delete state.completedNotified[activeRoomId];
    selectedTrayId = null; elSheet.hidden = true;
    saveState(); renderActiveRoom();
    showToast("Repacked " + curRoom().label + ".");
  });

  document.getElementById("ovRepackAll").addEventListener("click", function () {
    toggleOverflow(false);
    state = defaultState();
    saveState();
    showPicker();
    showToast("Whole house repacked to curated starters.");
  });

  document.getElementById("ovTips").addEventListener("click", function () {
    toggleOverflow(false);
    updateCoach("1) Tap a product below  2) Tap a glowing spot  3) Fill a room & save your collage!");
  });

  document.getElementById("sheetClose").addEventListener("click", function () { elSheet.hidden = true; });
  document.getElementById("sheetRemove").addEventListener("click", function () { if (activeSheetId) removeItem(activeSheetId); });

  elDeskToss.addEventListener("click", tossBall);
  elMobToss.addEventListener("click", tossBall);
  elDogBtn.addEventListener("click", function () {
    var picks = [["happy", "pet me!"], ["alert", "toss the ball?"], ["sleep", "zzz..."]];
    var p = picks[Math.floor(Math.random() * picks.length)];
    moveDog(p[0], p[1], 48, 93.2);
  });

  // Lightweight Rain Canvas (respects prefers-reduced-motion)
  var rCtx = elRain.getContext("2d");
  var drops = Array.from({ length: 42 }, function () {
    return { x: Math.random(), y: Math.random(), v: 0.013 + Math.random() * 0.015 };
  });
  function tickRain() {
    if (state.mood === "rain" && activeRoomId && !reduceMotion.matches) {
      var w = elRain.width = elRain.offsetWidth || 800;
      var h = elRain.height = elRain.offsetHeight || 450;
      rCtx.clearRect(0, 0, w, h);
      rCtx.strokeStyle = "rgba(210, 232, 255, 0.34)";
      rCtx.lineWidth = 1.2;
      drops.forEach(function (d) {
        d.y += d.v; if (d.y > 1) { d.y = -0.05; d.x = Math.random(); }
        rCtx.beginPath(); rCtx.moveTo(d.x * w, d.y * h); rCtx.lineTo(d.x * w - 4, d.y * h + 16); rCtx.stroke();
      });
    }
    requestAnimationFrame(tickRain);
  }
  tickRain();

  // Boot: restore mood + start on Room Picker first screen (§6)
  setMood(state.mood || "day", true);
  renderPicker();
})();
