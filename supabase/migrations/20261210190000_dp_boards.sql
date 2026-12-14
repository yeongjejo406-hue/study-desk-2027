create table public.dp_boards (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  board jsonb not null,
  revision integer not null default 1 check (revision > 0),
  write_id uuid not null,
  constraint dp_boards_shape check (
    jsonb_typeof(board) = 'object' and board @> '{"schemaVersion":1}'::jsonb
    and coalesce(jsonb_typeof(board -> 'tasks') = 'array', false)
    and octet_length(board::text) <= 2097152
  )
);

alter table public.dp_boards enable row level security;
revoke all on public.dp_boards from public, anon, authenticated;
grant select on public.dp_boards to authenticated;
grant insert (owner_id, board, write_id) on public.dp_boards to authenticated;
grant update (board, revision, write_id) on public.dp_boards to authenticated;

create policy "Read own board" on public.dp_boards for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy "Create own board" on public.dp_boards for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy "Update own board" on public.dp_boards for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
