import { query } from '../db.js';
import { supabaseAdmin } from '../supabaseAdmin.js';

const knownUsers = new Set();

// Antes, la identidad venía de un header x-user-id que el propio cliente
// elegía (sin verificación alguna) — cualquiera que conociera/filtrara el
// UUID de otra persona podía suplantarla por completo (IDOR total). Ahora el
// cliente manda el JWT que Supabase Auth emite tras el login, y se verifica
// contra Supabase antes de confiar en el id.
export async function requireUser(req, res, next) {
   const authHeader = req.get('authorization') || '';
   const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
   if (!token) {
      return res.status(401).json({ error: 'Falta el header Authorization: Bearer <token>.' });
   }

   const { data, error } = await supabaseAdmin.auth.getUser(token);
   if (error || !data?.user) {
      return res.status(401).json({ error: 'Token de sesión inválido o expirado.' });
   }

   const userId = data.user.id;
   req.userId = userId;
   req.userEmail = data.user.email;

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
