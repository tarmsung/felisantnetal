create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  pregnancy_id uuid not null references public.pregnancies (id) on delete cascade,
  visit_number integer,
  scheduled_date timestamptz not null,
  appointment_type text not null default 'anc_visit',
  status public.appointment_status not null default 'scheduled',
  reminder_status public.reminder_delivery_status not null default 'pending',
  reminder_sent_at timestamptz,
  completed_at timestamptz,
  rescheduled_from uuid references public.appointments (id),
  reschedule_reason text,
  cancellation_reason text,
  created_by uuid references public.users (id),
  updated_by uuid references public.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.clinical_visits (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid references public.appointments (id),
  patient_id uuid not null references public.patients (id) on delete cascade,
  pregnancy_id uuid not null references public.pregnancies (id) on delete cascade,
  visit_number integer not null,
  visit_date date not null default current_date,
  weight_kg numeric(5, 2),
  blood_pressure_systolic smallint,
  blood_pressure_diastolic smallint,
  fundal_height_cm numeric(4, 1),
  fetal_heart_rate smallint,
  hb_g_dl numeric(4, 1),
  clinical_notes text,
  risk_flag boolean not null default false,
  risk_reason text,
  recorded_by uuid not null references public.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (pregnancy_id, visit_number)
);

comment on table public.clinical_visits is
  'Append-only in practice: nurses may INSERT and SELECT, only administrators may UPDATE (RLS, migration 0009), and DELETE is blocked entirely (migration 0007). This protects historical clinical data.';

create table public.risk_flags (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  pregnancy_id uuid references public.pregnancies (id) on delete cascade,
  visit_id uuid references public.clinical_visits (id) on delete cascade,
  flag_type text not null,
  severity public.risk_severity not null,
  reason text not null,
  rule_version integer,
  status public.risk_flag_status not null default 'active',
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.users (id),
  review_notes text
);

comment on table public.risk_flags is
  'Never deleted (migration 0007). Only status/resolved_at/resolved_by/review_notes may be changed after creation (migration 0007 trigger) — the original flag, reason and severity are permanent history.';

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  appointment_id uuid not null references public.appointments (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  channel public.reminder_channel not null default 'whatsapp',
  recipient text not null,
  scheduled_for timestamptz not null,
  sent_at timestamptz,
  delivery_status public.reminder_delivery_status not null default 'pending',
  provider_message_id text,
  error_message text,
  attempt_count integer not null default 0,
  created_at timestamptz not null default now()
);
