#!/usr/bin/env node
/**
 * Export PostgreSQL database to SQL dump in ./exports/
 * Requires pg_dump on PATH (PostgreSQL client tools).
 *
 * Usage: npm run db:export
 */
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const host = process.env.DB_HOST || 'localhost';
const port = process.env.DB_PORT || '5432';
const db = process.env.DB_NAME || 'twz_extinguisher_db';
const user = process.env.DB_USER || 'postgres';
const pass = process.env.DB_PASS || '';

const outDir = path.join(__dirname, '..', 'exports');
if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const outfile = path.join(outDir, `twz_${db}_${stamp}.sql`);

const env = { ...process.env, PGPASSWORD: pass };

try {
  execSync('pg_dump --version', { stdio: 'ignore' });
} catch {
  console.error('pg_dump not found. Install PostgreSQL client tools and retry.');
  process.exit(1);
}

const cmd = [
  'pg_dump',
  `-h ${host}`,
  `-p ${port}`,
  `-U ${user}`,
  `-d ${db}`,
  '--no-owner',
  '--no-acl',
  `-f "${outfile}"`,
].join(' ');

console.log(`Exporting ${db}@${host}:${port} → ${outfile}`);
execSync(cmd, { env, stdio: 'inherit', shell: true });
console.log('Database export complete.');
