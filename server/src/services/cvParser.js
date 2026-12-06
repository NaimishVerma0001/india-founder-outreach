import { PDFParse } from 'pdf-parse';
import Groq from 'groq-sdk';

const GROQ_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-20b';

const KNOWN_SKILLS = [
  'JavaScript', 'TypeScript', 'Python', 'C++', 'C', 'Java', 'Go', 'Haskell', 'SQL',
  'React', 'Node.js', 'Express', 'PostgreSQL', 'MongoDB', 'MySQL', 'Redis', 'GraphQL',
  'Docker', 'Kubernetes', 'AWS', 'PyTorch', 'LangChain', 'LLMs', 'RAG', 'NLP',
  'Machine Learning', 'Deep Learning', 'Data Science', 'Data Analytics', 'Microservices',
  'Spring Boot', 'Kafka', 'Next.js', 'Socket.io', 'Git', 'REST APIs'
];

const KNOWN_INTERESTS = [
  'Generative AI', 'AI Agents', 'LLMs', 'DevTools', 'Fintech', 'Payments', 'SaaS',
  'B2B SaaS', 'Consumer Tech', 'Quick Commerce', 'Healthtech', 'EdTech', 'EV',
  'Data Infrastructure', 'Cybersecurity', 'Mobility', 'Voice AI', 'Computer Vision'
];

const KNOWN_ROLES = [
  'Full-Stack', 'Backend', 'Frontend', 'SDE', 'Applied AI', 'AI Engineering',
  'ML Engineering', 'Data Analyst', 'Data Engineering', 'DevOps', 'Product Engineering'
];

export async function extractTextFromPDF(buffer) {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText();
    return result?.text?.trim() || '';
  } finally {
    await parser.destroy();
  }
}

function deterministicFallbackParse(rawText, manualAnswers = {}) {
  const lower = rawText.toLowerCase();

  const skills = KNOWN_SKILLS.filter((s) =>
    lower.includes(s.toLowerCase())
  );

  const interests = KNOWN_INTERESTS.filter((i) =>
    lower.includes(i.toLowerCase())
  );

  const target_roles = KNOWN_ROLES.filter((r) =>
    lower.includes(r.toLowerCase())
  );

  const eduMatches = rawText.match(
    /(IIT\s+\w+|NIT\s+\w+|IIIT\s+\w+|BITS\s+\w+|B\.?Tech[^,\n]*|B\.?E\.?[^,\n]*|M\.?Tech[^,\n]*|MBA[^,\n]*|University[^,\n]*)/gi
  );
  const education = eduMatches ? [...new Set(eduMatches.map((e) => e.trim()))].slice(0, 4) : [];

  return {
    education: manualAnswers.education?.length ? manualAnswers.education : education,
    past_companies: manualAnswers.past_companies?.length ? manualAnswers.past_companies : [],
    skills: [...new Set([...skills, ...(manualAnswers.skills || [])])],
    interests: [...new Set([...interests, ...(manualAnswers.interests || [])])],
    target_roles: [...new Set([...target_roles, ...(manualAnswers.target_roles || [])])],
    parser_mode: 'deterministic_fallback',
  };
}

export async function parseUserBackground(rawText, manualAnswers = {}) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey || apiKey.startsWith('gsk_optional')) {
    return deterministicFallbackParse(rawText, manualAnswers);
  }

  try {
    const groq = new Groq({ apiKey });
    const prompt = `Extract structured facts from this candidate's resume/background.
Return ONLY valid JSON with these exact keys (all arrays of short strings):
{
  "education": [],
  "past_companies": [],
  "skills": [],
  "interests": [],
  "target_roles": []
}

Candidate text:
"""
${rawText.slice(0, 6000)}
"""
Additional user answers: ${JSON.stringify(manualAnswers)}`;

    const completion = await groq.chat.completions.create({
      model: GROQ_MODEL,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.1,
      response_format: { type: 'json_object' },
    });

    const parsed = JSON.parse(completion.choices[0]?.message?.content || '{}');
    return {
      education: Array.isArray(parsed.education) ? parsed.education : [],
      past_companies: Array.isArray(parsed.past_companies) ? parsed.past_companies : [],
      skills: Array.isArray(parsed.skills) ? parsed.skills : [],
      interests: Array.isArray(parsed.interests) ? parsed.interests : [],
      target_roles: Array.isArray(parsed.target_roles) ? parsed.target_roles : [],
      parser_mode: GROQ_MODEL,
    };
  } catch (err) {
    console.warn('Groq CV parse failed, using deterministic fallback:', err.message);
    return deterministicFallbackParse(rawText, manualAnswers);
  }
}
