# 🎬 FilmVault · Backend

API REST en **Node.js + Express** que persiste las colecciones, reseñas y el
cache de películas de FilmVault en **PostgreSQL** (pensado para **Supabase**),
y que además hace de **proxy de TMDB** para no exponer la API key en el
navegador.

No hay login: cada visitante del front recibe un `x-user-id` (UUID) que se
genera una vez en el navegador y se guarda en `localStorage`. El backend usa
ese header para separar los datos de cada persona — sin contraseñas, pero con
persistencia real en base de datos (a diferencia de la versión anterior que
solo usaba `localStorage`).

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

Todas las rutas excepto `/api/health` y `/api/tmdb/*` requieren el header
`x-user-id: <uuid>`.

---

## Desarrollo local

```bash
npm install
cp .env.example .env      # completa DATABASE_URL y TMDB_API_KEY
npm run migrate           # crea las tablas en la base de datos
npm run dev                # http://localhost:4000
```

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
   - `CORS_ORIGIN` → la URL de tu frontend en Vercel (ej.
     `https://filmvault.vercel.app`). Puedes poner varias separadas por coma.
   - Railway ya inyecta `PORT` automáticamente, no hace falta definirlo.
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
│   ├── tmdb.js              # cliente TMDB con cache en memoria
│   ├── util.js               # uuid() / nowISO()
│   ├── middleware/user.js     # exige y valida x-user-id
│   └── routes/                # state, collections, movies, reviews, tmdb
├── migrations/001_init.sql     # esquema SQL
└── scripts/migrate.js           # aplica la migración vía DATABASE_URL
```
