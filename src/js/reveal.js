/* Revelado suave al hacer scroll.
   Solo oculta elementos que están FUERA de la pantalla al cargar, para evitar
   parpadeos y desplazamientos de diseño. Respeta prefers-reduced-motion. */
(function () {
  "use strict";
  var items = document.querySelectorAll("[data-reveal]");
  if (!items.length) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduce || !("IntersectionObserver" in window)) return;

  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-in");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });

  items.forEach(function (el) {
    var top = el.getBoundingClientRect().top;
    if (top > window.innerHeight * 0.92) {
      el.classList.add("will-reveal");
      io.observe(el);
    }
  });
})();
