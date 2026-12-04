import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";
import { NewCourseForm } from "@/components/admin-forms";
import { listCoursesAdmin } from "@/lib/courses";
import { hoursLabel } from "@/lib/format";
import { getViewer } from "@/lib/session";
import app from "@/components/app.module.css";
import styles from "@/components/admin.module.css";

export const metadata: Metadata = { title: "Cursos" };

async function Content() {
  const viewer = await getViewer("/admin/cursos");
  if (!viewer.isAdmin) redirect("/area-do-aluno");
  const courses = await listCoursesAdmin();

  return (
    <>
      <div className={app.greeting}>
        <h1>Cursos</h1>
        <p>Crie o curso, adicione as aulas, matricule os alunos e publique quando estiver pronto.</p>
      </div>

      <div className={app.adminGrid}>
        <section className={app.panel} aria-labelledby="novo">
          <h2 id="novo">Novo curso</h2>
          <NewCourseForm />
        </section>

        <section className={app.panel} aria-labelledby="lista">
          <h2 id="lista">Todos os cursos</h2>
          {courses.length === 0 ? (
            <div className={app.empty}>
              <p className={app.emptyTitle}>Nenhum curso ainda.</p>
              <p>Crie o primeiro curso ao lado. Ele começa como rascunho.</p>
            </div>
          ) : (
            <div className={app.tableWrap}>
              <table className={`${app.table} ${styles.courseTable}`}>
                <thead>
                  <tr>
                    <th scope="col">Curso</th>
                    <th scope="col">Situação</th>
                    <th scope="col">Aulas</th>
                    <th scope="col">Alunos</th>
                    <th scope="col">Carga</th>
                  </tr>
                </thead>
                <tbody>
                  {courses.map((c) => (
                    <tr key={c.id}>
                      <td>
                        <Link href={`/admin/cursos/${c.id}`}>{c.title}</Link>
                      </td>
                      <td>
                        <span className={styles.status} data-published={c.published ? "" : undefined}>
                          {c.published ? "Publicado" : "Rascunho"}
                        </span>
                      </td>
                      <td>{c.lessonCount}</td>
                      <td>{c.studentCount}</td>
                      <td>{hoursLabel(c.workload_hours)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}

export default function AdminCursosPage() {
  return (
    <div className={app.page}>
      <AppHeader from="/admin/cursos" />
      <main className={app.container}>
        <Suspense fallback={<div className={app.loading}>Carregando…</div>}>
          <Content />
        </Suspense>
      </main>
    </div>
  );
}
