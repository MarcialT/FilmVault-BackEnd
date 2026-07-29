const API_BASE = 'https://api.themoviedb.org/3';
const LANGUAGE = 'es-ES';
const REGION = 'VE';
const CACHE_TTL_MS = 5 * 60 * 1000;
const CACHE_MAX_ENTRIES = 300;

const cache = new Map();

function cacheSet(key, data) {
   // Purga entradas vencidas antes de insertar para no crecer sin límite
   // (proceso persistente en Railway: sin esto, cada búsqueda única quedaba en memoria para siempre).
   const now = Date.now();
   for (const [k, v] of cache) {
      if (now - v.at >= CACHE_TTL_MS) cache.delete(k);
   }
   if (cache.size >= CACHE_MAX_ENTRIES) {
      const oldestKey = cache.keys().next().value;
      cache.delete(oldestKey);
   }
   cache.set(key, { data, at: now });
}

function normalizeListItem(m) {
   return {
      id: m.id,
      title: m.title || m.name || 'Sin titulo',
      poster_path: m.poster_path || null,
      backdrop_path: m.backdrop_path || null,
      release_date: m.release_date || '',
      vote_average: m.vote_average || 0,
   };
}

function normalizeDetail(m) {
   return {
      id: m.id,
      title: m.title || m.name || 'Sin titulo',
      overview: m.overview || '',
      poster_path: m.poster_path || null,
      backdrop_path: m.backdrop_path || null,
      release_date: m.release_date || '',
      vote_average: m.vote_average || 0,
      genres: Array.isArray(m.genres) ? m.genres.map((g) => (typeof g === 'string' ? g : g.name)) : [],
   };
}

async function get(endpoint, params = {}) {
   const apiKey = process.env.TMDB_API_KEY;
   if (!apiKey) throw new Error('Falta TMDB_API_KEY en el entorno del servidor.');

   const url = new URL(`${API_BASE}${endpoint}`);
   url.searchParams.set('language', LANGUAGE);
   url.searchParams.set('region', REGION);
   url.searchParams.set('api_key', apiKey);
   for (const [k, v] of Object.entries(params)) {
      if (v != null && v !== '') url.searchParams.set(k, v);
   }

   const cacheKey = url.toString();
   const cached = cache.get(cacheKey);
   if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.data;

   const res = await fetch(cacheKey, { headers: { accept: 'application/json' } });
   if (!res.ok) {
      const err = new Error(`TMDB respondió ${res.status} ${res.statusText}`);
      // 404 de TMDB (película inexistente) se conserva tal cual; el resto se
      // reporta como 502 porque es un fallo del proveedor externo, no nuestro.
      err.status = res.status === 404 ? 404 : 502;
      throw err;
   }
   const data = await res.json();
   cacheSet(cacheKey, data);
   return data;
}

export async function popular() {
   const data = await get('/movie/popular', { page: 1 });
   return (data.results ?? []).map(normalizeListItem);
}

export async function trending() {
   const data = await get('/trending/movie/week');
   return (data.results ?? []).map(normalizeListItem);
}

export async function search(q) {
   const query = (q || '').trim();
   if (!query) return [];
   const data = await get('/search/movie', { query, include_adult: false, page: 1 });
   return (data.results ?? []).map(normalizeListItem);
}

export async function detail(id) {
   const data = await get(`/movie/${id}`);
   return normalizeDetail(data);
}
