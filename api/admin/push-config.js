const { hasAdminSession } = require("./_auth");
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  if (!hasAdminSession(req)) return res.status(401).json({ error: "Please sign in again." });
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed." });
  if (!process.env.VAPID_PUBLIC_KEY) return res.status(503).json({ error: "Push notifications are not configured." });
  return res.status(200).json({ public_key: process.env.VAPID_PUBLIC_KEY });
};
