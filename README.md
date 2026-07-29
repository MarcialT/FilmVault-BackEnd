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
| GET    | `/api/tmdb/popular`                | Proxy TMDB: populares.                                  |
| GET    | `/api/tmdb/trending`               | Proxy TMDB: tendencia semanal.                          |
| GET    | `/api/tmdb/search?q=`              | Proxy TMDB: búsqueda.                                   |
| GET    | `/api/tmdb/movie/:id`              | Proxy TMDB: detalle.                                    |
| GET    | `/api/state`                       | Estado completo del usuario (colecciones+reseñas+cache).|
| POST   | `/api/collections`                 | Crea/actualiza metadatos de una colección.              |
| POST   | `/api/collections/reorder`         | Persiste el nuevo orden de las colecciones.             |
| DELETE | `/api/collections/:id`             | Elimina una colección (en cascada).                     |
| POST   | `/api/collections/:id/movies`      | Añade una película a la colección.                      |
| DELETE | `/api/collections/:id/movies/:mid` | Quita una película de la colección.                     |
| POST   | `/api/movies`                      | Cachea/actualiza el snapshot de una película.           |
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

## 🚀 Desplegar

### 1. Base de datos — Supabase

1. Crea un proyecto en <https://supabase.com>.
2. Ve a **Project Settings → Database → Connection string → URI** y copia la
   cadena. **Usa el puerto `6543` (Transaction pooler), no el `5432`**: el
   `5432` directo lo bloquean/resetean muchas redes (ISP, redes corporativas)
   y además Railway funciona mejor contra el pooler.
3. Pega esa URL en `DATABASE_URL`.
   > Si al migrar ves `ECONNRESET` o `timeout expired`, es casi siempre el
   > puerto `5432` bloqueado por tu red — cambia a `6543` en la URL.
4. Corre las migraciones desde tu máquina apuntando a esa URL:
   ```bash
   npm run migrate
   ```
   (o pega el contenido de [`migrations/001_init.sql`](migrations/001_init.sql)
   directamente en el **SQL Editor** de Supabase).

### 2. API — Railway

1. Crea un proyecto nuevo en <https://railway.app> → **Deploy from GitHub repo**
   (sube esta carpeta `FilmVault-Backend` como repositorio, o usa
   `railway up` desde la CLI).
2. Railway detecta Node.js automáticamente y ejecuta `npm install` + `npm start`.
3. En **Variables**, agrega:
   - `DATABASE_URL` → la cadena de Supabase.
   - `TMDB_API_KEY` → tu API key de <https://www.themoviedb.org/settings/api>.
   - `SUPABASE_URL` / `SUPABASE_SECRET_KEY` → de **Project Settings → API**.
   - `CORS_ORIGIN` → la URL de tu frontend en Vercel (ej.
     `https://filmvault.vercel.app`). Puedes poner varias separadas por coma.
   - Railway ya inyecta `PORT` automáticamente, no hace falta definirlo.
   - Requiere **Node.js 22+** (`@supabase/supabase-js` necesita WebSocket
     nativo); ya está fijado en `engines` de `package.json`.
4. Despliega. Railway te da una URL pública tipo
   `https://filmvault-backend-production.up.railway.app`.
5. Verifica con `GET /api/health`.
6. Copia esa URL: la necesitas para configurar el frontend
   (`src/utils/apiConfig.js` en `FilmVault-FrontEnd`).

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
