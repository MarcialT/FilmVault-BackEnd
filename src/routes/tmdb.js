import { Router } from 'express';
import * as tmdb from '../tmdb.js';

const router = Router();

router.get('/provider/:id', async (req, res, next) => {
   if (!/^\d+$/.test(req.params.id)) {
      return res.status(400).json({ error: 'El id de plataforma debe ser numérico.' });
   }
   try {
      res.json(await tmdb.byProvider(req.params.id));
   } catch (err) {
      next(err);
   }
});

router.get('/search', async (req, res, next) => {
   try {
      res.json(await tmdb.search(req.query.q));
   } catch (err) {
      next(err);
   }
});

router.get('/movie/:id', async (req, res, next) => {
   // Los ids de TMDB son siempre enteros; sin esta validación, :id viajaba sin
   // encodear hasta la URL de TMDB (ver tmdb.js) y podía inyectar segmentos de
   // ruta o parámetros de query adicionales hacia la API externa.
   if (!/^\d+$/.test(req.params.id)) {
      return res.status(400).json({ error: 'El id de película debe ser numérico.' });
   }
   try {
      res.json(await tmdb.detail(req.params.id));
   } catch (err) {
      next(err);
   }
});

export default router;
