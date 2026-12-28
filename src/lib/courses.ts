import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { Viewer } from "@/lib/session";

export type LessonKind = "video" | "pdf" | "texto" | "arquivo";

export type Course = {
  id: string;
  title: string;
  summary: string;
  description: string;
  workload_hours: number;
  published: boolean;
  cover_path: string | null;
  quiz_required: boolean;
  quiz_min_score: number;
  created_at: string;
};

export type QuizQuestion = {
  id: string;
  course_id: string;
  position: number;
  prompt: string;
  options: string[];
  correct_index: number;
};

/** Pergunta como o aluno recebe: sem a resposta certa. */
export type QuizQuestionPublic = Omit<QuizQuestion, "correct_index" | "course_id">;

export type QuizAttempt = {
  id: string;
  score: number;
  correct: number;
  total: number;
  wrong: number[];
  created_at: string;
};

export type Lesson = {
  id: string;
  course_id: string;
  position: number;
  title: string;
  kind: LessonKind;
  video_url: string | null;
  body: string;
  file_path: string | null;
  file_name: string | null;
};

export type Certificate = {
  id: string;
  code: string;
  user_id: string | null;
  course_id: string | null;
  student_name: string;
  student_cpf?: string | null;
  started_on?: string | null;
  finished_on?: string | null;
  course_title: string;
  workload_hours: number;
  issued_at: string;
  revoked_at: string | null;
};

export const KIND_LABEL: Record<LessonKind, string> = {
  video: "Vídeo",
  pdf: "PDF",
  texto: "Texto",
  arquivo: "Arquivo",
};

export const BUCKET = "materiais";

const COURSE_COLS = "id, title, summary, description, workload_hours, published, cover_path, quiz_required, quiz_min_score, created_at";
const LESSON_COLS = "id, course_id, position, title, kind, video_url, body, file_path, file_name";

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/* ---------------- Administração ---------------- */

export async function listCoursesAdmin() {
  const db = createAdminClient();
  const [courses, lessons, enrollments] = await Promise.all([
    db.from("courses").select(COURSE_COLS).order("created_at", { ascending: false }),
    db.from("lessons").select("course_id"),
    db.from("enrollments").select("course_id"),
  ]);
  const count = (rows: { course_id: string }[] | null, id: string) =>
    (rows ?? []).filter((r) => r.course_id === id).length;
  return must(courses).map((c: Course) => ({
    ...c,
    lessonCount: count(lessons.data, c.id),
    studentCount: count(enrollments.data, c.id),
  }));
}

export type StudentOption = { id: string; name: string; email: string };

export async function listStudents(): Promise<StudentOption[]> {
  const db = createAdminClient();
  const [{ data, error }, profiles] = await Promise.all([
    db.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    db.from("profiles").select("id, full_name"),
  ]);
  if (error) throw error;
  const names = new Map((profiles.data ?? []).map((p) => [p.id as string, p.full_name as string]));
  return data.users
    .map((u) => ({
      id: u.id,
      email: u.email ?? "",
      name: names.get(u.id) || (u.user_metadata?.full_name as string | undefined) || u.email || "",
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
}

export async function getCourseAdmin(id: string) {
  const db = createAdminClient();
  const [course, lessons, enrollments, progress, certificates, students, questions, attempts] = await Promise.all([
    db.from("courses").select(COURSE_COLS).eq("id", id).maybeSingle(),
    db.from("lessons").select(LESSON_COLS).eq("course_id", id).order("position"),
    db.from("enrollments").select("user_id, created_at").eq("course_id", id),
    db.from("lesson_progress").select("user_id").eq("course_id", id),
    db.from("certificates").select("*").eq("course_id", id).order("issued_at", { ascending: false }),
    listStudents(),
    db.from("quiz_questions").select("*").eq("course_id", id).order("position"),
    db.from("quiz_attempts").select("user_id, score").eq("course_id", id),
  ]);
  const c = must(course) as Course | null;
  if (!c) return null;
  const lessonList = must(lessons) as Lesson[];
  const byId = new Map(students.map((s) => [s.id, s]));
  const done = (uid: string) => (progress.data ?? []).filter((p) => p.user_id === uid).length;
  const enrolled = (must(enrollments) as { user_id: string; created_at: string }[])
    .map((e) => ({
      ...(byId.get(e.user_id) ?? { id: e.user_id, name: "Conta removida", email: "" }),
      enrolledAt: e.created_at,
      completed: done(e.user_id),
      bestScore: bestScore(attempts.data, e.user_id),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
  const enrolledIds = new Set(enrolled.map((e) => e.id));
  return {
    course: c,
    lessons: lessonList,
    enrolled,
    available: students.filter((s) => !enrolledIds.has(s.id)),
    certificates: must(certificates) as Certificate[],
    questions: must(questions) as QuizQuestion[],
  };
}

function bestScore(rows: { user_id: string; score: number }[] | null, userId: string) {
  const mine = (rows ?? []).filter((r) => r.user_id === userId).map((r) => r.score);
  return mine.length ? Math.max(...mine) : null;
}

/* ---------------- Aluno ---------------- */

export type StudentCourse = Course & {
  lessonCount: number;
  completedCount: number;
  certificateCode: string | null;
};

export async function getStudentCourses(userId: string): Promise<StudentCourse[]> {
  const db = await createClient();
  const { data: enrollments } = await db.from("enrollments").select("course_id").eq("user_id", userId);
  const ids = (enrollments ?? []).map((e) => e.course_id as string);
  if (ids.length === 0) return [];
  const [courses, lessons, progress, certs] = await Promise.all([
    db.from("courses").select(COURSE_COLS).in("id", ids).eq("published", true),
    db.from("lessons").select("id, course_id").in("course_id", ids),
    db.from("lesson_progress").select("course_id").eq("user_id", userId),
    db.from("certificates").select("course_id, code").eq("user_id", userId).is("revoked_at", null),
  ]);
  return ((courses.data ?? []) as Course[])
    .map((c) => ({
      ...c,
      lessonCount: (lessons.data ?? []).filter((l) => l.course_id === c.id).length,
      completedCount: (progress.data ?? []).filter((p) => p.course_id === c.id).length,
      certificateCode: (certs.data ?? []).find((x) => x.course_id === c.id)?.code ?? null,
    }))
    .sort((a, b) => a.title.localeCompare(b.title, "pt-BR"));
}

export async function getStudentCertificates(userId: string) {
  const db = await createClient();
  const { data } = await db
    .from("certificates")
    .select("*")
    .eq("user_id", userId)
    .order("issued_at", { ascending: false });
  return (data ?? []) as Certificate[];
}

/** Curso com aulas e progresso, para quem está assistindo. Admin vê qualquer curso. */
export async function getCourseForViewer(courseId: string, viewer: Viewer) {
  const db = viewer.isAdmin ? createAdminClient() : await createClient();
  const [course, lessons, progress, cert] = await Promise.all([
    db.from("courses").select(COURSE_COLS).eq("id", courseId).maybeSingle(),
    db.from("lessons").select(LESSON_COLS).eq("course_id", courseId).order("position"),
    db.from("lesson_progress").select("lesson_id").eq("course_id", courseId).eq("user_id", viewer.id),
    db
      .from("certificates")
      .select("code")
      .eq("course_id", courseId)
      .eq("user_id", viewer.id)
      .is("revoked_at", null)
      .maybeSingle(),
  ]);
  if (!course.data) return null;
  return {
    course: course.data as Course,
    lessons: (lessons.data ?? []) as Lesson[],
    completed: new Set((progress.data ?? []).map((p) => p.lesson_id as string)),
    certificateCode: (cert.data?.code as string | undefined) ?? null,
  };
}

/**
 * Questionário do curso para quem está fazendo: perguntas sem gabarito e as
 * tentativas da própria pessoa. Chame só depois de getCourseForViewer, que
 * confere a matrícula.
 */
export async function getQuizForViewer(courseId: string, viewer: Viewer) {
  const admin = createAdminClient();
  const [questions, attempts] = await Promise.all([
    admin.from("quiz_questions").select("id, position, prompt, options").eq("course_id", courseId).order("position"),
    admin
      .from("quiz_attempts")
      .select("id, score, correct, total, wrong, created_at")
      .eq("course_id", courseId)
      .eq("user_id", viewer.id)
      .order("created_at", { ascending: false }),
  ]);
  const list = (attempts.data ?? []) as QuizAttempt[];
  return {
    questions: (questions.data ?? []) as QuizQuestionPublic[],
    attempts: list,
    best: list.length ? Math.max(...list.map((a) => a.score)) : null,
  };
}

/** Link temporário (2 horas) para um arquivo de aula. */
export async function signedFileUrl(path: string, downloadName?: string) {
  const db = createAdminClient();
  const { data } = await db.storage
    .from(BUCKET)
    .createSignedUrl(path, 60 * 60 * 2, downloadName ? { download: downloadName } : undefined);
  return data?.signedUrl ?? null;
}

/* ---------------- Público ---------------- */

export async function listPublishedCourses() {
  const db = createAdminClient();
  const [courses, lessons] = await Promise.all([
    db.from("courses").select(COURSE_COLS).eq("published", true).order("title"),
    db.from("lessons").select("course_id"),
  ]);
  return ((courses.data ?? []) as Course[]).map((c) => ({
    ...c,
    lessonCount: (lessons.data ?? []).filter((l) => l.course_id === c.id).length,
  }));
}

export function normalizeCode(raw: string) {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^(SSM)?(.{4})(.{4})$/, "SSM-$2-$3");
}

export async function findCertificate(rawCode: string) {
  const code = normalizeCode(rawCode);
  if (!/^SSM-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(code)) return null;
  const db = createAdminClient();
  const { data } = await db.from("certificates").select("*").eq("code", code).maybeSingle();
  return (data as Certificate | null) ?? null;
}

/* ---------------- Vídeo ---------------- */

/** Converte links do YouTube e do Vimeo no endereço de incorporação. */
export function videoEmbed(url: string): { type: "iframe" | "file"; src: string } | null {
  try {
    const u = new URL(url.trim());
    const host = u.hostname.replace(/^www\.|^m\./, "");
    if (host === "youtu.be") return { type: "iframe", src: `https://www.youtube-nocookie.com/embed/${u.pathname.slice(1)}` };
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const id =
        u.searchParams.get("v") ?? u.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)?.[1];
      if (id) return { type: "iframe", src: `https://www.youtube-nocookie.com/embed/${id}` };
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = u.pathname.match(/(\d+)/)?.[1];
      if (id) return { type: "iframe", src: `https://player.vimeo.com/video/${id}` };
    }
    if (/\.(mp4|webm|ogg|mov)$/i.test(u.pathname)) return { type: "file", src: u.toString() };
    return null;
  } catch {
    return null;
  }
}
