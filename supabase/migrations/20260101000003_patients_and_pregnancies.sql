create table public.patients (
  id uuid primary key default gen_random_uuid(),
  patient_number text not null unique,
  full_name text not null,
  national_id text,
  date_of_birth date,
  phone text,
  alternative_phone text,
  address text,
  emergency_contact_name text,
  emergency_contact_phone text,
  community_health_worker_id uuid references public.community_health_workers (id),
  status public.patient_status not null default 'active',
  risk_status public.risk_status not null default 'normal',
  notes text,
  registration_date date not null default current_date,
  created_by uuid references public.users (id),
  updated_by uuid references public.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz
);

comment on column public.patients.risk_status is
  'Denormalized for fast dashboard/list filtering. Source of truth is risk_flags; kept consistent by trigger sync_patient_risk_status().';

create table public.pregnancies (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  pregnancy_number integer not null,
  gravida integer,
  para integer,
  lmp date,
  edd date,
  gestational_information text,
  registration_date date not null default current_date,
  status public.pregnancy_status not null default 'active',
  created_by uuid references public.users (id),
  updated_by uuid references public.users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (patient_id, pregnancy_number)
);
