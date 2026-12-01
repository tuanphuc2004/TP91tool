-- Run against the TP91tool source database or a local restore of its backup.
-- The result contains customer data and password hashes. Keep it outside Git.
select jsonb_build_object(
  'catalog_items', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.catalog_items t),
  'orders', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.orders t),
  'project_requests', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.project_requests t),
  'admin_accounts', (select coalesce(jsonb_agg(to_jsonb(t)), '[]') from public.admin_accounts t),
  'users', (select coalesce(jsonb_agg(jsonb_build_object(
    'id', id,
    'email', email,
    'password_hash', encrypted_password,
    'email_verified', email_confirmed_at is not null,
    'disabled', deleted_at is not null or coalesce(banned_until > now(), false),
    'name', coalesce(raw_user_meta_data->>'display_name', raw_user_meta_data->>'name', '')
  )), '[]') from auth.users),
  'files', (select coalesce(jsonb_agg(jsonb_build_object(
    'name', name, 'mime_type', metadata->>'mimetype'
  )), '[]') from storage.objects where bucket_id = 'catalog-banners')
);
