"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { authErrorMessage, EMAIL_PATTERN, MIN_PASSWORD, safeNext } from "@/lib/auth-messages";
import { getSiteUrl } from "@/lib/site-url";

export type FormState = {
  error?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "password" | "confirm", string>>;
  success?: string;
  values?: { name?: string; email?: string };
};

const text = (fd: FormData, key: string) => String(fd.get(key) ?? "").trim();

export async function signIn(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = text(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const values = { email };

  const fieldErrors: FormState["fieldErrors"] = {};
  if (!EMAIL_PATTERN.test(email)) fieldErrors.email = "Informe um e-mail válido.";
  if (!password) fieldErrors.password = "Informe sua senha.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: authErrorMessage(error), values };

  redirect(safeNext(fd.get("next")));
}

export async function signUp(_prev: FormState, fd: FormData): Promise<FormState> {
  const name = text(fd, "name");
  const email = text(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const values = { name, email };

  const fieldErrors: FormState["fieldErrors"] = {};
  if (name.length < 3) fieldErrors.name = "Informe seu nome completo, como deve sair no certificado.";
  if (!EMAIL_PATTERN.test(email)) fieldErrors.email = "Informe um e-mail válido.";
  if (password.length < MIN_PASSWORD) fieldErrors.password = `A senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.`;
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const supabase = await createClient();
  const site = await getSiteUrl();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: `${site}/auth/confirm?next=/area-do-aluno`,
    },
  });
  if (error) return { error: authErrorMessage(error), values };

  // Confirmação de e-mail desativada no projeto: a sessão já vem pronta.
  if (data.session) redirect("/area-do-aluno");

  redirect(`/cadastro/confirme?email=${encodeURIComponent(email)}`);
}

export async function requestPasswordReset(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = text(fd, "email").toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    return { fieldErrors: { email: "Informe um e-mail válido." }, values: { email } };
  }

  const supabase = await createClient();
  const site = await getSiteUrl();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${site}/auth/confirm?next=/redefinir-senha`,
  });
  if (error?.code === "over_email_send_rate_limit" || error?.code === "over_request_rate_limit") {
    return { error: authErrorMessage(error), values: { email } };
  }

  // Mesma resposta exista ou não a conta, para não revelar quem é aluno.
  return {
    success: `Se houver uma conta para ${email}, você receberá um link para criar uma nova senha. O link vale por 1 hora.`,
    values: { email },
  };
}

export async function updatePassword(_prev: FormState, fd: FormData): Promise<FormState> {
  const password = String(fd.get("password") ?? "");
  const confirm = String(fd.get("confirm") ?? "");

  const fieldErrors: FormState["fieldErrors"] = {};
  if (password.length < MIN_PASSWORD) fieldErrors.password = `A senha precisa ter pelo menos ${MIN_PASSWORD} caracteres.`;
  else if (password !== confirm) fieldErrors.confirm = "As senhas não são iguais.";
  if (Object.keys(fieldErrors).length) return { fieldErrors };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return { error: authErrorMessage(error) };

  redirect("/area-do-aluno?aviso=senha-alterada");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/entrar?aviso=saiu");
}
