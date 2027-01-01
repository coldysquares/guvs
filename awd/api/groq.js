// The server picks the model, so a retired model is fixed here in one place.
// Set GROQ_MODEL in Vercel to switch without a code change.
const DEFAULT_MODEL = "openai/gpt-oss-120b";
const MAX_TOKENS = 300;

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "POST only" });
    return;
  }
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) {
    res.status(500).json({ error: "GROQ_API_KEY not set on server" });
    return;
  }
  try {
    const { max_tokens, system, task } = req.body || {};
    if (!task) {
      res.status(400).json({ error: "task required" });
      return;
    }
    const model = process.env.GROQ_MODEL || DEFAULT_MODEL;
    const requested = Math.floor(Number(max_tokens));
    const limit = requested > 0 ? Math.min(requested, MAX_TOKENS) : MAX_TOKENS;
    const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        max_tokens: limit,
        // gpt-oss thinks before it answers, and that counts against the limit.
        ...(model.startsWith("openai/gpt-oss") ? { reasoning_effort: "low" } : {}),
        temperature: 0.2,
        stream: false,
        messages: [
          { role: "system", content: system || "" },
          { role: "user", content: task },
        ],
      }),
    });
    const data = await r.json();
    res.status(r.status).json(data);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
};
