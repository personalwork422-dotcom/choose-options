module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed." });
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(503).json({ error: "Payment details are not configured." });
  }
  try {
    const base = process.env.SUPABASE_URL.replace(/\\/$/, "");
    const url = base + "/rest/v1/private_payment_settings?id=eq.true&select=card_number,cardholder_name";
    const response = await fetch(url, {
      headers: {
        apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY
      }
    });
    if (!response.ok) {
      console.error("Public payment details read failed:", response.status);
      return res.status(502).json({ error: "Payment details are temporarily unavailable." });
    }
    const rows = await response.json();
    const row = rows[0] || {};
    if (!row.card_number || !row.cardholder_name) return res.status(404).json({ error: "Payment details have not been configured yet." });
    return res.status(200).json({ card_number: row.card_number, cardholder_name: row.cardholder_name });
  } catch (error) {
    console.error("Public payment details handler failed:", error);
    return res.status(500).json({ error: "Payment details are temporarily unavailable." });
  }
};
