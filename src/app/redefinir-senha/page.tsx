import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { ResetForm } from "@/components/forms";

export const metadata: Metadata = { title: "Criar nova senha" };

// Protegida pelo proxy: só abre com sessão ativa (vinda do link do e-mail ou logado).
export default function RedefinirSenhaPage() {
  return (
    <AuthShell
      title="Criar nova senha"
      intro="Escolha a senha que você vai usar a partir de agora."
      footer={<Link href="/area-do-aluno">Voltar para a área do aluno</Link>}
    >
      <ResetForm />
    </AuthShell>
  );
}
