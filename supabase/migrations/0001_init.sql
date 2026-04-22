create table public.drafts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  title text not null,
  situation text not null,
  amount_value numeric,
  amount_currency text,
  days_overdue integer,
  user_tone_preference text,
  payload jsonb not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);

alter table public.drafts enable row level security;

create policy "Users can view own drafts" on public.drafts
  for select using (auth.uid() = user_id);
create policy "Users can insert own drafts" on public.drafts
  for insert with check (auth.uid() = user_id);
create policy "Users can update own drafts" on public.drafts
  for update using (auth.uid() = user_id);
create policy "Users can delete own drafts" on public.drafts
  for delete using (auth.uid() = user_id);

create index drafts_user_id_created_at_idx on public.drafts (user_id, created_at desc);
