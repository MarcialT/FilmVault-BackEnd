import { query } from '../db.js';
import { supabaseAdmin } from '../supabaseAdmin.js';

// Antes era un Set (visto/no visto): una vez insertado el usuario, un cambio
// de email posterior (supabase.auth.updateUser({email}) desde el perfil)
// nunca se reflejaba en public.users hasta reiniciar el proceso, porque el
// upsert solo corría "la primera vez que se ve" ese userId. Cachear el email
// en vez de un booleano deja resincronizar cuando cambia, sin pagar una
// query por request en el caso común (email sin cambios).
const lastSyncedEmail = new Map();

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

   if (lastSyncedEmail.get(userId) !== data.user.email) {
      const metadata = data.user.user_metadata || {};
      try {
         await query(
            `insert into users (id, email, username)
             values ($1, $2, $3)
             on conflict (id) do update set
               email = excluded.email,
               username = coalesce(users.username, excluded.username)`,
            [userId, data.user.email, metadata.username || null]
         );
         lastSyncedEmail.set(userId, data.user.email);
      } catch (err) {
         return next(err);
      }
   }

   next();
}
