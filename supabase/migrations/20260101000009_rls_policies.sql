create or replace function public.current_app_role()
returns public.user_role
language sql
security definer
stable
set search_path = public
as $$
  select role from public.users where id = auth.uid();
$$;

create or replace function public.is_admin()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select public.current_app_role() = 'administrator';
$$;

create or replace function public.is_active_staff()
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.users where id = auth.uid() and status = 'active'
  );
$$;

alter table public.users enable row level security;
alter table public.users force row level security;
alter table public.community_health_workers enable row level security;
alter table public.community_health_workers force row level security;
alter table public.patients enable row level security;
alter table public.patients force row level security;
alter table public.pregnancies enable row level security;
alter table public.pregnancies force row level security;
alter table public.appointments enable row level security;
alter table public.appointments force row level security;
alter table public.clinical_visits enable row level security;
alter table public.clinical_visits force row level security;
alter table public.risk_flags enable row level security;
alter table public.risk_flags force row level security;
alter table public.reminders enable row level security;
alter table public.reminders force row level security;
alter table public.audit_logs enable row level security;
alter table public.audit_logs force row level security;
alter table public.anc_schedule_templates enable row level security;
alter table public.anc_schedule_templates force row level security;
alter table public.clinical_rules enable row level security;
alter table public.clinical_rules force row level security;
alter table public.notification_templates enable row level security;
alter table public.notification_templates force row level security;
alter table public.clinic_settings enable row level security;
alter table public.clinic_settings force row level security;
alter table public.notification_settings enable row level security;
alter table public.notification_settings force row level security;

create policy users_select on public.users
  for select using (id = auth.uid() or public.is_admin());
create policy users_insert_admin on public.users
  for insert with check (public.is_admin());
create policy users_update_admin on public.users
  for update using (public.is_admin()) with check (public.is_admin());

create policy chw_select on public.community_health_workers
  for select using (public.is_active_staff());
create policy chw_insert_admin on public.community_health_workers
  for insert with check (public.is_admin());
create policy chw_update_admin on public.community_health_workers
  for update using (public.is_admin()) with check (public.is_admin());

create policy patients_select on public.patients
  for select using (public.is_active_staff());
create policy patients_insert on public.patients
  for insert with check (public.is_active_staff());
create policy patients_update on public.patients
  for update using (public.is_active_staff()) with check (public.is_active_staff());

create policy pregnancies_select on public.pregnancies
  for select using (public.is_active_staff());
create policy pregnancies_insert on public.pregnancies
  for insert with check (public.is_active_staff());
create policy pregnancies_update on public.pregnancies
  for update using (public.is_active_staff()) with check (public.is_active_staff());

create policy appointments_select on public.appointments
  for select using (public.is_active_staff());
create policy appointments_insert on public.appointments
  for insert with check (public.is_active_staff());
create policy appointments_update on public.appointments
  for update using (public.is_active_staff()) with check (public.is_active_staff());

create policy clinical_visits_select on public.clinical_visits
  for select using (public.is_active_staff());
create policy clinical_visits_insert on public.clinical_visits
  for insert with check (public.is_active_staff());
create policy clinical_visits_update_admin on public.clinical_visits
  for update using (public.is_admin()) with check (public.is_admin());

create policy risk_flags_select on public.risk_flags
  for select using (public.is_active_staff());
create policy risk_flags_insert on public.risk_flags
  for insert with check (public.is_active_staff());
create policy risk_flags_update on public.risk_flags
  for update using (public.is_active_staff()) with check (public.is_active_staff());

create policy reminders_select on public.reminders
  for select using (public.is_active_staff());
create policy reminders_insert on public.reminders
  for insert with check (public.is_active_staff());
create policy reminders_update_admin on public.reminders
  for update using (public.is_admin()) with check (public.is_admin());

create policy audit_logs_insert on public.audit_logs
  for insert with check (public.is_active_staff() and (user_id = auth.uid() or user_id is null));
create policy audit_logs_select_admin on public.audit_logs
  for select using (public.is_admin());

create policy anc_templates_select on public.anc_schedule_templates
  for select using (public.is_active_staff());
create policy anc_templates_write on public.anc_schedule_templates
  for insert with check (public.is_admin());
create policy anc_templates_update on public.anc_schedule_templates
  for update using (public.is_admin()) with check (public.is_admin());

create policy clinical_rules_select on public.clinical_rules
  for select using (public.is_active_staff());
create policy clinical_rules_write on public.clinical_rules
  for insert with check (public.is_admin());
create policy clinical_rules_update on public.clinical_rules
  for update using (public.is_admin()) with check (public.is_admin());

create policy notification_templates_select on public.notification_templates
  for select using (public.is_active_staff());
create policy notification_templates_write on public.notification_templates
  for insert with check (public.is_admin());
create policy notification_templates_update on public.notification_templates
  for update using (public.is_admin()) with check (public.is_admin());

create policy clinic_settings_select on public.clinic_settings
  for select using (public.is_active_staff());
create policy clinic_settings_write on public.clinic_settings
  for insert with check (public.is_admin());
create policy clinic_settings_update on public.clinic_settings
  for update using (public.is_admin()) with check (public.is_admin());

create policy notification_settings_select on public.notification_settings
  for select using (public.is_active_staff());
create policy notification_settings_write on public.notification_settings
  for insert with check (public.is_admin());
create policy notification_settings_update on public.notification_settings
  for update using (public.is_admin()) with check (public.is_admin());
