create table wishes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 40),
  message text not null check (char_length(message) between 1 and 1000),
  image_path text,
  ip_hash text not null,
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
-- เปิด RLS โดยไม่มี policy: เข้าถึงได้ผ่าน server เท่านั้น
alter table wishes enable row level security;
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('wish-images','wish-images',false,4194304,array['image/jpeg','image/png','image/webp']);
