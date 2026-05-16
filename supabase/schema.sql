create extension if not exists "pgcrypto";

create type public.content_status as enum ('draft', 'published');
create type public.post_type as enum ('journal', 'note');

create table public.posts (
  id uuid primary key default gen_random_uuid(),
  type public.post_type not null,
  title text not null check (length(trim(title)) > 0),
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  summary text not null default '',
  body_markdown text not null default '',
  tags text[] not null default '{}',
  cover_image_path text,
  status public.content_status not null default 'draft',
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (type, slug)
);

create table public.galleries (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  summary text not null default '',
  location text not null default '',
  date date not null,
  tags text[] not null default '{}',
  cover_photo_id uuid,
  cover_image_path text,
  status public.content_status not null default 'draft',
  sort_order integer not null default 0,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  gallery_id uuid not null references public.galleries(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  caption text not null default '',
  alt text not null default '',
  original_path text,
  display_path text not null,
  thumbnail_path text not null,
  captured_at date,
  camera text,
  lens text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (gallery_id, display_path)
);

alter table public.galleries
  add constraint galleries_cover_photo_fk
  foreign key (cover_photo_id) references public.photos(id) on delete set null;

create index posts_published_idx on public.posts (type, published_at desc) where status = 'published';
create index galleries_published_idx on public.galleries (published_at desc, date desc) where status = 'published';
create index photos_gallery_order_idx on public.photos (gallery_id, sort_order asc, created_at asc);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger posts_touch_updated_at
before update on public.posts
for each row execute function public.touch_updated_at();

create trigger galleries_touch_updated_at
before update on public.galleries
for each row execute function public.touch_updated_at();

create trigger photos_touch_updated_at
before update on public.photos
for each row execute function public.touch_updated_at();

alter table public.posts enable row level security;
alter table public.galleries enable row level security;
alter table public.photos enable row level security;

-- Service-role/admin server operations bypass RLS; client-side authenticated writes need admin-specific policies later.
create policy "public reads published posts"
on public.posts
for select
to anon, authenticated
using (status = 'published');

create policy "public reads published galleries"
on public.galleries
for select
to anon, authenticated
using (status = 'published');

create policy "public reads photos for published galleries"
on public.photos
for select
to anon, authenticated
using (
  exists (
    select 1 from public.galleries
    where galleries.id = photos.gallery_id
    and galleries.status = 'published'
  )
);

insert into storage.buckets (id, name, public)
values
  ('display', 'display', true),
  ('originals', 'originals', false)
on conflict (id) do update set name = excluded.name, public = excluded.public;
