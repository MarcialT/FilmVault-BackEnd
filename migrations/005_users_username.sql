-- El registro pedía nombre y apellido, que no identifican de forma única a
-- un usuario dentro de la app (dos personas pueden llamarse igual). Se
-- reemplazan por un nombre de usuario único.
alter table users
   add column if not exists username text;

-- Índice único case-insensitive: sin esto, "Ana" y "ana" contarían como
-- nombres de usuario distintos y podrían pisarse en URLs/menciones.
create unique index if not exists users_username_lower_idx on users (lower(username));

alter table users
   drop column if exists first_name,
   drop column if exists last_name;
