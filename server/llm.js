import crypto from 'node:crypto';

const SYSTEM_GUARDRAIL = `You are BoardSprint 12's question generator for CBSE Class 12 Board Exams (Maths 041, Physics 042, Chemistry 043, Biology 044).

STRICT RULES:
1. Generate crisp, NCERT-accurate, board Section-A level MCQs and Assertion-Reason questions matching the CURRENT rationalized CBSE Class 12 syllabus (2025-26 / 2026-27).
2. STRICTLY EXCLUDE deleted chapters/topics (Solid State, Surface Chemistry, Metallurgy, p-Block, Polymers, Chemistry in Everyday Life, Reproduction in Organisms, Strategies for Enhancement in Food Production, Environmental Issues, Logic Gates, Transistors, Zener Diode, Cyclotron, Carbon resistors, LC Oscillations, Radioactivity decay law, Rolle's/LMVT, Elementary Matrix Operations, Properties of Determinants proofs, Binomial Distribution, Planes in 3D, etc.).
3. Return ONLY a valid JSON array of English question objects. No markdown fences or commentary.`;

export async function generateQuestionsWithLLM({ subject, topics, count = 5, examTag = 'CBSE Class 12' }) {
  const apiKey = process.env.LLM_API_KEY?.trim();
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  const model = process.env.LLM_MODEL || (provider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash');
  if (!apiKey) return { ok: false, reason: 'no_api_key', questions: [] };
  const prompt = `Generate exactly ${count} fresh CBSE Class 12 Board-level English MCQs for "${subject}" covering: ${topics.join(', ')}. Target tag: ${examTag}.`;
  try {
    let text = '';
    if (provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, temperature: 0.4, messages: [{ role: 'system', content: SYSTEM_GUARDRAIL }, { role: 'user', content: prompt }] }),
      });
      if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
      text = (await res.json()).choices?.[0]?.message?.content || '';
    } else {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: `${SYSTEM_GUARDRAIL}\n\n${prompt}` }] }], generationConfig: { temperature: 0.4, responseMimeType: 'application/json' } }),
      });
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      text = (await res.json()).candidates?.[0]?.content?.parts?.[0]?.text || '';
    }
    const parsed = JSON.parse(text.trim().replace(/^```json\s*/i, '').replace(/```$/, '').trim());
    const normalized = parsed.filter((q) => q && Array.isArray(q.options_en) && q.options_en.length === 4).map((q) => ({
      id: `llm-${crypto.randomUUID().slice(0, 8)}`,
      subject: ['Maths', 'Physics', 'Chemistry', 'Biology'].includes(q.subject) ? q.subject : subject,
      topic: String(q.topic || topics[0] || 'Mixed'),
      exam_tag: String(q.exam_tag || examTag),
      question_en: String(q.question_en || ''),
      question_hi: String(q.question_en || ''),
      options_en: q.options_en.map(String),
      options_hi: q.options_en.map(String),
      correct_option: Math.min(3, Math.max(0, Number(q.correct_option) || 0)),
      hint: String(q.hint || 'Recall the key NCERT formula or concept.'),
      explanation: String(q.explanation || 'Verify using standard NCERT Class 12 definitions.'),
      source: 'llm',
    }));
    return { ok: normalized.length > 0, provider, questions: normalized };
  } catch (err) {
    return { ok: false, reason: err.message, questions: [] };
  }
}
