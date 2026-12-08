# Activar el envío del formulario a mirevek@mirevek.com (Cloudflare Workers)

El formulario envía **todo su contenido** (nombre, correo, empresa, servicio, presupuesto y descripción) a `mirevek@mirevek.com`.

- El correo **sale desde una dirección de Mirevek** (`formulario@mirevek.com`), no desde la del visitante.
- El correo del visitante va solo en **"Responder a"**: al pulsar *Responder* escribes directamente a esa persona.
- No hay claves en el navegador. La clave vive como *Secret* en Cloudflare.

Piezas: `src/index.js` (Worker que atiende `/api/contact` y sirve los archivos de `public/`), `functions/api/contact.js` (validación y envío) + **Resend** (servicio que entrega el correo).

---

## Paso 1 — Conectar el repositorio a Cloudflare Workers

El proyecto usa un Worker con Static Assets para servir el sitio y ejecutar el endpoint del formulario. `wrangler.jsonc` configura el nombre `mirevek-web`, el código de entrada `src/index.js` y la carpeta de assets `public/`.

1. En *Workers & Pages*, crea o abre el Worker conectado al repositorio GitHub `Mirevek/Mirevek`.
2. En *Settings → Build*, confirma que la rama de producción sea `main`, el directorio raíz sea la raíz del repositorio, el comando de build sea `node scripts/build.mjs` y el comando de deploy sea `npx wrangler deploy`.
3. El nombre del Worker en Cloudflare debe coincidir con `name` en `wrangler.jsonc` (`mirevek`). Si Cloudflare le asignó otro nombre, cambia `name` para que coincida exactamente.
4. Guarda y despliega. Los cambios posteriores en `main` iniciarán nuevos despliegues.

## Paso 2 — Resend (el servicio de envío)

Según la documentación actual de Resend, **no hay que crear ningún "proyecto"**: se agrega un dominio y se crea una clave.

**A. Agregar y verificar el dominio**
1. En el panel de Resend entra a **Domains** → **Add Domain**.
2. Escribe `mirevek.com`, elige la región de envío (la más cercana a tus clientes) y deja el Return-Path por defecto (`send.mirevek.com`).
3. Conecta el DNS. Si el DNS está en Cloudflare, lo más fácil es el botón **Sign in to Cloudflare** de esa misma página: autorizas y Resend crea los registros solo.
4. Alternativa manual (pestaña **Records** del dominio), tres registros en Cloudflare → *DNS → Records*:
   - `MX` con nombre `send` y prioridad `10`.
   - `TXT` (SPF) con nombre `send`.
   - `TXT` (DKIM) con nombre `resend._domainkey`.
   Copia los valores exactamente como los muestra Resend y pega el nombre **sin** `.mirevek.com`. Cualquier registro tipo CNAME debe quedar en **DNS only** (nube gris), porque con el proxy (nube naranja) la verificación no termina.
5. Espera la verificación (suele tardar unos minutos; puede llegar a 72 h). Si pasan 72 h, usa **Restart verification**.
6. Después de verificar, agrega un registro **DMARC** (Resend lo indica en la misma página).

Nota: Resend recomienda enviar desde un subdominio (por ejemplo `notifications.mirevek.com`). Si lo haces, cambia `CONTACT_FROM` a una dirección de ese subdominio. Para un formulario de contacto, el dominio raíz funciona, y es lo que usa el código por defecto.

**B. Crear la clave de API**
1. Entra a **API keys** → **Create API Key**.
2. Ponle un nombre (por ejemplo `mirevek-web`).
3. En permisos elige **Sending access** y, si te lo ofrece, restríngela al dominio `mirevek.com`. Así, si se filtrara, solo podría enviar correo.
4. Cópiala en ese momento: solo se muestra una vez.

Plan gratuito (según su página de precios al 7-dic-2026): 3,000 correos/mes y 100/día. Revisa [resend.com/pricing](https://resend.com/pricing) por si cambia.

## Paso 3 — Variables en Cloudflare

*Workers & Pages → tu Worker → Settings → Variables and Secrets → Add* (variables de runtime):

| Variable | Tipo | Valor | ¿Obligatoria? |
|---|---|---|---|
| `RESEND_API_KEY` | **Secret** | la clave del paso 2 | **Sí** |
| `CONTACT_TO` | Text | `mirevek@mirevek.com` | No (es el valor por defecto) |
| `CONTACT_FROM` | Text | `Mirevek Web <formulario@mirevek.com>` | No (valor por defecto) |
| `ALLOWED_ORIGINS` | Text | `https://mirevek.com,https://www.mirevek.com` | No (valor por defecto) |

Guarda la clave como Secret/Encrypt. No la agregues a las variables de build, porque el código la lee en tiempo de ejecución. Vuelve a desplegar para que las variables se apliquen.

**Orígenes permitidos:** `ALLOWED_ORIGINS` está en `wrangler.jsonc`. Incluye la URL `workers.dev` y los dominios finales separados por comas. Si pruebas desde un origen que no figure allí, el envío se rechaza con `forbidden_origin`.

## Paso 4 — El buzón que recibe

`mirevek@mirevek.com` debe existir y poder recibir correo. Resend solo *envía*. Si aún no tienes buzón, una opción gratuita es **Cloudflare Email Routing** (*Email → Email Routing*): crea la dirección `mirevek@` y la reenvía a tu Gmail/Outlook. Importante: activar Email Routing añade registros MX en el dominio; no mezcles con otro proveedor de correo sin planificarlo.

---

## Cómo comprobar que funciona

1. Abre el sitio publicado, rellena el formulario y envía (espera unos segundos desde que empiezas a escribir: ver "Anti-spam").
2. Debe aparecer "¡Gracias por escribirnos!".
3. Revisa la bandeja de `mirevek@mirevek.com` (y spam la primera vez).
4. Pulsa *Responder*: el destinatario debe ser el correo del visitante.

Si aparece "No pudimos enviar el formulario", mira los logs del Worker en *Workers & Pages → tu Worker → Observability*:

- `not_configured` → falta `RESEND_API_KEY` (o falta redesplegar).
- `send_failed` → Resend rechazó el envío: dominio sin verificar o clave incorrecta.
- `forbidden_origin` → el dominio desde el que pruebas no está en `ALLOWED_ORIGINS`.

---

## Anti-spam incluido

- Campo oculto ("trampa"): si se rellena, el envío se descarta.
- Se descarta cualquier envío hecho en menos de 2,5 s desde que se empieza a escribir.
- Validación y limpieza de todos los campos **en el servidor**, con protección contra inyección de cabeceras.
- Solo se aceptan peticiones desde los dominios de `ALLOWED_ORIGINS`.

**No incluye** límite de envíos por IP ni CAPTCHA. Si aparece spam, el siguiente paso es **Cloudflare Turnstile** (gratuito) y/o una regla de *Rate limiting* en Cloudflare. Nada de esto garantiza que no llegue spam.

## Alternativa sin Resend

Cloudflare Email Routing sirve para recibir y reenviar correo; no sustituye el servicio de envío usado por este formulario. Por eso esta guía usa Resend.

## Pruebas

```bash
node --test tests/contact.test.mjs   # pruebas de la función (Resend simulado)
```

No envían correos reales: comprueban destinatario, Reply-To, contenido, validación y bloqueos.

## Privacidad

Antes de publicar, completa `privacidad/` indicando que los datos del formulario se envían por correo a Mirevek y se procesan mediante Resend (y Cloudflare como infraestructura).
