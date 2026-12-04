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
    const url = base + "/rest/v1/teacher_feature_submissions?select=id,visitor_id,teacher_name,teacher_email,academy_name,student_count,student_market,preferred_language,main_priority,additional_notes,selected_features,submitted_at,created_at&order=submitted_at.desc&limit=500";
    const since = new Date(Date.now() - 30 * 86400000).toISOString();
    const visitsUrl = base + "/rest/v1/website_visits?select=id,visitor_id,session_id,page_path,referrer,source,device_type,country,city,visited_at&visited_at=gte." + encodeURIComponent(since) + "&order=visited_at.desc&limit=5000";
    const headers = {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY
    };
    const liveSince = new Date(Date.now() - 90 * 1000).toISOString();
    const liveUrl = base + "/rest/v1/website_live_visitors?select=visitor_id,session_id,page_path,device_type,country,city,first_seen_at,last_seen_at&last_seen_at=gte." + encodeURIComponent(liveSince) + "&order=last_seen_at.desc&limit=200";
    const subscribersUrl = base + "/rest/v1/website_subscribers?select=visitor_id,full_name,email,marketing_opt_in,created_at,updated_at&order=created_at.desc&limit=2000";
    if (req.query && typeof req.query.timeline_session === "string") {
      const sessionId = req.query.timeline_session;
      if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(sessionId)) {
        return res.status(400).json({ error: "Invalid visitor session." });
      }
      const timelineUrl = base + "/rest/v1/website_visitor_events?select=id,event_type,event_label,page_path,created_at&session_id=eq." + encodeURIComponent(sessionId) + "&order=created_at.asc&limit=150";
      const timelineResponse = await fetch(timelineUrl, { headers });
      if (!timelineResponse.ok) {
        console.error("Admin visitor timeline query failed:", timelineResponse.status, (await timelineResponse.text()).slice(0, 300));
        return res.status(502).json({ error: "Could not load visitor timeline." });
      }
      return res.status(200).json({ timeline: await timelineResponse.json() });
    }
    if (req.query && req.query.live_only === "1") {
      const [liveResponse, subscribersResponse] = await Promise.all([fetch(liveUrl, { headers }), fetch(subscribersUrl, { headers })]);
      if (!liveResponse.ok) {
        console.error("Admin live visitor query failed:", liveResponse.status, (await liveResponse.text()).slice(0, 300));
        return res.status(502).json({ error: "Could not load live visitors." });
      }
      if (!subscribersResponse.ok) return res.status(502).json({ error: "Could not load visitor identities." });
      return res.status(200).json({ live_visitors: await liveResponse.json(), subscribers: await subscribersResponse.json() });
    }
    const [response, visitsResponse, liveResponse, subscribersResponse] = await Promise.all([
      fetch(url, { headers }), fetch(visitsUrl, { headers }), fetch(liveUrl, { headers }), fetch(subscribersUrl, { headers })
    ]);
    if (!response.ok) {
      console.error("Admin submissions query failed:", response.status, (await response.text()).slice(0, 400));
      return res.status(502).json({ error: "Could not load submissions." });
    }
    const submissions = await response.json();
    let websiteVisits = [];
    let analyticsError = null;
    if (visitsResponse.ok) websiteVisits = await visitsResponse.json();
    else {
      analyticsError = "Website analytics are not available yet.";
      console.error("Admin analytics query failed:", visitsResponse.status, (await visitsResponse.text()).slice(0, 300));
    }
    let liveVisitors = [];
    let liveVisitorsError = null;
    let subscribers = [];
    if (subscribersResponse.ok) subscribers = await subscribersResponse.json();
    else console.error("Admin subscriber query failed:", subscribersResponse.status, (await subscribersResponse.text()).slice(0, 300));
    if (liveResponse.ok) liveVisitors = await liveResponse.json();
    else {
      liveVisitorsError = "Live visitor data is temporarily unavailable.";
      console.error("Admin live visitor query failed:", liveResponse.status, (await liveResponse.text()).slice(0, 300));
    }
    return res.status(200).json({
      submissions,
      website_visits: websiteVisits,
      analytics_error: analyticsError,
      live_visitors: liveVisitors,
      live_visitors_error: liveVisitorsError,
      subscribers
    });
  } catch (error) {
    console.error("Admin submissions handler failed:", error);
    return res.status(500).json({ error: "Something went wrong while loading submissions." });
  }
};
