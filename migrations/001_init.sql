-- FilmVault · esquema inicial
-- Ejecutar una vez en Supabase (SQL Editor) o vía `npm run migrate`.

create table if not exists users (
  id text primary key,
  created_at timestamptz not null default now()
);

create table if not exists collections (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  name text not null,
  description text not null default '',
  color text,
  cover_movie_id text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_collections_user on collections(user_id);

create table if not exists movies (
  id text primary key,
  title text not null,
  poster_path text,
  release_date text,
  vote_average numeric
);

create table if not exists collection_movies (
  collection_id text not null references collections(id) on delete cascade,
  movie_id text not null references movies(id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (collection_id, movie_id)
);

create table if not exists reviews (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  movie_id text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, movie_id)
);

create index if not exists idx_reviews_user on reviews(user_id);
