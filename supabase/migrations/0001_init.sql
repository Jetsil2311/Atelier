-- Guardarropa de Andrea · esquema inicial
-- Un clóset compartido; cada tabla lleva closet_id y RLS por membresía.
-- Solo se pueden registrar correos de allowed_emails (el trigger rechaza los demás).

create schema if not exists private;
grant usage on schema private to authenticated;

-- ---------- tipos ----------
create type public.garment_category as enum ('outer','top','bottom','dress','shoes','bag','accessory');
create type public.fabric as enum ('denim','knit','nylon','wool','leather','cotton','linen','silk','suede','satin','corduroy');
create type public.season as enum ('spring','summer','autumn','winter');
create type public.item_status as enum ('active','archived','laundry');

-- ---------- clóset y acceso ----------
create table public.closets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz not null default now()
);

create table public.closet_members (
  closet_id uuid not null references public.closets on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null default 'editor' check (role in ('owner','editor')),
  primary key (closet_id, user_id)
);
create index closet_members_user_idx on public.closet_members (user_id);

create table public.allowed_emails (
  email text primary key check (email = lower(email)),
  closet_id uuid not null references public.closets on delete cascade,
  role text not null default 'editor' check (role in ('owner','editor')),
  display_name text
);
create index allowed_emails_closet_idx on public.allowed_emails (closet_id);

create function private.is_member(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.closet_members m
    where m.closet_id = c and m.user_id = (select auth.uid())
  );
$$;

create function private.is_member_text(c text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.closet_members m
    where m.closet_id::text = c and m.user_id = (select auth.uid())
  );
$$;
revoke all on function private.is_member(uuid), private.is_member_text(text) from public;
grant execute on function private.is_member(uuid), private.is_member_text(text) to authenticated;

-- ---------- perfiles ----------
create table public.profiles (
  user_id uuid primary key references auth.users on delete cascade,
  closet_id uuid not null references public.closets on delete cascade,
  display_name text,
  accent text not null default 'auto',
  neutral boolean not null default false,
  theme text not null default 'auto' check (theme in ('auto','light','dark')),
  location_name text not null default 'Tequixquiac',
  latitude double precision not null default 19.9097,
  longitude double precision not null default -99.1417,
  bible_version text not null default 'rvr1909',
  updated_at timestamptz not null default now()
);
create index profiles_closet_idx on public.profiles (closet_id);

-- ---------- prendas ----------
create table public.items (
  id uuid primary key default gen_random_uuid(),
  closet_id uuid not null references public.closets on delete cascade,
  category public.garment_category not null,
  name text not null,
  color_name text not null,
  color_hex text not null check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  fabric public.fabric not null,
  seasons public.season[] not null default '{}',
  warmth smallint not null default 3 check (warmth between 1 and 5),
  formality smallint not null default 3 check (formality between 1 and 5),
  status public.item_status not null default 'active',
  photo_original_path text,
  photo_studio_path text,
  ai_raw jsonb,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index items_closet_idx on public.items (closet_id);

create table public.wishlist (
  id uuid primary key default gen_random_uuid(),
  closet_id uuid not null references public.closets on delete cascade,
  category public.garment_category not null,
  name text not null,
  color_name text not null,
  color_hex text not null check (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  fabric public.fabric not null,
  note text,
  link text,
  unlocks smallint not null default 0,
  purchased_item_id uuid references public.items on delete set null,
  created_at timestamptz not null default now()
);
create index wishlist_closet_idx on public.wishlist (closet_id);
create index wishlist_purchased_idx on public.wishlist (purchased_item_id);

-- ---------- outfits ----------
create table public.outfits (
  id uuid primary key default gen_random_uuid(),
  closet_id uuid not null references public.closets on delete cascade,
  title text not null,
  mood text,
  occasion text,
  why text,
  palette_name text,
  source text not null default 'manual' check (source in ('ai','manual','seed')),
  saved boolean not null default false,
  created_at timestamptz not null default now()
);
create index outfits_closet_idx on public.outfits (closet_id);

create table public.outfit_items (
  id uuid primary key default gen_random_uuid(),
  closet_id uuid not null references public.closets on delete cascade,
  outfit_id uuid not null references public.outfits on delete cascade,
  slot public.garment_category not null,
  item_id uuid references public.items on delete cascade,
  wish_id uuid references public.wishlist on delete cascade,
  position smallint not null default 0,
  check (num_nonnulls(item_id, wish_id) = 1),
  unique (outfit_id, slot)
);
create index outfit_items_closet_idx on public.outfit_items (closet_id);
create index outfit_items_item_idx on public.outfit_items (item_id);
create index outfit_items_wish_idx on public.outfit_items (wish_id);

-- ---------- uso ----------
create table public.wears (
  id uuid primary key default gen_random_uuid(),
  closet_id uuid not null references public.closets on delete cascade,
  item_id uuid not null references public.items on delete cascade,
  outfit_id uuid references public.outfits on delete set null,
  worn_on date not null default current_date
);
create index wears_closet_idx on public.wears (closet_id);
create index wears_item_idx on public.wears (item_id, worn_on desc);
create index wears_outfit_idx on public.wears (outfit_id);

create view public.item_stats with (security_invoker = true) as
  select item_id, count(*)::int as uses, max(worn_on) as last_worn
  from public.wears group by item_id;

-- ---------- paletas ----------
create table public.palettes (
  id uuid primary key default gen_random_uuid(),
  closet_id uuid not null references public.closets on delete cascade,
  name text not null,
  source_item_id uuid references public.items on delete set null,
  created_at timestamptz not null default now()
);
create index palettes_closet_idx on public.palettes (closet_id);
create index palettes_source_idx on public.palettes (source_item_id);

create table public.palette_colors (
  id uuid primary key default gen_random_uuid(),
  closet_id uuid not null references public.closets on delete cascade,
  palette_id uuid not null references public.palettes on delete cascade,
  position smallint not null default 0,
  hex text not null check (hex ~ '^#[0-9A-Fa-f]{6}$'),
  name text,
  fabric public.fabric
);
create index palette_colors_closet_idx on public.palette_colors (closet_id);
create index palette_colors_palette_idx on public.palette_colors (palette_id);

-- ---------- plan ----------
create table public.plans (
  id uuid primary key default gen_random_uuid(),
  closet_id uuid not null references public.closets on delete cascade,
  day date not null,
  outfit_id uuid references public.outfits on delete set null,
  event_title text,
  event_kind text,
  note text,
  unique (closet_id, day)
);
create index plans_outfit_idx on public.plans (outfit_id);

-- ---------- versículos ----------
create table public.saved_verses (
  id uuid primary key default gen_random_uuid(),
  closet_id uuid not null references public.closets on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  ref text not null,
  version text not null,
  text text not null,
  saved_at timestamptz not null default now(),
  unique (user_id, ref, version)
);
create index saved_verses_closet_idx on public.saved_verses (closet_id);

-- ---------- límite de IA ----------
create table public.ai_usage (
  user_id uuid not null references auth.users on delete cascade,
  day date not null default current_date,
  kind text not null,
  count int not null default 0,
  primary key (user_id, day, kind)
);

-- Suma un uso y dice si sigue dentro del límite diario. Solo el servidor la llama con la sesión del usuario.
create function public.bump_ai_usage(p_kind text, p_limit int) returns boolean
language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  if auth.uid() is null then return false; end if;
  insert into public.ai_usage (user_id, day, kind, count)
  values (auth.uid(), current_date, p_kind, 1)
  on conflict (user_id, day, kind) do update set count = public.ai_usage.count + 1
  returning count into n;
  return n <= p_limit;
end $$;
revoke all on function public.bump_ai_usage(text, int) from public, anon;
grant execute on function public.bump_ai_usage(text, int) to authenticated;

-- ---------- alta de usuarios: solo correos permitidos ----------
create function private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare a public.allowed_emails;
begin
  select * into a from public.allowed_emails where email = lower(new.email);
  if not found then
    raise exception 'Este correo no tiene acceso al guardarropa';
  end if;
  insert into public.closet_members (closet_id, user_id, role)
    values (a.closet_id, new.id, a.role) on conflict do nothing;
  insert into public.profiles (user_id, closet_id, display_name)
    values (new.id, a.closet_id, a.display_name) on conflict do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- ---------- RLS ----------
alter table public.closets enable row level security;
alter table public.closet_members enable row level security;
alter table public.allowed_emails enable row level security; -- sin políticas: invisible para clientes
alter table public.profiles enable row level security;
alter table public.items enable row level security;
alter table public.wishlist enable row level security;
alter table public.outfits enable row level security;
alter table public.outfit_items enable row level security;
alter table public.wears enable row level security;
alter table public.palettes enable row level security;
alter table public.palette_colors enable row level security;
alter table public.plans enable row level security;
alter table public.saved_verses enable row level security;
alter table public.ai_usage enable row level security;

create policy "miembros ven su clóset" on public.closets
  for select to authenticated using ((select private.is_member(id)));
create policy "miembros ven miembros" on public.closet_members
  for select to authenticated using ((select private.is_member(closet_id)));

create policy "ver perfiles del clóset" on public.profiles
  for select to authenticated using ((select private.is_member(closet_id)));
create policy "editar mi perfil" on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select private.is_member(closet_id)));

do $$
declare t text;
begin
  foreach t in array array['items','wishlist','outfits','outfit_items','wears','palettes','palette_colors','plans'] loop
    execute format(
      'create policy "miembros del clóset" on public.%I for all to authenticated
         using ((select private.is_member(closet_id)))
         with check ((select private.is_member(closet_id)))', t);
  end loop;
end $$;

create policy "versículos: ver" on public.saved_verses
  for select to authenticated using ((select private.is_member(closet_id)));
create policy "versículos: guardar los míos" on public.saved_verses
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.is_member(closet_id)));
create policy "versículos: quitar los míos" on public.saved_verses
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "ver mi uso de IA" on public.ai_usage
  for select to authenticated using (user_id = (select auth.uid()));

-- ---------- storage: fotos privadas en wardrobe/{closet_id}/... ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('wardrobe', 'wardrobe', false, 10485760,
        array['image/jpeg','image/png','image/webp','image/heic','image/heif'])
on conflict (id) do nothing;

create policy "wardrobe: leer" on storage.objects for select to authenticated
  using (bucket_id = 'wardrobe' and (select private.is_member_text((storage.foldername(name))[1])));
create policy "wardrobe: subir" on storage.objects for insert to authenticated
  with check (bucket_id = 'wardrobe' and (select private.is_member_text((storage.foldername(name))[1])));
create policy "wardrobe: cambiar" on storage.objects for update to authenticated
  using (bucket_id = 'wardrobe' and (select private.is_member_text((storage.foldername(name))[1])));
create policy "wardrobe: borrar" on storage.objects for delete to authenticated
  using (bucket_id = 'wardrobe' and (select private.is_member_text((storage.foldername(name))[1])));
