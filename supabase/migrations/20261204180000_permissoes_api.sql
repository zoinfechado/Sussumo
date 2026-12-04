-- Permissões de acesso às tabelas pela API do Supabase.
--
-- Projetos criados a partir de 30/05/2026 não liberam mais as tabelas novas
-- do schema public para a API automaticamente. Sem estas permissões o site
-- não consegue ler o perfil (todo admin parece aluno) nem os cursos.
-- Quem decide o que cada pessoa vê continuam sendo as regras de RLS.

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on
  public.profiles,
  public.courses,
  public.lessons,
  public.enrollments,
  public.lesson_progress,
  public.certificates
to authenticated, service_role;
