alter table public.clinic_settings
  add column default_phone_country_code text not null default '263';

comment on column public.clinic_settings.default_phone_country_code is
  'Digits only, no plus sign — prepended to a local-format phone number (e.g. a leading-zero Zimbabwean number) when normalizing to a WhatsApp JID. See lib/services/notifications/phone.ts.';
