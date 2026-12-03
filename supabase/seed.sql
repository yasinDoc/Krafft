-- Local development seed (runs automatically on `supabase db reset`).
-- Creates two approved demo shops with products and an admin account.
-- Sign-in for all demo users: password "krafft-dev-only" (local only!).

do $$
declare
  riya  uuid := '00000000-0000-4000-8000-000000000001';
  nila  uuid := '00000000-0000-4000-8000-000000000002';
  admin uuid := '00000000-0000-4000-8000-0000000000a1';
  img   text := 'https://res.cloudinary.com/demo/image/upload/sample.jpg';
begin
  insert into auth.users (id, email, raw_user_meta_data)
  values
    (riya,  'riya@krafft.test',  '{"full_name":"Riya Akter"}'),
    (nila,  'nila@krafft.test',  '{"full_name":"Nila Hossain"}'),
    (admin, 'admin@krafft.test', '{"full_name":"Krafft Admin"}')
  on conflict (id) do nothing;

  -- Real Supabase also needs these columns for password sign-in.
  if exists (select 1 from information_schema.columns
             where table_schema = 'auth' and table_name = 'users' and column_name = 'encrypted_password') then
    execute $q$
      update auth.users set
        encrypted_password = extensions.crypt('krafft-dev-only', extensions.gen_salt('bf')),
        email_confirmed_at = now(), aud = 'authenticated', role = 'authenticated',
        instance_id = '00000000-0000-0000-0000-000000000000',
        raw_app_meta_data = '{"provider":"email","providers":["email"]}'
      where email like '%@krafft.test'
    $q$;
  end if;

  update public.profiles set role = 'admin' where id = admin;

  insert into public.creator_profiles (user_id, shop_name, username, bio, location, status, approved_at)
  values
    (riya, 'Nakshi Ghor', 'nakshi-ghor', 'Hand-stitched kantha from a family workshop in Jessore. Every quilt takes about three weeks.', 'Jessore', 'approved', now()),
    (nila, 'Matir Gondho', 'matir-gondho', 'Small-batch soaps and oils made with mustard, neem and turmeric.', 'Mirpur, Dhaka', 'approved', now())
  on conflict (user_id) do nothing;

  insert into public.products (creator_id, title, description, price, category, images, stock, status)
  values
    (riya, 'Indigo kantha throw', 'Layered cotton saris, hand-stitched in running stitch. 150 × 200 cm.', 4800, 'handcraft', array[img], 4, 'active'),
    (riya, 'Kantha cushion cover, rust', 'Hand-embroidered cushion cover with hidden zip. 45 × 45 cm.', 950, 'handcraft', array[img], 12, 'active'),
    (riya, 'Block-print cotton dupatta', 'Hand-block printed with natural dyes.', 1450, 'fashion', array[img], 6, 'active'),
    (nila, 'Neem & turmeric soap (3 bars)', 'Cold-process soap for oily skin. 100 g each.', 650, 'beauty', array[img], 30, 'active'),
    (nila, 'Mustard hair oil with fenugreek', 'Slow-infused for two weeks. 200 ml glass bottle.', 520, 'beauty', array[img], 18, 'active'),
    (nila, 'Rose & sandalwood face oil', 'Small batch, 30 ml.', 890, 'beauty', array[img], 0, 'sold_out');
end $$;
