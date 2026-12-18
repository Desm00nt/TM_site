const ALLOWED_ORIGIN = "https://desm00nt.github.io";

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...(origin === ALLOWED_ORIGIN ? {
        "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
        "Vary": "Origin"
      } : {})
    }
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";

    if (request.method === "OPTIONS") {
      if (origin !== ALLOWED_ORIGIN) return new Response(null, { status: 403 });
      return new Response(null, {
        status: 204,
        headers: {
          "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
          "Access-Control-Allow-Methods": "POST, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Max-Age": "86400",
          "Vary": "Origin"
        }
      });
    }

    if (origin !== ALLOWED_ORIGIN) return json({ ok: false, error: "forbidden_origin" }, 403, "");
    if (request.method !== "POST") return json({ ok: false, error: "method_not_allowed" }, 405, origin);
    const contentType = (request.headers.get("Content-Type") || "").toLowerCase();
    if (!contentType.includes("application/json") && !contentType.includes("text/plain")) {
      return json({ ok: false, error: "invalid_content_type" }, 415, origin);
    }
    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
      return json({ ok: false, error: "server_not_configured" }, 500, origin);
    }

    let body;
    try {
      const raw = await request.text();
      if (raw.length > 5000) return json({ ok: false, error: "payload_too_large" }, 413, origin);
      body = JSON.parse(raw);
    } catch {
      return json({ ok: false, error: "invalid_json" }, 400, origin);
    }

    const name = typeof body.name === "string" ? body.name.trim() : "";
    const phone = typeof body.phone === "string" ? body.phone.trim() : "";
    const digits = phone.replace(/\D/g, "");

    if (name.length < 2 || name.length > 80 || /[\r\n<>]/.test(name)) {
      return json({ ok: false, error: "invalid_name" }, 400, origin);
    }
    if (digits.length < 10 || digits.length > 15) {
      return json({ ok: false, error: "invalid_phone" }, 400, origin);
    }

    const message = [
      "Новая заявка с сайта «Территория МЫ»",
      "",
      "Имя: " + name,
      "Телефон: " + phone,
      "",
      "Источник: https://desm00nt.github.io/TM_site/"
    ].join("\n");

    let telegramResponse;
    try {
      telegramResponse = await fetch(
        "https://api.telegram.org/bot" + env.TELEGRAM_BOT_TOKEN + "/sendMessage",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            text: message,
            disable_web_page_preview: true
          }),
          signal: AbortSignal.timeout(10000)
        }
      );
    } catch {
      return json({ ok: false, error: "telegram_unavailable" }, 502, origin);
    }

    let telegramData;
    try {
      telegramData = await telegramResponse.json();
    } catch {
      return json({ ok: false, error: "telegram_bad_response" }, 502, origin);
    }

    if (!telegramResponse.ok || !telegramData.ok) {
      // Return only Telegram's safe diagnostic description; never expose the bot token.
      const description = typeof telegramData.description === "string" ? telegramData.description.slice(0, 180) : "Telegram API rejected the request";
      return json({ ok: false, error: "telegram_rejected", detail: description, telegram_status: telegramResponse.status }, 502, origin);
    }

    return json({ ok: true }, 200, origin);
  }
};
