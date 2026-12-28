"use server";

import { randomInt } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getViewer } from "@/lib/session";
import { BUCKET, videoEmbed, type LessonKind } from "@/lib/courses";
import { COVER_BUCKET } from "@/lib/cover";
import { MAX_OPTIONS } from "@/lib/quiz";

export type ActionState = {
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string>;
};

const text = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();

async function requireAdmin() {
  const viewer = await getViewer("/admin/cursos");
  if (!viewer.isAdmin) throw new Error("Só administradores podem fazer isso.");
  return viewer;
}

function refresh(courseId?: string) {
  revalidatePath("/admin/cursos");
  if (courseId) {
    revalidatePath(`/admin/cursos/${courseId}`);
    revalidatePath(`/cursos/${courseId}`);
  }
  revalidatePath("/area-do-aluno");
  revalidatePath("/");
}

/* ---------------- Cursos ---------------- */

function readCourse(fd: FormData) {
  const title = text(fd, "title");
  const hours = Number(text(fd, "workload_hours"));
  const fieldErrors: Record<string, string> = {};
  if (title.length < 3) fieldErrors.title = "Informe o nome do curso.";
  if (!Number.isInteger(hours) || hours < 1 || hours > 2000)
    fieldErrors.workload_hours = "Informe a carga horária em horas inteiras, de 1 a 2000.";
  return {
    fieldErrors,
    values: {
      title,
      workload_hours: hours,
      summary: text(fd, "summary"),
      description: text(fd, "description"),
      published: fd.get("published") === "on",
    },
  };
}

export async function createCourse(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const { fieldErrors, values } = readCourse(fd);
  if (Object.keys(fieldErrors).length) return { fieldErrors };
  const db = createAdminClient();
  const { data, error } = await db
    .from("courses")
    .insert({ ...values, published: false })
    .select("id")
    .single();
  if (error) return { error: "Não foi possível criar o curso. Tente de novo." };
  refresh();
  redirect(`/admin/cursos/${data.id}`);
}

export async function updateCourse(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = text(fd, "id");
  const { fieldErrors, values } = readCourse(fd);
  if (Object.keys(fieldErrors).length) return { fieldErrors };
  const db = createAdminClient();
  const { error } = await db
    .from("courses")
    .update({ ...values, updated_at: new Date().toISOString() })
    .eq("id", id);
  if (error) return { error: "Não foi possível salvar. Tente de novo." };
  refresh(id);
  return { success: values.published ? "Curso salvo e publicado." : "Curso salvo como rascunho." };
}

export async function deleteCourse(fd: FormData) {
  await requireAdmin();
  const id = text(fd, "id");
  const db = createAdminClient();
  const { data: files } = await db.from("lessons").select("file_path").eq("course_id", id);
  const paths = (files ?? []).map((f) => f.file_path).filter(Boolean) as string[];
  if (paths.length) await db.storage.from(BUCKET).remove(paths);
  const { data: course } = await db.from("courses").select("cover_path").eq("id", id).maybeSingle();
  if (course?.cover_path) await db.storage.from(COVER_BUCKET).remove([course.cover_path]);
  await db.from("courses").delete().eq("id", id);
  refresh();
  redirect("/admin/cursos");
}

/* ---------------- Capa ---------------- */

const COVER_EXT: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };

/** Endereço de envio direto da capa para o Supabase Storage. */
export async function prepareCoverUpload(courseId: string, contentType: string) {
  await requireAdmin();
  const ext = COVER_EXT[contentType];
  if (!ext) throw new Error("Use uma imagem JPG, PNG ou WebP.");
  const path = `${courseId}/${Date.now()}.${ext}`;
  const db = createAdminClient();
  const { data, error } = await db.storage.from(COVER_BUCKET).createSignedUploadUrl(path);
  if (error || !data) throw new Error("Não foi possível preparar o envio da capa.");
  return { path: data.path, token: data.token };
}

/** Grava a nova capa (ou remove, com path vazio) e apaga a imagem anterior. */
export async function setCourseCover(courseId: string, path: string | null): Promise<ActionState> {
  await requireAdmin();
  if (path && !path.startsWith(`${courseId}/`)) return { error: "Arquivo de capa inválido." };
  const db = createAdminClient();
  const { data: course } = await db.from("courses").select("cover_path").eq("id", courseId).maybeSingle();
  if (!course) return { error: "Curso não encontrado." };
  const { error } = await db
    .from("courses")
    .update({ cover_path: path, updated_at: new Date().toISOString() })
    .eq("id", courseId);
  if (error) return { error: "Não foi possível salvar a capa. Tente de novo." };
  if (course.cover_path && course.cover_path !== path) {
    await db.storage.from(COVER_BUCKET).remove([course.cover_path]);
  }
  refresh(courseId);
  return { success: path ? "Capa atualizada." : "Capa removida." };
}

/* ---------------- Aulas ---------------- */

/** Gera um endereço de envio direto para o Supabase Storage, sem passar pelo servidor do site. */
export async function prepareUpload(courseId: string, fileName: string) {
  await requireAdmin();
  const safe = fileName
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .slice(-80);
  const path = `cursos/${courseId}/${Date.now()}-${safe}`;
  const db = createAdminClient();
  const { data, error } = await db.storage.from(BUCKET).createSignedUploadUrl(path);
  if (error || !data) throw new Error("Não foi possível preparar o envio do arquivo.");
  return { path: data.path, token: data.token };
}

export async function saveLesson(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = text(fd, "id");
  const courseId = text(fd, "course_id");
  const kind = text(fd, "kind") as LessonKind;
  const title = text(fd, "title");
  const body = String(fd.get("body") ?? "").trim();
  const videoUrl = text(fd, "video_url");
  const newPath = text(fd, "file_path");
  const newName = text(fd, "file_name");
  const keepFile = fd.get("keep_file") === "1";

  const fieldErrors: Record<string, string> = {};
  if (!title) fieldErrors.title = "Informe o título da aula.";
  if (!["video", "pdf", "texto", "arquivo"].includes(kind)) fieldErrors.kind = "Escolha o tipo da aula.";
  if (kind === "texto" && !body) fieldErrors.body = "Escreva o conteúdo da aula.";
  if (kind === "video" && !videoUrl && !newPath && !keepFile)
    fieldErrors.video_url = "Cole o link do vídeo ou envie um arquivo de vídeo.";
  if (kind === "video" && videoUrl && !videoEmbed(videoUrl))
    fieldErrors.video_url = "Use um link do YouTube, do Vimeo ou de um arquivo .mp4.";
  if ((kind === "pdf" || kind === "arquivo") && !newPath && !keepFile)
    fieldErrors.file = kind === "pdf" ? "Escolha o arquivo PDF." : "Escolha o arquivo.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const db = createAdminClient();
  const usesFile = kind !== "texto" && !(kind === "video" && videoUrl);
  const row: Record<string, unknown> = {
    title,
    kind,
    body,
    video_url: kind === "video" && videoUrl ? videoUrl : null,
  };

  let oldPath: string | null = null;
  if (id) {
    const { data } = await db.from("lessons").select("file_path").eq("id", id).maybeSingle();
    oldPath = (data?.file_path as string | null) ?? null;
  }
  if (newPath) {
    row.file_path = newPath;
    row.file_name = newName || newPath.split("/").pop();
  } else if (!usesFile) {
    row.file_path = null;
    row.file_name = null;
  }
  const replacedPath = oldPath && (newPath || !usesFile) ? oldPath : null;

  if (id) {
    const { error } = await db.from("lessons").update(row).eq("id", id);
    if (error) return { error: "Não foi possível salvar a aula. Tente de novo." };
  } else {
    const { data: last } = await db
      .from("lessons")
      .select("position")
      .eq("course_id", courseId)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await db
      .from("lessons")
      .insert({ ...row, course_id: courseId, position: ((last?.position as number) ?? 0) + 1 });
    if (error) return { error: "Não foi possível criar a aula. Tente de novo." };
  }
  if (replacedPath) await db.storage.from(BUCKET).remove([replacedPath]);

  refresh(courseId);
  if (id) redirect(`/admin/cursos/${courseId}#aulas`);
  return { success: `Aula “${title}” adicionada.` };
}

export async function deleteLesson(fd: FormData) {
  await requireAdmin();
  const id = text(fd, "id");
  const db = createAdminClient();
  const { data } = await db.from("lessons").select("course_id, file_path").eq("id", id).maybeSingle();
  if (!data) return;
  await db.from("lessons").delete().eq("id", id);
  if (data.file_path) await db.storage.from(BUCKET).remove([data.file_path as string]);
  refresh(data.course_id as string);
}

export async function moveLesson(fd: FormData) {
  await requireAdmin();
  const id = text(fd, "id");
  const dir = text(fd, "dir") === "up" ? -1 : 1;
  const db = createAdminClient();
  const { data: lesson } = await db.from("lessons").select("course_id").eq("id", id).maybeSingle();
  if (!lesson) return;
  const { data: all } = await db
    .from("lessons")
    .select("id")
    .eq("course_id", lesson.course_id)
    .order("position");
  const ids = (all ?? []).map((l) => l.id as string);
  const i = ids.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await Promise.all(ids.map((lid, pos) => db.from("lessons").update({ position: pos + 1 }).eq("id", lid)));
  refresh(lesson.course_id as string);
}

/* ---------------- Matrículas ---------------- */

export async function enrollStudent(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const courseId = text(fd, "course_id");
  const userId = text(fd, "user_id");
  if (!userId) return { fieldErrors: { user_id: "Escolha um aluno." } };
  const db = createAdminClient();
  const { error } = await db.from("enrollments").upsert({ course_id: courseId, user_id: userId });
  if (error) return { error: "Não foi possível matricular. Tente de novo." };
  refresh(courseId);
  return { success: "Aluno matriculado." };
}

export async function unenrollStudent(fd: FormData) {
  await requireAdmin();
  const courseId = text(fd, "course_id");
  const userId = text(fd, "user_id");
  const db = createAdminClient();
  await db.from("enrollments").delete().eq("course_id", courseId).eq("user_id", userId);
  await db.from("lesson_progress").delete().eq("course_id", courseId).eq("user_id", userId);
  refresh(courseId);
}

function validCpf(cpf: string) {
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;
  return [9, 10].every((n) => {
    let sum = 0;
    for (let i = 0; i < n; i++) sum += Number(cpf[i]) * (n + 1 - i);
    return ((sum * 10) % 11) % 10 === Number(cpf[n]);
  });
}

/** O admin emite (ou completa com o CPF) o certificado de um aluno matriculado. */
export async function issueCertificateAdmin(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const courseId = text(fd, "course_id");
  const userId = text(fd, "user_id");
  const digits = text(fd, "cpf").replace(/\D/g, "");
  if (!validCpf(digits)) return { error: "CPF inválido. Confira os 11 números." };
  const cpf = digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");

  const started = text(fd, "started_on");
  const finished = text(fd, "finished_on");
  if (!started || !finished) return { error: "Informe as datas de início e conclusão." };
  if (finished < started) return { error: "A conclusão não pode ser antes do início." };
  const dates = { started_on: started, finished_on: finished };

  const db = createAdminClient();
  const [{ data: course }, { data: profile }, { data: enrollment }, { data: existing }] = await Promise.all([
    db.from("courses").select("title, workload_hours").eq("id", courseId).maybeSingle(),
    db.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
    db.from("enrollments").select("user_id").eq("course_id", courseId).eq("user_id", userId).maybeSingle(),
    db.from("certificates").select("id").eq("course_id", courseId).eq("user_id", userId).maybeSingle(),
  ]);
  if (!course || !enrollment) return { error: "Matricule o aluno antes de emitir." };
  if (!profile?.full_name) return { error: "Este aluno está sem nome no cadastro." };

  if (existing) {
    const { error } = await db.from("certificates").update({ student_cpf: cpf, ...dates }).eq("id", existing.id);
    if (error) return { error: "Não foi possível salvar os dados." };
    refresh(courseId);
    return { success: "Certificado atualizado." };
  }

  const { error } = await db.from("certificates").insert({
    code: newCode(),
    user_id: userId,
    course_id: courseId,
    student_name: profile.full_name,
    student_cpf: cpf,
    ...dates,
    course_title: course.title,
    workload_hours: course.workload_hours,
  });
  if (error) return { error: "Não foi possível emitir. Tente de novo." };
  refresh(courseId);
  return { success: "Certificado emitido. Veja em Certificados emitidos." };
}

export async function setCertificateRevoked(fd: FormData) {
  await requireAdmin();
  const id = text(fd, "id");
  const courseId = text(fd, "course_id");
  const revoke = text(fd, "revoke") === "1";
  const db = createAdminClient();
  await db
    .from("certificates")
    .update({ revoked_at: revoke ? new Date().toISOString() : null })
    .eq("id", id);
  refresh(courseId);
}

/* ---------------- Questionário (admin) ---------------- */

export async function saveQuizSettings(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const courseId = text(fd, "course_id");
  const required = fd.get("quiz_required") === "on";
  const min = Number(text(fd, "quiz_min_score"));
  if (!Number.isInteger(min) || min < 1 || min > 100)
    return { fieldErrors: { quiz_min_score: "Use um número de 1 a 100." } };
  const db = createAdminClient();
  const { error } = await db
    .from("courses")
    .update({ quiz_required: required, quiz_min_score: min, updated_at: new Date().toISOString() })
    .eq("id", courseId);
  if (error) return { error: "Não foi possível salvar. Tente de novo." };
  refresh(courseId);
  return {
    success: required
      ? `Questionário obrigatório: o certificado sai com nota a partir de ${min}%.`
      : "Questionário opcional: o certificado não depende dele.",
  };
}

export async function saveQuestion(_prev: ActionState, fd: FormData): Promise<ActionState> {
  await requireAdmin();
  const id = text(fd, "id");
  const courseId = text(fd, "course_id");
  const prompt = text(fd, "prompt");
  const raw = Array.from({ length: MAX_OPTIONS }, (_, i) => text(fd, `option_${i}`));
  const correctRaw = Number(text(fd, "correct"));

  const fieldErrors: Record<string, string> = {};
  if (!prompt) fieldErrors.prompt = "Escreva a pergunta.";
  const filled = raw.map((v, i) => ({ v, i })).filter((o) => o.v);
  if (filled.length < 2) fieldErrors.options = "Escreva pelo menos duas alternativas.";
  else if (!raw[correctRaw]) fieldErrors.options = "Marque qual alternativa está certa.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const options = filled.map((o) => o.v);
  const correct_index = filled.findIndex((o) => o.i === correctRaw);
  const db = createAdminClient();
  if (id) {
    const { error } = await db.from("quiz_questions").update({ prompt, options, correct_index }).eq("id", id);
    if (error) return { error: "Não foi possível salvar a pergunta. Tente de novo." };
  } else {
    const { data: last } = await db
      .from("quiz_questions")
      .select("position")
      .eq("course_id", courseId)
      .order("position", { ascending: false })
      .limit(1)
      .maybeSingle();
    const { error } = await db
      .from("quiz_questions")
      .insert({ course_id: courseId, prompt, options, correct_index, position: (last?.position ?? 0) + 1 });
    if (error) return { error: "Não foi possível salvar a pergunta. Tente de novo." };
  }
  refresh(courseId);
  if (id) redirect(`/admin/cursos/${courseId}#questionario`);
  return { success: "Pergunta adicionada." };
}

export async function deleteQuestion(fd: FormData) {
  await requireAdmin();
  const id = text(fd, "id");
  const courseId = text(fd, "course_id");
  const db = createAdminClient();
  await db.from("quiz_questions").delete().eq("id", id);
  refresh(courseId);
}

export async function moveQuestion(fd: FormData) {
  await requireAdmin();
  const id = text(fd, "id");
  const courseId = text(fd, "course_id");
  const dir = text(fd, "dir") === "up" ? -1 : 1;
  const db = createAdminClient();
  const { data: all } = await db.from("quiz_questions").select("id").eq("course_id", courseId).order("position");
  const ids = (all ?? []).map((q) => q.id as string);
  const i = ids.indexOf(id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= ids.length) return;
  [ids[i], ids[j]] = [ids[j], ids[i]];
  await Promise.all(ids.map((qid, pos) => db.from("quiz_questions").update({ position: pos + 1 }).eq("id", qid)));
  refresh(courseId);
}

/* ---------------- Aluno ---------------- */

export async function submitQuiz(fd: FormData) {
  const viewer = await getViewer();
  const courseId = text(fd, "course_id");
  const back = `/cursos/${courseId}?aula=questionario`;

  // O aluno só responde curso em que está matriculado (a regra de acesso do
  // próprio aluno confere); o admin pode responder qualquer um para testar.
  const reader = viewer.isAdmin ? createAdminClient() : await createClient();
  const { data: course } = await reader.from("courses").select("id").eq("id", courseId).maybeSingle();
  if (!course) redirect("/area-do-aluno");

  const admin = createAdminClient();
  const { data: questions } = await admin
    .from("quiz_questions")
    .select("id, correct_index")
    .eq("course_id", courseId)
    .order("position");
  const list = questions ?? [];
  if (list.length === 0) redirect(back);

  const wrong: number[] = [];
  list.forEach((q, i) => {
    if (Number(text(fd, `q_${q.id}`)) !== q.correct_index || text(fd, `q_${q.id}`) === "") wrong.push(i + 1);
  });
  const correct = list.length - wrong.length;
  const score = Math.round((correct / list.length) * 100);
  const { data: attempt, error } = await admin
    .from("quiz_attempts")
    .insert({ course_id: courseId, user_id: viewer.id, score, correct, total: list.length, wrong })
    .select("id")
    .single();
  if (error || !attempt) redirect(`${back}&erro=1`);
  revalidatePath(`/cursos/${courseId}`);
  revalidatePath(`/admin/cursos/${courseId}`);
  redirect(`${back}&tentativa=${attempt.id}`);
}

export async function setLessonDone(fd: FormData) {
  const viewer = await getViewer();
  const lessonId = text(fd, "lesson_id");
  const courseId = text(fd, "course_id");
  const done = text(fd, "done") === "1";
  const db = await createClient();
  if (done) {
    await db
      .from("lesson_progress")
      .upsert({ user_id: viewer.id, lesson_id: lessonId, course_id: courseId });
  } else {
    await db.from("lesson_progress").delete().eq("user_id", viewer.id).eq("lesson_id", lessonId);
  }
  revalidatePath(`/cursos/${courseId}`);
  revalidatePath("/area-do-aluno");
  const next = text(fd, "next");
  if (done && next) redirect(`/cursos/${courseId}?aula=${encodeURIComponent(next)}`);
}

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newCode() {
  const pick = () => Array.from({ length: 4 }, () => CODE_CHARS[randomInt(CODE_CHARS.length)]).join("");
  return `SSM-${pick()}-${pick()}`;
}

export async function issueCertificate(fd: FormData) {
  const viewer = await getViewer();
  const courseId = text(fd, "course_id");
  const db = await createClient();

  // Confere com as permissões do próprio aluno: matrícula, aulas e progresso.
  const [course, lessons, progress] = await Promise.all([
    db.from("courses").select("title, workload_hours, quiz_required, quiz_min_score").eq("id", courseId).maybeSingle(),
    db.from("lessons").select("id").eq("course_id", courseId),
    db.from("lesson_progress").select("lesson_id").eq("course_id", courseId).eq("user_id", viewer.id),
  ]);
  if (!course.data) redirect("/area-do-aluno");
  const done = new Set((progress.data ?? []).map((p) => p.lesson_id));
  const all = lessons.data ?? [];
  if (all.length === 0 || !all.every((l) => done.has(l.id))) redirect(`/cursos/${courseId}`);

  const admin = createAdminClient();
  if (course.data.quiz_required) {
    const [{ count }, { data: best }] = await Promise.all([
      admin.from("quiz_questions").select("id", { count: "exact", head: true }).eq("course_id", courseId),
      admin
        .from("quiz_attempts")
        .select("score")
        .eq("course_id", courseId)
        .eq("user_id", viewer.id)
        .order("score", { ascending: false })
        .limit(1)
        .maybeSingle(),
    ]);
    if ((count ?? 0) > 0 && (best?.score ?? -1) < course.data.quiz_min_score)
      redirect(`/cursos/${courseId}?aula=questionario`);
  }

  const { data: existing } = await admin
    .from("certificates")
    .select("code")
    .eq("user_id", viewer.id)
    .eq("course_id", courseId)
    .maybeSingle();
  if (existing) redirect(`/certificado/${existing.code}`);

  for (let attempt = 0; attempt < 5; attempt++) {
    const code = newCode();
    const { error } = await admin.from("certificates").insert({
      code,
      user_id: viewer.id,
      course_id: courseId,
      student_name: viewer.fullName || viewer.email,
      course_title: course.data.title,
      workload_hours: course.data.workload_hours,
    });
    if (!error) {
      refresh(courseId);
      redirect(`/certificado/${code}`);
    }
    if (error.code !== "23505") break;
  }
  redirect(`/cursos/${courseId}?erro=certificado`);
}
