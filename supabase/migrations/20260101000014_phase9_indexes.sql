create index idx_users_role_status on public.users (role, status);

create index idx_audit_logs_entity_type_created_at on public.audit_logs (entity_type, created_at desc);
