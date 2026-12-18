-- Para calcular cuántos looks desbloquea un deseo hace falta saber cuándo y para qué se usaría.
alter table public.wishlist
  add column seasons public.season[] not null default '{spring,summer,autumn,winter}',
  add column warmth smallint not null default 3 check (warmth between 1 and 5),
  add column formality smallint not null default 3 check (formality between 1 and 5);

update public.wishlist set formality = 2, seasons = '{autumn,winter,spring}' where name ilike '%mezclilla%' or name ilike '%suéter%';
