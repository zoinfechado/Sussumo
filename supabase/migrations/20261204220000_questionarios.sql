-- Questionário no final do curso.
-- Cada curso pode ter perguntas de múltipla escolha. O admin decide se o
-- questionário é obrigatório para o certificado e qual a nota mínima.
-- As respostas certas nunca vão para o navegador do aluno: só o servidor
-- (service_role) lê as perguntas, e é ele que corrige e grava a tentativa.

alter table public.courses
  add column if not exists quiz_required boolean not null default false,
  add column if not exists quiz_min_score integer not null default 70
    check (quiz_min_score between 1 and 100);

create table if not exists public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  position integer not null default 0,
  prompt text not null,
  options text[] not null check (array_length(options, 1) between 2 and 6),
  correct_index integer not null check (correct_index >= 0),
  created_at timestamptz not null default now()
);

create index if not exists quiz_questions_course_idx on public.quiz_questions (course_id, position);

create table if not exists public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  score integer not null check (score between 0 and 100),
  correct integer not null,
  total integer not null,
  wrong integer[] not null default '{}',
  created_at timestamptz not null default now()
);

create index if not exists quiz_attempts_user_idx on public.quiz_attempts (user_id, course_id);

alter table public.quiz_questions enable row level security;
alter table public.quiz_attempts enable row level security;

-- Sem regra para alunos em quiz_questions: o gabarito fica só no servidor.
drop policy if exists "Aluno vê as próprias tentativas" on public.quiz_attempts;
create policy "Aluno vê as próprias tentativas"
  on public.quiz_attempts for select to authenticated
  using (user_id = (select auth.uid()));

grant select on public.quiz_attempts to authenticated;
grant select, insert, update, delete on public.quiz_questions, public.quiz_attempts to service_role;
