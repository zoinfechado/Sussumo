import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/forms";
import { Notice } from "@/components/Notice";

export const metadata: Metadata = { title: "Entrar" };

const AVISOS: Record<string, { tone: "info" | "error"; text: string }> = {
  saiu: { tone: "info", text: "Você saiu da sua conta." },
};

async function Aviso({ searchParams }: { searchParams: PageProps<"/entrar">["searchParams"] }) {
  const sp = await searchParams;
  const aviso =
    typeof sp.aviso === "string"
      ? AVISOS[sp.aviso]
      : sp.sessao
        ? { tone: "info" as const, text: "Sua sessão terminou. Entre de novo para continuar." }
        : undefined;
  if (!aviso) return null;
  return (
    <div style={{ marginTop: 24 }}>
      <Notice tone={aviso.tone}>{aviso.text}</Notice>
    </div>
  );
}

export default function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  return (
    <AuthShell
      title="Entrar"
      intro="Acesse seus cursos e certificados."
      footer={
        <>
          Ainda não tem acesso? As contas são criadas pela administração da
          Sussumo.
        </>
      }
    >
      <Suspense fallback={null}>
        <Aviso searchParams={searchParams} />
      </Suspense>
      <LoginForm />
    </AuthShell>
  );
}
