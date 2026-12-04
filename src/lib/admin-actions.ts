"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getViewer } from "@/lib/session";
import { authErrorMessage, EMAIL_PATTERN, MIN_PASSWORD } from "@/lib/auth-messages";
import type { FormState } from "@/lib/auth-actions";

export async function createStudent(_prev: FormState, fd: FormData): Promise<FormState> {
  const viewer = await getViewer("/admin");
  if (!viewer.isAdmin) return { error: "Só administradores podem criar contas." };

  const name = String(fd.get("name") ?? "").trim().replace(/\s+/g, " ");
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const values = { name, email };

  const fieldErrors: FormState["fieldErrors"] = {};
  if (name.length < 3) fieldErrors.name = "Informe o nome completo, como deve sair no certificado.";
  if (!EMAIL_PATTERN.test(email)) fieldErrors.email = "Informe um e-mail válido.";
  if (password.length < MIN_PASSWORD) fieldErrors.password = `A senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.`;
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const admin = createAdminClient();
  const { data: created, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });
  if (error) return { error: authErrorMessage(error), values };

  // Criado a partir da página de um curso: já matricula o aluno nele.
  const courseId = String(fd.get("course_id") ?? "");
  if (courseId && created.user) {
    await admin.from("enrollments").upsert({ course_id: courseId, user_id: created.user.id });
    revalidatePath(`/admin/cursos/${courseId}`);
  }

  revalidatePath("/admin");
  return {
    success: courseId
      ? `Conta de ${name} criada e matriculada neste curso. Passe o e-mail ${email} e a senha para o aluno entrar.`
      : `Conta de ${name} criada. Passe o e-mail ${email} e a senha para o aluno entrar.`,
  };
}
