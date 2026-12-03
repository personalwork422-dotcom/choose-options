const { db, notifyAdmin } = require("../../lib/support");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) return res.status(503).json({ error: "Support is temporarily unavailable." });
  try {
    if (req.method === "GET") {
      const id = String(req.query.conversation_id || "");
      if (!UUID.test(id)) return res.status(400).json({ error: "Invalid conversation." });
      const check = await db("support_conversations?id=eq." + id + "&select=id,status");
      if (!check.ok || !(await check.json()).length) return res.status(404).json({ error: "Conversation not found." });
      const messages = await db("support_messages?conversation_id=eq." + id + "&select=id,sender,message,created_at&order=created_at.asc&limit=200");
      if (!messages.ok) return res.status(502).json({ error: "Could not load messages." });
      return res.status(200).json({ messages: await messages.json() });
    }
    if (req.method === "POST") {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      if (String(body.website || "").trim()) return res.status(200).json({ success: true });
      const message = String(body.message || "").trim();
      const name = String(body.name || "Website visitor").trim().slice(0, 100);
      const email = String(body.email || "").trim().slice(0, 160);
      let conversationId = String(body.conversation_id || "");
      if (!message || message.length > 2000) return res.status(400).json({ error: "Message must be between 1 and 2,000 characters." });
      if (conversationId && !UUID.test(conversationId)) return res.status(400).json({ error: "Invalid conversation." });
      if (!conversationId) {
        const created = await db("support_conversations", {
          method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=representation" },
          body: JSON.stringify({ visitor_name: name, visitor_email: email, status: "open" })
        });
        if (!created.ok) return res.status(502).json({ error: "Could not start support chat." });
        const rows = await created.json(); conversationId = rows[0].id;
      } else {
        const check = await db("support_conversations?id=eq." + conversationId + "&select=id,status");
        const rows = check.ok ? await check.json() : [];
        if (!rows.length || rows[0].status !== "open") return res.status(404).json({ error: "This support conversation is closed. Start a new chat." });
      }
      const inserted = await db("support_messages", {
        method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=representation" },
        body: JSON.stringify({ conversation_id: conversationId, sender: "visitor", message })
      });
      if (!inserted.ok) return res.status(502).json({ error: "Could not send your message." });
      await db("support_conversations?id=eq." + conversationId, {
        method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ updated_at: new Date().toISOString() })
      });
      try { await notifyAdmin("New live support message", name + ": " + message.slice(0, 120), conversationId); }
      catch (error) { console.error("Support notification error:", error); }
      return res.status(201).json({ conversation_id: conversationId, message: (await inserted.json())[0] });
    }
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed." });
  } catch (error) {
    console.error("Public support API error:", error);
    return res.status(500).json({ error: "Support is temporarily unavailable." });
  }
};
