drop table if exists public.drafts cascade;

create table public.chats (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  situation text not null default '',
  amount_value numeric,
  amount_currency text,
  days_overdue integer,
  user_tone_preference text,
  invoice_storage_path text,
  invoice_filename text,
  invoice_size_bytes integer,
  invoice_extracted_fields jsonb,
  invoice_extraction_warnings jsonb,
  invoice_uploaded_at timestamptz,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

create table public.chat_generations (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid references public.chats(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  situation_snapshot text not null,
  amount_snapshot jsonb,
  days_overdue_snapshot integer,
  tone_preference_snapshot text,
  payload jsonb not null,
  created_at timestamptz default now() not null
);

alter table public.chats enable row level security;
alter table public.chat_generations enable row level security;

create policy "chats_select_own" on public.chats for select using (auth.uid() = user_id);
create policy "chats_insert_own" on public.chats for insert with check (auth.uid() = user_id);
create policy "chats_update_own" on public.chats for update using (auth.uid() = user_id);
create policy "chats_delete_own" on public.chats for delete using (auth.uid() = user_id);

create policy "gens_select_own" on public.chat_generations for select using (auth.uid() = user_id);
create policy "gens_insert_own" on public.chat_generations for insert with check (auth.uid() = user_id);
create policy "gens_delete_own" on public.chat_generations for delete using (auth.uid() = user_id);

create index chats_user_updated_idx on public.chats (user_id, updated_at desc);
create index gens_chat_created_idx on public.chat_generations (chat_id, created_at desc);

insert into storage.buckets (id, name, public)
values ('invoices', 'invoices', false)
on conflict (id) do nothing;

do $$ begin
  create policy "invoices_select_own" on storage.objects
    for select using (bucket_id = 'invoices' and auth.uid()::text = (storage.foldername(name))[1]);
exception when duplicate_object then null;
end $$;

do $$ begin
  create policy "invoices_insert_own" on storage.objects
    for insert with check (bucket_id = 'invoices' and auth.uid()::text = (storage.foldername(name))[1]);
exception when duplicate_object then null;
end $$;

do $$ begin
  create policy "invoices_delete_own" on storage.objects
    for delete using (bucket_id = 'invoices' and auth.uid()::text = (storage.foldername(name))[1]);
exception when duplicate_object then null;
end $$;
