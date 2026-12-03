const { hasAdminSession } = require("./_auth");

const SECTIONS = ["Reading and Writing", "Math"];
const DIFFICULTIES = ["Easy", "Medium", "Hard", "Mixed"];

module.exports = async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store, private");
  if (!hasAdminSession(req)) return res.status(401).json({ error: "Please sign in again." });
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed." });
  }
  if (!process.env.AI_GATEWAY_API_KEY) {
    return res.status(503).json({ error: "AI is not configured yet. Add AI_GATEWAY_API_KEY to the Vercel project environment variables, then redeploy." });
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const section = String(body.section || "");
  const topic = String(body.topic || "").trim().slice(0, 160);
  const difficulty = String(body.difficulty || "Mixed");
  const count = Number(body.count);
  const instructions = typeof body.instructions === "string" ? body.instructions.trim().slice(0, 500) : "";

  if (!SECTIONS.includes(section)) return res.status(400).json({ error: "Choose a valid SAT section." });
  if (!topic) return res.status(400).json({ error: "Enter a topic or skill." });
  if (!DIFFICULTIES.includes(difficulty)) return res.status(400).json({ error: "Choose a valid difficulty." });
  if (![3, 5, 10].includes(count)) return res.status(400).json({ error: "Generate 3, 5, or 10 questions." });

  const system = [
    "You are an expert Digital SAT assessment author.",
    "Create entirely original practice questions. Never reproduce or closely imitate any real College Board question, passage, test form, or copyrighted material.",
    "Follow the current Digital SAT structure: four answer choices A-D and exactly one defensible correct answer.",
    "Questions must assess the requested skill, be clear, fair, self-contained, and appropriate for high-school students.",
    "For Reading and Writing, use an original short passage when the skill requires context; do not use copyrighted quotations.",
    "For Math, use valid mathematics and include LaTeX notation where useful. Check calculations and ensure the correct answer is among the choices.",
    "Distractors should be plausible and the explanation must show why the correct answer is right. Do not refer to a nonexistent calculator or external material.",
    "Return only valid JSON matching this schema: { \"questions\": [{ \"question\": string, \"passage\": string, \"choices\": [string,string,string,string], \"correct_answer\": \"A\"|\"B\"|\"C\"|\"D\", \"explanation\": string, \"skill\": string, \"difficulty\": \"Easy\"|\"Medium\"|\"Hard\" }] }.",
    "Do not include markdown fences or any extra keys."
  ].join(" ");

  const user = [
    "Generate exactly " + count + " original Digital SAT practice questions.",
    "Section: " + section,
    "Topic / skill: " + topic,
    "Difficulty: " + difficulty,
    "Additional instructions: " + (instructions || "None"),
    "Ensure questions are varied, non-repetitive, and each has four answer choices."
  ].join("\n");

  try {
    const response = await fetch("https://ai-gateway.vercel.sh/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + process.env.AI_GATEWAY_API_KEY,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "openai/gpt-5.4",
        temperature: 0.65,
        max_tokens: 6500,
        response_format: { type: "json_object" },
        messages: [{ role: "system", content: system }, { role: "user", content: user }]
      })
    });

    if (!response.ok) {
      const detail = await response.text();
      console.error("SAT question generation provider error:", response.status, detail.slice(0, 500));
      return res.status(502).json({ error: "The AI service could not generate questions right now. Check the AI Gateway configuration and try again." });
    }

    const result = await response.json();
    const raw = result.choices && result.choices[0] && result.choices[0].message && result.choices[0].message.content;
    if (typeof raw !== "string") return res.status(502).json({ error: "The AI returned an empty response. Please try again." });

    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      return res.status(502).json({ error: "The AI response was not valid question data. Please try again." });
    }

    const questions = Array.isArray(parsed.questions) ? parsed.questions : [];
    if (questions.length !== count) return res.status(502).json({ error: "The AI returned an unexpected number of questions. Please try again." });

    const normalized = [];
    for (const q of questions) {
      if (!q || typeof q.question !== "string" || !q.question.trim() ||
          !Array.isArray(q.choices) || q.choices.length !== 4 ||
          q.choices.some(choice => typeof choice !== "string" || !choice.trim()) ||
          !["A", "B", "C", "D"].includes(q.correct_answer) ||
          typeof q.explanation !== "string" || !q.explanation.trim()) {
        return res.status(502).json({ error: "One generated question was incomplete. Please generate the set again." });
      }
      normalized.push({
        question: q.question.slice(0, 5000),
        passage: typeof q.passage === "string" ? q.passage.slice(0, 5000) : "",
        choices: q.choices.map(choice => choice.slice(0, 1000)),
        correct_answer: q.correct_answer,
        explanation: q.explanation.slice(0, 3000),
        skill: typeof q.skill === "string" ? q.skill.slice(0, 160) : topic,
        difficulty: DIFFICULTIES.includes(q.difficulty) && q.difficulty !== "Mixed" ? q.difficulty : (difficulty === "Mixed" ? "Medium" : difficulty)
      });
    }

    return res.status(200).json({ questions: normalized, section, topic });
  } catch (error) {
    console.error("SAT question generation failed:", error);
    return res.status(500).json({ error: "Question generation failed due to a server error. Please try again." });
  }
};
