const { hasAdminSession } = require("./_auth");
const { db } = require("../../lib/support");
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  if (!hasAdminSession(req)) return res.status(401).json({ error: "Please sign in again." });
  if (req.method === "POST") {
    const sub = req.body && req.body.subscription;
    if (!sub || typeof sub.endpoint !== "string" || !sub.keys || typeof sub.keys.p256dh !== "string" || typeof sub.keys.auth !== "string") return res.status(400).json({ error: "Invalid browser subscription." });
    const r = await db("support_push_subscriptions?on_conflict=endpoint", {
      method: "POST", headers: { "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ endpoint: sub.endpoint, subscription: sub })
    });
    if (!r.ok) return res.status(502).json({ error: "Could not save notification subscription." });
    return res.status(200).json({ success: true });
  }
  if (req.method === "DELETE") {
    const endpoint = String(req.body && req.body.endpoint || "");
    if (!endpoint.startsWith("https://")) return res.status(400).json({ error: "Invalid subscription endpoint." });
    const r = await db("support_push_subscriptions?endpoint=eq." + encodeURIComponent(endpoint), { method: "DELETE" });
    if (!r.ok) return res.status(502).json({ error: "Could not remove notification subscription." });
    return res.status(200).json({ success: true });
  }
  res.setHeader("Allow", "POST, DELETE");
  return res.status(405).json({ error: "Method not allowed." });
};
