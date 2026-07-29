import 'dotenv/config';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.join(__dirname, '..', 'migrations');

if (!process.env.DATABASE_URL) {
   console.error('Falta DATABASE_URL en el entorno (.env o variables de Railway).');
   process.exit(1);
}

const client = new pg.Client({
   connectionString: process.env.DATABASE_URL,
   ssl: { rejectUnauthorized: false },
});

try {
   await client.connect();

   // Registro de migraciones ya aplicadas, para que correr este script varias
   // veces (o después de agregar un archivo nuevo) no reintente los que ya
   // corrieron — algunas migraciones (ej: "add constraint") no son idempotentes.
   await client.query(`
      create table if not exists schema_migrations (
         filename text primary key,
         applied_at timestamptz not null default now()
      )
   `);

   const { rows: appliedRows } = await client.query('select filename from schema_migrations');
   const applied = new Set(appliedRows.map((r) => r.filename));

   const files = readdirSync(MIGRATIONS_DIR)
      .filter((f) => f.endsWith('.sql'))
      .sort();

   let ranAny = false;
   for (const file of files) {
      if (applied.has(file)) continue;
      ranAny = true;
      const sql = readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      await client.query('begin');
      try {
         await client.query(sql);
         await client.query('insert into schema_migrations (filename) values ($1)', [file]);
         await client.query('commit');
         console.log(`✓ ${file}`);
      } catch (err) {
         await client.query('rollback');
         throw new Error(`Fallo aplicando ${file}: ${err.message}`);
      }
   }

   console.log(ranAny ? 'Migraciones aplicadas correctamente.' : 'No hay migraciones nuevas por aplicar.');
} catch (err) {
   console.error('Error aplicando migraciones:', err.message);
   process.exitCode = 1;
} finally {
   await client.end();
}
