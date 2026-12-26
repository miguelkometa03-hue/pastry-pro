-- Pastry-Pro · Base de datos en Supabase
-- Pegar TODO en SQL Editor y pulsar "Run", en un proyecto nuevo (vacío).
-- Si algo falla, no queda nada a medias.
begin;

-- 1. Perfiles ----------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  business_name text,
  location text,
  created_at timestamptz not null default now()
);

-- 2. Planes (el usuario solo puede leer el suyo) -----------------------
create table public.subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  trial_ends_at timestamptz not null default now() + interval '10 days',
  pro_until timestamptz,
  updated_at timestamptz not null default now()
);

create view public.my_subscription with (security_invoker = true) as
select user_id, trial_ends_at, pro_until,
  case when pro_until > now() then 'active'
       when trial_ends_at > now() then 'trial'
       else 'free' end as status,
  coalesce(greatest(pro_until, trial_ends_at), trial_ends_at) > now() as has_pro
from public.subscriptions;

-- 3. Copia en la nube de las recetas propias (privadas) ----------------
create table public.formulas (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  data jsonb not null check (pg_column_size(data) < 200000),
  updated_at timestamptz not null default now(),
  primary key (user_id, id)
);

-- 4. Biblioteca pública (se publica solo lo que tú apruebes) -----------
create table public.library_recipes (
  id uuid primary key default gen_random_uuid(),
  author_id uuid default auth.uid() references auth.users(id) on delete set null,
  recipe jsonb not null check (pg_column_size(recipe) < 50000),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now()
);

-- 5. Códigos de activación ---------------------------------------------
create table public.activation_codes (
  code text primary key,
  days int not null check (days > 0),
  max_uses int not null default 1 check (max_uses > 0),
  expires_at timestamptz
);
create table public.code_redemptions (
  code text not null references public.activation_codes(code) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  primary key (code, user_id)
);

-- 6. Seguridad por fila ------------------------------------------------
alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.formulas enable row level security;
alter table public.library_recipes enable row level security;
alter table public.activation_codes enable row level security;
alter table public.code_redemptions enable row level security;

create policy "perfil propio" on public.profiles for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());
create policy "ver mi plan" on public.subscriptions for select to authenticated
  using (user_id = auth.uid());
create policy "mis recetas" on public.formulas for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "ver aprobadas" on public.library_recipes for select to anon, authenticated
  using (status = 'approved');
create policy "ver las mias" on public.library_recipes for select to authenticated
  using (author_id = auth.uid());
create policy "enviar a revision" on public.library_recipes for insert to authenticated
  with check (author_id = auth.uid() and status = 'pending');
create policy "borrar las mias" on public.library_recipes for delete to authenticated
  using (author_id = auth.uid());

-- Permisos explícitos: solo lo necesario
revoke all on public.profiles, public.subscriptions, public.my_subscription, public.formulas,
  public.library_recipes, public.activation_codes, public.code_redemptions from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.subscriptions, public.my_subscription to authenticated;
grant select, insert, update, delete on public.formulas to authenticated;
grant select on public.library_recipes to anon;
grant select, insert, delete on public.library_recipes to authenticated;

-- 7. Al registrarse: perfil y 10 días de prueba ------------------------
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)));
  insert into public.subscriptions (user_id) values (new.id);
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- 8. Canjear un código (lo llama la app) -------------------------------
create function public.redeem_code(p_code text) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare c public.activation_codes; v_until timestamptz;
begin
  if auth.uid() is null then raise exception 'Inicia sesión'; end if;
  select * into c from public.activation_codes where code = upper(trim(p_code)) for update;
  if not found or c.expires_at < now() then raise exception 'Código no válido'; end if;
  if exists (select 1 from public.code_redemptions where code = c.code and user_id = auth.uid()) then
    raise exception 'Ya usaste este código'; end if;
  if (select count(*) from public.code_redemptions where code = c.code) >= c.max_uses then
    raise exception 'El código ya se agotó'; end if;
  insert into public.code_redemptions (code, user_id) values (c.code, auth.uid());
  update public.subscriptions
    set pro_until = greatest(coalesce(pro_until, now()), now()) + make_interval(days => c.days), updated_at = now()
    where user_id = auth.uid() returning pro_until into v_until;
  return v_until;
end $$;

-- 9. Activar un plan a mano (solo tú, desde SQL Editor) ----------------
create function public.activar_plan(p_email text, p_dias int) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare v_until timestamptz;
begin
  update public.subscriptions s
    set pro_until = greatest(coalesce(s.pro_until, now()), now()) + make_interval(days => p_dias), updated_at = now()
    from auth.users u where u.id = s.user_id and lower(u.email) = lower(p_email)
    returning s.pro_until into v_until;
  if v_until is null then raise exception 'No existe un usuario con ese correo'; end if;
  return v_until;
end $$;

-- 10. Borrar mi cuenta (lo exige Google Play) --------------------------
create function public.delete_my_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid();
$$;

revoke execute on function public.handle_new_user(), public.redeem_code(text),
  public.activar_plan(text, int), public.delete_my_account() from public, anon, authenticated;
grant execute on function public.redeem_code(text), public.delete_my_account() to authenticated;

commit;

-- ═══ Para usar después (copia la línea, quita los guiones y ejecuta) ═══
-- Activar 30 días:     select public.activar_plan('correo@ejemplo.com', 30);
-- Crear un código:     insert into public.activation_codes (code, days, max_uses) values ('PANADERO30', 30, 20);
-- Ver pendientes:      select id, recipe->>'name', recipe->>'author' from public.library_recipes where status = 'pending';
-- Aprobar una receta:  update public.library_recipes set status = 'approved' where id = 'PEGA-EL-ID';
