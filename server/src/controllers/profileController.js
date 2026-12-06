import { pool } from '../config/db.js';
import { extractTextFromPDF, parseUserBackground } from '../services/cvParser.js';
import {
  authorizeUser,
  generateSessionToken,
  hashToken,
} from '../utils/sessionAuth.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PROFILE_PUBLIC_COLUMNS =
  'id, name, email, raw_cv_text, education, past_companies, skills, interests, target_roles, created_at';

function parseListField(val) {
  if (Array.isArray(val)) {
    return val.map((v) => String(v).trim()).filter(Boolean);
  }
  if (typeof val !== 'string' || !val.trim()) return [];
  try {
    const parsed = JSON.parse(val);
    if (Array.isArray(parsed)) {
      return parsed.map((v) => String(v).trim()).filter(Boolean);
    }
  } catch {
    // Fallback to comma-separated string
  }
  return val
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean);
}

function mergeUnique(a, b) {
  const listA = Array.isArray(a) ? a : [];
  const listB = Array.isArray(b) ? b : [];
  return [...new Set([...listA, ...listB])];
}

export async function createOrUpdateProfile(req, res) {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const rawName = typeof body.name === 'string' ? body.name.trim() : '';
    const rawEmail = typeof body.email === 'string' ? body.email.trim() : '';
    const hasProfileId =
      body.profileId !== undefined &&
      body.profileId !== null &&
      String(body.profileId).trim() !== '';
    const profileId = hasProfileId ? Number(body.profileId) : null;

    if (!rawName || !rawEmail) {
      return res.status(400).json({ error: 'Valid name and test email are required.' });
    }

    if (!EMAIL_REGEX.test(rawEmail)) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }

    if (hasProfileId && (!Number.isInteger(profileId) || profileId <= 0)) {
      return res.status(400).json({ error: 'Invalid profileId.' });
    }

    // Existing profiles require a valid session token before any processing or update.
    if (hasProfileId) {
      const auth = await authorizeUser(req, profileId);
      if (!auth.ok) {
        return res.status(auth.status).json({ error: auth.error });
      }
    }

    let combinedText =
      typeof body.raw_cv_text === 'string' ? body.raw_cv_text.trim() : '';

    if (req.file?.buffer) {
      const pdfText = await extractTextFromPDF(req.file.buffer);
      combinedText = [pdfText, combinedText].filter(Boolean).join('\n\n');
    }

    const manualAnswers = {
      education: parseListField(body.education),
      past_companies: parseListField(body.past_companies),
      skills: parseListField(body.skills),
      interests: parseListField(body.interests),
      target_roles: parseListField(body.target_roles),
    };

    if (
      !combinedText &&
      manualAnswers.skills.length === 0 &&
      manualAnswers.interests.length === 0
    ) {
      return res.status(400).json({
        error:
          'Upload a PDF resume, paste your bio, or enter at least your skills/interests.',
      });
    }

    const extracted = await parseUserBackground(combinedText, manualAnswers);

    const finalEducation = mergeUnique(extracted.education, manualAnswers.education);
    const finalCompanies = mergeUnique(
      extracted.past_companies,
      manualAnswers.past_companies
    );
    const finalSkills = mergeUnique(extracted.skills, manualAnswers.skills);
    const finalInterests = mergeUnique(extracted.interests, manualAnswers.interests);
    const finalRoles = mergeUnique(extracted.target_roles, manualAnswers.target_roles);
    const truncatedText = combinedText.slice(0, 15000);

    if (hasProfileId) {
      const updated = await pool.query(
        `UPDATE user_profiles
         SET name = $1,
             email = $2,
             raw_cv_text = $3,
             education = $4,
             past_companies = $5,
             skills = $6,
             interests = $7,
             target_roles = $8
         WHERE id = $9
         RETURNING ${PROFILE_PUBLIC_COLUMNS}`,
        [
          rawName,
          rawEmail,
          truncatedText,
          JSON.stringify(finalEducation),
          JSON.stringify(finalCompanies),
          JSON.stringify(finalSkills),
          JSON.stringify(finalInterests),
          JSON.stringify(finalRoles),
          profileId,
        ]
      );

      return res.status(200).json({
        profile: updated.rows[0],
        parser_mode: extracted.parser_mode,
        updated: true,
      });
    }

    const sessionToken = generateSessionToken();
    const sessionTokenHash = hashToken(sessionToken);

    const inserted = await pool.query(
      `INSERT INTO user_profiles (
        name, email, raw_cv_text, education, past_companies,
        skills, interests, target_roles, session_token_hash
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING ${PROFILE_PUBLIC_COLUMNS}`,
      [
        rawName,
        rawEmail,
        truncatedText,
        JSON.stringify(finalEducation),
        JSON.stringify(finalCompanies),
        JSON.stringify(finalSkills),
        JSON.stringify(finalInterests),
        JSON.stringify(finalRoles),
        sessionTokenHash,
      ]
    );

    return res.status(201).json({
      profile: inserted.rows[0],
      session_token: sessionToken,
      parser_mode: extracted.parser_mode,
      updated: false,
    });
  } catch (err) {
    console.error('createOrUpdateProfile error:', err);
    return res.status(500).json({ error: 'Failed to process profile.' });
  }
}

export async function getProfileById(req, res) {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid profile ID.' });
    }

    const auth = await authorizeUser(req, id);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }

    return res.json({ profile: auth.profile });
  } catch (err) {
    console.error('getProfileById error:', err);
    return res.status(500).json({ error: 'Failed to fetch profile.' });
  }
}
