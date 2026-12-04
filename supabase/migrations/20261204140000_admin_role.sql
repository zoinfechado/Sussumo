-- Contas criadas só pela administração.
-- Adiciona o papel de cada perfil e impede que o aluno altere o próprio perfil
-- (senão ele poderia se tornar admin pela API).

alter table public.profiles
  add column if not exists role text not null default 'aluno'
  check (role in ('aluno', 'admin'));

drop policy if exists "Aluno atualiza o próprio perfil" on public.profiles;

-- Para tornar alguém administrador, rode no SQL Editor trocando o e-mail:
--
--   update public.profiles set role = 'admin'
--   where id = (select id from auth.users where email = 'voce@exemplo.com');
