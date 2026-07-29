import { Router } from 'express';
import { query } from '../db.js';

const router = Router();

// Cache compartido de snapshots de películas (título, poster, etc.) usado por todas las colecciones.
router.post('/', async (req, res, next) => {
   try {
      const { id, title, poster_path, release_date, vote_average } = req.body || {};
      if (id == null || !title) return res.status(400).json({ error: 'Faltan campos requeridos: id, title.' });

      await query(
         `insert into movies (id, title, poster_path, release_date, vote_average)
          values ($1, $2, $3, $4, $5)
          on conflict (id) do update set
             title = excluded.title,
             poster_path = excluded.poster_path,
             release_date = excluded.release_date,
             vote_average = excluded.vote_average`,
         [String(id), title, poster_path || null, release_date || '', vote_average || 0]
      );

      res.status(204).end();
   } catch (err) {
      next(err);
   }
});

export default router;
