/* Warm Print article — TOC: desktop rail + mobile details + section highlight */
(function () {
  "use strict";
  var toc = document.querySelector("details.article-toc");
  if (!toc) return;

  var mq = window.matchMedia("(max-width: 1100px)");
  function syncOpen() {
    if (mq.matches) toc.removeAttribute("open");
    else toc.setAttribute("open", "");
  }
  syncOpen();
  if (mq.addEventListener) mq.addEventListener("change", syncOpen);
  else if (mq.addListener) mq.addListener(syncOpen);

  var links = Array.prototype.slice.call(toc.querySelectorAll('a[href^="#"]'));
  links.forEach(function (a) {
    a.addEventListener("click", function () {
      if (mq.matches) toc.removeAttribute("open");
    });
  });

  var map = links
    .map(function (a) {
      var id = a.getAttribute("href").slice(1);
      var el = document.getElementById(id);
      return el ? { a: a, el: el } : null;
    })
    .filter(Boolean);
  if (!map.length || !("IntersectionObserver" in window)) return;

  function setActive(id) {
    links.forEach(function (a) {
      var on = a.getAttribute("href") === "#" + id;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  var io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    },
    { rootMargin: "-20% 0px -65% 0px", threshold: 0 }
  );
  map.forEach(function (m) {
    io.observe(m.el);
  });
})();
