-- Clean Freaks database schema. Run this in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_clean_freaks_admin()
returns boolean language sql stable security definer set search_path = public
as $$ select exists(select 1 from public.admin_users where user_id = auth.uid()); $$;
revoke all on function public.is_clean_freaks_admin() from public;
grant execute on function public.is_clean_freaks_admin() to authenticated;

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  image_url text,
  starting_price numeric(10,2),
  estimated_minutes integer,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  reference text unique not null default ('CF-' || upper(substr(encode(gen_random_bytes(6),'hex'),1,8))),
  service text not null,
  property_type text not null,
  property_size text,
  bedrooms text,
  bathrooms text,
  frequency text,
  preferred_date date not null,
  preferred_time text not null,
  alternative_date date,
  special_requirements text,
  customer_name text not null,
  phone text not null,
  email text not null,
  whatsapp text,
  address text not null,
  suburb text not null,
  city text,
  status text not null default 'pending' check (status in ('pending','confirmed','rescheduled','in_progress','completed','cancelled','declined')),
  internal_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at = now(); return new; end; $$;
drop trigger if exists bookings_updated_at on public.bookings;
create trigger bookings_updated_at before update on public.bookings for each row execute function public.set_updated_at();

alter table public.admin_users enable row level security;
alter table public.services enable row level security;
alter table public.bookings enable row level security;

drop policy if exists "Admins can read admin users" on public.admin_users;
create policy "Admins can read admin users" on public.admin_users for select to authenticated using (public.is_clean_freaks_admin());
drop policy if exists "Public can read active services" on public.services;
create policy "Public can read active services" on public.services for select to anon, authenticated using (active = true);
drop policy if exists "Admins manage services" on public.services;
create policy "Admins manage services" on public.services for all to authenticated using (public.is_clean_freaks_admin()) with check (public.is_clean_freaks_admin());
drop policy if exists "Public can submit booking requests" on public.bookings;
create policy "Public can submit booking requests" on public.bookings for insert to anon, authenticated with check (
  status = 'pending' and internal_notes is null
  and length(customer_name) between 2 and 120
  and length(email) between 5 and 254
  and length(phone) between 5 and 40
  and length(address) between 3 and 250
);
drop policy if exists "Admins can view bookings" on public.bookings;
create policy "Admins can view bookings" on public.bookings for select to authenticated using (public.is_clean_freaks_admin());
drop policy if exists "Admins can update bookings" on public.bookings;
create policy "Admins can update bookings" on public.bookings for update to authenticated using (public.is_clean_freaks_admin()) with check (public.is_clean_freaks_admin());

-- Seed editable example services. Replace descriptions/photos to match the actual business.
insert into public.services (name,description,image_url,sort_order) values
('Standard House Cleaning','A thoughtful refresh for the everyday spaces you live in.','https://images.unsplash.com/photo-1584622650111-993a426fbf0a?auto=format&fit=crop&w=900&q=80',1),
('Deep Cleaning','A little extra attention for the places that need a proper reset.','https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=900&q=80',2),
('Office Cleaning','Fresh, welcoming workspaces for focused, productive days.','https://images.unsplash.com/photo-1497366754035-f200968a6e72?auto=format&fit=crop&w=900&q=80',3),
('Move-In / Move-Out Cleaning','A fresh beginning or a considerate final clean before you go.','https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80',4)
on conflict do nothing;

-- After creating the first admin user in Supabase Authentication > Users, run:
-- insert into public.admin_users (user_id) values ('PASTE-AUTH-USER-UUID-HERE');

-- Submit through a narrowly scoped SECURITY DEFINER function. This returns only
-- the new booking ID/reference and does not grant the public SELECT access to PII.
drop policy if exists "Public can submit booking requests" on public.bookings;
create or replace function public.submit_booking_request(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  new_booking public.bookings%rowtype;
begin
  if coalesce(length(trim(payload->>'customer_name')),0) not between 2 and 120
    or coalesce(length(trim(payload->>'email')),0) not between 5 and 254
    or coalesce(length(trim(payload->>'phone')),0) not between 5 and 40
    or coalesce(length(trim(payload->>'address')),0) not between 3 and 250
    or coalesce(length(trim(payload->>'service')),0) = 0
    or coalesce(length(trim(payload->>'preferred_date')),0) = 0
    or coalesce(length(trim(payload->>'preferred_time')),0) = 0 then
    raise exception 'Please complete all required booking fields.' using errcode = '22023';
  end if;

  insert into public.bookings (
    service, property_type, property_size, bedrooms, bathrooms, frequency,
    preferred_date, preferred_time, alternative_date, special_requirements,
    customer_name, phone, email, whatsapp, address, suburb, city, status
  ) values (
    trim(payload->>'service'), trim(payload->>'property_type'), nullif(trim(payload->>'property_size'),''),
    nullif(trim(payload->>'bedrooms'),''), nullif(trim(payload->>'bathrooms'),''), nullif(trim(payload->>'frequency'),''),
    (payload->>'preferred_date')::date, trim(payload->>'preferred_time'), nullif(payload->>'alternative_date','')::date,
    nullif(trim(payload->>'special_requirements'),''), trim(payload->>'customer_name'), trim(payload->>'phone'),
    trim(payload->>'email'), nullif(trim(payload->>'whatsapp'),''), trim(payload->>'address'),
    trim(payload->>'suburb'), nullif(trim(payload->>'city'),''), 'pending'
  ) returning * into new_booking;

  return jsonb_build_object('id', new_booking.id, 'reference', new_booking.reference);
end;
$$;
revoke all on function public.submit_booking_request(jsonb) from public;
grant execute on function public.submit_booking_request(jsonb) to anon, authenticated;
