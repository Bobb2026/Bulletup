export default async function handler(req, res) {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(200).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  try {
    const { bullet, level } = req.body;
    if (!bullet || !level) return res.status(400).json({ error: "Missing bullet or level" });

    const tones = {
      entry: "You are an expert resume writer helping someone who is entry-level. Tone: simple, honest, clear. Use verbs like Assisted, Supported, Created, Organized. No executive language. Show eagerness and reliability.",
      mid: "You are an expert resume writer for mid-level professionals. Tone: confident, results-oriented. Use verbs like Managed, Improved, Delivered, Built. Include measurable impact where possible.",
      senior: "You are an expert resume writer for senior professionals. Tone: strategic, authoritative. Use verbs like Led, Drove, Established, Scaled, Championed. Emphasize business outcomes and team leadership."
    };

    const prompt = `${tones[level]}

Rewrite this weak resume bullet into exactly 3 stronger versions.
Rules: Follow the tone above strictly. One sentence, under 20 words each. Each version has a slightly different angle.

Weak bullet: "${bullet}"

Respond ONLY with valid JSON, no markdown, no extra text:
{"bullets": ["rewrite 1", "rewrite 2", "rewrite 3"]}`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer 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"
      },
      body: JSON.stringify({
        model: "llama3-8b-8192",
        max_tokens: 500,
        temperature: 0.7,
        messages: [
          { role: "system", content: "You are an expert resume writer. Always respond with valid JSON only." },
          { role: "user", content: prompt }
        ]
      })
    });

    if (!response.ok) {
      const err = await response.text();
      return res.status(500).json({ error: "Groq API error", details: err });
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || "";
    const clean = text.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(clean);

    return res.status(200).json(parsed);

  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "Something went wrong", details: err.message });
  }
}
