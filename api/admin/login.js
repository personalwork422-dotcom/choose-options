const crypto = require("node:crypto");
const { createSessionCookie } = require("./_auth");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });
  if (!process.env.ADMIN_PASSWORD || !process.env.ADMIN_SESSION_SECRET) {
    return res.status(503).json({ error: "Admin access is not configured yet." });
  }
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const expected = Buffer.from(process.env.ADMIN_PASSWORD);
  const supplied = Buffer.from(password);
  const valid = expected.length === supplied.length && crypto.timingSafeEqual(expected, supplied);
  if (!valid) return res.status(401).json({ error: "Incorrect password. Try again." });
  createSessionCookie(res);
  return res.status(200).json({ ok: true });
};
