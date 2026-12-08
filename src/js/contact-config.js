/* Aplica la configuración pública: correo, WhatsApp y redes sociales.
   Los enlaces solo se muestran cuando hay datos reales configurados. */
(function () {
  "use strict";
  var cfg = window.MIREVEK_CONFIG || {};

  /* Año del pie */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* Correo */
  var email = String(cfg.email || "").trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    document.querySelectorAll("[data-email]").forEach(function (el) {
      el.setAttribute("href", "mailto:" + email);
      if (el.hasAttribute("data-email-text")) el.textContent = email;
    });
  }

  /* WhatsApp */
  var number = String(cfg.whatsappNumber || "").replace(/\D/g, "");
  if (number.length >= 8 && number.length <= 15) {
    var text = encodeURIComponent(String(cfg.whatsappMessage || ""));
    var url = "https://wa.me/" + number + (text ? "?text=" + text : "");
    document.querySelectorAll("[data-whatsapp]").forEach(function (el) {
      el.setAttribute("href", url);
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener noreferrer");
      el.hidden = false;
    });
    document.querySelectorAll("[data-whatsapp-missing]").forEach(function (el) { el.hidden = true; });
  }

  /* Redes sociales */
  var social = cfg.social || {};
  var names = { instagram: "Instagram", linkedin: "LinkedIn", github: "GitHub", facebook: "Facebook" };
  document.querySelectorAll("[data-social]").forEach(function (el) {
    var key = el.getAttribute("data-social");
    var href = String(social[key] || "").trim();
    if (!/^https:\/\/[^\s]+$/i.test(href)) return;
    var a = document.createElement("a");
    a.href = href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = names[key] || key;
    el.replaceWith(a);
  });

  /* Preselección del servicio desde los enlaces "Cotizar …" */
  var select = document.getElementById("service");
  document.querySelectorAll("[data-service]").forEach(function (link) {
    link.addEventListener("click", function () {
      if (select) select.value = link.getAttribute("data-service");
    });
  });
})();
