const { hasAdminSession } = require("./_auth");

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed." });
  if (!hasAdminSession(req)) return res.status(401).json({ error: "Please sign in again." });
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return res.status(503).json({ error: "Database connection is not configured." });
  }
  try {
    const base = process.env.SUPABASE_URL.replace(/\/$/, "");
    const url = base + "/rest/v1/teacher_feature_submissions?select=id,teacher_name,teacher_email,academy_name,student_count,student_market,preferred_language,main_priority,additional_notes,selected_features,submitted_at,created_at&order=submitted_at.desc&limit=500";
    const response = await fetch(url, {
      headers: {
        apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
        Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY
      }
    });
    if (!response.ok) {
      console.error("Admin submissions query failed:", response.status, (await response.text()).slice(0, 400));
      return res.status(502).json({ error: "Could not load submissions." });
    }
    return res.status(200).json({ submissions: await response.json() });
  } catch (error) {
    console.error("Admin submissions handler failed:", error);
    return res.status(500).json({ error: "Something went wrong while loading submissions." });
  }
};
