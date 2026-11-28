-- AlivGames Supabase Storage Bucket for custom car liveries, avatars, and audio
insert into storage.buckets (id, name, public)
values ('alivgames-assets', 'alivgames-assets', true)
on conflict (id) do nothing;

create policy "Public read alivgames assets"
  on storage.objects for select
  using (bucket_id = 'alivgames-assets');

create policy "Auth upload alivgames assets"
  on storage.objects for insert
  with check (bucket_id = 'alivgames-assets' and auth.role() = 'authenticated');
