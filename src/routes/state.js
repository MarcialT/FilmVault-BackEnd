import { Router } from 'express';
import { pool, query } from '../db.js';
import { uuid, nowISO } from '../util.js';

const router = Router();

const DEFAULT_COLLECTIONS = [
   { name: 'Pendientes', description: 'Peliculas que quiero ver', color: '#6d6cff' },
   { name: 'Vistas', description: 'Peliculas que ya vi', color: '#2ecc71' },
   { name: 'Favoritas', description: 'Mis imprescindibles', color: '#f5c518' },
];

async function seedDefaultCollectionsIfEmpty(userId) {
   // pg_advisory_xact_lock serializa este bloque por usuario: si dos pestañas
   // llegan a la vez para un usuario nuevo, la segunda espera a que la primera
   // termine (y libere el lock al hacer commit) y ya encuentra colecciones,
   // evitando sembrar el set por defecto duplicado.
   const client = await pool.connect();
   try {
      await client.query('begin');
      await client.query('select pg_advisory_xact_lock(hashtext($1))', [userId]);

      const { rows: existing } = await client.query('select 1 from collections where user_id = $1 limit 1', [
         userId,
      ]);

      if (existing.length === 0) {
         const now = nowISO();
         for (let i = 0; i < DEFAULT_COLLECTIONS.length; i++) {
            const c = DEFAULT_COLLECTIONS[i];
            await client.query(
               `insert into collections (id, user_id, name, description, color, sort_order, created_at)
                values ($1, $2, $3, $4, $5, $6, $7)`,
               [uuid(), userId, c.name, c.description, c.color, i, now]
            );
         }
      }

      await client.query('commit');
   } catch (err) {
      await client.query('rollback').catch(() => {});
      throw err;
   } finally {
      client.release();
   }
}

router.get('/', async (req, res, next) => {
   try {
      const userId = req.userId;

      await seedDefaultCollectionsIfEmpty(userId);

      const { rows: collectionRows } = await query(
         `select c.id, c.name, c.description, c.color, c.cover_movie_id as "coverMovieId",
                 c.created_at as "createdAt",
                 coalesce(array_remove(array_agg(cm.movie_id order by cm.added_at), null), '{}') as "movieIds"
          from collections c
          left join collection_movies cm on cm.collection_id = c.id
          where c.user_id = $1
          group by c.id
          order by c.sort_order asc, c.created_at asc`,
         [userId]
      );

      const { rows: movieRows } = await query(
         `select distinct m.id, m.title, m.poster_path as "poster_path",
                 m.release_date as "release_date", m.vote_average as "vote_average"
          from movies m
          join collection_movies cm on cm.movie_id = m.id
          join collections c on c.id = cm.collection_id
          where c.user_id = $1`,
         [userId]
      );

      const { rows: reviewRows } = await query(
         `select id, movie_id as "movieId", rating, comment,
                 created_at as "createdAt", updated_at as "updatedAt"
          from reviews where user_id = $1`,
         [userId]
      );

      const movies = {};
      movieRows.forEach((m) => {
         movies[m.id] = { ...m, vote_average: m.vote_average != null ? Number(m.vote_average) : 0 };
      });

      const reviews = {};
      reviewRows.forEach((r) => {
         reviews[r.movieId] = r;
      });

      res.json({ collections: collectionRows, reviews, movies });
   } catch (err) {
      next(err);
   }
});

export default router;
