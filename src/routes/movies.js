import { Router } from 'express';
import { query } from '../db.js';

const router = Router();

// Cache compartido de snapshots de películas (título, poster, etc.) usado por todas las colecciones.
// Es intencionalmente global (no por usuario) para no repetir datos de TMDB en cada colección;
// a cambio, se sanitizan tamaños/formatos para que un cliente con datos corruptos no degrade lo que ven los demás.
router.post('/', async (req, res, next) => {
   try {
      const { id, title, poster_path, release_date, vote_average } = req.body || {};
      if (id == null || !title) return res.status(400).json({ error: 'Faltan campos requeridos: id, title.' });

      const safeTitle = String(title).slice(0, 300);
      const safePoster =
         typeof poster_path === 'string' && /^\/[\w./-]{1,200}$/.test(poster_path) ? poster_path : null;
      const safeReleaseDate = typeof release_date === 'string' ? release_date.slice(0, 20) : '';
      const safeVote = Number.isFinite(Number(vote_average))
         ? Math.min(10, Math.max(0, Number(vote_average)))
         : 0;

      await query(
         `insert into movies (id, title, poster_path, release_date, vote_average)
          values ($1, $2, $3, $4, $5)
          on conflict (id) do update set
             title = excluded.title,
             poster_path = excluded.poster_path,
             release_date = excluded.release_date,
             vote_average = excluded.vote_average`,
         [String(id).slice(0, 32), safeTitle, safePoster, safeReleaseDate, safeVote]
      );

      res.status(204).end();
   } catch (err) {
      next(err);
   }
});

export default router;
