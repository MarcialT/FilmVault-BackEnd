-- La pantalla de perfil permite subir una foto. Se guarda solo la URL pública
-- (el archivo en sí vive en Supabase Storage, bucket "avatars").
alter table users
   add column if not exists avatar_url text;
