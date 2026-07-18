// synapse-diet worker — прокси к OpenRouter.
// Зачем: OpenRouter недоступен из РФ без VPN. Cloudflare доступен, поэтому браузер
// шлёт запрос сюда, а Worker пересылает его в OpenRouter и ДОБАВЛЯЕТ ключ на своей
// стороне. Итог: сайт работает без VPN, ключ в браузер не попадает.
//
// Ключ хранится как СЕКРЕТ Worker (env.OPENROUTER_KEY), а не в коде:
//   wrangler secret put OPENROUTER_KEY

const OPENROUTER = "https://openrouter.ai/api/v1/chat/completions";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, HTTP-Referer, X-Title",
};

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405, headers: CORS });
    }
    if (!env.OPENROUTER_KEY) {
      return new Response(JSON.stringify({ error: "OPENROUTER_KEY не задан (wrangler secret put OPENROUTER_KEY)" }),
        { status: 500, headers: { ...CORS, "Content-Type": "application/json" } });
    }

    const body = await request.text();
    const upstream = await fetch(OPENROUTER, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.OPENROUTER_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": request.headers.get("HTTP-Referer") || "https://synapse.team",
        "X-Title": request.headers.get("X-Title") || "Synapse Food Analyzer",
      },
      body,
    });

    const text = await upstream.text();
    return new Response(text, {
      status: upstream.status,
      headers: { ...CORS, "Content-Type": "application/json" },
    });
  },
};
