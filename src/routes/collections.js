import { Router } from 'express';
import { pool, query } from '../db.js';

const router = Router();

// Crea o actualiza los metadatos de una colección (no toca las películas que contiene).
router.post('/', async (req, res, next) => {
   try {
      const { id, name, description, color, coverMovieId, createdAt } = req.body || {};
      if (!id || !name) return res.status(400).json({ error: 'Faltan campos requeridos: id, name.' });

      const result = await query(
         `insert into collections (id, user_id, name, description, color, cover_movie_id, sort_order, created_at)
          values ($1, $2, $3, $4, $5, $6,
                  coalesce((select max(sort_order) + 1 from collections where user_id = $2), 0),
                  coalesce($7, now()))
          on conflict (id) do update set
             name = excluded.name,
             description = excluded.description,
             color = excluded.color,
             cover_movie_id = excluded.cover_movie_id
          where collections.user_id = $2`,
         [id, req.userId, name, description || '', color || null, coverMovieId || null, createdAt || null]
      );

      // El WHERE del ON CONFLICT hace que el UPDATE no afecte ninguna fila si el
      // id ya pertenece a OTRO usuario (colisión de id client-generado): sin este
      // chequeo, el cliente creía haber guardado la colección cuando en realidad
      // el servidor no escribió nada.
      if (result.rowCount === 0) {
         return res.status(409).json({ error: 'Ese id de colección ya está en uso por otro usuario.' });
      }

      res.status(204).end();
   } catch (err) {
      next(err);
   }
});

router.post('/reorder', async (req, res, next) => {
   const { order } = req.body || {};
   if (!Array.isArray(order)) return res.status(400).json({ error: 'Se esperaba { order: string[] }.' });

   // Una sola transacción: si cualquier update falla, se revierte todo el
   // reorden en vez de dejar unas colecciones con sort_order nuevo y otras viejo.
   const client = await pool.connect();
   try {
      await client.query('begin');
      for (let index = 0; index < order.length; index++) {
         await client.query('update collections set sort_order = $1 where id = $2 and user_id = $3', [
            index,
            order[index],
            req.userId,
         ]);
      }
      await client.query('commit');
      res.status(204).end();
   } catch (err) {
      await client.query('rollback').catch(() => {});
      next(err);
   } finally {
      client.release();
   }
});

router.delete('/:id', async (req, res, next) => {
   try {
      await query('delete from collections where id = $1 and user_id = $2', [req.params.id, req.userId]);
      res.status(204).end();
   } catch (err) {
      next(err);
   }
});

router.post('/:id/movies', async (req, res, next) => {
   try {
      const { movieId } = req.body || {};
      if (!movieId) return res.status(400).json({ error: 'Falta movieId.' });

      const { rows } = await query('select 1 from collections where id = $1 and user_id = $2', [
         req.params.id,
         req.userId,
      ]);
      if (!rows.length) return res.status(404).json({ error: 'Colección no encontrada.' });

      await query(
         `insert into collection_movies (collection_id, movie_id)
          values ($1, $2)
          on conflict (collection_id, movie_id) do nothing`,
         [req.params.id, String(movieId)]
      );

      res.status(204).end();
   } catch (err) {
      next(err);
   }
});

router.delete('/:id/movies/:movieId', async (req, res, next) => {
   try {
      await query(
         `delete from collection_movies
          using collections
          where collection_movies.collection_id = collections.id
            and collections.user_id = $1
            and collection_movies.collection_id = $2
            and collection_movies.movie_id = $3`,
         [req.userId, req.params.id, req.params.movieId]
      );
      res.status(204).end();
   } catch (err) {
      next(err);
   }
});

export default router;
