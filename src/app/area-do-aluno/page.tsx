import type { Metadata } from "next";
import Link from "next/link";
import { CourseCover } from "@/components/CourseCover";
import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";
import { getStudentCertificates, getStudentCourses } from "@/lib/courses";
import { formatDate, hoursLabel } from "@/lib/format";
import { getViewer } from "@/lib/session";
import styles from "@/components/app.module.css";

export const metadata: Metadata = { title: "Área do aluno" };

async function Content() {
  const viewer = await getViewer("/area-do-aluno");
  const [courses, certificates] = await Promise.all([
    getStudentCourses(viewer.id),
    getStudentCertificates(viewer.id),
  ]);
  const firstName = viewer.fullName.split(/\s+/)[0];
  const validCerts = certificates.filter((c) => !c.revoked_at);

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
            {courses.length === 0 ? (
              <div className={styles.empty}>
                <p className={styles.emptyTitle}>Você ainda não tem cursos.</p>
                <p>Quando a administração matricular você em um curso, ele aparece aqui.</p>
              </div>
            ) : (
              <ul className={styles.rows}>
                {courses.map((c) => {
                  const pct = c.lessonCount ? Math.round((c.completedCount / c.lessonCount) * 100) : 0;
                  const done = c.lessonCount > 0 && c.completedCount >= c.lessonCount;
                  return (
                    <li key={c.id} className={styles.courseRow}>
                      <Link href={`/cursos/${c.id}`} className={styles.courseThumb} tabIndex={-1} aria-hidden="true">
                        <CourseCover path={c.cover_path} size="thumb" />
                      </Link>
                      <div className={styles.courseInfo}>
                        <Link href={`/cursos/${c.id}`} className={styles.courseTitle}>
                          {c.title}
                        </Link>
                        <p className={styles.muted}>
                          {hoursLabel(c.workload_hours)}, {c.completedCount} de {c.lessonCount}{" "}
                          {c.lessonCount === 1 ? "aula concluída" : "aulas concluídas"}
                        </p>
                        <div
                          className={styles.progress}
                          role="progressbar"
                          aria-valuenow={pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`Progresso em ${c.title}`}
                        >
                          <span style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                      <Link href={`/cursos/${c.id}`} className={styles.rowAction}>
                        {done ? "Rever curso" : c.completedCount ? "Continuar" : "Começar"}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className={styles.panel} aria-labelledby="certificados">
            <h2 id="certificados">Certificados</h2>
            {validCerts.length === 0 ? (
              <div className={styles.empty}>
                <p className={styles.emptyTitle}>Nenhum certificado ainda.</p>
                <p>Ao concluir todas as aulas de um curso, gere o certificado na página do curso.</p>
              </div>
            ) : (
              <ul className={styles.rows}>
                {validCerts.map((c) => (
                  <li key={c.id} className={styles.courseRow}>
                    <div className={styles.courseInfo}>
                      <span className={styles.courseTitle}>{c.course_title}</span>
                      <p className={styles.muted}>
                        Emitido em {formatDate(c.issued_at)}. Código {c.code}
                      </p>
                    </div>
                    <Link href={`/certificado/${c.code}`} className={styles.rowAction}>
                      Ver certificado
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className={styles.side} aria-labelledby="conta">
          <h2 id="conta">Sua conta</h2>
          <dl>
            <div>
              <dt>Nome no certificado</dt>
              <dd>{viewer.fullName || "Não informado"}</dd>
            </div>
            <div>
              <dt>E-mail</dt>
              <dd>{viewer.email}</dd>
            </div>
          </dl>
          {viewer.isAdmin ? (
            <div className={styles.adminBox}>
              <h2>Administração</h2>
              <Link href="/admin" className={styles.sideLink}>
                Criar conta de aluno
              </Link>
              <Link href="/admin/cursos" className={styles.sideLink}>
                Criar e editar cursos
              </Link>
            </div>
          ) : (
            <p className={styles.sideNote}>
              Para corrigir seus dados ou trocar a senha, fale com a administração da Sussumo.
            </p>
          )}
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
