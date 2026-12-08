// Pruebas de la función de contacto sin red real: se simula la API de Resend.
// Uso:  node --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { handle, validate } from "../functions/api/contact.js";

// Equivale a las variables de Cloudflare; se reinicia antes de cada prueba.
const env = {};
const handler = (request) => handle(request, env);

const good = {
  name: "Ana Pérez",
  email: "ana@ejemplo.com",
  company: "Ana & Co",
  service: "Desarrollo web",
  budget: "US$ 500 – 1,500",
  message: "Necesito un sitio para mi tienda <b>online</b> con catálogo.",
  consent: true,
  page: "https://mirevek.com/",
  website: "",
  elapsed: 9000,
};

const req = (body, { method = "POST", origin = "https://mirevek.com", type = "application/json" } = {}) =>
  new Request("https://mirevek.com/api/contact", {
    method,
    headers: { "content-type": type, ...(origin ? { origin } : {}) },
    body: method === "POST" ? (typeof body === "string" ? body : JSON.stringify(body)) : undefined,
  });

function mockResend(status = 200) {
  const calls = [];
  const original = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init, payload: JSON.parse(init.body) });
    return new Response(status === 200 ? '{"id":"x"}' : '{"error":"x"}', { status });
  };
  return { calls, restore: () => (globalThis.fetch = original) };
}

test.beforeEach(() => {
  for (const k of Object.keys(env)) delete env[k];
  env.RESEND_API_KEY = "re_test_key";
});

test("envía todo el formulario a mirevek@mirevek.com con Reply-To del visitante", async () => {
  const m = mockResend();
  try {
    const res = await handler(req(good));
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true });
    assert.equal(m.calls.length, 1);
    const { url, init, payload } = m.calls[0];
    assert.equal(url, "https://api.resend.com/emails");
    assert.equal(init.headers.Authorization, "Bearer re_test_key");
    assert.deepEqual(payload.to, ["mirevek@mirevek.com"]);
    assert.equal(payload.reply_to, "ana@ejemplo.com");
    assert.ok(!payload.from.includes("ana@ejemplo.com"), "el remitente no debe ser el visitante");
    assert.match(payload.from, /@mirevek\.com>$/);
    for (const piece of ["Ana Pérez", "ana@ejemplo.com", "Ana & Co", "Desarrollo web", "US$ 500 – 1,500", "catálogo"]) {
      assert.ok(payload.text.includes(piece), `falta en texto: ${piece}`);
    }
    assert.ok(payload.html.includes("&lt;b&gt;online&lt;/b&gt;"), "el HTML del mensaje debe ir escapado");
    assert.ok(!payload.html.includes("<b>online</b>"));
  } finally { m.restore(); }
});

test("rechaza datos inválidos con 422 y no envía", async () => {
  const m = mockResend();
  try {
    const res = await handler(req({ ...good, email: "no-es-correo", message: "corto", consent: false }));
    assert.equal(res.status, 422);
    const body = await res.json();
    assert.deepEqual(body.fields.sort(), ["consent", "email", "message"]);
    assert.equal(m.calls.length, 0);
  } finally { m.restore(); }
});

test("honeypot lleno o envío demasiado rápido: responde ok pero NO envía", async () => {
  const m = mockResend();
  try {
    assert.equal((await handler(req({ ...good, website: "http://spam.com" }))).status, 200);
    assert.equal((await handler(req({ ...good, elapsed: 500 }))).status, 200);
    const { elapsed, ...sinElapsed } = good;
    assert.equal((await handler(req(sinElapsed))).status, 200);
    assert.equal(m.calls.length, 0);
  } finally { m.restore(); }
});

test("bloquea inyección de cabeceras (saltos de línea en nombre y correo)", async () => {
  const m = mockResend();
  try {
    const res = await handler(req({ ...good, name: "Ana\r\nBcc: victima@x.com", email: "ana@ejemplo.com" }));
    assert.equal(res.status, 200);
    const { payload } = m.calls[0];
    assert.ok(!/[\r\n]/.test(payload.subject), "el asunto no debe tener saltos de línea");
    const bad = await handler(req({ ...good, email: "ana@ejemplo.com\r\nBcc: victima@x.com" }));
    assert.equal(bad.status, 422);
  } finally { m.restore(); }
});

test("origen no permitido, método y tipo de contenido incorrectos", async () => {
  assert.equal((await handler(req(good, { origin: "https://malo.com" }))).status, 403);
  assert.equal((await handler(req(good, { method: "GET" }))).status, 405);
  assert.equal((await handler(req(good, { type: "text/plain" }))).status, 415);
  assert.equal((await handler(req("{no es json"))).status, 400);
  assert.equal((await handler(req({ ...good, message: "x".repeat(25000) }))).status, 413);
});

test("sin RESEND_API_KEY responde 500 sin filtrar detalles; si Resend falla, 502", async () => {
  delete env.RESEND_API_KEY;
  assert.deepEqual(await (await handler(req(good))).json(), { ok: false, error: "not_configured" });
  env.RESEND_API_KEY = "re_test_key";
  const m = mockResend(500);
  try {
    const res = await handler(req(good));
    assert.equal(res.status, 502);
    assert.deepEqual(await res.json(), { ok: false, error: "send_failed" });
  } finally { m.restore(); }
});

test("CONTACT_TO permite cambiar el destinatario sin tocar el código", async () => {
  env.CONTACT_TO = "otro@mirevek.com";
  const m = mockResend();
  try {
    await handler(req(good));
    assert.deepEqual(m.calls[0].payload.to, ["otro@mirevek.com"]);
  } finally { m.restore(); }
});

test("validate recorta longitudes", () => {
  const { data } = validate({ ...good, name: "n".repeat(500) });
  assert.equal(data.name.length, 80);
});
