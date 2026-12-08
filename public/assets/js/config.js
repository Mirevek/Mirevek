/* ==========================================================================
   MIREVEK — Configuración pública del sitio
   --------------------------------------------------------------------------
   Este es el ÚNICO archivo que necesitas editar para activar contacto,
   formulario y redes. No pongas aquí claves privadas: todo lo de este archivo
   es visible para cualquiera que abra el sitio.
   ========================================================================== */
window.MIREVEK_CONFIG = {
  // Dominio final (sin barra final). También hay que actualizarlo en sitemap.xml,
  // robots.txt y en las etiquetas canonical / Open Graph (ver docs/CONFIGURACION.md).
  siteUrl: "https://mirevek.com",

  // Correo de contacto oficial. Aquí llegan las solicitudes del formulario
  // (el destinatario real del envío se fija en el servidor, no en este archivo).
  email: "mirevek@mirevek.com",

  // WhatsApp: número en formato internacional, solo dígitos, sin "+" ni espacios.
  // Ejemplo (ficticio): "18095550123". Mientras esté vacío, los botones de
  // WhatsApp permanecen ocultos (no se muestran enlaces rotos).
  whatsappNumber: "",
  whatsappMessage: "Hola, quiero cotizar un proyecto con Mirevek.",

  // Recepción del formulario: la función de Cloudflare Pages (functions/api/contact.js)
  // envía todo el contenido a mirevek@mirevek.com. Si lo dejas vacío, el formulario
  // abre el correo del visitante (alternativa sin servidor).
  formEndpoint: "/api/contact",

  // Redes sociales: URLs https completas. Las vacías se muestran como "próximamente".
  social: {
    instagram: "",
    linkedin: "",
    github: "",
    facebook: ""
  }
};
