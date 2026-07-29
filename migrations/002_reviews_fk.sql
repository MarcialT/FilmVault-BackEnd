-- Corrige asimetría: collection_movies.movie_id ya exigía FK a movies(id),
-- reviews.movie_id no. Requiere que el frontend cachee la película (POST
-- /api/movies) antes de guardar una reseña (ver saveReview en vault.js).
alter table reviews
   add constraint reviews_movie_id_fkey
   foreign key (movie_id) references movies(id) on delete cascade;
