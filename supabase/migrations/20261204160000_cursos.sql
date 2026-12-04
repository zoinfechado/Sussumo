-- Cursos, aulas, matrículas, progresso e certificados.
--
-- Quem escreve nessas tabelas é o servidor do site, com a chave service_role,
-- depois de conferir se a pessoa é administradora. As regras abaixo (RLS)
-- valem para o aluno logado: ele só lê o que é dele e dos cursos em que está
-- matriculado, e só marca o próprio progresso.

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null default '',
  description text not null default '',
  workload_hours integer not null default 1 check (workload_hours > 0),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses (id) on delete cascade,
  position integer not null default 0,
  title text not null,
  kind text not null check (kind in ('video', 'pdf', 'texto', 'arquivo')),
  video_url text,
  body text not null default '',
  file_path text,
  file_name text,
  created_at timestamptz not null default now()
);
create index if not exists lessons_course_idx on public.lessons (course_id, position);

create table if not exists public.enrollments (
  user_id uuid not null references auth.users (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, course_id)
);

create table if not exists public.lesson_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  lesson_id uuid not null references public.lessons (id) on delete cascade,
  course_id uuid not null references public.courses (id) on delete cascade,
  completed_at timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

-- O certificado guarda uma cópia do nome, do curso e da carga horária do dia
-- em que foi emitido: mudar o curso depois não altera certificados antigos.
create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  user_id uuid references auth.users (id) on delete set null,
  course_id uuid references public.courses (id) on delete set null,
  student_name text not null,
  course_title text not null,
  workload_hours integer not null,
  issued_at timestamptz not null default now(),
  revoked_at timestamptz,
  unique (user_id, course_id)
);

alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.enrollments enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.certificates enable row level security;

create policy "Aluno vê cursos publicados em que está matriculado"
  on public.courses for select to authenticated
  using (
    published and exists (
      select 1 from public.enrollments e
      where e.course_id = courses.id and e.user_id = (select auth.uid())
    )
  );

create policy "Aluno vê aulas dos seus cursos"
  on public.lessons for select to authenticated
  using (
    exists (
      select 1 from public.enrollments e
      join public.courses c on c.id = e.course_id
      where e.course_id = lessons.course_id
        and e.user_id = (select auth.uid())
        and c.published
    )
  );

create policy "Aluno vê as próprias matrículas"
  on public.enrollments for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Aluno vê o próprio progresso"
  on public.lesson_progress for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Aluno marca aula concluída"
  on public.lesson_progress for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.lessons l
      join public.enrollments e on e.course_id = l.course_id
      where l.id = lesson_progress.lesson_id
        and l.course_id = lesson_progress.course_id
        and e.user_id = (select auth.uid())
    )
  );

create policy "Aluno desmarca aula"
  on public.lesson_progress for delete to authenticated
  using (user_id = (select auth.uid()));

create policy "Aluno vê os próprios certificados"
  on public.certificates for select to authenticated
  using (user_id = (select auth.uid()));

-- Arquivos das aulas (vídeos, PDFs e outros). Bucket privado: o site gera
-- links temporários só para quem está matriculado.
insert into storage.buckets (id, name, public)
values ('materiais', 'materiais', false)
on conflict (id) do nothing;
