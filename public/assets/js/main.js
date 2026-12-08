(function () {
"use strict";
var root = document.documentElement;
var header = document.querySelector(".site-header");
var toggle = document.querySelector(".menu-toggle");
var nav = document.getElementById("main-nav");
function setMenu(open) {
if (!toggle || !nav) return;
toggle.setAttribute("aria-expanded", String(open));
toggle.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
nav.classList.toggle("is-open", open);
root.classList.toggle("menu-open", open);
}
if (toggle && nav) {
toggle.addEventListener("click", function () {
setMenu(toggle.getAttribute("aria-expanded") !== "true");
});
nav.addEventListener("click", function (e) {
if (e.target.closest("a")) setMenu(false);
});
document.addEventListener("keydown", function (e) {
if (e.key === "Escape" && nav.classList.contains("is-open")) {
setMenu(false);
toggle.focus();
}
});
document.addEventListener("click", function (e) {
if (nav.classList.contains("is-open") && header && !header.contains(e.target)) setMenu(false);
});
var mq = window.matchMedia("(min-width: 861px)");
var onChange = function (e) { if (e.matches) setMenu(false); };
if (mq.addEventListener) mq.addEventListener("change", onChange);
}
if (header) {
var ticking = false;
var update = function () {
header.classList.toggle("is-scrolled", window.scrollY > 8);
ticking = false;
};
update();
window.addEventListener("scroll", function () {
if (!ticking) { ticking = true; window.requestAnimationFrame(update); }
}, { passive: true });
}
var sections = document.querySelectorAll("[data-nav]");
if (!sections.length || !("IntersectionObserver" in window) || !nav) return;
var links = {};
nav.querySelectorAll('a[href^="#"]').forEach(function (a) {
links[a.getAttribute("href").slice(1)] = a;
});
var observer = new IntersectionObserver(function (entries) {
entries.forEach(function (entry) {
if (!entry.isIntersecting) return;
var target = entry.target.getAttribute("data-nav");
Object.keys(links).forEach(function (key) {
if (key === target) links[key].setAttribute("aria-current", "true");
else links[key].removeAttribute("aria-current");
});
});
}, { rootMargin: "-40% 0px -55% 0px" });
sections.forEach(function (s) { observer.observe(s); });
})();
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
(function () {
"use strict";
var cfg = window.MIREVEK_CONFIG || {};
var yearEl = document.getElementById("year");
if (yearEl) yearEl.textContent = String(new Date().getFullYear());
var email = String(cfg.email || "").trim();
if (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
document.querySelectorAll("[data-email]").forEach(function (el) {
el.setAttribute("href", "mailto:" + email);
if (el.hasAttribute("data-email-text")) el.textContent = email;
});
}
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
var select = document.getElementById("service");
document.querySelectorAll("[data-service]").forEach(function (link) {
link.addEventListener("click", function () {
if (select) select.value = link.getAttribute("data-service");
});
});
})();
(function () {
"use strict";
var cfg = window.MIREVEK_CONFIG || {};
var form = document.getElementById("contact-form");
if (!form) return;
var card = form.closest(".form-card");
var statusEl = document.getElementById("form-status");
var success = document.getElementById("form-success");
var successText = document.getElementById("form-success-text");
var fallback = document.getElementById("form-fallback");
var fallbackText = document.getElementById("form-fallback-text");
var copyBtn = document.getElementById("copy-message");
var help = document.getElementById("form-help");
var submitBtn = form.querySelector('button[type="submit"]');
var label = submitBtn.querySelector(".btn-label");
var icon = submitBtn.querySelector(".icon");
var endpoint = String(cfg.formEndpoint || "").trim();
var email = String(cfg.email || "").trim();
var mode = endpoint ? "api" : "mailto";
var loadedAt = Date.now();
var firstFocusAt = null;
var lastMessage = "";
var MESSAGES = {
name: "Escribe tu nombre (mínimo 2 caracteres).",
email: "Escribe un correo válido, por ejemplo nombre@empresa.com.",
service: "Selecciona el tipo de servicio.",
message: "Cuéntanos un poco más sobre tu proyecto (mínimo 15 caracteres).",
consent: "Necesitamos tu aceptación de la política de privacidad para continuar.",
company: "El nombre de la empresa es demasiado largo."
};
if (mode === "mailto") {
label.textContent = "Preparar correo";
if (help) help.textContent = "Al enviar, se abrirá tu aplicación de correo con el mensaje listo. Revísalo antes de enviarlo.";
}
form.addEventListener("focusin", function () { if (!firstFocusAt) firstFocusAt = Date.now(); });
function clean(value) {
return String(value || "").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
}
function fieldValue(name) {
var el = form.elements[name];
if (!el) return "";
if (el.type === "checkbox") return el.checked;
return clean(el.value);
}
function isValid(name) {
var v = fieldValue(name);
switch (name) {
case "name": return v.length >= 2 && v.length <= 80;
case "email": return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && v.length <= 120;
case "service": return v !== "";
case "message": return v.length >= 15 && v.length <= 3000;
case "consent": return v === true;
case "company": return v.length <= 100;
default: return true;
}
}
function showError(name, valid) {
var el = form.elements[name];
var err = document.getElementById(name + "-error");
if (!el) return;
if (valid) el.removeAttribute("aria-invalid");
else el.setAttribute("aria-invalid", "true");
if (err) err.textContent = valid ? "" : MESSAGES[name];
}
var required = ["name", "email", "service", "message", "consent"];
required.concat(["company"]).forEach(function (name) {
var el = form.elements[name];
if (!el) return;
el.addEventListener("blur", function () { if (fieldValue(name) !== "" && fieldValue(name) !== false || el.getAttribute("aria-invalid")) showError(name, isValid(name)); });
var evt = el.type === "checkbox" || el.tagName === "SELECT" ? "change" : "input";
el.addEventListener(evt, function () { if (el.getAttribute("aria-invalid") === "true") showError(name, isValid(name)); });
});
function setStatus(text, state) {
statusEl.textContent = text || "";
if (state) statusEl.setAttribute("data-state", state);
else statusEl.removeAttribute("data-state");
}
function setLoading(loading) {
submitBtn.disabled = loading;
submitBtn.setAttribute("aria-busy", String(loading));
if (loading) {
label.textContent = "Enviando…";
if (icon) icon.style.display = "none";
if (!submitBtn.querySelector(".btn-spinner")) {
var sp = document.createElement("span");
sp.className = "btn-spinner";
sp.setAttribute("aria-hidden", "true");
submitBtn.insertBefore(sp, label);
}
} else {
var sp2 = submitBtn.querySelector(".btn-spinner");
if (sp2) sp2.remove();
if (icon) icon.style.display = "";
label.textContent = mode === "mailto" ? "Preparar correo" : "Enviar solicitud";
}
}
function collect() {
return {
name: fieldValue("name"),
email: fieldValue("email"),
company: fieldValue("company"),
service: fieldValue("service"),
budget: fieldValue("budget"),
message: fieldValue("message"),
consent: true,
page: location.href.split("#")[0],
elapsed: Date.now() - (firstFocusAt || loadedAt),
website: clean(form.elements.website && form.elements.website.value)
};
}
function buildText(d) {
return [
"Nombre: " + d.name,
"Correo: " + d.email,
"Empresa: " + (d.company || "—"),
"Servicio: " + d.service,
"Presupuesto aproximado: " + (d.budget || "No indicado"),
"",
"Proyecto:",
d.message
].join("\n");
}
function showSuccess(text) {
successText.textContent = text;
card.classList.add("is-sent");
success.classList.add("is-visible");
success.focus();
}
function sendViaApi(data) {
var controller = "AbortController" in window ? new AbortController() : null;
var timer = controller ? setTimeout(function () { controller.abort(); }, 15000) : null;
return fetch(endpoint, {
method: "POST",
headers: { "Content-Type": "application/json", Accept: "application/json" },
body: JSON.stringify(data),
signal: controller ? controller.signal : undefined
}).then(function (res) {
if (timer) clearTimeout(timer);
if (!res.ok) throw new Error("http_" + res.status);
return res;
});
}
function sendViaMailto(data) {
var subject = "Consulta web — " + data.service;
var body = buildText(data);
var href = "mailto:" + email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
var truncated = false;
if (href.length > 1900) {
var shortData = Object.assign({}, data, { message: data.message.slice(0, 900) + "…" });
body = buildText(shortData);
href = "mailto:" + email + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
truncated = true;
}
lastMessage = buildText(data);
window.location.href = href;
fallbackText.textContent = (truncated ? "Tu mensaje era largo y se abrevió en el correo. " : "") +
"Si tu aplicación de correo no se abrió, copia el mensaje completo y envíalo a " + email + ".";
fallback.classList.add("is-visible");
setStatus("Preparamos el correo. Revísalo y pulsa enviar en tu aplicación.", "info");
}
form.addEventListener("submit", function (event) {
event.preventDefault();
setStatus("");
fallback.classList.remove("is-visible");
var firstInvalid = null;
required.concat(["company"]).forEach(function (name) {
var ok = isValid(name);
showError(name, ok);
if (!ok && !firstInvalid) firstInvalid = form.elements[name];
});
if (firstInvalid) {
setStatus("Revisa los campos marcados.", "error");
firstInvalid.focus();
return;
}
var data = collect();
var elapsed = Date.now() - (firstFocusAt || loadedAt);
if (data.website !== "" || elapsed < 2500) {
showSuccess("Gracias. Hemos recibido tu mensaje.");
return;
}
delete data.website;
if (mode === "mailto") {
if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
setStatus("El correo de contacto del sitio todavía no está configurado.", "error");
return;
}
sendViaMailto(data);
return;
}
setLoading(true);
sendViaApi(data)
.then(function () {
setLoading(false);
form.reset();
showSuccess("Recibimos tu solicitud. Revisaremos los detalles y te escribiremos al correo que indicaste.");
})
.catch(function (err) {
setLoading(false);
var timeout = err && err.name === "AbortError";
setStatus(
(timeout ? "La conexión tardó demasiado." : "No pudimos enviar el formulario.") +
" Inténtalo de nuevo o escríbenos a " + email + ".",
"error"
);
});
});
if (copyBtn) {
copyBtn.addEventListener("click", function () {
var text = lastMessage || buildText(collect());
var done = function (ok) {
copyBtn.textContent = ok ? "Mensaje copiado" : "No se pudo copiar; selecciónalo manualmente";
setTimeout(function () { copyBtn.textContent = "Copiar mensaje"; }, 2600);
};
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
} else {
done(false);
}
});
}
})();
