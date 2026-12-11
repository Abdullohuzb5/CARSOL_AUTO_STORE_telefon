create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null default '',
  email text not null default '',
  phone text not null default '',
  address text not null default '',
  role text not null default 'user' check (role in ('user', 'admin')),
  is_primary boolean not null default false,
  created_at timestamptz not null default now(),
  check (not is_primary or role = 'admin')
);

create table if not exists public.products (
  id text primary key,
  code text not null unique,
  name text not null,
  cat text not null default 'care' check (cat in ('care', 'paint')),
  emoji text not null default '📦',
  description text not null default '',
  price numeric not null default 0 check (price >= 0),
  old_price numeric not null default 0 check (old_price >= 0),
  qty integer not null default 0 check (qty >= 0),
  stock boolean not null default true,
  image text not null default '',
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id text primary key,
  order_number text not null unique,
  items jsonb not null default '[]'::jsonb
    check (jsonb_typeof(items) = 'array'),
  total numeric not null default 0 check (total >= 0),
  customer_name text not null check (length(trim(customer_name)) >= 2),
  phone text not null
    check (length(regexp_replace(phone, '[^0-9]', '', 'g')) >= 7),
  address text not null default '',
  status text not null default 'Yangi'
    check (
      status in (
        'Yangi',
        'Qabul qilindi',
        'Tayyorlanmoqda',
        'Yetkazib berilmoqda',
        'Yetkazildi'
      )
    ),
  created_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id text primary key default 'main' check (id = 'main'),
  phone text not null default '',
  tg text not null default '',
  wa text not null default '',
  ig text not null default '',
  addr text not null default '',
  hours text not null default '',
  maps text not null default '',
  slogan text not null default '',
  "heroText" text not null default '',
  updated_at timestamptz not null default now()
);

create or replace function public.is_store_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

create or replace function public.create_store_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, name, email, phone)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_store_profile on auth.users;
create trigger on_auth_user_created_store_profile
  after insert on auth.users
  for each row execute procedure public.create_store_profile();

insert into public.profiles (id, name, email, phone)
select
  id,
  coalesce(raw_user_meta_data ->> 'name', ''),
  coalesce(email, ''),
  coalesce(raw_user_meta_data ->> 'phone', '')
from auth.users
on conflict (id) do nothing;

alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.store_settings enable row level security;

grant usage on schema public to anon, authenticated;
grant execute on function public.is_store_admin() to anon, authenticated;

drop policy if exists "Profiles can be read by owner or admin" on public.profiles;
create policy "Profiles can be read by owner or admin"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_store_admin()));

drop policy if exists "Admins can update profiles" on public.profiles;
create policy "Admins can update profiles"
  on public.profiles for update to authenticated
  using ((select public.is_store_admin()) and not is_primary)
  with check ((select public.is_store_admin()));

drop policy if exists "Users can update their profile" on public.profiles;
create policy "Users can update their profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

drop policy if exists "Products are public to read" on public.products;
create policy "Products are public to read"
  on public.products for select to anon, authenticated using (true);

drop policy if exists "Admins can manage products" on public.products;
create policy "Admins can manage products"
  on public.products for all to authenticated
  using ((select public.is_store_admin()))
  with check ((select public.is_store_admin()));

drop policy if exists "Customers can place orders" on public.orders;
create policy "Customers can place orders"
  on public.orders for insert to anon, authenticated with check (true);

drop policy if exists "Admins can manage orders" on public.orders;
create policy "Admins can manage orders"
  on public.orders for all to authenticated
  using ((select public.is_store_admin()))
  with check ((select public.is_store_admin()));

drop policy if exists "Store settings are public to read" on public.store_settings;
create policy "Store settings are public to read"
  on public.store_settings for select to anon, authenticated using (true);

drop policy if exists "Admins can manage store settings" on public.store_settings;
create policy "Admins can manage store settings"
  on public.store_settings for all to authenticated
  using ((select public.is_store_admin()))
  with check ((select public.is_store_admin()));

grant select on public.products, public.store_settings to anon, authenticated;
grant insert on public.orders to anon, authenticated;
grant select, insert, update, delete on public.products, public.orders, public.store_settings to authenticated;
grant select, update on public.profiles to authenticated;

do $$
declare
  table_name text;
begin
  if exists (
    select 1 from pg_publication where pubname = 'supabase_realtime'
  ) then
    foreach table_name in array array['products', 'orders', 'profiles', 'store_settings']
    loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = table_name
      ) then
        execute format(
          'alter publication supabase_realtime add table public.%I',
          table_name
        );
      end if;
    end loop;
  end if;
end;
$$;

insert into public.store_settings (id)
values ('main')
on conflict (id) do nothing;

insert into public.products (
  id, code, name, cat, emoji, description, price, old_price, qty, stock, image
)
values
  ('d1', 'CS-D1', 'Avto shampun', 'care', '🧴', 'Avtomobil kuzovini yuvish uchun.', 0, 0, 10, true, ''),
  ('d2', 'CS-D2', 'Polirovka pastasi', 'care', '✨', 'Kuzov parvarishi uchun.', 0, 0, 10, true, ''),
  ('d3', 'CS-D3', 'Avto bo‘yoq', 'paint', '🎨', 'Avtomobil bo‘yash materiallari.', 0, 0, 10, true, ''),
  ('d4', 'CS-D4', 'Avto lak', 'paint', '🧪', 'Bo‘yoq uchun ustki qoplama.', 0, 0, 10, true, '')
on conflict (id) do nothing;
