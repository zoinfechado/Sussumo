import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthShell } from "@/components/AuthShell";
import { LoginForm } from "@/components/forms";
import { Notice } from "@/components/Notice";

export const metadata: Metadata = { title: "Entrar" };

const AVISOS: Record<string, { tone: "info" | "error"; text: string }> = {
  saiu: { tone: "info", text: "Você saiu da sua conta." },
  "link-invalido": {
    tone: "error",
    text: "Este link expirou ou já foi usado. Entre com sua senha ou peça um novo link em “Esqueci minha senha”.",
  },
};

async function LoginContent({ searchParams }: { searchParams: PageProps<"/entrar">["searchParams"] }) {
  const sp = await searchParams;
  const aviso = typeof sp.aviso === "string" ? AVISOS[sp.aviso] : undefined;
  const next = typeof sp.next === "string" ? sp.next : undefined;
  return (
    <>
      {aviso ? (
        <div style={{ marginTop: 24 }}>
          <Notice tone={aviso.tone}>{aviso.text}</Notice>
        </div>
      ) : null}
      <LoginForm next={next} />
    </>
  );
}

export default function EntrarPage({ searchParams }: PageProps<"/entrar">) {
  return (
    <AuthShell
      title="Entrar"
      intro="Acesse seus cursos e certificados."
      footer={
        <>
          Ainda não tem conta? <Link href="/cadastro">Criar conta</Link>
        </>
      }
    >
      <Suspense fallback={<LoginForm />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </AuthShell>
  );
}
