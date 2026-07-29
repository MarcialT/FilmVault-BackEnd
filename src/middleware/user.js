import { query } from '../db.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const knownUsers = new Set();

export async function requireUser(req, res, next) {
   const userId = req.get('x-user-id');
   if (!userId || !UUID_RE.test(userId)) {
      return res.status(400).json({ error: 'Falta o es inválido el header x-user-id.' });
   }

   req.userId = userId;

   if (!knownUsers.has(userId)) {
      try {
         await query('insert into users (id) values ($1) on conflict (id) do nothing', [userId]);
         knownUsers.add(userId);
      } catch (err) {
         return next(err);
      }
   }

   next();
}
