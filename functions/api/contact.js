// Cloudflare Pages Function → responde en POST /api/contact
// Recibe el formulario y envía TODO su contenido a la bandeja de Mirevek mediante Resend.
// El correo sale desde una dirección propia del dominio (CONTACT_FROM); el correo del
// visitante solo viaja como "Responder a" (Reply-To).
//
// Variables (Cloudflare → Workers & Pages → tu proyecto → Settings → Variables and Secrets):
//   RESEND_API_KEY   (obligatoria, tipo "Secret") clave privada de https://resend.com
//   CONTACT_TO       destinatario. Por defecto: mirevek@mirevek.com
//   CONTACT_FROM     remitente verificado en Resend. Por defecto: Mirevek Web <formulario@mirevek.com>
//   ALLOWED_ORIGINS  orígenes permitidos, separados por coma.
//                    Por defecto: https://mirevek.com,https://www.mirevek.com

const LIMITS = { name: 80, email: 120, company: 100, service: 60, budget: 60, message: 3000, page: 300 };
const SERVICES = ["Desarrollo web", "Aplicación web", "Auditoría web", "Mantenimiento", "Otro / no estoy seguro"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });

// Quita caracteres de control y saltos de línea (evita inyección de cabeceras de correo).
const oneLine = (v, max) =>
  String(v ?? "").replace(/[\u0000-\u001F\u007F\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);

// Para el mensaje largo se conservan los saltos de línea, pero no otros caracteres de control.
const multiLine = (v, max) =>
  String(v ?? "").replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, max);

const escapeHtml = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

export function validate(raw) {
  const d = {
    name: oneLine(raw.name, LIMITS.name),
    email: oneLine(raw.email, LIMITS.email),
    company: oneLine(raw.company, LIMITS.company),
    service: oneLine(raw.service, LIMITS.service),
    budget: oneLine(raw.budget, LIMITS.budget),
    message: multiLine(raw.message, LIMITS.message),
    page: oneLine(raw.page, LIMITS.page),
  };
  const errors = {};
  if (d.name.length < 2) errors.name = true;
  if (!EMAIL_RE.test(d.email)) errors.email = true;
  if (!SERVICES.includes(d.service)) errors.service = true;
  if (d.message.length < 15) errors.message = true;
  if (raw.consent !== true) errors.consent = true;
  return { data: d, errors };
}

export function buildEmail(d, meta) {
  const rows = [
    ["Nombre", d.name],
    ["Correo", d.email],
    ["Empresa", d.company || "—"],
    ["Servicio", d.service],
    ["Presupuesto aproximado", d.budget || "No indicado"],
  ];
  const text =
    "Nueva solicitud desde el sitio web de Mirevek\n\n" +
    rows.map(([k, v]) => `${k}: ${v}`).join("\n") +
    `\n\nProyecto:\n${d.message}\n\n---\nPágina: ${d.page || "—"}\nRecibido: ${meta.receivedAt}\nResponde a este correo para contestar a ${d.name}.`;

  const html =
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.55;color:#0d0e0c;max-width:600px">` +
    `<h2 style="margin:0 0 16px;font-size:20px">Nueva solicitud desde el sitio web</h2>` +
    `<table style="border-collapse:collapse;width:100%">` +
    rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:8px 12px 8px 0;border-bottom:1px solid #e5e2d8;color:#666960;white-space:nowrap;vertical-align:top">${escapeHtml(k)}</td>` +
          `<td style="padding:8px 0;border-bottom:1px solid #e5e2d8">${escapeHtml(v)}</td></tr>`
      )
      .join("") +
    `</table>` +
    `<h3 style="margin:22px 0 8px;font-size:16px">Proyecto</h3>` +
    `<p style="white-space:pre-wrap;margin:0">${escapeHtml(d.message)}</p>` +
    `<p style="margin:24px 0 0;color:#666960;font-size:13px">Página: ${escapeHtml(d.page || "—")} · Recibido: ${escapeHtml(meta.receivedAt)}<br>` +
    `Responde a este correo para contestar a ${escapeHtml(d.name)}.</p></div>`;

  return { text, html };
}

export async function handle(req, env = {}) {
  if (req.method !== "POST") return json(405, { ok: false, error: "method_not_allowed" });

  const allowed = (env.ALLOWED_ORIGINS || "https://mirevek.com,https://www.mirevek.com")
    .split(",").map((s) => s.trim()).filter(Boolean);
  const origin = req.headers.get("origin");
  if (origin && !allowed.includes(origin)) return json(403, { ok: false, error: "forbidden_origin" });

  if (!(req.headers.get("content-type") || "").includes("application/json"))
    return json(415, { ok: false, error: "unsupported_media_type" });

  const length = Number(req.headers.get("content-length") || 0);
  if (length > 20000) return json(413, { ok: false, error: "payload_too_large" });

  let raw;
  try {
    const body = await req.text();
    if (body.length > 20000) return json(413, { ok: false, error: "payload_too_large" });
    raw = JSON.parse(body);
  } catch {
    return json(400, { ok: false, error: "invalid_json" });
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return json(400, { ok: false, error: "invalid_json" });

  // Anti-spam: campo trampa relleno o envío demasiado rápido → se descarta sin avisar al bot.
  const elapsed = Number(raw.elapsed);
  if (String(raw.website ?? "").trim() !== "" || !Number.isFinite(elapsed) || elapsed < 2000) {
    return json(200, { ok: true });
  }

  const { data, errors } = validate(raw);
  if (Object.keys(errors).length) return json(422, { ok: false, error: "validation", fields: Object.keys(errors) });

  const apiKey = env.RESEND_API_KEY;
  if (!apiKey) {
    console.error("contact: falta la variable de entorno RESEND_API_KEY");
    return json(500, { ok: false, error: "not_configured" });
  }

  const to = env.CONTACT_TO || "mirevek@mirevek.com";
  const from = env.CONTACT_FROM || "Mirevek Web <formulario@mirevek.com>";
  const { text, html } = buildEmail(data, { receivedAt: new Date().toISOString() });

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: data.email,
        subject: `Nueva solicitud web — ${data.service} — ${data.name}`,
        text,
        html,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      console.error("contact: Resend respondió", res.status, (await res.text()).slice(0, 300));
      return json(502, { ok: false, error: "send_failed" });
    }
    return json(200, { ok: true });
  } catch (err) {
    console.error("contact: error al enviar", err && err.name);
    return json(502, { ok: false, error: "send_failed" });
  }
}

// Cloudflare Pages: POST → handle(); cualquier otro método → 405.
export const onRequestPost = ({ request, env }) => handle(request, env);
export const onRequest = () => json(405, { ok: false, error: "method_not_allowed" });
