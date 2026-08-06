# 🎬 FilmVault · Backend

API REST en **Node.js + Express** que persiste las colecciones, reseñas y el
cache de películas de FilmVault en **PostgreSQL** (pensado para **Supabase**),
y que además hace de **proxy de TMDB** para no exponer la API key en el
navegador.

La identidad la maneja **Supabase Auth** (email + contraseña): el frontend
inicia sesión contra Supabase y manda el JWT resultante en
`Authorization: Bearer <token>`; el backend lo verifica contra Supabase
(`auth.getUser`) en cada request antes de tocar los datos de ese usuario.

---

## Endpoints

| Método | Ruta                              | Qué hace                                              |
|--------|-----------------------------------|--------------------------------------------------------|
| GET    | `/api/health`                     | Chequeo de salud (sin auth).                           |
| GET    | `/api/tmdb/provider/:id`           | Proxy TMDB: descubrir por plataforma de streaming.      |
| GET    | `/api/tmdb/search?q=`              | Proxy TMDB: búsqueda.                                   |
| GET    | `/api/tmdb/movie/:id`              | Proxy TMDB: detalle.                                    |
| GET    | `/api/state`                       | Estado completo del usuario (colecciones+reseñas+cache).|
| POST   | `/api/collections`                 | Crea/actualiza metadatos de una colección.              |
| POST   | `/api/collections/reorder`         | Persiste el nuevo orden de las colecciones.             |
| DELETE | `/api/collections/:id`             | Elimina una colección (en cascada).                     |
| POST   | `/api/collections/:id/movies`      | Añade una película a la colección.                      |
| DELETE | `/api/collections/:id/movies/:mid` | Quita una película de la colección.                     |
| POST   | `/api/movies`                      | Cachea/actualiza el snapshot de una película.           |
| GET    | `/api/reviews/:movieId`            | Reseñas de otros usuarios sobre esa película.           |
| PUT    | `/api/reviews/:movieId`            | Crea/actualiza la reseña personal de una película.      |
| DELETE | `/api/reviews/:movieId`            | Elimina la reseña de una película.                      |

Todas las rutas excepto `/api/health` y `/api/tmdb/*` requieren
`Authorization: Bearer <access_token>` de una sesión válida de Supabase Auth.

---

## Desarrollo local

```bash
npm install
cp .env.example .env      # completa DATABASE_URL, TMDB_API_KEY, SUPABASE_URL, SUPABASE_SECRET_KEY
npm run migrate           # crea/actualiza las tablas en la base de datos
npm run dev                # http://localhost:4000
```

`SUPABASE_URL` y `SUPABASE_SECRET_KEY` salen del mismo proyecto de Supabase
usado para la base de datos (**Project Settings → API**). La secret key
**nunca** debe llegar al frontend — solo se usa aquí para verificar tokens.

---

## 📁 Estructura

```
FilmVault-Backend/
├── src/
│   ├── server.js          # app Express, CORS, middlewares, montaje de rutas
│   ├── db.js               # pool de PostgreSQL
│   ├── supabaseAdmin.js      # cliente Supabase (verifica JWTs de sesión)
│   ├── tmdb.js              # cliente TMDB con cache en memoria
│   ├── util.js               # uuid() / nowISO()
│   ├── middleware/user.js     # verifica el JWT de Authorization: Bearer
│   └── routes/                # state, collections, movies, reviews, tmdb
├── migrations/                 # 001 esquema, 002 FK reviews, 003 Supabase Auth
└── scripts/migrate.js           # aplica migraciones pendientes vía DATABASE_URL
```
