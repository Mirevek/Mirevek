# Mirevek — sitio web

Sitio estático (HTML + CSS + JavaScript, sin dependencias) con un formulario de contacto que envía todo su contenido a **mirevek@mirevek.com** mediante una Cloudflare Pages Function y Resend.

## Estructura

```
public/            ← lo que Cloudflare publica (Output directory)
  index.html, 404.html, privacidad/, terminos/
  assets/ (css, js, img), robots.txt, sitemap.xml, site.webmanifest, _headers
functions/api/contact.js   ← backend del formulario (POST /api/contact)
src/               ← código fuente de CSS y JS (se compila a public/assets)
scripts/build.mjs  ← compila src/ → public/assets  (node scripts/build.mjs)
tests/             ← pruebas del backend         (node --test tests/contact.test.mjs)
docs/CONFIGURACION.md ← guía paso a paso del correo y del despliegue
```

## Editar el sitio

1. Cambia los estilos o scripts en `src/`.
2. Ejecuta `node scripts/build.mjs` para regenerar `public/assets/css/main.css` y `public/assets/js/main.js`.
3. Los textos están en `public/index.html`.
4. Datos de contacto, WhatsApp y redes: `public/assets/js/config.js`.

## Antes de publicar

- [ ] Configurar Resend y el Secret `RESEND_API_KEY` (ver `docs/CONFIGURACION.md`).
- [ ] Completar los campos entre corchetes en `public/privacidad/index.html` y `public/terminos/index.html`, y hacerlos revisar por un profesional legal.
- [ ] Poner el número de WhatsApp en `config.js` (mientras esté vacío, los botones de WhatsApp no se muestran).
- [ ] Añadir las URL de redes sociales en `config.js`, si existen.
- [ ] Sustituir los proyectos conceptuales por casos reales cuando los haya.
- [ ] Si el dominio no es `mirevek.com`, cambiarlo en `index.html`, `sitemap.xml`, `robots.txt`, `404.html` y las páginas legales.
# Mirevek
