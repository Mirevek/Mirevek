import { handle as handleContact } from "../functions/api/contact.js";

const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/contact") {
      return handleContact(request, env);
    }

    if (url.pathname.startsWith("/api/")) {
      return json(404, { ok: false, error: "not_found" });
    }

    return env.ASSETS.fetch(request);
  },
};
