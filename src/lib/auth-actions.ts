"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { authErrorMessage, EMAIL_PATTERN, safeNext } from "@/lib/auth-messages";

export type FormState = {
  error?: string;
  fieldErrors?: Partial<Record<"name" | "email" | "password", string>>;
  success?: string;
  values?: { name?: string; email?: string };
};

export async function signIn(_prev: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const values = { email };

  const fieldErrors: FormState["fieldErrors"] = {};
  if (!EMAIL_PATTERN.test(email)) fieldErrors.email = "Informe um e-mail válido.";
  if (!password) fieldErrors.password = "Informe sua senha.";
  if (Object.keys(fieldErrors).length) return { fieldErrors, values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: authErrorMessage(error), values };

  // O destino vem do ?next= da própria página de entrada. Ler do Referer deixa
  // o formulário estático, sem trocar os campos enquanto a pessoa digita.
  const referer = (await headers()).get("referer");
  let next: string | null = null;
  try {
    next = referer ? new URL(referer).searchParams.get("next") : null;
  } catch {}
  if (next) redirect(safeNext(next));

  // Sem destino pedido: administradores vão direto para o painel de cursos.
  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", data.user.id)
    .maybeSingle();
  redirect(profile?.role === "admin" ? "/admin/cursos" : "/area-do-aluno");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/entrar?aviso=saiu");
}
