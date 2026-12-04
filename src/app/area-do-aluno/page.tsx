import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache, Suspense } from "react";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/lib/auth-actions";
import { Notice } from "@/components/Notice";
import styles from "./area.module.css";

export const metadata: Metadata = { title: "Área do aluno" };

// cache(): cabeçalho e conteúdo compartilham a mesma consulta por requisição.
const getStudent = cache(async () => {
  // O cliente do Supabase lê o relógio (Date.now) ao validar a sessão.
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user) redirect("/entrar?next=/area-do-aluno");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .maybeSingle();

  const fullName: string =
    profile?.full_name || (user.user_metadata?.full_name as string | undefined) || "";
  return { email: user.email ?? "", fullName };
});

async function Header() {
  const { fullName, email } = await getStudent();
  return (
    <div className={styles.account}>
      <span className={styles.who}>{fullName || email}</span>
      <form action={signOut}>
        <button type="submit" className={styles.signOut}>
          Sair
        </button>
      </form>
    </div>
  );
}

async function Content({ searchParams }: { searchParams: PageProps<"/area-do-aluno">["searchParams"] }) {
  const [{ fullName, email }, sp] = await Promise.all([getStudent(), searchParams]);
  const firstName = fullName.split(/\s+/)[0];

  return (
    <>
      <div className={styles.greeting}>
        <h1>{firstName ? `Olá, ${firstName}.` : "Olá."}</h1>
        <p>Seus cursos e certificados ficam reunidos aqui.</p>
      </div>

      {sp.aviso === "senha-alterada" ? (
        <div className={styles.notice}>
          <Notice tone="success">Senha alterada. Use a nova senha na próxima vez que entrar.</Notice>
        </div>
      ) : null}

      <div className={styles.grid}>
        <div className={styles.main}>
          <section className={styles.panel} aria-labelledby="cursos">
            <h2 id="cursos">Meus cursos</h2>
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>Você ainda não tem cursos.</p>
              <p>Quando você se matricular em um curso, ele aparece aqui com o seu progresso.</p>
            </div>
          </section>

          <section className={styles.panel} aria-labelledby="certificados">
            <h2 id="certificados">Certificados</h2>
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>Nenhum certificado ainda.</p>
              <p>Ao concluir um curso, o certificado fica disponível aqui para baixar.</p>
            </div>
          </section>
        </div>

        <aside className={styles.side} aria-labelledby="conta">
          <h2 id="conta">Sua conta</h2>
          <dl>
            <div>
              <dt>Nome no certificado</dt>
              <dd>{fullName || "Não informado"}</dd>
            </div>
            <div>
              <dt>E-mail</dt>
              <dd>{email}</dd>
            </div>
          </dl>
          <Link href="/redefinir-senha" className={styles.sideLink}>
            Alterar senha
          </Link>
        </aside>
      </div>
    </>
  );
}

export default function AreaDoAlunoPage({ searchParams }: PageProps<"/area-do-aluno">) {
  return (
    <div className={styles.page}>
      <header className={styles.topbar}>
        <div className={styles.topbarInner}>
          <Link href="/area-do-aluno" className={styles.logo} aria-label="Sussumo, área do aluno">
            <Image src="/brand/sussumo-simbolo.png" alt="" width={494} height={478} priority />
            <Image src="/brand/sussumo-nome.png" alt="" width={946} height={128} priority />
          </Link>
          <Suspense fallback={<div className={styles.account} />}>
            <Header />
          </Suspense>
        </div>
      </header>

      <main className={styles.container}>
        <Suspense fallback={<div className={styles.loading}>Carregando…</div>}>
          <Content searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
