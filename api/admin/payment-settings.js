const { hasAdminSession } = require("./_auth");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  if (!hasAdminSession(req)) return res.status(401).json({ error: "Please sign in again." });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(503).json({ error: "Database connection is not configured." });
  }
  const base = process.env.SUPABASE_URL.replace(/\/$/, "");
  const url = base + "/rest/v1/private_payment_settings?id=eq.true&select=card_number,cardholder_name,updated_at";
  try {
    if (req.method === "GET") {
      const response = await fetch(url, { headers: { apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY } });
      if (!response.ok) {
        console.error("Payment settings read failed:", response.status, (await response.text()).slice(0, 300));
        return res.status(502).json({ error: "Could not load payment settings." });
      }
      const rows = await response.json();
      const row = rows[0] || {};
      return res.status(200).json({ card_number: row.card_number || "", cardholder_name: row.cardholder_name || "", updated_at: row.updated_at || null });
    }
    if (req.method === "PUT") {
      const body = req.body && typeof req.body === "object" ? req.body : {};
      const cardNumber = String(body.card_number || "").replace(/\s+/g, "");
      const cardholderName = String(body.cardholder_name || "").trim();
      if (!/^\d{16}$/.test(cardNumber)) return res.status(400).json({ error: "Enter a valid 16-digit card number." });
      if (!cardholderName || cardholderName.length > 100) return res.status(400).json({ error: "Enter the cardholder name (up to 100 characters)." });
      const response = await fetch(url, {
        method: "PATCH",
        headers: {
          apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY,
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify({ card_number: cardNumber, cardholder_name: cardholderName, updated_at: new Date().toISOString() })
      });
      if (!response.ok) {
        console.error("Payment settings update failed:", response.status, (await response.text()).slice(0, 300));
        return res.status(502).json({ error: "Could not save payment settings." });
      }
      return res.status(200).json({ success: true });
    }
    res.setHeader("Allow", "GET, PUT");
    return res.status(405).json({ error: "Method not allowed." });
  } catch (error) {
    console.error("Payment settings handler failed:", error);
    return res.status(500).json({ error: "Something went wrong while updating payment settings." });
  }
};
