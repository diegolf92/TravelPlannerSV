-- KAI Developer Mode: destination photographs.
-- Run once in the Supabase dashboard -> SQL Editor (or `supabase db push`).
-- Records are keyed by the stable destination id from KAI's registry
-- (e.g. "el-tunco", "osm-node-1547532823"); the catalog itself is not touched.

create table if not exists public.destination_images (
  destination_id text primary key,
  image_url      text,           -- external https URL (when assigned by URL)
  storage_path   text,           -- object path in the destination-images bucket (when uploaded)
  alt_text       text not null default '',
  source         text not null default '',
  photographer   text not null default '',
  license        text not null default '',
  updated_at     timestamptz not null default now(),
  updated_by     text,
  constraint destination_images_one_source check (
    (image_url is not null and storage_path is null)
    or (image_url is null and storage_path is not null)
  ),
  constraint destination_images_https check (image_url is null or image_url ~* '^https://'),
  constraint destination_images_lengths check (
    char_length(destination_id) <= 200 and char_length(alt_text) <= 300
    and char_length(source) <= 300 and char_length(photographer) <= 200
    and char_length(license) <= 200 and (image_url is null or char_length(image_url) <= 2000)
  )
);

alter table public.destination_images enable row level security;

-- Anyone may READ image records (they are shown on the public site).
drop policy if exists "destination_images public read" on public.destination_images;
create policy "destination_images public read"
  on public.destination_images for select
  to anon, authenticated
  using (true);

-- No insert/update/delete policies on purpose: with RLS enabled that denies all
-- writes from the anon and authenticated roles. Writes happen only on the server,
-- with the service-role key, after the ADMIN_EMAILS check in the API routes.

-- Defense in depth, and independent of the project's default Data API grants:
-- * anon/authenticated get SELECT only, and only on the public columns.
--   `updated_by` (the owner's email) is deliberately NOT readable through the public API.
-- * service_role (server only) keeps full access.
revoke all on public.destination_images from anon, authenticated;
grant select (destination_id, image_url, storage_path, alt_text, source, photographer, license, updated_at)
  on public.destination_images to anon, authenticated;
grant all on public.destination_images to service_role;

-- Public storage bucket for uploads: 5 MB, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('destination-images', 'destination-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Public buckets serve objects by URL without a policy. Writes to storage.objects
-- by anon/authenticated are denied by default (no policies); uploads use signed
-- upload URLs that the server issues only to the verified owner.
