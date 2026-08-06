import { Router } from 'express';
import { query } from '../db.js';
import { supabaseAdmin } from '../supabaseAdmin.js';

const router = Router();

const GENERIC_ERROR = 'Correo o contraseña incorrectos.';

// El login acepta correo o nombre de usuario. Resolver el username a un
// correo y devolverlo al navegador (como hacía antes /resolve-email)
// permitía enumerar qué correo tiene registrado un username dado. Para
// evitarlo, la verificación de credenciales se hace aquí server-side con la
// clave de servicio: el cliente nunca ve el correo real, solo un error
// genérico igual de ambiguo que si el usuario no existiera.
router.post('/login', async (req, res, next) => {
   try {
      const { identifier, password } = req.body || {};
      if (!identifier || !password) {
         return res.status(400).json({ error: 'Completa tu correo/usuario y contraseña.' });
      }

      let email = String(identifier).trim();
      if (!email.includes('@')) {
         const { rows } = await query('select email from users where lower(username) = lower($1) limit 1', [email]);
         if (!rows.length || !rows[0].email) {
            return res.status(400).json({ error: GENERIC_ERROR });
         }
         email = rows[0].email;
      }

      const { data, error } = await supabaseAdmin.auth.signInWithPassword({ email, password });
      if (error || !data.session) {
         return res.status(400).json({ error: GENERIC_ERROR });
      }

      res.json({ session: data.session });
   } catch (err) {
      next(err);
   }
});

export default router;
