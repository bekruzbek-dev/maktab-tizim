-- 7-MAKTAB Telegram admin bot session storage
create table if not exists public.telegram_bot_sessions (
  chat_id text primary key,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.telegram_bot_sessions enable row level security;
-- No client policies: only the Edge Function service-role key may access this table.
