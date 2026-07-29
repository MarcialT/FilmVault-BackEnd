-- Ahora que la identidad la valida Supabase Auth, cada fila de public.users
-- corresponde 1:1 a un auth.users(id). Sin esta FK, borrar una cuenta desde
-- Supabase Auth (o el propio usuario) dejaba huérfanas sus colecciones/reviews
-- en public.* para siempre.
--
-- Limpia primero cualquier fila del esquema anónimo anterior (x-user-id
-- autoasignado, sin cuenta real detrás) que ya no puede corresponder a
-- ningún auth.users(id) real.
delete from users
where id not in (select id::text from auth.users);

-- users.id/collections.user_id/reviews.user_id eran `text`; auth.users.id es
-- `uuid`. Postgres revalida las FK dependientes en cuanto cambia el tipo de la
-- columna referenciada, así que hay que soltarlas antes de tocar los tipos.
alter table collections drop constraint collections_user_id_fkey;
alter table reviews drop constraint reviews_user_id_fkey;

alter table users alter column id type uuid using id::uuid;
alter table collections alter column user_id type uuid using user_id::uuid;
alter table reviews alter column user_id type uuid using user_id::uuid;

alter table users
   add constraint users_id_fkey
   foreign key (id) references auth.users(id) on delete cascade;
alter table collections
   add constraint collections_user_id_fkey
   foreign key (user_id) references users(id) on delete cascade;
alter table reviews
   add constraint reviews_user_id_fkey
   foreign key (user_id) references users(id) on delete cascade;
