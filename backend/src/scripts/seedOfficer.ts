import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import readline from 'node:readline/promises';
import { stdin as input, stdout as output } from 'node:process';
import { pool } from '../config/database.js';

const rl = readline.createInterface({ input, output });

async function askRequired(prompt: string): Promise<string> {
  const answer = (await rl.question(prompt)).trim();
  if (!answer) {
    throw new Error(`Value is required for: ${prompt}`);
  }
  return answer;
}

async function askInteger(prompt: string): Promise<number> {
  const raw = await askRequired(prompt);
  const value = Number.parseInt(raw, 10);
  if (Number.isNaN(value) || value < 1) {
    throw new Error(`Expected a positive integer for: ${prompt}`);
  }
  return value;
}

async function main(): Promise<void> {
  try {
    const activeTerm = await pool.query<{ term_id: number; name: string }>(
      'SELECT term_id, name FROM term WHERE is_active = TRUE LIMIT 1'
    );

    let termId: number;
    if (activeTerm.rows[0]) {
      termId = activeTerm.rows[0].term_id;
      console.log(`Using active term: ${activeTerm.rows[0].name}`);
    } else {
      const termName = await askRequired('Active term name (e.g. First Semester 2026-2027): ');
      const startDate = await askRequired('Term start date (YYYY-MM-DD): ');
      const endDate = await askRequired('Term end date (YYYY-MM-DD): ');
      const termResult = await pool.query<{ term_id: number }>(
        `INSERT INTO term (name, start_date, end_date, is_active)
         VALUES ($1, $2, $3, TRUE)
         RETURNING term_id`,
        [termName, startDate, endDate]
      );
      termId = termResult.rows[0].term_id;
      console.log(`Created active term (id: ${termId})`);
    }

    const idNumber = await askRequired('ID Number (e.g. 23-1842): ');
    const email = await askRequired('Email: ');
    const firstName = await askRequired('First Name: ');
    const lastName = await askRequired('Last Name: ');
    const yearLevel = await askInteger('Year Level (1-4): ');
    const password = await askRequired('Password: ');
    const position = await askRequired('Officer Position (e.g. President): ');

    const passwordHash = await bcrypt.hash(password, 10);
    const qrToken = crypto.randomUUID();

    const userResult = await pool.query<{ user_id: number }>(
      `INSERT INTO app_user (email, password_hash, id_number, first_name, last_name, year_level, qr_token)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING user_id`,
      [email, passwordHash, idNumber, firstName, lastName, yearLevel, qrToken]
    );

    const userId = userResult.rows[0].user_id;

    await pool.query(
      `INSERT INTO officer_position (user_id, term_id, position)
       VALUES ($1, $2, $3)`,
      [userId, termId, position]
    );

    console.log(`Officer provisioned: ${firstName} ${lastName} (${idNumber}) as ${position}`);
  } finally {
    rl.close();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
