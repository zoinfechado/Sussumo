import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";
import {
  ConfirmButton,
  CourseForm,
  CoverForm,
  EnrollForm,
  LessonForm,
  QuestionForm,
  QuizSettingsForm,
  IssueCertificateForm,
} from "@/components/admin-forms";
import { CreateStudentForm } from "@/components/forms";
import {
  deleteCourse,
  deleteLesson,
  deleteQuestion,
  moveLesson,
  moveQuestion,
  setCertificateRevoked,
  unenrollStudent,
} from "@/lib/course-actions";
import { getCourseAdmin, KIND_LABEL } from "@/lib/courses";
import { formatDate } from "@/lib/format";
import { getViewer } from "@/lib/session";
import app from "@/components/app.module.css";
import styles from "@/components/admin.module.css";

export const metadata: Metadata = { title: "Editar curso" };

type Props = PageProps<"/admin/cursos/[id]">;

async function Content({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const viewer = await getViewer(`/admin/cursos/${id}`);
  if (!viewer.isAdmin) redirect("/area-do-aluno");
  const data = await getCourseAdmin(id);
  if (!data) {
    return (
      <div className={app.empty}>
        <p className={app.emptyTitle}>Curso não encontrado.</p>
        <p>
          <Link href="/admin/cursos">Voltar para os cursos</Link>
        </p>
      </div>
    );
  }
  const { course, lessons, enrolled, available, certificates, questions } = data;
  const editing = typeof sp.aula === "string" ? lessons.find((l) => l.id === sp.aula) : undefined;
  const editingQ = typeof sp.pergunta === "string" ? questions.find((q) => q.id === sp.pergunta) : undefined;

  return (
    <>
      <div className={app.greeting}>
        <div className={styles.titleRow}>
          <h1>{course.title}</h1>
          <span className={styles.status} data-published={course.published ? "" : undefined}>
            {course.published ? "Publicado" : "Rascunho"}
          </span>
        </div>
        <div className={styles.links}>
          <Link href="/admin/cursos">Todos os cursos</Link>
          <Link href={`/cursos/${course.id}?aula=inicio`}>Ver como aluno</Link>
        </div>
      </div>

      <div className={styles.courseGrid}>
        <div className={styles.stack}>
          <section className={app.panel} id="aulas" aria-labelledby="aulas-t">
            <h2 id="aulas-t">Aulas</h2>
            {lessons.length === 0 ? (
              <div className={app.empty}>
                <p className={app.emptyTitle}>Nenhuma aula ainda.</p>
                <p>Adicione a primeira aula no formulário abaixo.</p>
              </div>
            ) : (
              <ol className={styles.lessonList}>
                {lessons.map((l, i) => (
                  <li key={l.id} data-editing={editing?.id === l.id ? "" : undefined}>
                    <div className={styles.lessonName}>
                      <strong>{l.title}</strong>
                      <small>{KIND_LABEL[l.kind]}{l.file_name ? `, ${l.file_name}` : ""}</small>
                    </div>
                    <div className={styles.lessonTools}>
                      <form action={moveLesson}>
                        <input type="hidden" name="id" value={l.id} />
                        <input type="hidden" name="dir" value="up" />
                        <button className={styles.iconButton} disabled={i === 0} aria-label={`Subir ${l.title}`}>
                          ↑
                        </button>
                      </form>
                      <form action={moveLesson}>
                        <input type="hidden" name="id" value={l.id} />
                        <input type="hidden" name="dir" value="down" />
                        <button
                          className={styles.iconButton}
                          disabled={i === lessons.length - 1}
                          aria-label={`Descer ${l.title}`}
                        >
                          ↓
                        </button>
                      </form>
                      <Link href={`/admin/cursos/${course.id}?aula=${l.id}#editar`} className={styles.smallButton}>
                        Editar
                      </Link>
                      <form action={deleteLesson}>
                        <input type="hidden" name="id" value={l.id} />
                        <ConfirmButton
                          className={styles.dangerButton}
                          message={`Excluir a aula “${l.title}”? O progresso dos alunos nela também será apagado.`}
                        >
                          Excluir
                        </ConfirmButton>
                      </form>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <section className={app.panel} id="editar" aria-labelledby="editar-t">
            <h2 id="editar-t">{editing ? `Editar aula: ${editing.title}` : "Nova aula"}</h2>
            <LessonForm key={editing?.id ?? "nova"} courseId={course.id} lesson={editing} />
          </section>

          <section className={app.panel} id="questionario" aria-labelledby="quiz-t">
            <h2 id="quiz-t">Questionário</h2>
            <p className={styles.quizHint}>
              Opcional. Se você adicionar perguntas, elas aparecem para o aluno depois da última aula.
            </p>
            <QuizSettingsForm course={course} questionCount={questions.length} />
            {questions.length ? (
              <ol className={styles.lessonList}>
                {questions.map((q, i) => (
                  <li key={q.id} data-editing={editingQ?.id === q.id ? "" : undefined}>
                    <div className={styles.lessonName}>
                      <strong>{q.prompt}</strong>
                      <small>
                        {q.options.length} alternativas.{" "}
                        <span className={styles.questionMeta}>Certa: {q.options[q.correct_index]}</span>
                      </small>
                    </div>
                    <div className={styles.lessonTools}>
                      <form action={moveQuestion}>
                        <input type="hidden" name="id" value={q.id} />
                        <input type="hidden" name="course_id" value={course.id} />
                        <input type="hidden" name="dir" value="up" />
                        <button className={styles.iconButton} disabled={i === 0} aria-label={`Subir a pergunta ${i + 1}`}>
                          ↑
                        </button>
                      </form>
                      <form action={moveQuestion}>
                        <input type="hidden" name="id" value={q.id} />
                        <input type="hidden" name="course_id" value={course.id} />
                        <input type="hidden" name="dir" value="down" />
                        <button
                          className={styles.iconButton}
                          disabled={i === questions.length - 1}
                          aria-label={`Descer a pergunta ${i + 1}`}
                        >
                          ↓
                        </button>
                      </form>
                      <Link href={`/admin/cursos/${course.id}?pergunta=${q.id}#pergunta`} className={styles.smallButton}>
                        Editar
                      </Link>
                      <form action={deleteQuestion}>
                        <input type="hidden" name="id" value={q.id} />
                        <input type="hidden" name="course_id" value={course.id} />
                        <ConfirmButton className={styles.dangerButton} message={`Excluir a pergunta ${i + 1}?`}>
                          Excluir
                        </ConfirmButton>
                      </form>
                    </div>
                  </li>
                ))}
              </ol>
            ) : null}
            <h3 id="pergunta" className={styles.subhead}>
              {editingQ ? `Editar pergunta ${questions.indexOf(editingQ) + 1}` : "Nova pergunta"}
            </h3>
            <QuestionForm key={editingQ?.id ?? "nova"} courseId={course.id} question={editingQ} />
          </section>
        </div>

        <div className={styles.stack}>
          <section className={app.panel} aria-labelledby="capa">
            <h2 id="capa">Capa</h2>
            <CoverForm courseId={course.id} coverPath={course.cover_path} />
          </section>

          <section className={app.panel} aria-labelledby="dados">
            <h2 id="dados">Dados do curso</h2>
            <CourseForm course={course} />
            <div className={styles.danger}>
              <p>Excluir o curso apaga aulas, arquivos, matrículas e progresso. Certificados já emitidos continuam válidos.</p>
              <form action={deleteCourse}>
                <input type="hidden" name="id" value={course.id} />
                <ConfirmButton
                  className={styles.dangerButton}
                  message={`Excluir o curso “${course.title}”? Isso não pode ser desfeito.`}
                >
                  Excluir curso
                </ConfirmButton>
              </form>
            </div>
          </section>

          <section className={app.panel} aria-labelledby="alunos">
            <h2 id="alunos">Alunos matriculados</h2>
            <EnrollForm courseId={course.id} students={available} />
            <details className={styles.newStudent}>
              <summary>Aluno ainda não tem conta? Criar e matricular</summary>
              <CreateStudentForm courseId={course.id} />
            </details>
            {enrolled.length === 0 ? (
              <p className={app.count}>Nenhum aluno matriculado.</p>
            ) : (
              <ul className={styles.people}>
                {enrolled.map((s) => (
                  <li key={s.id}>
                    <div>
                      <strong>{s.name}</strong>
                      <small>
                        {s.completed} de {lessons.length} aulas concluídas
                        {questions.length
                          ? s.bestScore !== null
                            ? `, questionário ${s.bestScore}%`
                            : ", questionário não feito"
                          : ""}
                      </small>
                      <IssueCertificateForm courseId={course.id} userId={s.id} cert={certificates.find((c) => c.user_id === s.id)} />
                    </div>
                    <form action={unenrollStudent}>
                      <input type="hidden" name="course_id" value={course.id} />
                      <input type="hidden" name="user_id" value={s.id} />
                      <ConfirmButton
                        className={styles.dangerButton}
                        message={`Remover ${s.name} deste curso? O progresso dele será apagado.`}
                      >
                        Remover
                      </ConfirmButton>
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className={app.panel} aria-labelledby="certs">
            <h2 id="certs">Certificados emitidos</h2>
            {certificates.length === 0 ? (
              <p className={app.count}>Nenhum certificado emitido para este curso.</p>
            ) : (
              <ul className={styles.people}>
                {certificates.map((c) => (
                  <li key={c.id}>
                    <div>
                      <strong className={c.revoked_at ? styles.revoked : undefined}>{c.student_name}</strong>
                      <small>
                        <Link href={`/certificado/${c.code}`}>{c.code}</Link>, {formatDate(c.issued_at)}
                        {c.revoked_at ? ", cancelado" : ""}
                      </small>
                    </div>
                    <form action={setCertificateRevoked}>
                      <input type="hidden" name="id" value={c.id} />
                      <input type="hidden" name="course_id" value={course.id} />
                      <input type="hidden" name="revoke" value={c.revoked_at ? "0" : "1"} />
                      {c.revoked_at ? (
                        <button className={styles.smallButton}>Reativar</button>
                      ) : (
                        <ConfirmButton
                          className={styles.dangerButton}
                          message={`Cancelar o certificado ${c.code}? A verificação passará a dizer que ele não é válido.`}
                        >
                          Cancelar
                        </ConfirmButton>
                      )}
                    </form>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>
    </>
  );
}

export default function AdminCursoPage({ params, searchParams }: Props) {
  return (
    <div className={app.page}>
      <AppHeader from="/admin/cursos" />
      <main className={app.container}>
        <Suspense fallback={<div className={app.loading}>Carregando…</div>}>
          <Content params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
