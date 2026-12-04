import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";
import { getViewer } from "@/lib/session";
import styles from "@/components/app.module.css";

export const metadata: Metadata = { title: "Área do aluno" };

async function Content() {
  const { fullName, email } = await getViewer("/area-do-aluno");
  const firstName = fullName.split(/\s+/)[0];

  return (
    <>
      <div className={styles.greeting}>
        <h1>{firstName ? `Olá, ${firstName}.` : "Olá."}</h1>
        <p>Seus cursos e certificados ficam reunidos aqui.</p>
      </div>

      <div className={styles.grid}>
        <div className={styles.main}>
          <section className={styles.panel} aria-labelledby="cursos">
            <h2 id="cursos">Meus cursos</h2>
            <div className={styles.empty}>
              <p className={styles.emptyTitle}>Você ainda não tem cursos.</p>
              <p>Quando você for matriculado em um curso, ele aparece aqui com o seu progresso.</p>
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
          <p className={styles.sideNote}>
            Para corrigir seus dados ou trocar a senha, fale com a administração da Sussumo.
          </p>
        </aside>
      </div>
    </>
  );
}

export default function AreaDoAlunoPage() {
  return (
    <div className={styles.page}>
      <AppHeader from="/area-do-aluno" />
      <main className={styles.container}>
        <Suspense fallback={<div className={styles.loading}>Carregando…</div>}>
          <Content />
        </Suspense>
      </main>
    </div>
  );
}
