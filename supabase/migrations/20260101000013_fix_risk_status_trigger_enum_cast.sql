create or replace function public.sync_patient_risk_status()
returns trigger
language plpgsql
as $$
declare
  target_patient_id uuid := coalesce(new.patient_id, old.patient_id);
  has_active boolean;
begin
  select exists (
    select 1 from public.risk_flags
    where patient_id = target_patient_id and status = 'active'
  ) into has_active;

  update public.patients
    set risk_status = case when has_active then 'high_risk'::public.risk_status else 'normal'::public.risk_status end
    where id = target_patient_id
      and risk_status is distinct from (case when has_active then 'high_risk'::public.risk_status else 'normal'::public.risk_status end);

  return null;
end;
$$;
