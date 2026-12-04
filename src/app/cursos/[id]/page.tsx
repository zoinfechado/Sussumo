import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppHeader } from "@/components/AppHeader";
import { CourseCover } from "@/components/CourseCover";
import { LessonContent, RichText } from "@/components/LessonContent";
import { Notice } from "@/components/Notice";
import { issueCertificate, setLessonDone, submitQuiz } from "@/lib/course-actions";
import { getCourseForViewer, getQuizForViewer, KIND_LABEL, type QuizAttempt, type QuizQuestionPublic } from "@/lib/courses";
import { hoursLabel } from "@/lib/format";
import { getViewer } from "@/lib/session";
import app from "@/components/app.module.css";
import styles from "@/components/course.module.css";

export const metadata: Metadata = { title: "Curso" };

type Props = PageProps<"/cursos/[id]">;

async function CourseView({ params, searchParams }: Pick<Props, "params" | "searchParams">) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const viewer = await getViewer(`/cursos/${id}`);
  const data = await getCourseForViewer(id, viewer);

  if (!data) {
    return (
      <div className={app.empty}>
        <p className={app.emptyTitle}>Curso não encontrado.</p>
        <p>
          Este curso não existe ou você não está matriculado nele.{" "}
          <Link href="/area-do-aluno">Voltar para a área do aluno</Link>.
        </p>
      </div>
    );
  }

  const { course, lessons, completed, certificateCode } = data;
  const quiz = await getQuizForViewer(course.id, viewer);
  const hasQuiz = quiz.questions.length > 0;
  const quizBlocks = hasQuiz && course.quiz_required;
  const quizPassed = quiz.best !== null && quiz.best >= course.quiz_min_score;
  const total = lessons.length;
  const doneCount = lessons.filter((l) => completed.has(l.id)).length;
  const allDone = total > 0 && doneCount === total;
  const canCertify = allDone && (!quizBlocks || quizPassed);
  const requested = typeof sp.aula === "string" ? sp.aula : undefined;
  const showQuiz = hasQuiz && requested === "questionario";
  const current = showQuiz
    ? undefined
    : (lessons.find((l) => l.id === requested) ??
      (requested === "inicio" ? undefined : lessons.find((l) => !completed.has(l.id))) ??
      undefined);
  const attempt = typeof sp.tentativa === "string" ? quiz.attempts.find((a) => a.id === sp.tentativa) : undefined;
  const index = current ? lessons.indexOf(current) : -1;
  const next = index >= 0 ? lessons[index + 1] : undefined;
  const nextId = next?.id ?? (current && hasQuiz ? "questionario" : "");
  const isDone = current ? completed.has(current.id) : false;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;

  return (
    <>
      <div className={styles.head}>
        <Link href="/area-do-aluno" className={styles.back}>
          Área do aluno
        </Link>
        <h1>{course.title}</h1>
        <p className={styles.meta}>
          {hoursLabel(course.workload_hours)}, {doneCount} de {total}{" "}
          {total === 1 ? "aula concluída" : "aulas concluídas"}
        </p>
        <div className={app.progress} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso no curso">
          <span style={{ width: `${pct}%` }} />
        </div>
        {!course.published ? (
          <div className={styles.headNotice}>
            <Notice tone="info">Este curso ainda é um rascunho: só administradores conseguem ver.</Notice>
          </div>
        ) : null}
        {sp.erro === "certificado" ? (
          <div className={styles.headNotice}>
            <Notice tone="error">Não foi possível gerar o certificado. Tente de novo em instantes.</Notice>
          </div>
        ) : null}
      </div>

      <div className={styles.layout}>
        <nav className={styles.toc} aria-label="Aulas do curso">
          <Link
            href={`/cursos/${course.id}?aula=inicio`}
            className={styles.tocIntro}
            aria-current={!current && !showQuiz ? "page" : undefined}
          >
            Sobre o curso
          </Link>
          {total === 0 ? (
            <p className={styles.tocEmpty}>Nenhuma aula publicada ainda.</p>
          ) : (
            <ol>
              {lessons.map((l) => {
                const done = completed.has(l.id);
                return (
                  <li key={l.id}>
                    <Link
                      href={`/cursos/${course.id}?aula=${l.id}`}
                      aria-current={current?.id === l.id ? "page" : undefined}
                      data-done={done ? "" : undefined}
                    >
                      <span className={styles.tocTitle}>{l.title}</span>
                      <span className={styles.tocKind}>
                        {KIND_LABEL[l.kind]}
                        {done ? ", concluída" : ""}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ol>
          )}
          {hasQuiz ? (
            <Link
              href={`/cursos/${course.id}?aula=questionario`}
              className={styles.tocQuiz}
              aria-current={showQuiz ? "page" : undefined}
              data-done={quizPassed || (!course.quiz_required && quiz.best !== null) ? "" : undefined}
            >
              <span className={styles.tocTitle}>Questionário</span>
              <span className={styles.tocKind}>
                {course.quiz_required ? "Vale para o certificado" : "Opcional"}
                {quiz.best !== null ? `, melhor nota ${quiz.best}%` : ""}
              </span>
            </Link>
          ) : null}
          {allDone ? (
            <div className={styles.finish}>
              <p className={styles.finishTitle}>{canCertify ? "Curso concluído" : "Aulas concluídas"}</p>
              {!canCertify ? (
                <>
                  <p className={styles.finishNote}>
                    Para o certificado, falta o questionário com nota a partir de {course.quiz_min_score}%.
                  </p>
                  <Link href={`/cursos/${course.id}?aula=questionario`} className={styles.finishButton}>
                    Fazer o questionário
                  </Link>
                </>
              ) : certificateCode ? (
                <Link href={`/certificado/${certificateCode}`} className={styles.finishButton}>
                  Ver certificado
                </Link>
              ) : (
                <form action={issueCertificate}>
                  <input type="hidden" name="course_id" value={course.id} />
                  <button type="submit" className={styles.finishButton}>
                    Gerar certificado
                  </button>
                </form>
              )}
            </div>
          ) : null}
        </nav>

        <article className={styles.lesson}>
          {showQuiz ? (
            <QuizSection
              courseId={course.id}
              questions={quiz.questions}
              required={course.quiz_required}
              minScore={course.quiz_min_score}
              best={quiz.best}
              attempt={attempt}
              error={sp.erro === "1"}
              canCertify={canCertify}
              allDone={allDone}
              certificateCode={certificateCode}
            />
          ) : !current ? (
            <>
              {course.cover_path ? <CourseCover path={course.cover_path} size="wide" /> : null}
              <h2 className={styles.lessonTitle}>Sobre o curso</h2>
              {course.summary ? <p className={styles.lead}>{course.summary}</p> : null}
              <RichText text={course.description} />
              {total > 0 ? (
                <Link href={`/cursos/${course.id}?aula=${(lessons.find((l) => !completed.has(l.id)) ?? lessons[0]).id}`} className={styles.primary}>
                  {doneCount === 0 ? "Começar a primeira aula" : allDone ? "Rever as aulas" : "Continuar de onde parei"}
                </Link>
              ) : null}
            </>
          ) : (
            <>
              <p className={styles.lessonKicker}>
                Aula {index + 1} de {total}
              </p>
              <h2 className={styles.lessonTitle}>{current.title}</h2>
              <Suspense fallback={<p className={app.loading}>Carregando aula…</p>}>
                <LessonContent lesson={current} />
              </Suspense>

              <div className={styles.lessonFoot}>
                <form action={setLessonDone}>
                  <input type="hidden" name="lesson_id" value={current.id} />
                  <input type="hidden" name="course_id" value={course.id} />
                  <input type="hidden" name="done" value={isDone ? "0" : "1"} />
                  <input type="hidden" name="next" value={nextId} />
                  <button type="submit" className={isDone ? styles.doneButton : styles.primaryButton}>
                    {isDone ? "Aula concluída (desmarcar)" : "Marcar aula como concluída"}
                  </button>
                </form>
                {next ? (
                  <Link href={`/cursos/${course.id}?aula=${next.id}`} className={styles.nextLink}>
                    Próxima aula: {next.title}
                  </Link>
                ) : hasQuiz ? (
                  <Link href={`/cursos/${course.id}?aula=questionario`} className={styles.nextLink}>
                    {course.quiz_required ? "Próximo: questionário" : "Questionário (opcional)"}
                  </Link>
                ) : allDone && certificateCode ? (
                  <Link href={`/certificado/${certificateCode}`} className={styles.nextLink}>
                    Ver meu certificado
                  </Link>
                ) : allDone ? (
                  <form action={issueCertificate}>
                    <input type="hidden" name="course_id" value={course.id} />
                    <button type="submit" className={styles.primaryButton}>
                      Gerar certificado
                    </button>
                  </form>
                ) : null}
              </div>
            </>
          )}
        </article>
      </div>
    </>
  );
}

function QuizSection({
  courseId,
  questions,
  required,
  minScore,
  best,
  attempt,
  error,
  canCertify,
  allDone,
  certificateCode,
}: {
  courseId: string;
  questions: QuizQuestionPublic[];
  required: boolean;
  minScore: number;
  best: number | null;
  attempt?: QuizAttempt;
  error: boolean;
  canCertify: boolean;
  allDone: boolean;
  certificateCode: string | null;
}) {
  const passed = attempt ? attempt.score >= minScore : false;
  return (
    <>
      <p className={styles.lessonKicker}>
        {questions.length} {questions.length === 1 ? "pergunta" : "perguntas"}
        {required ? `, nota mínima ${minScore}%` : ", opcional"}
      </p>
      <h2 className={styles.lessonTitle}>Questionário</h2>
      <p className={styles.lead}>
        {required
          ? `Para receber o certificado, acerte pelo menos ${minScore}% das perguntas. Você pode tentar quantas vezes precisar.`
          : "Serve para revisar o que você aprendeu. O certificado não depende dele."}
      </p>

      {error ? (
        <div className={styles.quizResult}>
          <Notice tone="error">Não foi possível registrar suas respostas. Tente de novo.</Notice>
        </div>
      ) : null}
      {attempt ? (
        <div className={styles.quizResult}>
          <Notice tone={!required || passed ? "success" : "error"}>
            Você acertou {attempt.correct} de {attempt.total} ({attempt.score}%).{" "}
            {required
              ? passed
                ? "Aprovado no questionário."
                : `Ainda não chegou aos ${minScore}%. Revise as aulas e tente de novo.`
              : ""}
            {attempt.wrong.length
              ? ` ${attempt.wrong.length === 1 ? "Errou a pergunta" : "Errou as perguntas"} ${attempt.wrong.join(", ")}.`
              : ""}
          </Notice>
          {canCertify && allDone ? (
            certificateCode ? (
              <Link href={`/certificado/${certificateCode}`} className={styles.primary}>
                Ver meu certificado
              </Link>
            ) : (
              <form action={issueCertificate}>
                <input type="hidden" name="course_id" value={courseId} />
                <button type="submit" className={styles.primaryButton}>
                  Gerar certificado
                </button>
              </form>
            )
          ) : null}
        </div>
      ) : best !== null ? (
        <p className={styles.quizBest}>Sua melhor nota até agora: {best}%.</p>
      ) : null}

      <form action={submitQuiz} className={styles.quiz} key={attempt?.id ?? "novo"}>
        <input type="hidden" name="course_id" value={courseId} />
        <ol>
          {questions.map((q, i) => (
            <li key={q.id}>
              <fieldset data-wrong={attempt?.wrong.includes(i + 1) ? "" : undefined}>
                <legend>
                  <span>{i + 1}.</span> {q.prompt}
                </legend>
                {q.options.map((o, j) => (
                  <label key={j} className={styles.quizOption}>
                    <input type="radio" name={`q_${q.id}`} value={j} required />
                    <span>{o}</span>
                  </label>
                ))}
              </fieldset>
            </li>
          ))}
        </ol>
        <button type="submit" className={styles.primaryButton}>
          {attempt || best !== null ? "Enviar de novo" : "Enviar respostas"}
        </button>
      </form>
    </>
  );
}

export default function CursoPage({ params, searchParams }: Props) {
  return (
    <div className={app.page}>
      <AppHeader from="/area-do-aluno" />
      <main className={app.container}>
        <Suspense fallback={<div className={app.loading}>Carregando curso…</div>}>
          <CourseView params={params} searchParams={searchParams} />
        </Suspense>
      </main>
    </div>
  );
}
