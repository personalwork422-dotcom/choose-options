const required = ["SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"];

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed." });

  const missing = required.filter((key) => !process.env[key]);
  if (missing.length) return res.status(503).json({ error: "Submission service is not configured yet. Please contact the site owner." });

  const body = typeof req.body === "object" && req.body !== null ? req.body : {};
  const teacher = typeof body.teacher === "string" ? body.teacher.trim().slice(0, 120) : "";
  const email = typeof body.email === "string" ? body.email.trim().slice(0, 254) : "";
  const selected = Array.isArray(body.selected_features) ? body.selected_features : [];
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  if (!teacher || !emailPattern.test(email)) return res.status(400).json({ error: "Please provide your name and a valid email address." });
  if (selected.length > 100 || selected.some((item) => !item || typeof item.name !== "string" || typeof item.category !== "string")) {
    return res.status(400).json({ error: "The selected feature list is invalid." });
  }

  const submission = {
    teacher_name: teacher,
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

    const emailConfigured = Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL && process.env.TEACHER_NOTIFICATION_EMAIL);
    if (emailConfigured) {
    const featureLines = selected.length
      ? selected.map((item) => "• " + item.category + ": " + item.name).join("\n")
      : "No specific features selected.";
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

    const safe = (value) => String(value || "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);
    const briefForChat = ["Please analyze this SAT Academy teacher feature brief. Summarize the teacher's priorities and recommend a phased implementation plan.","","Teacher: "+teacher,"Email: "+email,"Academy: "+(submission.academy_name||"Not provided"),"Student count: "+(submission.student_count||"Not provided"),"Market: "+(submission.student_market||"Not provided"),"Preferred language: "+(submission.preferred_language||"Not provided"),"Main priority: "+(submission.main_priority||"Not provided"),"","Selected features:",...selected.map(item=>"• "+item.category+": "+item.name),"","Additional notes: "+(submission.additional_notes||"None")].join("\n");
    const chatUrl = "https://chatgpt.com/?q=" + encodeURIComponent(briefForChat);
    const adminUrl = "https://sat-academy-platform-brief.vercel.app/admin.html";
    const emailHtml = \`<div style="margin:0;background:#f5f3ed;padding:28px 12px;font-family:Arial,sans-serif;color:#20251f;line-height:1.6"><div style="max-width:680px;margin:0 auto;background:#fffefa;border:1px solid #dfded5">
      <div style="padding:25px 28px;border-bottom:1px solid #dfded5"><p style="font-size:10px;letter-spacing:2px;color:#557b6d;font-weight:bold;margin:0 0 12px">SAT ACADEMY · PLATFORM BRIEF</p><h1 style="font-family:Georgia,serif;font-size:30px;font-weight:normal;line-height:1.15;margin:0 0 8px">A teacher brief has arrived.</h1><p style="font-size:13px;color:#697067;margin:0">A new set of platform requirements is ready for review.</p></div>
      <div style="padding:24px 28px"><div style="background:#f3f1ec;padding:16px 18px;margin-bottom:22px"><p style="font-size:17px;font-weight:bold;margin:0 0 3px">\${safe(teacher)}</p><a style="font-size:12px;color:#557b6d" href="mailto:\${safe(email)}">\${safe(email)}</a></div>
      <h2 style="font-family:Georgia,serif;font-size:20px;font-weight:normal;margin:0 0 10px">Teacher details</h2>
      <table role="presentation" style="border-collapse:collapse;width:100%;font-size:13px">
        \${[["Academy",submission.academy_name],["Student count",submission.student_count],["Market",submission.student_market],["Language",submission.preferred_language],["Main priority",submission.main_priority]].map(([label,value])=>\`<tr><td style="padding:10px 8px;border-bottom:1px solid #e5e3dc;color:#697067;width:38%">\${label}</td><td style="padding:10px 8px;border-bottom:1px solid #e5e3dc;font-weight:600">\${safe(value || "Not provided")}</td></tr>\`).join("")}
      </table>
      <div style="margin-top:24px"><h2 style="font-family:Georgia,serif;font-size:20px;font-weight:normal;margin:0 0 12px">Selected features <span style="font-family:Arial,sans-serif;font-size:12px;color:#557b6d">· \${selected.length}</span></h2>
      <ul style="padding-left:20px;margin:0">\${selected.map((item)=>\`<li style="margin:0 0 11px;font-size:13px"><strong>\${safe(item.name)}</strong><br><span style="font-size:11px;color:#697067">\${safe(item.category)}</span></li>\`).join("") || "<li>No features selected</li>"}</ul></div>
      <div style="margin-top:24px;padding:16px;background:#f3f1ec"><h2 style="font-family:Georgia,serif;font-size:18px;font-weight:normal;margin:0 0 6px">Additional notes</h2><p style="font-size:13px;white-space:pre-wrap;margin:0">\${safe(submission.additional_notes || "None")}</p></div>
      <div style="padding:24px 0 8px"><a href="\${adminUrl}" style="display:inline-block;background:#17394b;color:#ffffff;text-decoration:none;font-size:12px;font-weight:bold;padding:12px 17px;margin:0 7px 8px 0">Open admin report ↗</a><a href="\${chatUrl}" style="display:inline-block;border:1px solid #c9cec7;color:#17394b;text-decoration:none;font-size:12px;font-weight:bold;padding:11px 16px;margin:0 0 8px">Send to ChatGPT ↗</a><p style="font-size:11px;color:#697067;margin:8px 0 0">For copying the complete brief, open the password-protected admin report.</p></div>
      <p style="font-size:10px;color:#858b82;border-top:1px solid #dfded5;padding-top:15px;margin:16px 0 0">Submitted \${safe(submission.submitted_at)} · SAT ACADEMY</p></div></div></div>\`;
      <p style="font-size:11px;letter-spacing:2px;color:#557b6d;font-weight:bold">SAT ACADEMY · PLATFORM BRIEF</p>
      <h1 style="font-size:25px;font-weight:500">A new feature brief has arrived</h1>
      <p><strong>${safe(teacher)}</strong> · <a href="mailto:${safe(email)}">${safe(email)}</a></p>
      <table style="border-collapse:collapse;width:100%;font-size:14px">
        ${[["Academy",submission.academy_name],["Student count",submission.student_count],["Market",submission.student_market],["Language",submission.preferred_language],["Main priority",submission.main_priority]].map(([label,value])=>`<tr><td style="padding:9px;border-bottom:1px solid #ddd;color:#687067;width:38%">${label}</td><td style="padding:9px;border-bottom:1px solid #ddd">${safe(value || "Not provided")}</td></tr>`).join("")}
      </table>
      <h2 style="font-size:17px;margin-top:25px">Selected features (${selected.length})</h2>
      <ul>${selected.map((item)=>`<li style="margin:7px 0"><strong>${safe(item.name)}</strong><br><span style="color:#687067;font-size:12px">${safe(item.category)}</span></li>`).join("") || "<li>No features selected</li>"}</ul>
      <h2 style="font-size:17px;margin-top:25px">Additional notes</h2><p style="white-space:pre-wrap">${safe(submission.additional_notes || "None")}</p>
      <p style="font-size:11px;color:#858b82;border-top:1px solid #ddd;padding-top:14px">Submitted ${safe(submission.submitted_at)}</p>
    </div>`;

    const mailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { "Authorization": "Bearer " + process.env.RESEND_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL,
        to: [process.env.TEACHER_NOTIFICATION_EMAIL],
        reply_to: email,
        subject: "SAT platform brief — " + teacher,
        text,
        html: emailHtml
      })
    });

    if (!mailResponse.ok) {
      const detail = await mailResponse.text();
      console.error("Resend send failed:", mailResponse.status, detail.slice(0, 500));
      console.error("The submission was saved, but its email notification failed.");
    }
    }
    return res.status(200).json({ ok: true, emailNotification: emailConfigured });
  } catch (error) {
    console.error("Submission handler failed:", error);
    return res.status(500).json({ error: "Something went wrong while processing your brief." });
  }
};