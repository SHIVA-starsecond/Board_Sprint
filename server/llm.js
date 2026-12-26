import crypto from 'node:crypto';

const SYSTEM_GUARDRAIL = `You are BoardSprint 10's question generator for CBSE Class 10 Board Exams (Maths Standard 041 & Basic 241, Science, and Social Science).

STRICT RULES:
1. Generate crisp, NCERT-accurate, board-level MCQs and Assertion-Reason questions matching the CURRENT rationalized CBSE Class 10 syllabus (2025-26 / 2026-27).
2. STRICTLY EXCLUDE deleted chapters/topics: NO Constructions, NO Euclid's Division Lemma, NO Polynomial Division Algorithm, NO Cross-Multiplication, NO Complementary Angles trig, NO Frustum, NO Step-Deviation/Ogive, NO Periodic Classification of Elements, NO Sources of Energy, NO Sustainable Management, NO Evolution/Fossils, NO Electric Motor/Generator/EMI, NO Age of Industrialisation, NO Lifelines of National Economy theory, NO Consumer Rights.
3. Return ONLY a valid JSON array of question objects. No markdown fences or commentary.
4. Provide BOTH natural English (question_en, options_en) and accurate Hindi Devanagari (question_hi, options_hi).
5. Every object MUST have:
   - subject (one of: "Maths", "Science", "SST")
   - topic (exact NCERT chapter name)
   - exam_tag (e.g. "CBSE 2024", "CBSE 2023 Std", "CBSE 2023 Basic", "NCERT Exemplar")
   - question_en (string)
   - question_hi (string)
   - options_en (array of 4 strings)
   - options_hi (array of 4 strings)
   - correct_option (integer 0..3)
   - hint (1-line clue or formula without spoiling the exact answer)
   - explanation (crisp, kid-friendly 2-line NCERT step-by-step explanation)`;

export async function generateQuestionsWithLLM({ subject, topics, count = 5, examTag = 'CBSE Class 10' }) {
  const apiKey = process.env.LLM_API_KEY?.trim();
  const provider = (process.env.LLM_PROVIDER || 'gemini').toLowerCase();
  const model = process.env.LLM_MODEL || (provider === 'openai' ? 'gpt-4o-mini' : 'gemini-2.5-flash');

  if (!apiKey) {
    return { ok: false, reason: 'no_api_key', questions: [] };
  }

  const prompt = `Generate exactly ${count} fresh CBSE Class 10 Board-level MCQs for subject "${subject}" covering these NCERT chapters: ${topics.join(', ')}. Target tag style: ${examTag}. Avoid duplicates and strictly exclude deleted syllabus topics.`;

  try {
    let text = '';
    if (provider === 'openai') {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.4,
          messages: [
            { role: 'system', content: SYSTEM_GUARDRAIL },
            { role: 'user', content: prompt },
          ],
        }),
      });
      if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}`);
      const data = await res.json();
      text = data.choices?.[0]?.message?.content || '';
    } else {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `${SYSTEM_GUARDRAIL}\n\n${prompt}` }] }],
          generationConfig: { temperature: 0.4, responseMimeType: 'application/json' },
        }),
      });
      if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
      const data = await res.json();
      text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    }

    const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/```$/, '').trim();
    const parsed = JSON.parse(cleaned);
    if (!Array.isArray(parsed)) throw new Error('LLM output was not a JSON array');

    const normalized = parsed
      .filter((q) => q && Array.isArray(q.options_en) && q.options_en.length === 4)
      .map((q) => ({
        id: `llm-${crypto.randomUUID().slice(0, 8)}`,
        subject: ['Maths', 'Science', 'SST'].includes(q.subject) ? q.subject : subject,
        topic: String(q.topic || topics[0] || 'Mixed'),
        exam_tag: String(q.exam_tag || examTag),
        question_en: String(q.question_en || ''),
        question_hi: String(q.question_hi || q.question_en || ''),
        options_en: q.options_en.map(String),
        options_hi: Array.isArray(q.options_hi) && q.options_hi.length === 4 ? q.options_hi.map(String) : q.options_en.map(String),
        correct_option: Math.min(3, Math.max(0, Number(q.correct_option) || 0)),
        hint: String(q.hint || 'Recall the core NCERT concept or formula first.'),
        explanation: String(q.explanation || 'Review the NCERT definition and verify each option.'),
        source: 'llm',
      }));

    return { ok: normalized.length > 0, provider, questions: normalized };
  } catch (err) {
    return { ok: false, reason: err.message, questions: [] };
  }
}
