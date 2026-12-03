const BASE = () => process.env.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/";
function headers(extra = {}) {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return { apikey: key, Authorization: "Bearer " + key, ...extra };
}
async function db(path, options = {}) {
  return fetch(BASE() + path, { ...options, headers: headers(options.headers || {}) });
}
async function notifyAdmin(title, body, conversationId) {
  if (!process.env.VAPID_PUBLIC_KEY || !process.env.VAPID_PRIVATE_KEY || !process.env.VAPID_SUBJECT) return;
  const webpush = require("web-push");
  webpush.setVapidDetails(process.env.VAPID_SUBJECT, process.env.VAPID_PUBLIC_KEY, process.env.VAPID_PRIVATE_KEY);
  const response = await db("support_push_subscriptions?select=id,subscription");
  if (!response.ok) throw new Error("Could not load push subscriptions.");
  const subscriptions = await response.json();
  await Promise.all(subscriptions.map(async row => {
    try {
      await webpush.sendNotification(row.subscription, JSON.stringify({
        title, body, url: "/admin.html?support=" + encodeURIComponent(conversationId)
      }), { TTL: 60 * 60 });
      await db("support_push_subscriptions?id=eq." + row.id, {
        method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ last_used_at: new Date().toISOString() })
      });
    } catch (error) {
      if (error.statusCode === 404 || error.statusCode === 410) {
        await db("support_push_subscriptions?id=eq." + row.id, { method: "DELETE" });
      } else {
        console.error("Support push delivery failed:", error.statusCode || error.message);
      }
    }
  }));
}
module.exports = { db, notifyAdmin };
