import { pool } from '../config/db.js';
import { rankFoundersForUser } from '../services/matcher.js';
import { verifyDomainMX } from '../services/mxVerify.js';
import { authorizeUser } from '../utils/sessionAuth.js';

export async function getRankedFounders(req, res) {
  try {
    const hasUserId =
      req.query.userId !== undefined &&
      req.query.userId !== null &&
      String(req.query.userId).trim() !== '';

    const foundersRes = await pool.query('SELECT * FROM founders ORDER BY company ASC');
    const founders = foundersRes.rows;

    if (!hasUserId) {
      return res.json({ founders });
    }

    const userId = Number(req.query.userId);
    if (!Number.isInteger(userId) || userId <= 0) {
      return res.status(400).json({ error: 'Invalid userId.' });
    }

    const auth = await authorizeUser(req, userId);
    if (!auth.ok) {
      return res.status(auth.status).json({ error: auth.error });
    }

    const ranked = rankFoundersForUser(auth.profile, founders);
    return res.json({ founders: ranked });
  } catch (err) {
    console.error('getRankedFounders error:', err);
    return res.status(500).json({ error: 'Failed to load founders.' });
  }
}

export async function getFounderById(req, res) {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!id) {
      return res.status(400).json({ error: 'Valid founder ID is required.' });
    }

    const founderRes = await pool.query('SELECT * FROM founders WHERE id = $1', [id]);
    if (founderRes.rows.length === 0) {
      return res.status(404).json({ error: 'Founder not found.' });
    }

    let founder = founderRes.rows[0];
    let mxRecords = [];

    if (founder.mx_verified === null && founder.company_domain) {
      const mx = await verifyDomainMX(founder.company_domain);
      mxRecords = mx.records;
      const updated = await pool.query(
        'UPDATE founders SET mx_verified = $1 WHERE id = $2 RETURNING *',
        [mx.mx_verified, founder.id]
      );
      founder = updated.rows[0];
    }

    return res.json({ founder, mx_records: mxRecords });
  } catch (err) {
    console.error('getFounderById error:', err);
    return res.status(500).json({ error: 'Failed to load founder details.' });
  }
}

export async function verifyFounderMX(req, res) {
  try {
    const id = typeof req.params.id === 'string' ? req.params.id.trim() : '';
    if (!id) {
      return res.status(400).json({ error: 'Valid founder ID is required.' });
    }

    const founderRes = await pool.query('SELECT * FROM founders WHERE id = $1', [id]);
    if (founderRes.rows.length === 0) {
      return res.status(404).json({ error: 'Founder not found.' });
    }

    const founder = founderRes.rows[0];
    const mx = await verifyDomainMX(founder.company_domain);

    await pool.query('UPDATE founders SET mx_verified = $1 WHERE id = $2', [
      mx.mx_verified,
      founder.id,
    ]);

    return res.json({
      founder_id: founder.id,
      company_domain: founder.company_domain,
      mx_verified: mx.mx_verified,
      mx_records: mx.records,
    });
  } catch (err) {
    console.error('verifyFounderMX error:', err);
    return res.status(500).json({ error: 'MX verification failed.' });
  }
}
