const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
function clean(value, max) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
function decodeHeader(value) {
  try { return decodeURIComponent(value || "").slice(0, 100); }
  catch { return ""; }
}
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(503).json({ error: "Analytics is not configured." });
  }
  const body = req.body && typeof req.body === "object" ? req.body : {};
  const visitorId = clean(body.visitor_id, 36);
  const sessionId = clean(body.session_id, 36);
  if (!uuidPattern.test(visitorId) || !uuidPattern.test(sessionId)) {
    return res.status(400).json({ error: "Invalid visitor identifiers." });
  }
  const pagePath = clean(body.page_path, 300);
  if (!pagePath.startsWith("/") || pagePath.startsWith("/api/") || pagePath.startsWith("/admin")) {
    return res.status(400).json({ error: "Invalid page path." });
  }
  let referrer = null;
  const rawReferrer = clean(body.referrer, 1000);
  if (rawReferrer) {
    try {
      const parsed = new URL(rawReferrer);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") referrer = parsed.origin;
    } catch {}
  }
  const device = clean(body.device_type, 12);
  const deviceType = ["mobile", "tablet", "desktop"].includes(device) ? device : "unknown";
  const source = clean(body.source, 100).replace(/[^a-zA-Z0-9 ._:-]/g, "");
  const country = clean(req.headers["x-vercel-ip-country"], 2).toUpperCase() || null;
  const city = decodeHeader(req.headers["x-vercel-ip-city"]) || null;
  const row = {
    visitor_id: visitorId,
    session_id: sessionId,
    page_path: pagePath,
    referrer,
    source: source || (referrer ? new URL(referrer).hostname : "Direct"),
    device_type: deviceType,
    country,
    city
  };
  try {
    const base = process.env.SUPABASE_URL.replace(/\/$/, "");
    const response = await fetch(base + "/rest/v1/website_visits", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY,
        Prefer: "return=minimal"
      },
      body: JSON.stringify(row)
    });
    if (!response.ok) {
      console.error("Visitor analytics insert failed:", response.status, (await response.text()).slice(0, 300));
      return res.status(502).json({ error: "Could not record this visit." });
    }
    return res.status(204).end();
  } catch (error) {
    console.error("Visitor analytics handler failed:", error);
    return res.status(500).json({ error: "Analytics request failed." });
  }
};
