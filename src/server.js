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
import usersRoutes from './routes/users.js';
import authRoutes from './routes/auth.js';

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
      allowedHeaders: ['Content-Type', 'Authorization'],
   })
);

app.get('/api/health', (req, res) => res.json({ ok: true, service: 'filmvault-backend' }));

app.use('/api/tmdb', tmdbRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/auth', authRoutes);

app.use('/api/state', requireUser, stateRoutes);
app.use('/api/collections', requireUser, collectionsRoutes);
app.use('/api/movies', requireUser, moviesRoutes);
app.use('/api/reviews', requireUser, reviewsRoutes);

app.use((req, res) => res.status(404).json({ error: 'Ruta no encontrada.' }));

// Códigos de error de PostgreSQL que reflejan un problema del request (no del
// servidor): sin este mapeo, una violación de FK o de unicidad se reportaba
// como 500 genérico en vez de un 4xx accionable para el cliente.
const PG_ERROR_STATUS = {
   '23503': 409, // foreign_key_violation
   '23505': 409, // unique_violation
   '23514': 400, // check_violation
};

// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
   console.error(err);
   const status = err.status || PG_ERROR_STATUS[err.code] || 500;
   const message = PG_ERROR_STATUS[err.code]
      ? 'La operación no es válida con el estado actual de los datos (referencia inexistente o duplicada).'
      : err.message || 'Error interno del servidor.';
   res.status(status).json({ error: message });
});

const port = process.env.PORT || 4000;
app.listen(port, () => {
   console.log(`FilmVault backend escuchando en el puerto ${port}`);
});
