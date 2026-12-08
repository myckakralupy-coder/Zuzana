-- Zuzčin den: server jen pro zašifrovaná data. Server nikdy nevidí heslo ani obsah položek.
-- Tabulky: allowlist (kdo se smí registrovat), keyring (zamčené klíče), vault_items (šifrované položky),
-- reminders (jen čas upomínky), push_subscriptions (adresy pro upozornění), vault_snapshots (denní kopie 14 dní), app_config.

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create table if not exists public.allowlist (
  email text primary key check (email = lower(email)),
  created_at timestamptz not null default now()
);
alter table public.allowlist enable row level security;   -- bez politik: jen služební role

create table if not exists public.app_config (
  key text primary key,
  value text not null
);
alter table public.app_config enable row level security;  -- bez politik

-- Zapisovat smí jen účty z allowlistu (kdyby se někdo zaregistroval jinou cestou, nic neuloží).
create or replace function public.is_allowed() returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from auth.users u join public.allowlist a on a.email = lower(u.email) where u.id = (select auth.uid()))
$$;
revoke all on function public.is_allowed() from public, anon;
grant execute on function public.is_allowed() to authenticated;

-- Tajné hodnoty (klíč pro cron, soukromý klíč pro upozornění) jsou jen ve Vaultu; čte je jen služební role.
create or replace function public.zd_get_secret(p_name text) returns text language sql stable security definer set search_path = '' as $$
  select decrypted_secret from vault.decrypted_secrets where name = p_name limit 1
$$;
create or replace function public.zd_set_secret(p_name text, p_value text) returns void language plpgsql security definer set search_path = '' as $$
declare sid uuid;
begin
  select id into sid from vault.secrets where name = p_name;
  if sid is null then perform vault.create_secret(p_value, p_name); else perform vault.update_secret(sid, p_value); end if;
end $$;
revoke all on function public.zd_get_secret(text) from public, anon, authenticated;
revoke all on function public.zd_set_secret(text, text) from public, anon, authenticated;
grant execute on function public.zd_get_secret(text) to service_role;
grant execute on function public.zd_set_secret(text, text) to service_role;

create table if not exists public.keyring (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  version int not null default 1,
  salt text not null, iterations int not null, wrapped_key text not null, wrap_iv text not null,
  rec_salt text not null, rec_wrapped_key text not null, rec_iv text not null, rec_verifier text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.keyring enable row level security;
create policy keyring_own_select on public.keyring for select to authenticated using (user_id = (select auth.uid()));
create policy keyring_own_insert on public.keyring for insert to authenticated with check (user_id = (select auth.uid()) and (select public.is_allowed()));
create policy keyring_own_update on public.keyring for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and (select public.is_allowed()));

create table if not exists public.vault_items (
  id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ciphertext text not null check (length(ciphertext) < 2000000),
  iv text not null check (length(iv) < 64),
  deleted boolean not null default false,
  client_modified_at timestamptz not null,
  updated_at timestamptz not null default now()
);
create index if not exists vault_items_user_updated on public.vault_items (user_id, updated_at);
alter table public.vault_items enable row level security;
create policy vault_own_select on public.vault_items for select to authenticated using (user_id = (select auth.uid()));
create policy vault_own_insert on public.vault_items for insert to authenticated with check (user_id = (select auth.uid()) and (select public.is_allowed()));
create policy vault_own_update on public.vault_items for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()) and (select public.is_allowed()));

-- Serverový čas změny (kurzor pro stahování) a ochrana před přepsáním novější verze starší.
create or replace function public.vault_items_touch() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.client_modified_at < old.client_modified_at then
    return old;
  end if;
  new.updated_at := clock_timestamp();
  return new;
end $$;
create trigger vault_items_touch before insert or update on public.vault_items for each row execute function public.vault_items_touch();

create table if not exists public.reminders (
  item_id uuid primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  remind_at timestamptz not null,
  sent_at timestamptz
);
create index if not exists reminders_due on public.reminders (remind_at) where sent_at is null;
alter table public.reminders enable row level security;
create policy rem_own_select on public.reminders for select to authenticated using (user_id = (select auth.uid()));
create policy rem_own_insert on public.reminders for insert to authenticated with check (user_id = (select auth.uid()) and (select public.is_allowed()));
create policy rem_own_update on public.reminders for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy rem_own_delete on public.reminders for delete to authenticated using (user_id = (select auth.uid()));
create or replace function public.reminders_reset() returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'INSERT' or new.remind_at is distinct from old.remind_at then new.sent_at := null; end if;
  return new;
end $$;
create trigger reminders_reset before insert or update on public.reminders for each row execute function public.reminders_reset();

create table if not exists public.push_subscriptions (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text not null unique check (endpoint like 'https://%'),
  p256dh text not null, auth text not null, device text,
  created_at timestamptz not null default now(),
  last_ok_at timestamptz
);
alter table public.push_subscriptions enable row level security;
create policy push_own_select on public.push_subscriptions for select to authenticated using (user_id = (select auth.uid()));
create policy push_own_insert on public.push_subscriptions for insert to authenticated with check (user_id = (select auth.uid()) and (select public.is_allowed()));
create policy push_own_update on public.push_subscriptions for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy push_own_delete on public.push_subscriptions for delete to authenticated using (user_id = (select auth.uid()));

-- Denní kopie šifrovaných položek (14 dní). Obnovu dělá správce (služební role) – obsah zůstává zašifrovaný.
create table if not exists public.vault_snapshots (
  day date not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  items jsonb not null,
  created_at timestamptz not null default now(),
  primary key (day, user_id)
);
alter table public.vault_snapshots enable row level security;
create policy snap_own_select on public.vault_snapshots for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.take_snapshots() returns void language sql security definer set search_path = '' as $$
  insert into public.vault_snapshots (day, user_id, items)
  select current_date, v.user_id, jsonb_agg(jsonb_build_object('id', v.id, 'c', v.ciphertext, 'i', v.iv, 'd', v.deleted, 'm', v.client_modified_at))
  from public.vault_items v group by v.user_id
  on conflict (day, user_id) do update set items = excluded.items, created_at = now();
  delete from public.vault_snapshots where day < current_date - 14;
$$;
revoke all on function public.take_snapshots() from public, anon, authenticated;

-- Veřejný klíč pro upozornění (VAPID). Není tajný.
create or replace function public.vapid_public_key() returns text language sql stable security definer set search_path = '' as $$
  select value from public.app_config where key = 'vapid_public'
$$;
revoke all on function public.vapid_public_key() from public, anon;
grant execute on function public.vapid_public_key() to authenticated;
