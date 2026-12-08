-- Clean Freaks service and price refresh
-- Run this migration once in Supabase SQL Editor. It does not alter existing bookings.
create unique index if not exists services_name_unique_idx on public.services (name);
insert into public.services (name, description, starting_price, active, sort_order)
values
  ('Standard Cleaning - 1 Bedroom', 'Standard cleaning for a one-bedroom property. Price includes ironing and cupboard packing.', 250.00, true, 1),
  ('Standard Cleaning - 2 Bedrooms', 'Standard cleaning for a two-bedroom property. Price includes ironing and cupboard packing.', 300.00, true, 2),
  ('Standard Cleaning - 3 Bedrooms', 'Standard cleaning for a three-bedroom property. Price includes ironing and cupboard packing.', 400.00, true, 3),
  ('Spring Cleaning Add-on', 'Additional spring cleaning service charge, added to the applicable standard cleaning price.', 200.00, true, 4)
on conflict (name) do update set
  description = excluded.description,
  starting_price = excluded.starting_price,
  active = excluded.active,
  sort_order = excluded.sort_order;
-- Hide the starter sample services so they are not offered by future service-management views.
update public.services set active = false
where name in ('Standard House Cleaning','Deep Cleaning','Office Cleaning','Move-In / Move-Out Cleaning');
