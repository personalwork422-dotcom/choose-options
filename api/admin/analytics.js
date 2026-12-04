const { hasAdminSession } = require("./_auth");
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed." });
  if (!hasAdminSession(req)) return res.status(401).json({ error: "Please sign in again." });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(503).json({ error: "Analytics database is not configured." });
  }
  try {
    const base = process.env.SUPABASE_URL.replace(/\/$/, "");
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    const url = base + "/rest/v1/website_visits?select=id,visitor_id,session_id,page_path,referrer,source,device_type,country,city,visited_at&visited_at=gte." + encodeURIComponent(since) + "&order=visited_at.desc&limit=5000";
    const response = await fetch(url, {
      headers: {
        apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY
      }
    });
    if (!response.ok) {
      console.error("Admin analytics query failed:", response.status, (await response.text()).slice(0, 300));
      return res.status(502).json({ error: "Could not load website analytics." });
    }
    return res.status(200).json({ visits: await response.json(), period_days: 30 });
  } catch (error) {
    console.error("Admin analytics handler failed:", error);
    return res.status(500).json({ error: "Unable to load website analytics." });
  }
};
