create extension if not exists pg_trgm;

create type public.user_role as enum ('administrator', 'nurse');
create type public.user_status as enum ('active', 'inactive');
create type public.chw_status as enum ('active', 'inactive');
create type public.patient_status as enum ('active', 'inactive', 'transferred');
create type public.risk_status as enum ('normal', 'high_risk');
create type public.pregnancy_status as enum ('active', 'completed', 'transferred', 'miscarriage');
create type public.appointment_status as enum ('scheduled', 'completed', 'missed', 'cancelled', 'rescheduled');
create type public.reminder_channel as enum ('whatsapp', 'sms', 'email');
create type public.reminder_delivery_status as enum ('pending', 'sent', 'delivered', 'failed', 'not_applicable');
create type public.risk_severity as enum ('low', 'medium', 'high', 'critical');
create type public.risk_flag_status as enum ('active', 'reviewed', 'resolved');
create type public.rule_operator as enum ('lt', 'lte', 'gt', 'gte', 'between', 'outside');
