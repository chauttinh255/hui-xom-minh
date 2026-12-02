-- Schema Supabase của Hụi Xóm Mình (đã áp dụng cho project wffnsekdquvvpuzvmcnq).
create table public.hui_docs (
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  path text not null check (path ~ '^[a-z]+/[A-Za-z0-9_-]{1,64}$'),
  data jsonb not null check (pg_column_size(data) < 400000),
  updated_at timestamptz not null default now(),
  primary key (owner, path)
);
alter table public.hui_docs enable row level security;
create policy hui_docs_owner on public.hui_docs for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

create table public.hui_shares (
  token text primary key default replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  doc_path text not null,
  member_id text not null check (member_id ~ '^m[0-9]+$'),
  slice jsonb not null check (pg_column_size(slice) < 100000),
  updated_at timestamptz not null default now(),
  unique (owner, doc_path, member_id)
);
alter table public.hui_shares enable row level security;
create policy hui_shares_owner on public.hui_shares for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
create index hui_shares_owner_idx on public.hui_shares (owner, doc_path);

-- Hụi viên (chưa đăng nhập) chỉ gọi được hàm này, bằng token 64 ký tự, và chỉ nhận đúng phần của mình.
create or replace function public.get_share(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select slice from public.hui_shares where token = p_token and length(p_token) >= 32
$$;
revoke all on function public.get_share(text) from public, anon, authenticated;
grant execute on function public.get_share(text) to anon, authenticated;

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;
create trigger hui_docs_touch before update on public.hui_docs for each row execute function public.touch_updated_at();
create trigger hui_shares_touch before update on public.hui_shares for each row execute function public.touch_updated_at();
