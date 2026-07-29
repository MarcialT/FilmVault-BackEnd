import { Router } from 'express';
import * as tmdb from '../tmdb.js';

const router = Router();

router.get('/popular', async (req, res, next) => {
   try {
      res.json(await tmdb.popular());
   } catch (err) {
      next(err);
   }
});

router.get('/trending', async (req, res, next) => {
   try {
      res.json(await tmdb.trending());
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
   try {
      res.json(await tmdb.detail(req.params.id));
   } catch (err) {
      next(err);
   }
});

export default router;
