import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/AuthShell";
import { SignupForm } from "@/components/forms";

export const metadata: Metadata = { title: "Criar conta" };

export default function CadastroPage() {
  return (
    <AuthShell
      title="Criar conta"
      intro="Com a conta você acompanha seus cursos e baixa seus certificados."
      footer={
        <>
          Já tem conta? <Link href="/entrar">Entrar</Link>
        </>
      }
    >
      <SignupForm />
    </AuthShell>
  );
}
