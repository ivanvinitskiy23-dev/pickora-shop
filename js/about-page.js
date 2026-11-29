/* About · Light Table interactions (local Warm Print) */
(function () {
  var root = document.getElementById("aboutMain");
  if (!root) return;

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (!reduce) {
    root.querySelectorAll(".ab-btn").forEach(function (btn) {
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var dx = ((e.clientX - r.left) / r.width - 0.5) * 8;
        var dy = ((e.clientY - r.top) / r.height - 0.5) * 6;
        btn.style.setProperty("--bx", dx.toFixed(1) + "px");
        btn.style.setProperty("--by", dy.toFixed(1) + "px");
      });
      btn.addEventListener("pointerleave", function () {
        btn.style.setProperty("--bx", "0px");
        btn.style.setProperty("--by", "0px");
      });
    });
  }

  var sw = root.querySelector("[data-ab1-sw]");
  if (sw) {
    var cur = 0;
    var total = 3;
    var track = sw.querySelector("[data-sw-track]");
    var vp = sw.querySelector("[data-sw-vp]");
    var glider = sw.querySelector("[data-sw-glider]");
    var tabs = sw.querySelectorAll("[data-sw]");
    var dots = sw.querySelectorAll("[data-sw-dot]");

    function go(idx) {
      cur = ((idx % total) + total) % total;
      track.style.transform = "translateX(" + -cur * 100 + "%)";
      if (glider) glider.style.transform = "translateX(" + cur * 100 + "%)";
      tabs.forEach(function (b, k) {
        b.setAttribute("aria-selected", String(k === cur));
      });
      dots.forEach(function (d, k) {
        d.setAttribute("aria-selected", String(k === cur));
      });
    }

    tabs.forEach(function (btn) {
      btn.addEventListener("click", function () {
        go(Number(btn.dataset.sw));
      });
    });
    dots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        go(Number(dot.dataset.swDot));
      });
    });
    var prev = sw.querySelector("[data-sw-prev]");
    var next = sw.querySelector("[data-sw-next]");
    if (prev) prev.addEventListener("click", function () { go(cur - 1); });
    if (next) next.addEventListener("click", function () { go(cur + 1); });
    sw.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") go(cur + 1);
      if (e.key === "ArrowLeft") go(cur - 1);
    });

    var startX = 0;
    var dx = 0;
    var dragging = false;
    vp.addEventListener("pointerdown", function (e) {
      dragging = true;
      startX = e.clientX;
      dx = 0;
      vp.classList.add("is-dragging");
      vp.setPointerCapture(e.pointerId);
    });
    vp.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      dx = e.clientX - startX;
      var pct = (dx / Math.max(vp.clientWidth, 1)) * 100;
      track.style.transform = "translateX(calc(" + -cur * 100 + "% + " + pct + "%))";
    });
    function endSwipe() {
      if (!dragging) return;
      dragging = false;
      vp.classList.remove("is-dragging");
      if (dx < -40) go(cur + 1);
      else if (dx > 40) go(cur - 1);
      else go(cur);
    }
    vp.addEventListener("pointerup", endSwipe);
    vp.addEventListener("pointercancel", endSwipe);
  }

  var wallWrap = root.querySelector("[data-ab1-wall]");
  if (wallWrap) {
    var wallInner = wallWrap.querySelector("[data-ab1-wall-inner]");
    var startY = 0;
    var dragging = false;
    wallWrap.addEventListener("pointerdown", function (e) {
      dragging = true;
      startY = e.clientY;
      wallWrap.classList.add("is-dragging");
      wallWrap.setPointerCapture(e.pointerId);
    });
    wallWrap.addEventListener("pointermove", function (e) {
      if (!dragging) return;
      var dy = Math.max(-90, Math.min(90, e.clientY - startY));
      wallInner.style.transform = "translateY(" + dy + "px)";
    });
    function endWall() {
      if (!dragging) return;
      dragging = false;
      wallWrap.classList.remove("is-dragging");
      wallInner.style.transform = "translateY(0px)";
    }
    wallWrap.addEventListener("pointerup", endWall);
    wallWrap.addEventListener("pointercancel", endWall);
  }

  var dr = root.querySelector("[data-dr]");
  if (dr) {
    var drPhotos = [
      { src: "https://pickora.shop/wp-content/uploads/2026/06/A_premium_commercial_lifestyle_product_202606301559-530x250.webp", alt: "Premium lifestyle product setup" },
      { src: "https://pickora.shop/wp-content/uploads/2026/06/Commercial_studio_product_photography_of_202606261942-2-530x250.webp", alt: "Studio product photography" },
      { src: "https://pickora.shop/wp-content/uploads/2026/06/A_modern_robot_vacuum_cleaner_202606131525-530x250.webp", alt: "Modern robot vacuum" },
      { src: "https://pickora.shop/wp-content/uploads/2026/06/Tech_products_on_wooden_table_202606161829-530x250.webp", alt: "Tech products on wood table" }
    ];
    dr.querySelectorAll("[data-dr-i]").forEach(function (li) {
      function activate() {
        var i = Number(li.dataset.drI);
        dr.querySelectorAll("[data-dr-i]").forEach(function (x) {
          x.classList.toggle("is-lit", x === li);
        });
        var img = dr.querySelector("[data-dr-img]");
        var cap = dr.querySelector("[data-dr-cap]");
        img.src = drPhotos[i].src;
        img.alt = drPhotos[i].alt;
        cap.textContent = "0" + (i + 1) + " · " + drPhotos[i].alt;
      }
      li.addEventListener("mouseenter", activate);
      li.addEventListener("click", activate);
    });
  }
})();
