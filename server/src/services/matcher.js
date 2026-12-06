const ALIAS_MAP = {
  js: 'javascript',
  ts: 'typescript',
  py: 'python',
  cpp: 'c++',
  golang: 'go',
  node: 'node.js',
  nodejs: 'node.js',
  reactjs: 'react',
  'react.js': 'react',
  expressjs: 'express',
  'express.js': 'express',
  postgres: 'postgresql',
  psql: 'postgresql',
  mongo: 'mongodb',
  k8s: 'kubernetes',
  ml: 'machine learning',
  dl: 'deep learning',
  genai: 'generative ai',
  llm: 'llms',
  'large language models': 'llms',
  nlp: 'natural language processing',
  cv: 'computer vision',
  fullstack: 'full-stack',
  'full stack': 'full-stack',
  'backend engineer': 'backend',
  'frontend engineer': 'frontend',
  'software engineer': 'sde',
  'software development engineer': 'sde',
};

function extractCanonicalTokens(value) {
  if (value === null || value === undefined) return [];
  return String(value)
    .split('/')
    .map((part) => {
      const cleaned = part.trim().toLowerCase();
      return ALIAS_MAP[cleaned] || cleaned;
    })
    .filter(Boolean);
}

function normalizeToSet(arr) {
  if (!Array.isArray(arr)) return new Set();
  const set = new Set();
  for (const item of arr) {
    for (const token of extractCanonicalTokens(item)) {
      set.add(token);
    }
  }
  return set;
}

function findExactOverlaps(userArr, founderArr) {
  const userSet = normalizeToSet(userArr);
  if (userSet.size === 0 || !Array.isArray(founderArr)) return [];

  const overlaps = [];
  const seenCanonicals = new Set();

  for (const fItem of founderArr) {
    const tokens = extractCanonicalTokens(fItem);
    const newMatches = tokens.filter(
      (t) => userSet.has(t) && !seenCanonicals.has(t)
    );

    if (newMatches.length > 0) {
      for (const token of newMatches) {
        seenCanonicals.add(token);
      }
      const displayLabel = String(fItem).trim();
      if (displayLabel) {
        overlaps.push(displayLabel);
      }
    }
  }

  return overlaps;
}

export function rankFoundersForUser(userProfile, founders) {
  if (!userProfile || typeof userProfile !== 'object') return [];
  if (!Array.isArray(founders)) return [];

  const scored = founders
    .filter((f) => f && typeof f === 'object')
    .map((founder) => {
      let score = 0;
      const matched_reasons = [];

      // 1. Tech Stack Overlap (max 35 pts: 12 pts per unique match, capped at 35)
      const techOverlap = findExactOverlaps(userProfile.skills, founder.tech_stack);
      if (techOverlap.length > 0) {
        score += Math.min(35, techOverlap.length * 12);
        matched_reasons.push({
          type: 'Tech Stack',
          label: `Shared Stack: ${techOverlap.slice(0, 3).join(', ')}`,
          items: techOverlap,
        });
      }

      // 2. Sector / Interest Overlap (max 25 pts: 13 pts per unique match, capped at 25)
      const sectorOverlap = findExactOverlaps(userProfile.interests, founder.sector);
      if (sectorOverlap.length > 0) {
        score += Math.min(25, sectorOverlap.length * 13);
        matched_reasons.push({
          type: 'Domain',
          label: `Domain Fit: ${sectorOverlap.slice(0, 2).join(', ')}`,
          items: sectorOverlap,
        });
      }

      // 3. Target Role / Hiring Focus Overlap (max 15 pts: 8 pts per unique match, capped at 15)
      const roleOverlap = findExactOverlaps(userProfile.target_roles, founder.hiring_focus);
      if (roleOverlap.length > 0) {
        score += Math.min(15, roleOverlap.length * 8);
        matched_reasons.push({
          type: 'Role Fit',
          label: `Hiring Focus: ${roleOverlap.slice(0, 2).join(', ')}`,
          items: roleOverlap,
        });
      }

      // 4. Education / Alumni Overlap (max 15 pts)
      const eduOverlap = findExactOverlaps(userProfile.education, founder.education);
      if (eduOverlap.length > 0) {
        score += 15;
        matched_reasons.push({
          type: 'Alumni',
          label: `Shared Alma Mater: ${eduOverlap[0]}`,
          items: eduOverlap,
        });
      }

      // 5. Past Company Overlap (max 10 pts)
      const companyOverlap = findExactOverlaps(
        userProfile.past_companies,
        founder.past_companies
      );
      if (companyOverlap.length > 0) {
        score += 10;
        matched_reasons.push({
          type: 'Career Overlap',
          label: `Ex-${companyOverlap[0]}`,
          items: companyOverlap,
        });
      }

      const stageText = founder.stage || 'High-growth';
      const sectorText =
        Array.isArray(founder.sector) && founder.sector[0]
          ? founder.sector[0]
          : 'tech';
      const cityText = founder.hq_city ? ` in ${founder.hq_city}` : '';

      const rationale =
        matched_reasons.length > 0
          ? `Matched via ${matched_reasons.map((r) => r.label).join(' • ')}.`
          : `${stageText} ${sectorText} startup${cityText} — no direct overlap yet; add more skills or interests to refine.`;

      return {
        ...founder,
        match_score: score,
        matched_reasons,
        rationale,
      };
    });

  return scored.sort((a, b) => {
    if (b.match_score !== a.match_score) return b.match_score - a.match_score;
    if (b.matched_reasons.length !== a.matched_reasons.length) {
      return b.matched_reasons.length - a.matched_reasons.length;
    }
    return String(a.company || '').localeCompare(String(b.company || ''));
  });
}
