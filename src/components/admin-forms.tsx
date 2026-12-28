"use client";

import { createBrowserClient } from "@supabase/ssr";
import Link from "next/link";
import { startTransition, useActionState, useEffect, useState } from "react";
import {
  createCourse,
  enrollStudent,
  issueCertificateAdmin,
  prepareCoverUpload,
  prepareUpload,
  saveLesson,
  saveQuestion,
  saveQuizSettings,
  setCourseCover,
  updateCourse,
  type ActionState,
} from "@/lib/course-actions";
import { COVER_BUCKET, COVER_MAX_BYTES, COVER_TYPES } from "@/lib/cover";
import { CourseCover } from "./CourseCover";
import type { Course, Lesson, LessonKind, QuizQuestion, StudentOption } from "@/lib/courses";
import { MAX_OPTIONS } from "@/lib/quiz";
import { Field } from "./Field";
import { Notice } from "./Notice";
import { SubmitButton } from "./SubmitButton";
import auth from "./auth.module.css";
import styles from "./admin.module.css";

const initial: ActionState = {};

function TextArea({
  label,
  name,
  defaultValue,
  rows = 5,
  hint,
  error,
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string;
  rows?: number;
  hint?: string;
  error?: string;
  required?: boolean;
}) {
  const id = `f-${name}`;
  return (
    <div className={auth.field} data-invalid={error ? "" : undefined}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <textarea
        id={id}
        name={name}
        rows={rows}
        defaultValue={defaultValue}
        required={required}
        className={styles.textarea}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-e` : hint ? `${id}-h` : undefined}
      />
      {hint && !error ? (
        <p id={`${id}-h`} className={auth.hint}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-e`} className={auth.fieldError}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

/* ---------------- Cursos ---------------- */

export function NewCourseForm() {
  const [state, action] = useActionState(createCourse, initial);
  return (
    <form action={action} className={auth.form} noValidate>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      <Field label="Nome do curso" name="title" error={state.fieldErrors?.title} />
      <Field
        label="Carga horária (horas)"
        name="workload_hours"
        defaultValue="8"
        error={state.fieldErrors?.workload_hours}
        hint="Aparece no certificado."
      />
      <SubmitButton pending="Criando…">Criar curso</SubmitButton>
    </form>
  );
}

export function CourseForm({ course }: { course: Course }) {
  const [state, action] = useActionState(updateCourse, initial);
  return (
    <form action={action} className={auth.form} noValidate>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {state.success ? <Notice tone="success">{state.success}</Notice> : null}
      <input type="hidden" name="id" value={course.id} />
      <Field label="Nome do curso" name="title" defaultValue={course.title} error={state.fieldErrors?.title} />
      <Field
        label="Carga horária (horas)"
        name="workload_hours"
        defaultValue={String(course.workload_hours)}
        error={state.fieldErrors?.workload_hours}
        hint="Aparece no certificado."
      />
      <Field
        label="Resumo"
        name="summary"
        defaultValue={course.summary}
        required={false}
        hint="Uma frase. Aparece na página inicial e na lista de cursos."
      />
      <TextArea
        label="Descrição"
        name="description"
        defaultValue={course.description}
        rows={6}
        hint="O que o aluno vai aprender. Deixe uma linha em branco entre parágrafos."
      />
      <label className={styles.check}>
        <input type="checkbox" name="published" defaultChecked={course.published} />
        <span>
          <strong>Publicado</strong>
          <small>Alunos matriculados veem o curso, e ele aparece na página inicial.</small>
        </span>
      </label>
      <SubmitButton pending="Salvando…">Salvar curso</SubmitButton>
    </form>
  );
}

/* ---------------- Capa ---------------- */

function browserSupabase() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)!,
  );
}

export function CoverForm({ courseId, coverPath }: { courseId: string; coverPath: string | null }) {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [inputKey, setInputKey] = useState(0);
  const [pending, setPending] = useState(false);
  const [state, setState] = useState<ActionState>({});

  // Libera a prévia anterior quando ela muda ou o formulário sai da tela.
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  function pick(f: File | null) {
    setFile(f);
    setPreview(f ? URL.createObjectURL(f) : null);
  }

  function choose(f: File | undefined) {
    setState({});
    if (!f) return pick(null);
    if (!COVER_TYPES.split(",").includes(f.type)) {
      pick(null);
      return setState({ error: "Use uma imagem JPG, PNG ou WebP." });
    }
    if (f.size > COVER_MAX_BYTES) {
      pick(null);
      return setState({ error: "A imagem passa de 5 MB. Escolha uma menor." });
    }
    pick(f);
  }

  async function run(job: () => Promise<ActionState>) {
    setPending(true);
    setState({});
    try {
      const result = await job();
      setState(result);
      if (result.success) {
        pick(null);
        setInputKey((k) => k + 1);
      }
    } catch {
      setState({ error: "Não foi possível enviar a capa. Tente de novo." });
    } finally {
      setPending(false);
    }
  }

  const save = () =>
    run(async () => {
      if (!file) return { error: "Escolha uma imagem." };
      const { path, token } = await prepareCoverUpload(courseId, file.type);
      const { error } = await browserSupabase()
        .storage.from(COVER_BUCKET)
        .uploadToSignedUrl(path, token, file, { contentType: file.type });
      if (error) throw error;
      return setCourseCover(courseId, path);
    });

  return (
    <div className={auth.form}>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {state.success ? <Notice tone="success">{state.success}</Notice> : null}
      {preview ? (
        <div className={styles.coverPreview}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="Prévia da nova capa" />
        </div>
      ) : (
        <CourseCover path={coverPath} />
      )}
      <div className={auth.field}>
        <label htmlFor="f-cover" className={styles.label}>
          {coverPath ? "Trocar imagem" : "Imagem da capa"}
        </label>
        <input
          key={inputKey}
          id="f-cover"
          type="file"
          accept={COVER_TYPES}
          className={styles.file}
          onChange={(e) => choose(e.currentTarget.files?.[0])}
        />
        <p className={auth.hint}>JPG, PNG ou WebP até 5 MB. Formato deitado (16:9), por exemplo 1600 × 900.</p>
      </div>
      <div className={styles.formActions}>
        <button type="button" className={styles.smallPrimary} onClick={save} disabled={pending || !file}>
          {pending ? "Enviando…" : "Salvar capa"}
        </button>
        {coverPath && !file ? (
          <button
            type="button"
            className={styles.smallButton}
            disabled={pending}
            onClick={() => run(() => setCourseCover(courseId, null))}
          >
            Remover capa
          </button>
        ) : null}
      </div>
    </div>
  );
}

/* ---------------- Aulas ---------------- */

const KINDS: { value: LessonKind; label: string; hint: string }[] = [
  { value: "video", label: "Vídeo", hint: "Link do YouTube ou Vimeo, ou um arquivo de vídeo" },
  { value: "pdf", label: "PDF", hint: "Aberto dentro do site e disponível para baixar" },
  { value: "texto", label: "Texto", hint: "Conteúdo escrito direto na aula" },
  { value: "arquivo", label: "Arquivo", hint: "Planilha, apresentação ou outro material para baixar" },
];

const ACCEPT: Partial<Record<LessonKind, string>> = {
  video: "video/mp4,video/webm,video/quicktime",
  pdf: "application/pdf",
};

export function LessonForm({ courseId, lesson }: { courseId: string; lesson?: Lesson }) {
  const [kind, setKind] = useState<LessonKind>(lesson?.kind ?? "video");
  const [videoSource, setVideoSource] = useState<"link" | "arquivo">(
    lesson?.kind === "video" && !lesson.video_url && lesson.file_path ? "arquivo" : "link",
  );
  const [uploadError, setUploadError] = useState<string>();
  const [formKey, setFormKey] = useState(0);

  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    setUploadError(undefined);
    const file = fd.get("file");
    fd.delete("file");
    if (file instanceof File && file.size > 0) {
      try {
        const { path, token } = await prepareUpload(courseId, file.name);
        const { error } = await browserSupabase().storage.from("materiais").uploadToSignedUrl(path, token, file, {
          contentType: file.type || undefined,
        });
        if (error) throw error;
        fd.set("file_path", path);
        fd.set("file_name", file.name);
      } catch {
        const msg =
          "Não foi possível enviar o arquivo. Confira o tamanho (o plano gratuito do Supabase aceita até 50 MB por arquivo) e tente de novo.";
        setUploadError(msg);
        return { error: msg };
      }
    }
    const result = await saveLesson(prev, fd);
    if (result.success) setFormKey((k) => k + 1);
    return result;
  }, initial);

  const usesFile = kind === "pdf" || kind === "arquivo" || (kind === "video" && videoSource === "arquivo");
  const hasStoredFile = Boolean(lesson?.file_path) && lesson?.kind === kind;
  const err = state.fieldErrors ?? {};

  return (
    <form
      key={formKey}
      className={auth.form}
      noValidate
      // Envio manual: o React não limpa os campos quando há erro de validação.
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      aria-busy={pending}
    >
      {state.error || uploadError ? <Notice tone="error">{uploadError ?? state.error}</Notice> : null}
      {state.success ? <Notice tone="success">{state.success}</Notice> : null}
      <input type="hidden" name="course_id" value={courseId} />
      {lesson ? <input type="hidden" name="id" value={lesson.id} /> : null}
      <Field label="Título da aula" name="title" defaultValue={lesson?.title} error={err.title} />

      <fieldset className={styles.kinds}>
        <legend className={styles.label}>Tipo de conteúdo</legend>
        {KINDS.map((k) => (
          <label key={k.value} className={styles.kind} data-checked={kind === k.value ? "" : undefined}>
            <input
              type="radio"
              name="kind"
              value={k.value}
              checked={kind === k.value}
              onChange={() => setKind(k.value)}
            />
            <span>
              <strong>{k.label}</strong>
              <small>{k.hint}</small>
            </span>
          </label>
        ))}
      </fieldset>

      {kind === "video" ? (
        <div className={styles.segment} role="radiogroup" aria-label="Origem do vídeo">
          <label>
            <input
              type="radio"
              checked={videoSource === "link"}
              onChange={() => setVideoSource("link")}
            />
            Link do YouTube ou Vimeo
          </label>
          <label>
            <input
              type="radio"
              checked={videoSource === "arquivo"}
              onChange={() => setVideoSource("arquivo")}
            />
            Enviar arquivo de vídeo
          </label>
        </div>
      ) : null}

      {kind === "video" && videoSource === "link" ? (
        <Field
          label="Link do vídeo"
          name="video_url"
          defaultValue={lesson?.video_url ?? ""}
          error={err.video_url}
          hint="Ex.: https://www.youtube.com/watch?v=… Vídeos não listados do YouTube funcionam bem."
        />
      ) : null}

      {usesFile ? (
        <div className={auth.field} data-invalid={err.file || err.video_url ? "" : undefined}>
          <label htmlFor="f-file" className={styles.label}>
            {kind === "pdf" ? "Arquivo PDF" : kind === "video" ? "Arquivo de vídeo" : "Arquivo"}
          </label>
          <input id="f-file" type="file" name="file" accept={ACCEPT[kind]} className={styles.file} />
          {hasStoredFile ? (
            <>
              <input type="hidden" name="keep_file" value="1" />
              <p className={auth.hint}>
                Arquivo atual: {lesson?.file_name}. Escolha outro só se quiser substituir.
              </p>
            </>
          ) : (
            <p className={auth.hint}>Até 50 MB no plano gratuito do Supabase.</p>
          )}
          {err.file || (kind === "video" ? err.video_url : undefined) ? (
            <p className={auth.fieldError}>{err.file ?? err.video_url}</p>
          ) : null}
        </div>
      ) : null}

      <TextArea
        label={kind === "texto" ? "Conteúdo da aula" : "Texto de apoio (opcional)"}
        name="body"
        defaultValue={lesson?.body}
        rows={kind === "texto" ? 12 : 4}
        error={err.body}
        hint="Deixe uma linha em branco entre parágrafos."
      />

      <div className={styles.formActions}>
        <button type="submit" className={auth.submit} disabled={pending} aria-busy={pending}>
          {pending ? (usesFile ? "Enviando…" : "Salvando…") : lesson ? "Salvar aula" : "Adicionar aula"}
        </button>
        {lesson ? (
          <Link href={`/admin/cursos/${courseId}#aulas`} className={styles.cancel} aria-disabled={pending}>
            Cancelar
          </Link>
        ) : null}
      </div>
    </form>
  );
}

/* ---------------- Questionário ---------------- */

export function QuizSettingsForm({ course, questionCount }: { course: Course; questionCount: number }) {
  const [state, action] = useActionState(saveQuizSettings, initial);
  const [required, setRequired] = useState(course.quiz_required);
  return (
    <form action={action} className={`${auth.form} ${styles.quizSettings}`} noValidate>
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {state.success ? <Notice tone="success">{state.success}</Notice> : null}
      <input type="hidden" name="course_id" value={course.id} />
      <label className={styles.check}>
        <input
          type="checkbox"
          name="quiz_required"
          checked={required}
          onChange={(e) => setRequired(e.currentTarget.checked)}
        />
        <span>
          <strong>Obrigatório para o certificado</strong>
          <small>
            {required
              ? "O aluno só gera o certificado depois de atingir a nota mínima."
              : "Desmarcado: o questionário é só para praticar e não muda o certificado."}
          </small>
        </span>
      </label>
      {required ? (
        <Field
          label="Nota mínima (%)"
          name="quiz_min_score"
          defaultValue={String(course.quiz_min_score)}
          error={state.fieldErrors?.quiz_min_score}
          hint={questionCount ? undefined : "Sem perguntas, o certificado continua liberado."}
        />
      ) : (
        <input type="hidden" name="quiz_min_score" value={course.quiz_min_score} />
      )}
      <SubmitButton pending="Salvando…">Salvar regra</SubmitButton>
    </form>
  );
}

export function QuestionForm({ courseId, question }: { courseId: string; question?: QuizQuestion }) {
  const startCount = Math.min(MAX_OPTIONS, Math.max(4, question?.options.length ?? 0));
  const [count, setCount] = useState(startCount);
  const [formKey, setFormKey] = useState(0);
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const result = await saveQuestion(prev, fd);
    if (result.success) {
      setFormKey((k) => k + 1);
      setCount(4);
    }
    return result;
  }, initial);
  const err = state.fieldErrors ?? {};

  return (
    <form
      key={formKey}
      className={auth.form}
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        startTransition(() => action(fd));
      }}
      aria-busy={pending}
    >
      {state.error ? <Notice tone="error">{state.error}</Notice> : null}
      {state.success ? <Notice tone="success">{state.success}</Notice> : null}
      <input type="hidden" name="course_id" value={courseId} />
      {question ? <input type="hidden" name="id" value={question.id} /> : null}
      <TextArea label="Pergunta" name="prompt" defaultValue={question?.prompt} rows={2} error={err.prompt} />

      <fieldset className={styles.options} data-invalid={err.options ? "" : undefined}>
        <legend className={styles.label}>Alternativas</legend>
        <p className={auth.hint}>Escreva as alternativas e marque a certa. Deixe em branco as que não usar.</p>
        {Array.from({ length: count }, (_, i) => (
          <div key={i} className={styles.optionRow}>
            <label className={styles.optionCorrect}>
              <input
                type="radio"
                name="correct"
                value={i}
                defaultChecked={question ? question.correct_index === i : i === 0}
                aria-label={`Alternativa ${String.fromCharCode(65 + i)} é a certa`}
              />
              <span aria-hidden="true">{String.fromCharCode(65 + i)}</span>
            </label>
            <input
              type="text"
              name={`option_${i}`}
              defaultValue={question?.options[i] ?? ""}
              className={styles.optionInput}
              aria-label={`Alternativa ${String.fromCharCode(65 + i)}`}
            />
          </div>
        ))}
        {count < MAX_OPTIONS ? (
          <button type="button" className={styles.addOption} onClick={() => setCount((c) => c + 1)}>
            + Mais uma alternativa
          </button>
        ) : null}
        {err.options ? <p className={auth.fieldError}>{err.options}</p> : null}
      </fieldset>

      <div className={styles.formActions}>
        <button type="submit" className={auth.submit} disabled={pending} aria-busy={pending}>
          {pending ? "Salvando…" : question ? "Salvar pergunta" : "Adicionar pergunta"}
        </button>
        {question ? (
          <Link href={`/admin/cursos/${courseId}#questionario`} className={styles.cancel}>
            Cancelar
          </Link>
        ) : null}
      </div>
    </form>
  );
}

/* ---------------- Matrículas ---------------- */

export function EnrollForm({ courseId, students }: { courseId: string; students: StudentOption[] }) {
  const [state, action] = useActionState(enrollStudent, initial);
  if (students.length === 0) {
    return (
      <p className={auth.hint}>
        Todos os alunos com conta já estão matriculados.
      </p>
    );
  }
  return (
    <form action={action} className={styles.inlineForm} noValidate>
      <label htmlFor="f-user" className={styles.label}>
        Matricular aluno
      </label>
      <div className={styles.inlineRow}>
        <select id="f-user" name="user_id" className={styles.select} defaultValue="">
          <option value="" disabled>
            Escolha um aluno
          </option>
          {students.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({s.email})
            </option>
          ))}
        </select>
        <input type="hidden" name="course_id" value={courseId} />
        <button type="submit" className={styles.smallPrimary}>
          Matricular
        </button>
      </div>
      {state.fieldErrors?.user_id ? <p className={auth.fieldError}>{state.fieldErrors.user_id}</p> : null}
      {state.error ? <p className={auth.fieldError}>{state.error}</p> : null}
    </form>
  );
}

export function IssueCertificateForm({
  courseId,
  userId,
  cert,
}: {
  courseId: string;
  userId: string;
  cert?: { student_cpf?: string | null; started_on?: string | null; finished_on?: string | null };
}) {
  const [state, action] = useActionState(issueCertificateAdmin, initial);
  return (
    <form action={action} className={styles.inlineForm}>
      <input type="hidden" name="course_id" value={courseId} />
      <input type="hidden" name="user_id" value={userId} />
      <div className={styles.inlineRow} style={{ flexWrap: "wrap" }}>
        <input name="cpf" defaultValue={cert?.student_cpf ?? ""} className={styles.select} placeholder="CPF do aluno" aria-label="CPF do aluno" inputMode="numeric" required />
        <label className={styles.label}>
          Início
          <input type="date" name="started_on" className={styles.select} defaultValue={cert?.started_on ?? ""} required />
        </label>
        <label className={styles.label}>
          Conclusão
          <input type="date" name="finished_on" className={styles.select} defaultValue={cert?.finished_on ?? ""} required />
        </label>
        <button type="submit" className={styles.smallPrimary}>
          {cert ? "Salvar alterações" : "Emitir certificado"}
        </button>
      </div>
      {state.error ? <p className={auth.fieldError}>{state.error}</p> : null}
      {state.success ? <p className={auth.hint}>{state.success}</p> : null}
    </form>
  );
}

export function ConfirmButton({
  children,
  message,
  className,
}: {
  children: React.ReactNode;
  message: string;
  className?: string;
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!window.confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}
