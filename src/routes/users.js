import { Router } from 'express';
import multer from 'multer';
import { query } from '../db.js';
import { requireUser } from '../middleware/user.js';
import { uploadAvatar } from '../avatarStorage.js';

const router = Router();

const upload = multer({
   storage: multer.memoryStorage(),
   limits: { fileSize: 3 * 1024 * 1024 },
   fileFilter: (req, file, cb) => {
      cb(null, ['image/png', 'image/jpeg', 'image/webp'].includes(file.mimetype));
   },
});

// 3-20 caracteres, letras/números/guion bajo/punto: evita nombres de usuario
// vacíos o con caracteres que rompan URLs o menciones más adelante.
const USERNAME_PATTERN = /^[a-zA-Z0-9_.]{3,20}$/;

export function isValidUsername(username) {
   return typeof username === 'string' && USERNAME_PATTERN.test(username);
}

// Público a propósito: se consulta durante el registro, antes de que exista
// una sesión de Supabase Auth con la que autenticar el request.
router.get('/check-username', async (req, res, next) => {
   try {
      const username = (req.query.username || '').trim();
      if (!isValidUsername(username)) {
         return res.json({ available: false, reason: 'invalid' });
      }

      const { rows } = await query('select 1 from users where lower(username) = lower($1) limit 1', [username]);
      res.json({ available: rows.length === 0 });
   } catch (err) {
      next(err);
   }
});

router.get('/me', requireUser, async (req, res, next) => {
   try {
      const { rows } = await query('select id, email, username, avatar_url, created_at from users where id = $1', [
         req.userId,
      ]);
      const user = rows[0];
      res.json({
         id: user.id,
         email: user.email,
         username: user.username,
         avatarUrl: user.avatar_url,
         createdAt: user.created_at,
      });
   } catch (err) {
      next(err);
   }
});

router.patch('/me', requireUser, async (req, res, next) => {
   try {
      const username = String(req.body?.username || '').trim();
      if (!isValidUsername(username)) {
         return res.status(400).json({ error: 'El nombre de usuario debe tener 3-20 caracteres (letras, números, "_" o ".").' });
      }

      const { rows: taken } = await query(
         'select 1 from users where lower(username) = lower($1) and id <> $2 limit 1',
         [username, req.userId]
      );
      if (taken.length) {
         return res.status(409).json({ error: 'Ese nombre de usuario ya está en uso.' });
      }

      await query('update users set username = $1 where id = $2', [username, req.userId]);
      res.json({ username });
   } catch (err) {
      next(err);
   }
});

router.post('/me/avatar', requireUser, upload.single('avatar'), async (req, res, next) => {
   try {
      if (!req.file) {
         return res.status(400).json({ error: 'Sube una imagen png, jpeg o webp de hasta 3MB.' });
      }

      const avatarUrl = await uploadAvatar(req.userId, req.file.buffer, req.file.mimetype);
      await query('update users set avatar_url = $1 where id = $2', [avatarUrl, req.userId]);
      res.json({ avatarUrl });
   } catch (err) {
      next(err);
   }
});

// Los errores de multer (archivo muy grande, tipo rechazado por fileFilter)
// llegan sin `status`, así que sin esto el handler global de server.js los
// reporta como 500 en vez de un 400 accionable.
// eslint-disable-next-line no-unused-vars
router.use((err, req, res, next) => {
   if (err instanceof multer.MulterError) {
      return res.status(400).json({ error: 'La imagen debe ser png, jpeg o webp de hasta 3MB.' });
   }
   next(err);
});

export default router;
