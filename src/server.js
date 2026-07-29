import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import { requireUser } from './middleware/user.js';
import tmdbRoutes from './routes/tmdb.js';
import stateRoutes from './routes/state.js';
import collectionsRoutes from './routes/collections.js';
import moviesRoutes from './routes/movies.js';
import reviewsRoutes from './routes/reviews.js';

const app = express();

const allowedOrigins = (process.env.CORS_ORIGIN || '')
   .split(',')
   .map((o) => o.trim())
   .filter(Boolean);

app.use(helmet());
app.use(morgan('tiny'));
app.use(express.json({ limit: '256kb' }));
app.use(
   cors({
      origin(origin, callback) {
         if (!origin || allowedOrigins.length === 0 || allowedOrigins.includes(origin)) {
            return callback(null, true);
         }
         callback(new Error('Origen no permitido por CORS.'));
      },
      allowedHeaders: ['Content-Type', 'x-user-id'],
   })
);

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'filmvault-backend' }));

app.use('/api/tmdb', tmdbRoutes);

app.use('/api/state', requireUser, stateRoutes);
app.use('/api/collections', requireUser, collectionsRoutes);
app.use('/api/movies', requireUser, moviesRoutes);
app.use('/api/reviews', requireUser, reviewsRoutes);

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
   console.error(err);
   res.status(err.status || 500).json({ error: err.message || 'Error interno del servidor.' });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
   console.log(`FilmVault backend escuchando en el puerto ${port}`);
});
