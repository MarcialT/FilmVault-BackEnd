-- El registro ahora pide nombre, apellido y correo (antes solo email/password
-- vivían en auth.users, sin reflejarse en public.users). Se agregan aquí para
-- poder consultarlos/joinearlos por SQL sin depender de la API de Supabase Auth.
alter table users
   add column if not exists email text,
   add column if not exists first_name text,
   add column if not exists last_name text;
