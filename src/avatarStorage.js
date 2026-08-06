import { supabaseAdmin } from './supabaseAdmin.js';

const BUCKET = 'avatars';
let bucketReady = null;

// El bucket no existe hasta que alguien sube el primer avatar. Crearlo aquí
// (idempotente, cacheado en memoria) evita depender de un paso manual en el
// dashboard de Supabase antes de que la feature funcione.
async function ensureBucket() {
   if (bucketReady) return bucketReady;
   bucketReady = (async () => {
      const { data: existing } = await supabaseAdmin.storage.getBucket(BUCKET);
      if (existing) return;
      const { error } = await supabaseAdmin.storage.createBucket(BUCKET, {
         public: true,
         fileSizeLimit: '3MB',
         allowedMimeTypes: ['image/png', 'image/jpeg', 'image/webp'],
      });
      if (error && !/already exists/i.test(error.message)) throw error;
   })();
   return bucketReady;
}

export async function uploadAvatar(userId, buffer, contentType) {
   await ensureBucket();

   const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
   // Nombre de archivo fijo por usuario (con upsert): cada usuario tiene un
   // solo avatar, así que no hay que llevar cuenta de archivos viejos para
   // borrarlos.
   const path = `${userId}/avatar.${ext}`;

   const { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, buffer, {
      contentType,
      upsert: true,
   });
   if (error) throw error;

   const { data } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path);
   // Cache-busting: la URL pública es siempre la misma ruta, así que sin esto
   // el navegador (o un CDN delante de Supabase) puede seguir mostrando el
   // avatar anterior tras subir uno nuevo.
   return `${data.publicUrl}?v=${Date.now()}`;
}
