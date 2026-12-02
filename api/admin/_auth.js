const crypto = require("node:crypto");

const COOKIE_NAME = "sat_admin_session";
const SESSION_SECONDS = 8 * 60 * 60;

function sign(value) {
  return crypto.createHmac("sha256", process.env.ADMIN_SESSION_SECRET).update(value).digest("hex");
}

function readCookie(req) {
  const raw = req.headers.cookie || "";
  const entry = raw.split(";").map((part) => part.trim()).find((part) => part.startsWith(COOKIE_NAME + "="));
  return entry ? decodeURIComponent(entry.slice(COOKIE_NAME.length + 1)) : "";
}

function hasAdminSession(req) {
  if (!process.env.ADMIN_SESSION_SECRET) return false;
  const token = readCookie(req);
  const [expiryText, supplied] = token.split(".");
  const expiry = Number(expiryText);
  if (!expiryText || !supplied || !Number.isFinite(expiry) || expiry < Math.floor(Date.now() / 1000)) return false;
  const expected = sign("admin:" + expiryText);
  const a = Buffer.from(supplied, "hex");
  const b = Buffer.from(expected, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function createSessionCookie(res) {
  const expiry = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
  const token = expiry + "." + sign("admin:" + expiry);
  res.setHeader("Set-Cookie", COOKIE_NAME + "=" + encodeURIComponent(token) + "; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=" + SESSION_SECONDS);
}

function clearSessionCookie(res) {
  res.setHeader("Set-Cookie", COOKIE_NAME + "=; HttpOnly; Secure; SameSite=Strict; Path=/api/admin; Max-Age=0");
}

module.exports = { hasAdminSession, createSessionCookie, clearSessionCookie };
