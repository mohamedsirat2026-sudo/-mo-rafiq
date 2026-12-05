// MO RAFIQ secure Quran Foundation proxy for Vercel Node.js serverless functions.
// Keep QF_CLIENT_SECRET on the server only. Never expose it in index.html or config.js.
let tokenCache = { value: null, expiresAt: 0 };

function send(res, status, body) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  return res.end(JSON.stringify(body));
}

function validNumber(value, min, max) {
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

function allowOrigin(req, res) {
  const origin = req.headers.origin || "";
  const allowed = process.env.APP_ORIGIN || "";
  // Browser-origin requests are accepted only from the configured app origin.
  // Requests without an Origin header remain available for server-side diagnostics.
  if (origin && (!allowed || origin !== allowed)) return false;
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", allowed);
    res.setHeader("Vary", "Origin");
  }
  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  return true;
}

async function getAccessToken() {
  if (tokenCache.value && Date.now() < tokenCache.expiresAt - 60000) return tokenCache.value;
  const clientId = process.env.QF_CLIENT_ID;
  const clientSecret = process.env.QF_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("QURAN_API_NOT_CONFIGURED");
  const authUrl = process.env.QF_AUTH_URL || "https://oauth2.quran.foundation/oauth2/token";
  const scope = process.env.QF_SCOPE || "content";
  const basic = Buffer.from(clientId + ":" + clientSecret).toString("base64");
  const response = await fetch(authUrl, {
    method: "POST",
    headers: {
      Authorization: "Basic " + basic,
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json"
    },
    body: new URLSearchParams({ grant_type: "client_credentials", scope })
  });
  if (!response.ok) throw new Error("QURAN_AUTH_FAILED_" + response.status);
  const data = await response.json();
  if (!data.access_token) throw new Error("QURAN_AUTH_TOKEN_MISSING");
  tokenCache = {
    value: data.access_token,
    expiresAt: Date.now() + Math.max(60, Number(data.expires_in) || 3600) * 1000
  };
  return tokenCache.value;
}

module.exports = async function handler(req, res) {
  if (!allowOrigin(req, res)) return send(res, 403, { error: "ORIGIN_NOT_ALLOWED" });
  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "GET") return send(res, 405, { error: "METHOD_NOT_ALLOWED" });

  const resource = String(req.query.resource || "");
  const lang = String(req.query.language || "ar").slice(0, 8);
  let path = "";

  if (resource === "chapters") {
    path = "/chapters?language=" + encodeURIComponent(lang);
  } else if (resource === "verses") {
    const chapter = validNumber(req.query.chapter, 1, 114);
    const page = validNumber(req.query.page || 1, 1, 1000);
    if (!chapter || !page) return send(res, 400, { error: "INVALID_CHAPTER_OR_PAGE" });
    const perPage = validNumber(req.query.per_page || 50, 1, 50);
    const words = req.query.words === "true" ? "true" : "false";
    path = "/verses/by_chapter/" + chapter + "?language=" + encodeURIComponent(lang) +
      "&page=" + page + "&per_page=" + (perPage || 50) + "&words=" + words + "&fields=text_uthmani,verse_key,verse_number";
  } else if (resource === "reciters") {
    path = "/resources/chapter_reciters";
  } else if (resource === "chapter-audio") {
    const reciter = validNumber(req.query.reciter, 1, 100000);
    const chapter = validNumber(req.query.chapter, 1, 114);
    if (!reciter || !chapter) return send(res, 400, { error: "INVALID_RECITER_OR_CHAPTER" });
    path = "/chapter_recitations/" + reciter + "/" + chapter +
      (req.query.segments === "true" ? "?segments=true" : "");
  } else {
    return send(res, 400, { error: "UNKNOWN_RESOURCE", allowed: ["chapters", "verses", "reciters", "chapter-audio"] });
  }

  try {
    const token = await getAccessToken();
    const base = process.env.QF_API_BASE || "https://apis.quran.foundation/content/api/v4";
    const upstream = await fetch(base + path, {
      headers: {
        "x-auth-token": token,
        "x-client-id": process.env.QF_CLIENT_ID,
        Accept: "application/json"
      }
    });
    const body = await upstream.text();
    res.setHeader("Cache-Control", resource === "verses" || resource === "chapters" ? "public, s-maxage=300, stale-while-revalidate=600" : "public, s-maxage=120");
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.status(upstream.status).send(body);
  } catch (error) {
    const message = String(error && error.message || error);
    const status = message === "QURAN_API_NOT_CONFIGURED" ? 503 : 502;
    return send(res, status, { error: status === 503 ? "QURAN_API_NOT_CONFIGURED" : "QURAN_UPSTREAM_UNAVAILABLE" });
  }
};
