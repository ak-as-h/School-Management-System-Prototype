-- Grant Data API table privileges to service_role on newly created public tables
-- (Supabase Data API settings may omit default CRUD grants on custom DDL).
-- Note: anon remains intentionally revoked (0 grants in public schema).

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to authenticated, service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to authenticated, service_role;

notify pgrst, 'reload schema';
