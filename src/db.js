import pg from 'pg';

if (!process.env.DATABASE_URL) {
   throw new Error('Falta la variable de entorno DATABASE_URL.');
}

export const pool = new pg.Pool({
   connectionString: process.env.DATABASE_URL,
   ssl: { rejectUnauthorized: false },
   max: 10,
});

export function query(text, params) {
   return pool.query(text, params);
}
