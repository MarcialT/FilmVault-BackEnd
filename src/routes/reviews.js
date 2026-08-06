import { Router } from 'express';
import { query } from '../db.js';
import { uuid } from '../util.js';

const router = Router();

// Reseñas de otros usuarios sobre esta pelicula (la propia se maneja aparte,
// vía /api/state, para no duplicarla en la vista de detalle).
router.get('/:movieId', async (req, res, next) => {
   try {
      const { rows } = await query(
         `select r.movie_id as "movieId", r.rating, r.comment, r.updated_at as "updatedAt",
                 coalesce(u.username, 'Usuario') as username
          from reviews r
          join users u on u.id = r.user_id
          where r.movie_id = $1 and r.user_id <> $2
          order by r.updated_at desc`,
         [req.params.movieId, req.userId]
      );
      res.json(rows);
   } catch (err) {
      next(err);
   }
});

router.put('/:movieId', async (req, res, next) => {
   try {
      const { rating, comment } = req.body || {};
      const r = Number(rating);
      if (!Number.isInteger(r) || r < 1 || r > 5) {
         return res.status(400).json({ error: 'rating debe ser un entero entre 1 y 5.' });
      }

      const { rows } = await query(
         `insert into reviews (id, user_id, movie_id, rating, comment, created_at, updated_at)
          values ($1, $2, $3, $4, $5, now(), now())
          on conflict (user_id, movie_id) do update set
             rating = excluded.rating,
             comment = excluded.comment,
             updated_at = now()
          returning id, movie_id as "movieId", rating, comment,
                    created_at as "createdAt", updated_at as "updatedAt"`,
         [uuid(), req.userId, req.params.movieId, r, (comment || '').slice(0, 500)]
      );

      res.json(rows[0]);
   } catch (err) {
      next(err);
   }
});

router.delete('/:movieId', async (req, res, next) => {
   try {
      await query('delete from reviews where user_id = $1 and movie_id = $2', [req.userId, req.params.movieId]);
      res.status(204).end();
   } catch (err) {
      next(err);
   }
});

export default router;
