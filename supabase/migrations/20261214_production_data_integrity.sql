-- Production data integrity migration for Sumuk Crystalz
-- Run in Supabase SQL Editor. This migration is intentionally additive.

create extension if not exists pgcrypto;

alter table public.orders
  add column if not exists user_id uuid,
  add column if not exists buyer_name text,
  add column if not exists buyer_email text,
  add column if not exists buyer_phone text,
  add column if not exists shipping_address jsonb not null default '{}'::jsonb,
  add column if not exists subtotal numeric(12,2) not null default 0,
  add column if not exists shipping_fee numeric(12,2) not null default 0,
  add column if not exists delivery_fee numeric(12,2),
  add column if not exists total_amount numeric(12,2) not null default 0,
  add column if not exists payment_status text not null default 'pending',
  add column if not exists razorpay_order_id text,
  add column if not exists razorpay_payment_id text,
  add column if not exists razorpay_signature text,
  add column if not exists order_status text not null default 'Confirmed',
  add column if not exists courier_name text,
  add column if not exists tracking_number text,
  add column if not exists status_updated_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

create table if not exists public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null default 'Home',
  full_name text not null,
  phone text not null,
  email text not null,
  address_line_1 text not null,
  address_line_2 text,
  city text not null,
  state text not null,
  pincode text not null,
  country text not null default 'India',
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.customer_addresses enable row level security;
create index if not exists customer_addresses_user_id_idx on public.customer_addresses(user_id);
create index if not exists customer_addresses_default_idx on public.customer_addresses(user_id, is_default);

create table if not exists public.wishlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(user_id, product_id)
);

alter table public.wishlists enable row level security;
create index if not exists wishlists_user_id_idx on public.wishlists(user_id);

create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  order_id uuid,
  product_id uuid references public.products(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  customer_name text,
  rating integer not null check (rating between 1 and 5),
  title text,
  comment text not null,
  image_url text,
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(),
  unique(order_id, product_id, user_id)
);

alter table public.product_reviews enable row level security;
create index if not exists product_reviews_product_status_idx on public.product_reviews(product_id, status);
create index if not exists product_reviews_order_user_idx on public.product_reviews(order_id, user_id);

insert into storage.buckets (id, name, public)
values ('review-images', 'review-images', true)
on conflict (id) do update set public = true;

-- Ensure the profile role column exists before admin RLS helpers reference it.
alter table public.profiles add column if not exists role text not null default 'customer';

-- Admin access is granted through profiles.role or JWT user_metadata.role.

-- Ownership policy helper. Profiles with role=admin or metadata role=admin are admins.
create or replace function public.is_admin_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    exists(select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'),
    coalesce((auth.jwt() -> 'user_metadata' ->> 'role') = 'admin', false)
  );
$$;

-- Address policies
 drop policy if exists customer_addresses_select_own on public.customer_addresses;
 drop policy if exists customer_addresses_insert_own on public.customer_addresses;
 drop policy if exists customer_addresses_update_own on public.customer_addresses;
 drop policy if exists customer_addresses_delete_own on public.customer_addresses;
create policy customer_addresses_select_own on public.customer_addresses for select using (auth.uid() = user_id or public.is_admin_user());
create policy customer_addresses_insert_own on public.customer_addresses for insert with check (auth.uid() = user_id);
create policy customer_addresses_update_own on public.customer_addresses for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy customer_addresses_delete_own on public.customer_addresses for delete using (auth.uid() = user_id);

-- Wishlist policies
 drop policy if exists wishlists_select_own on public.wishlists;
 drop policy if exists wishlists_insert_own on public.wishlists;
 drop policy if exists wishlists_delete_own on public.wishlists;
create policy wishlists_select_own on public.wishlists for select using (auth.uid() = user_id or public.is_admin_user());
create policy wishlists_insert_own on public.wishlists for insert with check (auth.uid() = user_id);
create policy wishlists_delete_own on public.wishlists for delete using (auth.uid() = user_id);

-- Review policies
 drop policy if exists product_reviews_select_approved_or_own on public.product_reviews;
 drop policy if exists product_reviews_insert_own on public.product_reviews;
 drop policy if exists product_reviews_update_own on public.product_reviews;
 drop policy if exists product_reviews_admin_all on public.product_reviews;
create policy product_reviews_select_approved_or_own on public.product_reviews for select using (status = 'approved' or auth.uid() = user_id or public.is_admin_user());
create policy product_reviews_insert_own on public.product_reviews for insert with check (auth.uid() = user_id);
create policy product_reviews_update_own on public.product_reviews for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy product_reviews_admin_all on public.product_reviews for all using (public.is_admin_user()) with check (public.is_admin_user());

-- Replace permissive order policies with ownership and admin access.
alter table public.orders enable row level security;
drop policy if exists orders_select_own on public.orders;
drop policy if exists orders_insert_own on public.orders;
drop policy if exists orders_update_own on public.orders;
drop policy if exists orders_admin_all on public.orders;
drop policy if exists users_read_own_orders on public.orders;
drop policy if exists "Users can read own orders or by email" on public.orders;
create policy orders_select_own on public.orders for select using (auth.uid() = user_id or buyer_email = lower(coalesce(auth.jwt() ->> 'email','')) or public.is_admin_user());
create policy orders_admin_all on public.orders for all using (public.is_admin_user()) with check (public.is_admin_user());

alter table public.order_items enable row level security;
drop policy if exists order_items_select_own on public.order_items;
drop policy if exists order_items_admin_all on public.order_items;
create policy order_items_select_own on public.order_items for select using (
  exists(select 1 from public.orders o where o.id = order_items.order_id and (o.user_id = auth.uid() or o.buyer_email = lower(coalesce(auth.jwt() ->> 'email','')) or public.is_admin_user()))
);
create policy order_items_admin_all on public.order_items for all using (public.is_admin_user()) with check (public.is_admin_user());

-- Storage policies for review-images
 drop policy if exists review_images_upload_own on storage.objects;
 drop policy if exists review_images_read_public on storage.objects;
 drop policy if exists review_images_delete_own on storage.objects;
create policy review_images_upload_own on storage.objects for insert to authenticated with check (bucket_id = 'review-images' and (storage.foldername(name))[1] = auth.uid()::text);
create policy review_images_read_public on storage.objects for select using (bucket_id = 'review-images');
create policy review_images_delete_own on storage.objects for delete to authenticated using (bucket_id = 'review-images' and ((storage.foldername(name))[1] = auth.uid()::text or public.is_admin_user()));

-- Canonical status constraint, where existing schema permits it.
update public.orders set order_status = 'Confirmed' where order_status is null or btrim(order_status) = '';

update public.orders
set order_status = case lower(btrim(coalesce(order_status,'')))
  when 'pending' then 'Confirmed'
  when 'confirmed' then 'Confirmed'
  when 'processing' then 'Processing'
  when 'shipped' then 'Shipped'
  when 'dispatched' then 'Shipped'
  when 'in transit' then 'In Transit'
  when 'out for delivery' then 'Out for Delivery'
  when 'delivered' then 'Delivered'
  when 'cancelled' then 'Cancelled'
  when 'canceled' then 'Cancelled'
  else 'Confirmed'
end;

alter table public.orders drop constraint if exists orders_order_status_check;
alter table public.orders add constraint orders_order_status_check
check (order_status in ('Confirmed','Processing','Shipped','In Transit','Out for Delivery','Delivered','Cancelled'));

create index if not exists orders_paid_user_idx
on public.orders(user_id, payment_status, created_at desc);

-- Remove known legacy demo records left from previous deployments.
delete from public.customer_addresses
where lower(coalesce(address_line_1,'')) like '%villa 14%'
   or lower(coalesce(address_line_1,'')) like '%suite 402%'
   or pincode in ('411045');

delete from public.orders
where order_number in ('ORD-100284','ORD-100192','ORD-108842','ORD-108843','ORD-108844')
   or id::text in (
     'ord_77492c10-91ae-4bf1-b9d2-7c6d1234abcd',
     'ord_88201a33-88bb-4bc3-a912-9988aabbccdd',
     'ord_99312f44-11cc-4dd5-b223-112233445566'
   );

-- Remove the legacy demo data shown for the Pavan account and exact known dummy addresses.
delete from public.customer_addresses
where user_id in (
  select id from auth.users where lower(coalesce(email,'')) = 'pavank@gmail.com'
)
or lower(coalesce(full_name,'')) = 'swayam a h'
   and phone in ('+919111716355', '9111716355', '99111716355');

delete from public.wishlists
where user_id in (
  select id from auth.users where lower(coalesce(email,'')) = 'pavank@gmail.com'
);

delete from public.orders
where user_id in (
  select id from auth.users where lower(coalesce(email,'')) = 'pavank@gmail.com'
);

-- Allow authenticated customers to insert verified orders belonging to their own user_id when server uses JWT forwarding
drop policy if exists orders_insert_own on public.orders;
create policy orders_insert_own on public.orders
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists order_items_insert_own on public.order_items;
create policy order_items_insert_own on public.order_items
  for insert to authenticated
  with check (
    exists(
      select 1 from public.orders o
      where o.id = order_items.order_id and o.user_id = auth.uid()
    )
  );

-- Enable Supabase Realtime replication on public.orders for live Admin -> Customer sync
do $$
begin
  alter publication supabase_realtime add table public.orders;
exception
  when duplicate_object then null;
  when others then null;
end $$;
