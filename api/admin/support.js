const { hasAdminSession } = require("./_auth");
const { db, notifyAdmin } = require("../../lib/support");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  if (!hasAdminSession(req)) return res.status(401).json({ error: "Please sign in again." });
  try {
    if (req.method === "GET") {
      const r = await db("support_conversations?select=id,visitor_name,visitor_email,status,created_at,updated_at&order=updated_at.desc&limit=100");
      if (!r.ok) return res.status(502).json({ error: "Could not load support conversations." });
      const conversations = await r.json();
      const ids = conversations.map(x => x.id);
      let messages = [];
      if (ids.length) {
        const m = await db("support_messages?conversation_id=in.(" + ids.join(",") + ")&select=id,conversation_id,sender,message,created_at&order=created_at.asc");
        if (!m.ok) return res.status(502).json({ error: "Could not load support messages." });
        messages = await m.json();
      }
      return res.status(200).json({ conversations, messages });
    }
    if (req.method === "POST") {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const id = String(body.conversation_id || "");
      const message = String(body.message || "").trim();
      if (!UUID.test(id)) return res.status(400).json({ error: "Invalid conversation." });
      if (!message || message.length > 2000) return res.status(400).json({ error: "Reply must be between 1 and 2,000 characters." });
      const check = await db("support_conversations?id=eq." + id + "&select=id,status");
      const rows = check.ok ? await check.json() : [];
      if (!rows.length || rows[0].status !== "open") return res.status(404).json({ error: "Conversation is closed." });
      const r = await db("support_messages", {
        method: "POST", headers: { "Content-Type": "application/json", Prefer: "return=representation" },
        body: JSON.stringify({ conversation_id: id, sender: "admin", message })
      });
      if (!r.ok) return res.status(502).json({ error: "Could not send reply." });
      await db("support_conversations?id=eq." + id, {
        method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ updated_at: new Date().toISOString() })
      });
      return res.status(201).json({ message: (await r.json())[0] });
    }
    if (req.method === "PATCH") {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const id = String(body.conversation_id || "");
      if (!UUID.test(id) || !["open", "closed"].includes(body.status)) return res.status(400).json({ error: "Invalid conversation update." });
      const r = await db("support_conversations?id=eq." + id, {
        method: "PATCH", headers: { "Content-Type": "application/json", Prefer: "return=minimal" },
        body: JSON.stringify({ status: body.status, updated_at: new Date().toISOString() })
      });
      if (!r.ok) return res.status(502).json({ error: "Could not update conversation." });
      return res.status(200).json({ success: true });
    }
    res.setHeader("Allow", "GET, POST, PATCH");
    return res.status(405).json({ error: "Method not allowed." });
  } catch (error) {
    console.error("Admin support API error:", error);
    return res.status(500).json({ error: "Support request failed." });
  }
};
