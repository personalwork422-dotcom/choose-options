const EMAILJS_SERVICE_ID = "service_ay8hbcq";
const EMAILJS_PUBLIC_KEY = "O-ag9lcwAW1sV0CB1";
const EMAILJS_ADMIN_TEMPLATE_ID = "template_ac71vbt";
const EMAILJS_TEACHER_TEMPLATE_ID = "template_4h237f8";

const sendEmailJsTemplate = async ({ templateId, templateParams }) => {
  const response = await fetch("https://api.emailjs.com/api/v1.0/email/send", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      service_id: EMAILJS_SERVICE_ID,
      template_id: templateId,
      user_id: EMAILJS_PUBLIC_KEY,
      accessToken: process.env.EMAILJS_PRIVATE_KEY,
      template_params: templateParams
    })
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error("EmailJS send failed: " + response.status + " " + detail.slice(0, 400));
  }

  return { ok: true };
};

const required = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"];

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });

  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) return res.status(503).json({ error: "Submission service is not configured yet. Please contact the site owner." });

  const body = typeof req.body === "object" && req.body !== null ? req.body : {};
  if (body.event_type === "visitor_registration") {
    const validUuid = (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
    const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ").slice(0, 120) : "";
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase().slice(0, 254) : "";
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!validUuid(body.visitor_id) || !name || !emailPattern.test(email)) return res.status(400).json({ error: "Please enter your name and a valid email address." });
    try {
      const base = process.env.SUPABASE_URL.replace(/\/+$/, "");
      const response = await fetch(base + "/rest/v1/website_subscribers?on_conflict=visitor_id", {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY, Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ visitor_id: body.visitor_id, full_name: name, email, marketing_opt_in: body.marketing_opt_in === true, updated_at: new Date().toISOString() })
      });
      if (!response.ok) {
        console.error("Visitor registration insert failed:", response.status, (await response.text()).slice(0, 300));
        return res.status(502).json({ error: "We couldn't save your details. Please try again." });
      }
      return res.status(200).json({ ok: true });
    } catch (error) {
      console.error("Visitor registration handler failed:", error);
      return res.status(500).json({ error: "Registration request failed." });
    }
  }

  if (body.event_type === "activity") {
    const validUuid = (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
    const allowedTypes = ["click", "form_start", "form_submit", "scroll"];
    const pagePath = typeof body.page_path === "string" ? body.page_path.trim().slice(0, 300) : "";
    const label = typeof body.event_label === "string" ? body.event_label.trim().replace(/\s+/g, " ").slice(0, 100) : "";
    if (!validUuid(body.visitor_id) || !validUuid(body.session_id) || !allowedTypes.includes(body.activity_type) || !pagePath.startsWith("/") || pagePath.startsWith("/admin") || pagePath.startsWith("/api/") || !label) {
      return res.status(400).json({ error: "Invalid activity event." });
    }
    try {
      const base = process.env.SUPABASE_URL.replace(/\/+$/, "");
      const response = await fetch(base + "/rest/v1/website_visitor_events", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY,
          Prefer: "return=minimal"
        },
        body: JSON.stringify({ visitor_id: body.visitor_id, session_id: body.session_id, event_type: body.activity_type, event_label: label, page_path: pagePath })
      });
      if (!response.ok) {
        console.error("Visitor activity insert failed:", response.status, (await response.text()).slice(0, 300));
        return res.status(502).json({ error: "Could not record visitor activity." });
      }
      return res.status(200).json({ ok: true });
    } catch (error) {
      console.error("Visitor activity handler failed:", error);
      return res.status(500).json({ error: "Activity request failed." });
    }
  }
  if (body.event_type === "presence") {
    const validUuid = (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
    const pagePath = typeof body.page_path === "string" ? body.page_path.trim().slice(0, 300) : "";
    if (!validUuid(body.visitor_id) || !validUuid(body.session_id) || !pagePath.startsWith("/") || pagePath.startsWith("/admin") || pagePath.startsWith("/api/")) {
      return res.status(400).json({ error: "Invalid presence event." });
    }
    const device = ["mobile", "tablet", "desktop"].includes(body.device_type) ? body.device_type : "unknown";
    let city = "";
    try { city = decodeURIComponent(String(req.headers["x-vercel-ip-city"] || "")).slice(0, 100); } catch {}
    const presence = {
      session_id: body.session_id,
      visitor_id: body.visitor_id,
      page_path: pagePath,
      device_type: device,
      country: typeof req.headers["x-vercel-ip-country"] === "string" ? req.headers["x-vercel-ip-country"].slice(0, 2).toUpperCase() : null,
      city: city || null,
      last_seen_at: new Date().toISOString()
    };
    try {
      const base = process.env.SUPABASE_URL.replace(/\/+$/, "");
      const response = await fetch(base + "/rest/v1/website_live_visitors?on_conflict=session_id", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY,
          Prefer: "resolution=merge-duplicates,return=minimal"
        },
        body: JSON.stringify(presence)
      });
      if (!response.ok) {
        console.error("Live visitor heartbeat failed:", response.status, (await response.text()).slice(0, 300));
        return res.status(502).json({ error: "Could not update live visitor status." });
      }
      return res.status(200).json({ ok: true });
    } catch (error) {
      console.error("Live visitor heartbeat handler failed:", error);
      return res.status(500).json({ error: "Presence request failed." });
    }
  }
  if (body.event_type === "page_view") {
    const validUuid = (value) => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
    const pagePath = typeof body.page_path === "string" ? body.page_path.trim().slice(0, 300) : "";
    if (!validUuid(body.visitor_id) || !validUuid(body.session_id) || !pagePath.startsWith("/") || pagePath.startsWith("/admin") || pagePath.startsWith("/api/")) {
      return res.status(400).json({ error: "Invalid analytics event." });
    }
    let referrer = null;
    try {
      const parsed = new URL(String(body.referrer || ""));
      if (parsed.protocol === "https:" || parsed.protocol === "http:") referrer = parsed.origin;
    } catch {}
    const device = ["mobile", "tablet", "desktop"].includes(body.device_type) ? body.device_type : "unknown";
    const source = typeof body.source === "string" ? body.source.trim().slice(0, 100).replace(/[^a-zA-Z0-9 ._:-]/g, "") : "";
    let city = "";
    try { city = decodeURIComponent(String(req.headers["x-vercel-ip-city"] || "")).slice(0, 100); } catch {}
    const visit = {
      visitor_id: body.visitor_id,
      session_id: body.session_id,
      page_path: pagePath,
      referrer,
      source: source || (referrer ? new URL(referrer).hostname : "Direct"),
      device_type: device,
      country: typeof req.headers["x-vercel-ip-country"] === "string" ? req.headers["x-vercel-ip-country"].slice(0, 2).toUpperCase() : null,
      city: city || null
    };
    try {
      const base = process.env.SUPABASE_URL.replace(/\/+$/, "");
      const response = await fetch(base + "/rest/v1/website_visits", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
          Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY,
          Prefer: "return=minimal"
        },
        body: JSON.stringify(visit)
      });
      if (!response.ok) {
        console.error("Visitor analytics insert failed:", response.status, (await response.text()).slice(0, 300));
        return res.status(502).json({ error: "Could not record this visit." });
      }
      const eventResponse = await fetch(base + "/rest/v1/website_visitor_events", {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: process.env.SUPABASE_SERVICE_ROLE_KEY, Authorization: "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY, Prefer: "return=minimal" },
        body: JSON.stringify({ visitor_id: body.visitor_id, session_id: body.session_id, event_type: "page_view", event_label: "Viewed " + pagePath, page_path: pagePath })
      });
      if (!eventResponse.ok) console.error("Page-view timeline event failed:", eventResponse.status, (await eventResponse.text()).slice(0, 300));
      return res.status(200).json({ ok: true });
    } catch (error) {
      console.error("Visitor analytics handler failed:", error);
      return res.status(500).json({ error: "Analytics request failed." });
    }
  }
  const teacher = typeof body.teacher === "string" ? body.teacher.trim().slice(0, 120) : "";
  const email = typeof body.email === "string" ? body.email.trim().slice(0, 254) : "";
  const rawSelected = Array.isArray(body.selected_features) ? body.selected_features : [];
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!teacher || !emailPattern.test(email)) return res.status(400).json({ error: "Please provide your name and a valid email address." });
  if (rawSelected.length > 150) {
    return res.status(400).json({ error: "Too many selected features. Please reduce your selections and try again." });
  }

  // Normalize feature records from current and older clients.
  // Older drafts may store the category as group instead of category.
  const selected = rawSelected
    .filter((item) => item && typeof item.name === "string" && item.name.trim())
    .map((item) => ({
      name: item.name.trim().slice(0, 180),
      category: (typeof item.category === "string" && item.category.trim()
        ? item.category
        : typeof item.group === "string" && item.group.trim()
          ? item.group
          : "General").trim().slice(0, 120)
    }));

  const submission = {
    teacher_name: teacher,
    visitor_id: typeof body.visitor_id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(body.visitor_id) ? body.visitor_id : null,
    teacher_email: email,
    academy_name: typeof body.academy === "string" ? body.academy.slice(0, 160) : null,
    student_count: typeof body.students === "string" ? body.students.slice(0, 40) : null,
    student_market: typeof body.market === "string" ? body.market.slice(0, 80) : null,
    preferred_language: typeof body.language === "string" ? body.language.slice(0, 40) : null,
    main_priority: typeof body.priority === "string" ? body.priority.slice(0, 180) : null,
    additional_notes: typeof body.notes === "string" ? body.notes.slice(0, 5000) : null,
    selected_features: selected,
    submitted_at: new Date().toISOString()
  };

  try {
    const base = process.env.SUPABASE_URL.replace(/\/$/, "");
    const dbResponse = await fetch(base + "/rest/v1/teacher_feature_submissions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "apikey": process.env.SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": "Bearer " + process.env.SUPABASE_SERVICE_ROLE_KEY,
        "Prefer": "return=minimal"
      },
      body: JSON.stringify(submission)
    });

    if (!dbResponse.ok) {
      const detail = await dbResponse.text();
      console.error("Supabase insert failed:", dbResponse.status, detail.slice(0, 500));
      return res.status(502).json({ error: "We couldn't save your brief. Please try again in a moment." });
    }

    const safe = (value) => String(value || "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
    const emailConfigured = Boolean(process.env.TEACHER_NOTIFICATION_EMAIL);
    let emailSent = false;
    const featureLines = selected.length
      ? selected.map((item) => "• " + item.category + ": " + item.name).join("\n")
      : "No specific features selected.";

    if (emailConfigured) {
      const text = [
        "A new SAT platform feature brief has been submitted.",
        "",
        "Teacher: " + teacher,
        "Email: " + email,
        "Academy: " + (submission.academy_name || "Not provided"),
        "Student count: " + (submission.student_count || "Not provided"),
        "Market: " + (submission.student_market || "Not provided"),
        "Preferred language: " + (submission.preferred_language || "Not provided"),
        "Main priority: " + (submission.main_priority || "Not provided"),
        "",
        "SELECTED FEATURES (" + selected.length + ")",
        featureLines,
        "",
        "ADDITIONAL NOTES",
        submission.additional_notes || "None",
        "",
        "Submitted: " + submission.submitted_at
      ].join("\n");

      const detailRows = [
        ["Academy", submission.academy_name],
        ["Student count", submission.student_count],
        ["Market", submission.student_market],
        ["Language", submission.preferred_language],
        ["Main priority", submission.main_priority]
      ].map(([label, value]) =>
        '<tr><td style="padding:10px 8px;border-bottom:1px solid #e5e3dc;color:#697067;width:38%">' +
        safe(label) +
        '</td><td style="padding:10px 8px;border-bottom:1px solid #e5e3dc;font-weight:600">' +
        safe(value || "Not provided") +
        "</td></tr>"
      ).join("");

      const featureItems = selected.map((item) =>
        '<li style="margin:0 0 11px;font-size:13px"><strong>' +
        safe(item.name) +
        '</strong><br><span style="font-size:11px;color:#697067">' +
        safe(item.category) +
        "</span></li>"
      ).join("");

      const briefForChat = [
        "Analyze this SAT Academy teacher feature brief. Summarize priorities, identify requirements and dependencies, and recommend a phased implementation plan.",
        "",
        "Teacher: " + teacher,
        "Email: " + email,
        "Academy: " + (submission.academy_name || "Not provided"),
        "Student count: " + (submission.student_count || "Not provided"),
        "Market: " + (submission.student_market || "Not provided"),
        "Preferred language: " + (submission.preferred_language || "Not provided"),
        "Main priority: " + (submission.main_priority || "Not provided"),
        "",
        "Selected features:",
        featureLines,
        "",
        "Additional notes: " + (submission.additional_notes || "None")
      ].join("\n");
      const chatUrl = "https://chatgpt.com/?q=" + encodeURIComponent(briefForChat);
      const adminUrl = "https://sat-academy-platform-brief.vercel.app/admin.html";

      const emailHtml = [
        '<div style="margin:0;background:#f5f3ed;padding:28px 12px;font-family:Arial,sans-serif;color:#20251f;line-height:1.6">',
        '<div style="max-width:680px;margin:0 auto;background:#fffefa;border:1px solid #dfded5">',
        '<div style="padding:25px 28px;border-bottom:1px solid #dfded5">',
        '<p style="font-size:10px;letter-spacing:2px;color:#557b6d;font-weight:bold;margin:0 0 12px">SAT ACADEMY · PLATFORM BRIEF</p>',
        '<h1 style="font-family:Georgia,serif;font-size:30px;font-weight:normal;line-height:1.15;margin:0 0 8px">Beshoy, you&apos;ve got a new project.</h1>',
        '<p style="font-size:13px;color:#697067;margin:0">A new set of platform requirements is ready for review.</p></div>',
        '<div style="padding:24px 28px">',
        '<div style="background:#f3f1ec;padding:16px 18px;margin-bottom:22px">',
        '<p style="font-size:17px;font-weight:bold;margin:0 0 3px">' + safe(teacher) + '</p>',
        '<a style="font-size:12px;color:#557b6d" href="mailto:' + safe(email) + '">' + safe(email) + "</a></div>",
        '<h2 style="font-family:Georgia,serif;font-size:20px;font-weight:normal;margin:0 0 10px">Teacher details</h2>',
        '<table role="presentation" style="border-collapse:collapse;width:100%;font-size:13px">' + detailRows + "</table>",
        '<div style="margin-top:24px"><h2 style="font-family:Georgia,serif;font-size:20px;font-weight:normal;margin:0 0 12px">Selected features <span style="font-family:Arial,sans-serif;font-size:12px;color:#557b6d">· ' + selected.length + "</span></h2>",
        '<ul style="padding-left:20px;margin:0">' + (featureItems || "<li>No features selected</li>") + "</ul></div>",
        '<div style="margin-top:24px;padding:16px;background:#f3f1ec">',
        '<h2 style="font-family:Georgia,serif;font-size:18px;font-weight:normal;margin:0 0 6px">Additional notes</h2>',
        '<p style="font-size:13px;white-space:pre-wrap;margin:0">' + safe(submission.additional_notes || "None") + "</p></div>",
        '<div style="padding:24px 0 8px">',
        '<a href="' + adminUrl + '" style="display:inline-block;background:#17394b;color:#ffffff;text-decoration:none;font-size:12px;font-weight:bold;padding:12px 17px;margin:0 7px 8px 0">Open admin report ↗</a>',
        '<a href="' + safe(chatUrl) + '" style="display:inline-block;border:1px solid #c9cec7;color:#17394b;text-decoration:none;font-size:12px;font-weight:bold;padding:11px 16px;margin:0 0 8px">Send to ChatGPT ↗</a>',
        '<p style="font-size:11px;color:#697067;margin:8px 0 0">For copying the complete brief, open the password-protected admin report.</p></div>',
        '<p style="font-size:10px;color:#858b82;border-top:1px solid #dfded5;padding-top:15px;margin:16px 0 0">Submitted ' + safe(submission.submitted_at) + " · SAT ACADEMY</p>",
        "</div></div></div>"
      ].join("");

      try {
        await sendEmailJsTemplate({
          templateId: EMAILJS_ADMIN_TEMPLATE_ID,
          templateParams: {
            to_email: process.env.TEACHER_NOTIFICATION_EMAIL,
            email_subject: "New SAT Academy project · " + (submission.academy_name || teacher),
            reply_to: email,
            teacher,
            email,
            academy: submission.academy_name || "Not provided",
            students: submission.student_count || "Not provided",
            market: submission.student_market || "Not provided",
            language: submission.preferred_language || "Not provided",
            priority: submission.main_priority || "Not provided",
            selected_features: featureLines,
            notes: submission.additional_notes || "None",
            submitted_at: submission.submitted_at,
            admin_url: adminUrl,
            chat_url: chatUrl,
            email_html: emailHtml
          }
        });
        emailSent = true;
      } catch (mailError) {
        console.error("Admin notification email failed:", mailError);
      }
    }

    let clientConfirmationSent = false;
    if (emailConfigured) {
      const clientName = safe(teacher);
      const clientHtml = [
        '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0"><meta http-equiv="X-UA-Compatible" content="IE=edge"><title>Your SAT Academy project is confirmed</title></head>',
        '<body style="margin:0;padding:0;background-color:#f5f3ed;font-family:Arial,Helvetica,sans-serif;color:#20251f">',
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f5f3ed"><tr><td align="center" style="padding:30px 14px">',
        '<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background-color:#fffefa;border:1px solid #dfded5">',
        '<tr><td bgcolor="#17394b" style="padding:28px 30px 25px;background-color:#17394b">',
        '<p style="margin:0 0 18px;font-size:10px;line-height:1.4;letter-spacing:2px;color:#d8e5dc;font-weight:bold">SAT ACADEMY&nbsp;&nbsp; / &nbsp;&nbsp;PROJECT CONFIRMATION</p>',
        '<p style="margin:0 0 8px;font-family:Georgia,serif;font-size:34px;line-height:1.12;color:#fffefa;font-weight:normal">A great thing<br>is taking shape.</p>',
        '<p style="margin:12px 0 0;font-size:13px;line-height:1.7;color:#e2e9e3">Your website brief has been received. Thank you for trusting us with your academy.</p>',
        '</td></tr>',
        '<tr><td style="padding:30px">',
        '<p style="margin:0 0 8px;font-size:13px;line-height:1.6">Hello <strong>' + clientName + '</strong>,</p>',
        '<p style="margin:0 0 22px;font-size:13px;line-height:1.75;color:#596158">This is a confirmation that we have successfully received your website requirements. Your project is now recorded with our team, and we will use the details you shared as the starting point for planning and development.</p>',
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f0efe9" style="background-color:#f0efe9;border:1px solid #dfded5"><tr><td style="padding:20px 20px 8px">',
        '<p style="margin:0 0 7px;font-size:10px;line-height:1.4;letter-spacing:1.6px;color:#557b6d;font-weight:bold">YOUR TARGET DELIVERY DATE</p>',
        '<p style="margin:0;font-family:Georgia,serif;font-size:30px;line-height:1.2;color:#17394b">1 February 2027</p>',
        '<p style="margin:8px 0 12px;font-size:12px;line-height:1.6;color:#697067">Your website is scheduled to be fully ready by this date.</p>',
        '</td></tr><tr><td style="padding:0 20px 18px">',
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td height="3" bgcolor="#557b6d" style="height:3px;background-color:#557b6d;font-size:0;line-height:0">&nbsp;</td></tr></table>',
        '</td></tr></table>',
        '<p style="margin:23px 0 8px;font-family:Georgia,serif;font-size:20px;line-height:1.3;color:#20251f">What happens next?</p>',
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">',
        '<tr><td valign="top" width="30" style="padding:9px 0;color:#557b6d;font-size:12px;font-weight:bold">01</td><td style="padding:9px 0;border-bottom:1px solid #e8e6df;font-size:12px;line-height:1.65;color:#596158"><strong style="color:#20251f">Requirements review</strong><br>We review your selections and clarify any details needed.</td></tr>',
        '<tr><td valign="top" width="30" style="padding:9px 0;color:#557b6d;font-size:12px;font-weight:bold">02</td><td style="padding:9px 0;border-bottom:1px solid #e8e6df;font-size:12px;line-height:1.65;color:#596158"><strong style="color:#20251f">Project planning</strong><br>We organize the scope, priorities, and implementation plan.</td></tr>',
        '<tr><td valign="top" width="30" style="padding:9px 0;color:#557b6d;font-size:12px;font-weight:bold">03</td><td style="padding:9px 0;font-size:12px;line-height:1.65;color:#596158"><strong style="color:#20251f">Design and development</strong><br>We work toward your confirmed delivery date and keep you informed as the project progresses.</td></tr>',
        '</table>',
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#f0efe9" style="margin-top:24px;background-color:#f0efe9;border:1px solid #dfded5"><tr><td style="padding:21px 20px">',
        '<p style="margin:0 0 8px;font-size:10px;letter-spacing:1.6px;color:#557b6d;font-weight:bold">FIRST INSTALLMENT · REQUIRED TO BEGIN</p>',
        '<p style="margin:0 0 5px;font-family:Georgia,serif;font-size:32px;line-height:1.2;color:#17394b">EGP 32,500</p>',
        '<p style="margin:0 0 16px;font-size:12px;line-height:1.6;color:#596158">Total project cost: <strong>EGP 65,000</strong>. The first installment is 50% of the total project cost.</p>',
        '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="font-size:12px;line-height:1.7;color:#596158"><tr><td style="padding:7px 0;border-top:1px solid #dfded5">First installment · 50%</td><td align="right" style="padding:7px 0;border-top:1px solid #dfded5;font-weight:bold;color:#20251f">EGP 32,500</td></tr><tr><td style="padding:7px 0;border-top:1px solid #dfded5">Second installment · 30%</td><td align="right" style="padding:7px 0;border-top:1px solid #dfded5;font-weight:bold;color:#20251f">EGP 19,500</td></tr><tr><td style="padding:7px 0;border-top:1px solid #dfded5">Final installment · 20%</td><td align="right" style="padding:7px 0;border-top:1px solid #dfded5;font-weight:bold;color:#20251f">EGP 13,000</td></tr></table>',
        '<p style="margin:15px 0 0;font-size:12px;line-height:1.7;color:#596158">Please arrange the first installment of <strong style="color:#17394b">EGP 32,500</strong> to confirm the project and allow us to begin. Our team will share the payment details and confirm your payment with you.</p>',
        '</td></tr></table>',
        '<p style="margin:22px 0 0;font-size:12px;line-height:1.75;color:#697067">You do not need to submit the form again. If we need anything else, our team will contact you using this email address.</p>',
        '<p style="margin:24px 0 0;font-family:Georgia,serif;font-size:18px;line-height:1.4;color:#20251f">Here is to building something exceptional.</p>',
        '<p style="margin:5px 0 0;font-size:11px;line-height:1.6;color:#697067">The SAT Academy team</p>',
        '</td></tr>',
        '<tr><td bgcolor="#f3f1ec" style="padding:17px 30px;background-color:#f3f1ec;border-top:1px solid #dfded5"><p style="margin:0;font-size:10px;line-height:1.6;color:#858b82">This is an automatic project confirmation sent because you submitted a website brief. Please reply to this email if you have any questions.</p></td></tr>',
        '</table></td></tr></table></body></html>'
      ].join("");
      const clientText = [
        "Hello " + teacher + ",",
        "",
        "Thank you for submitting your SAT Academy website brief. We have successfully received your requirements.",
        "",
        "TARGET DELIVERY DATE: 1 February 2027",
        "Your website is scheduled to be fully ready by this date.",
        "",
        "PROJECT COST AND PAYMENT PLAN",
        "Total project cost: EGP 65,000",
        "First installment (50%): EGP 32,500 — required to confirm the project and begin work.",
        "Second installment (30%): EGP 19,500",
        "Final installment (20%): EGP 13,000",
        "Please arrange the first installment. Our team will share the payment details and confirm your payment with you.",
        "",
        "What happens next:",
        "1. Requirements review — we review your selections and clarify any details needed.",
        "2. Project planning — we organize the scope, priorities, and implementation plan.",
        "3. Design and development — we work toward your delivery date and keep you informed.",
        "",
        "You do not need to submit the form again. If we need anything else, our team will contact you.",
        "",
        "Here is to building something exceptional.",
        "The SAT Academy team"
      ].join("\n");
      try {
        await sendEmailJsTemplate({
          templateId: EMAILJS_TEACHER_TEMPLATE_ID,
          templateParams: {
            to_email: email,
            client_subject: "We received your SAT Academy brief, " + teacher,
            reply_to: process.env.TEACHER_NOTIFICATION_EMAIL,
            teacher,
            academy: submission.academy_name || "Your SAT Academy",
            students: submission.student_count || "Not specified",
            market: submission.student_market || "Not specified",
            language: submission.preferred_language || "Not specified",
            priority: submission.main_priority || "Not specified",
            selected_features: featureLines,
            notes: submission.additional_notes || "None",
            target_date: "1 February 2027",
            project_total: "EGP 65,000",
            first_installment: "EGP 32,500",
            second_installment: "EGP 19,500",
            final_installment: "EGP 13,000",
            client_html: clientHtml,
            client_text: clientText
          }
        });
        clientConfirmationSent = true;
      } catch (mailError) {
        console.error("Client confirmation email request failed:", mailError);
      }
    }

    return res.status(200).json({ ok: true, emailNotification: emailSent, clientConfirmationEmail: clientConfirmationSent });
  } catch (error) {
    console.error("Submission handler failed:", error);
    return res.status(500).json({ error: "Something went wrong while processing your brief." });
  }
};
