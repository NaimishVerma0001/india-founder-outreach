import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const { Pool } = pg;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes('localhost')
    ? false
    : { rejectUnauthorized: false },
});

export async function initDB() {
  const client = await pool.connect();
  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS user_profiles (
        id SERIAL PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT NOT NULL,
        raw_cv_text TEXT,
        education JSONB DEFAULT '[]',
        past_companies JSONB DEFAULT '[]',
        skills JSONB DEFAULT '[]',
        interests JSONB DEFAULT '[]',
        target_roles JSONB DEFAULT '[]',
        session_token_hash TEXT,
        created_at TIMESTAMP DEFAULT NOW()
      );

      ALTER TABLE user_profiles
      ADD COLUMN IF NOT EXISTS session_token_hash TEXT;

      CREATE TABLE IF NOT EXISTS founders (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        company TEXT NOT NULL,
        company_domain TEXT NOT NULL,
        hq_city TEXT,
        stage TEXT,
        sector JSONB DEFAULT '[]',
        tech_stack JSONB DEFAULT '[]',
        education JSONB DEFAULT '[]',
        past_companies JSONB DEFAULT '[]',
        background_summary TEXT,
        recent_hook TEXT,
        email_pattern TEXT,
        inferred_email TEXT,
        hiring_focus JSONB DEFAULT '[]',
        mx_verified BOOLEAN DEFAULT NULL
      );

      CREATE TABLE IF NOT EXISTS outreach_logs (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES user_profiles(id) ON DELETE CASCADE,
        founder_id TEXT REFERENCES founders(id) ON DELETE CASCADE,
        subject TEXT NOT NULL,
        body TEXT NOT NULL,
        matched_reasons JSONB DEFAULT '[]',
        status TEXT DEFAULT 'Draft',
        sent_to_test_email TEXT,
        sent_at TIMESTAMP,
        updated_at TIMESTAMP DEFAULT NOW()
      );
    `);

    const foundersPath = path.join(__dirname, '../../data/founders.json');
    const founders = JSON.parse(fs.readFileSync(foundersPath, 'utf-8'));

    for (const f of founders) {
      await client.query(
        `INSERT INTO founders (
          id, name, role, company, company_domain, hq_city, stage,
          sector, tech_stack, education, past_companies,
          background_summary, recent_hook, email_pattern, inferred_email, hiring_focus
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
        ON CONFLICT (id) DO UPDATE SET
          name = EXCLUDED.name,
          role = EXCLUDED.role,
          company = EXCLUDED.company,
          company_domain = EXCLUDED.company_domain,
          hq_city = EXCLUDED.hq_city,
          stage = EXCLUDED.stage,
          sector = EXCLUDED.sector,
          tech_stack = EXCLUDED.tech_stack,
          education = EXCLUDED.education,
          past_companies = EXCLUDED.past_companies,
          background_summary = EXCLUDED.background_summary,
          recent_hook = EXCLUDED.recent_hook,
          email_pattern = EXCLUDED.email_pattern,
          inferred_email = EXCLUDED.inferred_email,
          hiring_focus = EXCLUDED.hiring_focus`,
        [
          f.id, f.name, f.role, f.company, f.company_domain, f.hq_city, f.stage,
          JSON.stringify(f.sector), JSON.stringify(f.tech_stack),
          JSON.stringify(f.education), JSON.stringify(f.past_companies),
          f.background_summary, f.recent_hook, f.email_pattern,
          f.inferred_email, JSON.stringify(f.hiring_focus)
        ]
      );
    }

    console.log(`DB initialized. Seeded ${founders.length} Indian startup founders.`);
  } finally {
    client.release();
  }
}
