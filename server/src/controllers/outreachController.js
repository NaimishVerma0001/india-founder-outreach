import nodemailer from 'nodemailer';
import { pool } from '../config/db.js';
import { rankFoundersForUser } from '../services/matcher.js';
import { generateColdEmail } from '../services/emailGen.js';
import {
  authorizeUser,
  extractSessionToken,
  verifyTokenHash,
} from '../utils/sessionAuth.js';

const ALLOWED_STATUSES = ['Draft', 'Test Sent', 'Replied', 'Follow-up'];

function hasValidSMTP() {
  const user = process.env.SMTP_USER?.trim() || '';
  const pass = process.env.SMTP_PASS?.trim() || '';
  return (
    user.includes('@') &&
    !user.includes('your_gmail') &&
    pass.length >= 8 &&
    !pass.includes('your_16_char')
  );
}

export async function generateDraft(req, res) {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const userId = Number(body.userId);
    const founderId = typeof body.founderId === 'string' ? body.founderId.trim() : '';

    if (!Number.isInteger(userId) || userId <= 0 || !founderId) {
      return res.status(400).json({ error: 'Valid userId and founderId are required.' });
    }

    const auth = await authorizeUser(req, userId);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }

    const founderRes = await pool.query('SELECT * FROM founders WHERE id = $1', [founderId]);
    if (founderRes.rows.length === 0) {
      return res.status(404).json({ error: 'Founder not found.' });
    }

    const user = auth.profile;
    const founder = founderRes.rows[0];
    const [scoredFounder] = rankFoundersForUser(user, [founder]);
    const matchedReasons = scoredFounder?.matched_reasons || [];
    const draft = await generateColdEmail(user, founder, matchedReasons);

    const saved = await pool.query(
      `INSERT INTO outreach_logs (
        user_id, founder_id, subject, body, matched_reasons, status
      ) VALUES ($1, $2, $3, $4, $5, 'Draft')
      RETURNING *`,
      [userId, founderId, draft.subject, draft.body, JSON.stringify(matchedReasons)]
    );

    return res.status(201).json({
      outreach: saved.rows[0],
      generator_mode: draft.generator_mode,
    });
  } catch (err) {
    console.error('generateDraft error:', err);
    return res.status(500).json({ error: 'Failed to generate email draft.' });
  }
}

export async function sendTestEmail(req, res) {
  try {
    const reqBody = req.body && typeof req.body === 'object' ? req.body : {};
    const outreachId = Number(reqBody.outreachId);
    const subject = typeof reqBody.subject === 'string' ? reqBody.subject.trim() : '';
    const emailBody = typeof reqBody.body === 'string' ? reqBody.body.trim() : '';

    if (!Number.isInteger(outreachId) || outreachId <= 0 || !subject || !emailBody) {
      return res.status(400).json({
        error: 'Valid outreachId, subject, and body are required.',
      });
    }

    const token = extractSessionToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const logRes = await pool.query(
      `SELECT o.*, u.email AS user_email, u.name AS user_name,
              u.session_token_hash,
              f.name AS founder_name, f.company AS founder_company
       FROM outreach_logs o
       JOIN user_profiles u ON u.id = o.user_id
       JOIN founders f ON f.id = o.founder_id
       WHERE o.id = $1`,
      [outreachId]
    );

    if (logRes.rows.length === 0) {
      return res.status(404).json({ error: 'Outreach draft not found.' });
    }

    const record = logRes.rows[0];
    if (!verifyTokenHash(token, record.session_token_hash)) {
      return res.status(403).json({ error: 'Forbidden: invalid session token.' });
    }

    // SAFETY GUARDRAIL: test messages always go to the user's own email, never the founder.
    const testRecipient = record.user_email;
    let deliveryMode = 'simulated_test_send';

    if (hasValidSMTP()) {
      const transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.SMTP_USER.trim(),
          pass: process.env.SMTP_PASS.trim(),
        },
      });

      await transporter.sendMail({
        from: `"${record.user_name} (Test Outreach)" <${process.env.SMTP_USER.trim()}>`,
        to: testRecipient,
        subject: `[TEST for ${record.founder_name} @ ${record.founder_company}] ${subject}`,
        text: `${emailBody}\n\n---\n[Assignment Safety Mode: Delivered to your test email (${testRecipient}) instead of the real founder.]`,
      });
      deliveryMode = 'smtp_test_send';
    }

    const smtpSucceeded = deliveryMode === 'smtp_test_send';
    const updated = await pool.query(
      `UPDATE outreach_logs
       SET subject = $1,
           body = $2,
           status = CASE WHEN $3 THEN 'Test Sent' ELSE status END,
           sent_to_test_email = CASE WHEN $3 THEN $4 ELSE sent_to_test_email END,
           sent_at = CASE WHEN $3 THEN NOW() ELSE sent_at END,
           updated_at = NOW()
       WHERE id = $5
       RETURNING *`,
      [subject, emailBody, smtpSucceeded, testRecipient, outreachId]
    );

    return res.json({
      outreach: updated.rows[0],
      delivery_mode: deliveryMode,
      sent_to: testRecipient,
    });
  } catch (err) {
    console.error('sendTestEmail error:', err);
    return res.status(500).json({ error: 'Failed to send test email.' });
  }
}

export async function getOutreachLogs(req, res) {
  try {
    const userId = Number(req.query.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: 'Valid userId is required.' });
    }

    const auth = await authorizeUser(req, userId);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }

    const result = await pool.query(
      `SELECT o.*, f.name AS founder_name, f.role AS founder_role,
              f.company AS founder_company, f.inferred_email, f.company_domain
       FROM outreach_logs o
       JOIN founders f ON f.id = o.founder_id
       WHERE o.user_id = $1
       ORDER BY o.updated_at DESC`,
      [userId]
    );

    return res.json({ logs: result.rows });
  } catch (err) {
    console.error('getOutreachLogs error:', err);
    return res.status(500).json({ error: 'Failed to fetch outreach logs.' });
  }
}

export async function updateOutreachStatus(req, res) {
  try {
    const id = Number(req.params.id);
    const reqBody = req.body && typeof req.body === 'object' ? req.body : {};

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({ error: 'Invalid outreach ID.' });
    }

    const token = extractSessionToken(req);
    if (!token) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const existingRes = await pool.query(
      `SELECT o.id, u.session_token_hash
       FROM outreach_logs o
       JOIN user_profiles u ON u.id = o.user_id
       WHERE o.id = $1`,
      [id]
    );

    if (existingRes.rows.length === 0) {
      return res.status(404).json({ error: 'Outreach log not found.' });
    }

    if (!verifyTokenHash(token, existingRes.rows[0].session_token_hash)) {
      return res.status(403).json({ error: 'Forbidden: invalid session token.' });
    }

    const status = typeof reqBody.status === 'string' ? reqBody.status.trim() : null;
    const subject =
      typeof reqBody.subject === 'string' && reqBody.subject.trim()
        ? reqBody.subject.trim()
        : null;
    const emailBody =
      typeof reqBody.body === 'string' && reqBody.body.trim()
        ? reqBody.body.trim()
        : null;

    if (status && !ALLOWED_STATUSES.includes(status)) {
      return res.status(400).json({
        error: `Invalid status. Allowed: ${ALLOWED_STATUSES.join(', ')}`,
      });
    }

    const updated = await pool.query(
      `UPDATE outreach_logs
       SET status = COALESCE($1, status),
           subject = COALESCE($2, subject),
           body = COALESCE($3, body),
           updated_at = NOW()
       WHERE id = $4
       RETURNING *`,
      [status, subject, emailBody, id]
    );

    return res.json({ outreach: updated.rows[0] });
  } catch (err) {
    console.error('updateOutreachStatus error:', err);
    return res.status(500).json({ error: 'Failed to update outreach status.' });
  }
}
