alter table public.certificates
  add column if not exists started_on date,
  add column if not exists finished_on date;
