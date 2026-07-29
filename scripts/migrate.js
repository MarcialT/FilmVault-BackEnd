import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

if (!process.env.DATABASE_URL) {
   console.error('Falta DATABASE_URL en el entorno (.env o variables de Railway).');
   process.exit(1);
}

const sql = readFileSync(path.join(__dirname, '..', 'migrations', '001_init.sql'), 'utf8');

const client = new pg.Client({
   connectionString: process.env.DATABASE_URL,
   ssl: { rejectUnauthorized: false },
});

try {
   await client.connect();
   await client.query(sql);
   console.log('Migración aplicada correctamente.');
} catch (err) {
   console.error('Error aplicando la migración:', err.message);
   process.exitCode = 1;
} finally {
   await client.end();
}
