import "server-only";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type Viewer = {
  id: string;
  email: string;
  fullName: string;
  isAdmin: boolean;
};

/** Usuário da requisição atual, com nome e papel. Redireciona se não houver sessão. */
export const getViewer = cache(async (from = "/area-do-aluno"): Promise<Viewer> => {
  // O cliente do Supabase lê o relógio (Date.now) ao validar a sessão.
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  const user = data.user;
  // Sessão no cookie, mas o Supabase não reconhece mais o usuário (conta
  // excluída ou sessão encerrada). O proxy limpa o cookie ao ver ?sessao=.
  if (!user) redirect(`/entrar?sessao=expirada&next=${encodeURIComponent(from)}`);

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .maybeSingle();

  return {
    id: user.id,
    email: user.email ?? "",
    fullName: profile?.full_name || (user.user_metadata?.full_name as string | undefined) || "",
    isAdmin: profile?.role === "admin",
  };
});
