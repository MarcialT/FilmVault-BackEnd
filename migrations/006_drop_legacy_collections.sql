-- Ahora solo existe una colección por usuario ("Favoritas", ver
-- seedDefaultCollectionsIfEmpty en routes/state.js). Las colecciones
-- "Pendientes"/"Vistas" sembradas antes de ese cambio quedaron huérfanas: ya
-- no hay UI que las muestre ni las gestione. collection_movies se limpia solo
-- por el ON DELETE CASCADE de su FK a collections.
delete from collections where name in ('Pendientes', 'Vistas');
