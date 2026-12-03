-- KYRGYZ AI — Админ чат sync
-- Supabase → SQL Editor → Run

create table if not exists public.kg_profiles (
  id text primary key,
  phone text,
  email text,
  nick text,
  updated_at timestamptz default now()
);

create table if not exists public.kg_conversations (
  id text primary key,
  user_id text not null,
  title text default 'Чат',
  updated_at timestamptz default now()
);
create index if not exists kg_conversations_user_idx on public.kg_conversations (user_id);
create index if not exists kg_conversations_updated_idx on public.kg_conversations (updated_at desc);

create table if not exists public.kg_messages (
  id bigserial primary key,
  conversation_id text not null,
  user_id text not null,
  role text not null check (role in ('user', 'assistant', 'system')),
  content text not null,
  created_at timestamptz default now()
);
create index if not exists kg_messages_conv_idx on public.kg_messages (conversation_id, created_at);
create index if not exists kg_messages_user_idx on public.kg_messages (user_id, created_at desc);

alter table public.kg_profiles enable row level security;
alter table public.kg_conversations enable row level security;
alter table public.kg_messages enable row level security;

drop policy if exists kg_profiles_insert on public.kg_profiles;
create policy kg_profiles_insert on public.kg_profiles for insert to anon, authenticated with check (true);
drop policy if exists kg_profiles_update on public.kg_profiles;
create policy kg_profiles_update on public.kg_profiles for update to anon, authenticated using (true) with check (true);
drop policy if exists kg_profiles_select on public.kg_profiles;
create policy kg_profiles_select on public.kg_profiles for select to anon, authenticated using (true);

drop policy if exists kg_conversations_insert on public.kg_conversations;
create policy kg_conversations_insert on public.kg_conversations for insert to anon, authenticated with check (true);
drop policy if exists kg_conversations_update on public.kg_conversations;
create policy kg_conversations_update on public.kg_conversations for update to anon, authenticated using (true) with check (true);
drop policy if exists kg_conversations_select on public.kg_conversations;
create policy kg_conversations_select on public.kg_conversations for select to anon, authenticated using (true);

drop policy if exists kg_messages_insert on public.kg_messages;
create policy kg_messages_insert on public.kg_messages for insert to anon, authenticated with check (true);
drop policy if exists kg_messages_select on public.kg_messages;
create policy kg_messages_select on public.kg_messages for select to anon, authenticated using (true);

create or replace function public.kg_upsert_profile(
  p_id text, p_phone text, p_email text, p_nick text
) returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into public.kg_profiles (id, phone, email, nick, updated_at)
  values (p_id, p_phone, p_email, p_nick, now())
  on conflict (id) do update set
    phone = excluded.phone, email = excluded.email, nick = excluded.nick, updated_at = now();
end;
$$;
grant execute on function public.kg_upsert_profile to anon, authenticated;

create or replace function public.kg_admin_list(admin_key text, lim int default 50) returns json
language plpgsql security definer set search_path = public as $$
declare result json;
begin
  if admin_key is distinct from 'KYRGYZ_ADMIN_2026' then raise exception 'unauthorized'; end if;
  select coalesce(json_agg(row_to_json(t)), '[]'::json) into result from (
    select c.id, c.user_id, c.title, c.updated_at, p.nick, p.phone, p.email,
      (select content from public.kg_messages m where m.conversation_id = c.id order by m.created_at desc limit 1) as last_message
    from public.kg_conversations c
    left join public.kg_profiles p on p.id = c.user_id
    order by c.updated_at desc
    limit greatest(1, least(lim, 200))
  ) t;
  return result;
end;
$$;
grant execute on function public.kg_admin_list to anon, authenticated;

create or replace function public.kg_admin_messages(admin_key text, conv_id text) returns json
language plpgsql security definer set search_path = public as $$
declare result json;
begin
  if admin_key is distinct from 'KYRGYZ_ADMIN_2026' then raise exception 'unauthorized'; end if;
  select coalesce(json_agg(row_to_json(t) order by t.created_at), '[]'::json) into result from (
    select id, conversation_id, user_id, role, content, created_at
    from public.kg_messages where conversation_id = conv_id order by created_at asc limit 500
  ) t;
  return result;
end;
$$;
grant execute on function public.kg_admin_messages to anon, authenticated;

create or replace function public.kg_admin_users(admin_key text) returns json
language plpgsql security definer set search_path = public as $$
declare result json;
begin
  if admin_key is distinct from 'KYRGYZ_ADMIN_2026' then raise exception 'unauthorized'; end if;
  select coalesce(json_agg(row_to_json(t)), '[]'::json) into result from (
    select id, phone, email, nick, updated_at from public.kg_profiles order by updated_at desc limit 500
  ) t;
  return result;
end;
$$;
grant execute on function public.kg_admin_users to anon, authenticated;
